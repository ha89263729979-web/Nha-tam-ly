package app.tamlyhoc.atlas;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

final class AppUpdater {
    private static final String LOG_TAG = "AtlasUpdates";
    private static final String CHANNEL = "atlas_releases";
    private static final int JOB_ID = 23901;
    private static final int NOTICE_ID = 23902;
    private static final long CHECK_INTERVAL = TimeUnit.HOURS.toMillis(6);
    private static final long JOB_INTERVAL = TimeUnit.HOURS.toMillis(12);
    private static final long RETRY_WINDOW = TimeUnit.MINUTES.toMillis(15);
    private static final int MAX_MANIFEST_BYTES = 16 * 1024;
    private static AppUpdater instance;

    private final Context app;
    private final SharedPreferences preferences;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final CopyOnWriteArrayList<Runnable> listeners = new CopyOnWriteArrayList<>();
    private final File cache;
    private final String repo = BuildConfig.UPDATE_REPOSITORY;
    private volatile ReleaseManifest candidate;
    private volatile String state;
    private long lastAttempt;

    private AppUpdater(Context context) {
        app = context.getApplicationContext();
        preferences = app.getSharedPreferences("atlas_updates", Context.MODE_PRIVATE);
        cache = new File(app.getFilesDir(), "verified-updates");
        candidate = loadCandidate();
        state = configured() ? settledState(candidate == null ? "idle" : "available") : "unconfigured";
    }

    static synchronized AppUpdater get(Context context) {
        if (instance == null) instance = new AppUpdater(context);
        return instance;
    }

    void addListener(Runnable r) { listeners.add(r); }
    void removeListener(Runnable r) { listeners.remove(r); }

    boolean configured() {
        return repo.matches("[A-Za-z0-9-]+/[A-Za-z0-9._-]+") && !repo.contains("..");
    }

    String language() {
        return preferences.getString("language", Locale.getDefault().getLanguage().equals("ru") ? "ru" : "vi");
    }

    void setLanguage(String lang) {
        if ("vi".equals(lang) || "ru".equals(lang)) {
            preferences.edit().putString("language", lang).apply();
        }
    }

    private ReleaseManifest loadCandidate() {
        String saved = preferences.getString("candidate", "");
        if (saved.isEmpty()) return null;
        try {
            ReleaseManifest next = ReleaseManifest.parse(saved, app.getPackageName());
            if (next.code > BuildConfig.VERSION_CODE) return next;
        } catch (JSONException ignored) {
            // A later network check will obtain a fresh manifest.
        }
        preferences.edit().remove("candidate").apply();
        return null;
    }

    void schedule() {
        if (!configured()) return;
        JobScheduler scheduler = app.getSystemService(JobScheduler.class);
        if (scheduler == null || scheduler.getPendingJob(JOB_ID) != null) return;
        scheduler.schedule(new JobInfo.Builder(JOB_ID, new ComponentName(app, UpdateJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(JOB_INTERVAL)
                .setPersisted(true)
                .build());
    }

    String snapshot() {
        ReleaseManifest next = candidate;
        JSONObject object = new JSONObject();
        try {
            object.put("configured", configured());
            object.put("state", state);
            object.put("current", BuildConfig.VERSION_NAME);
            object.put("available", next == null ? "" : next.name);
            object.put("notifications", canNotify());
        } catch (JSONException impossible) {
            throw new IllegalStateException(impossible);
        }
        return object.toString();
    }

    void refresh(boolean force, Runnable finished) {
        executor.execute(() -> {
            try {
                checkRelease(force);
            } finally {
                if (finished != null) finished.run();
            }
        });
    }

    private void checkRelease(boolean force) {
        if (!configured()) return;
        if (!hasNetwork()) {
            change(settledState("offline"));
            return;
        }

        long now = System.currentTimeMillis();
        long lastSuccess = preferences.getLong("last_success", 0);
        boolean due = force || (elapsed(now, lastSuccess, CHECK_INTERVAL) && elapsed(now, lastAttempt, RETRY_WINDOW));
        if (due) {
            lastAttempt = now;
            change("checking");
            try {
                ReleaseManifest remote = readManifest();
                if (remote.code > BuildConfig.VERSION_CODE && !installedSigners().contains(remote.signingSha256)) {
                    throw new IOException("Unexpected release signing certificate");
                }
                if (candidate == null || remote.code >= candidate.code) {
                    candidate = remote.code > BuildConfig.VERSION_CODE ? remote : null;
                }
                SharedPreferences.Editor edit = preferences.edit().putLong("last_success", now);
                if (candidate == null) edit.remove("candidate");
                else edit.putString("candidate", candidate.json);
                edit.apply();
                tidyOldFiles();
            } catch (IOException | JSONException e) {
                Log.w(LOG_TAG, "Release check failed", e);
                change(settledState(hasNetwork() ? "error" : "offline"));
                return;
            }
        }

        ReleaseManifest next = candidate;
        Network downloadNetwork = next == null || exists(next) ? null : unmeteredLocalNetwork();
        if (downloadNetwork != null) {
            fetchApk(next, downloadNetwork);
        } else {
            change(settledState("current"));
        }
        notifyIfAvailable();
    }

    void manualDownload() {
        executor.execute(() -> {
            ReleaseManifest next = candidate;
            if (next == null) {
                checkRelease(true);
                return;
            }
            if (!hasNetwork()) {
                change(settledState("offline"));
                return;
            }
            if (!exists(next)) fetchApk(next, null);
            else change("ready");
            notifyIfAvailable();
        });
    }

    void verifyForInstall(Consumer<File> result) {
        executor.execute(() -> {
            ReleaseManifest next = candidate;
            if (next == null || !exists(next)) {
                change(settledState("current"));
                result.accept(null);
                return;
            }
            File file = readyFile(next);
            try {
                verify(file, next, true);
                result.accept(file);
            } catch (IOException e) {
                Log.w(LOG_TAG, "Cached update did not pass verification", e);
                change("error");
                file.delete();
                result.accept(null);
            }
        });
    }

    private ReleaseManifest readManifest() throws IOException, JSONException {
        URL url = new URL("https://github.com/" + repo + "/releases/latest/download/update.json");
        HttpURLConnection connection = connect(url, null);
        try (InputStream stream = connection.getInputStream()) {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buffer = new byte[2048];
            int count;
            while ((count = stream.read(buffer)) != -1) {
                if (bytes.size() + count > MAX_MANIFEST_BYTES) throw new IOException("Update manifest too large");
                bytes.write(buffer, 0, count);
            }
            return ReleaseManifest.parse(bytes.toString(StandardCharsets.UTF_8.name()), app.getPackageName());
        } finally {
            connection.disconnect();
        }
    }

    private void fetchApk(ReleaseManifest next, Network network) {
        if (!cache.isDirectory() && !cache.mkdirs()) {
            change("error");
            return;
        }
        File partial = null;
        change("downloading");
        try {
            partial = File.createTempFile("apk-stage-", ".apk", cache);
            URL url = new URL("https://github.com/" + repo + "/releases/download/" + next.tag + "/" + ReleaseManifest.APK_NAME);
            HttpURLConnection connection = connect(url, network);
            MessageDigest digest = sha();
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(partial)) {
                long bytes = 0;
                byte[] buffer = new byte[64 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    bytes += count;
                    if (bytes > next.size) throw new IOException("APK exceeds the declared size");
                    digest.update(buffer, 0, count);
                    output.write(buffer, 0, count);
                }
                if (bytes != next.size || !next.sha256.equals(hex(digest.digest()))) {
                    throw new IOException("APK size or SHA-256 does not match manifest");
                }
                output.getFD().sync();
            } finally {
                connection.disconnect();
            }
            verify(partial, next, false);
            publishVerified(partial, readyFile(next));
            change("ready");
        } catch (IOException e) {
            Log.w(LOG_TAG, "APK download or verification failed", e);
            change(hasNetwork() ? "error" : "offline");
        } finally {
            if (partial != null && partial.exists()) partial.delete();
        }
    }

    private HttpURLConnection connect(URL first, Network network) throws IOException {
        URL url = first;
        for (int redirects = 0; redirects <= 5; redirects++) {
            if (!trusted(url)) throw new IOException("Invalid release host");
            HttpURLConnection connection = (HttpURLConnection) (network == null
                    ? url.openConnection() : network.openConnection(url));
            connection.setConnectTimeout(15_000);
            connection.setReadTimeout(20_000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("Accept-Encoding", "identity");
            connection.setRequestProperty("User-Agent", "AtlasTamLyHoc/" + BuildConfig.VERSION_NAME);
            int code;
            try {
                code = connection.getResponseCode();
            } catch (IOException e) {
                connection.disconnect();
                throw e;
            }
            if (code == HttpURLConnection.HTTP_OK) return connection;
            String location = connection.getHeaderField("Location");
            connection.disconnect();
            if (code < 300 || code >= 400 || location == null) throw new IOException("Release HTTP " + code);
            url = new URL(url, location);
        }
        throw new IOException("Too many release redirects");
    }

    private boolean trusted(URL url) {
        if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null
                || (url.getPort() != -1 && url.getPort() != 443)) return false;
        String host = url.getHost().toLowerCase(Locale.ROOT);
        if ("github.com".equals(host)) {
            String prefix = "/" + repo + "/releases/";
            return url.getPath().regionMatches(true, 0, prefix, 0, prefix.length());
        }
        return "release-assets.githubusercontent.com".equals(host)
                || "objects.githubusercontent.com".equals(host);
    }

    private void verify(File file, ReleaseManifest manifest, boolean verifyHash) throws IOException {
        if (file.length() != manifest.size) throw new IOException("Unexpected APK length");
        if (verifyHash && !manifest.sha256.equals(digestOf(file))) throw new IOException("APK hash changed");
        PackageInfo archive = app.getPackageManager().getPackageArchiveInfo(file.getAbsolutePath(), signatureFlags());
        if (archive == null || !app.getPackageName().equals(archive.packageName) || versionOf(archive) != manifest.code) {
            throw new IOException("APK package or version does not match manifest");
        }
        Set<String> installed = installedSigners();
        if (installed.isEmpty() || !installed.equals(certificates(archive)) || !installed.contains(manifest.signingSha256)) {
            throw new IOException("APK signature does not match installed app");
        }
    }

    @SuppressWarnings("deprecation")
    private int signatureFlags() {
        return Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
    }

    @SuppressWarnings("deprecation")
    private long versionOf(PackageInfo info) {
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    @SuppressWarnings("deprecation")
    private Set<String> certificates(PackageInfo info) {
        Signature[] signers;
        if (Build.VERSION.SDK_INT >= 28) {
            signers = info.signingInfo == null ? null : info.signingInfo.getApkContentsSigners();
        } else {
            signers = info.signatures;
        }
        Set<String> hashes = new HashSet<>();
        if (signers != null) for (Signature signer : signers) hashes.add(hex(sha().digest(signer.toByteArray())));
        return hashes;
    }

    private Set<String> installedSigners() throws IOException {
        try {
            return certificates(app.getPackageManager().getPackageInfo(app.getPackageName(), signatureFlags()));
        } catch (PackageManager.NameNotFoundException e) {
            throw new IOException("Installed package information unavailable", e);
        }
    }

    private static MessageDigest sha() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException impossible) {
            throw new AssertionError(impossible);
        }
    }

    private static String hex(byte[] bytes) {
        final char[] digits = "0123456789abcdef".toCharArray();
        char[] output = new char[bytes.length * 2];
        for (int i = 0; i < bytes.length; i++) {
            int value = bytes[i] & 0xff;
            output[i * 2] = digits[value >>> 4];
            output[i * 2 + 1] = digits[value & 15];
        }
        return new String(output);
    }

    private static String digestOf(File file) throws IOException {
        MessageDigest hash = sha();
        try (FileInputStream input = new FileInputStream(file)) {
            byte[] buffer = new byte[64 * 1024];
            int count;
            while ((count = input.read(buffer)) != -1) hash.update(buffer, 0, count);
        }
        return hex(hash.digest());
    }

    private void publishVerified(File staging, File ready) throws IOException {
        try {
            Files.move(staging.toPath(), ready.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException ignored) {
            Files.move(staging.toPath(), ready.toPath(), StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private File readyFile(ReleaseManifest next) {
        return new File(cache, "atlas-" + next.code + "-" + next.sha256 + ".apk");
    }

    private boolean exists(ReleaseManifest next) {
        File ready = readyFile(next);
        return ready.isFile() && ready.length() == next.size;
    }

    private void tidyOldFiles() {
        File[] files = cache.listFiles();
        if (files == null) return;
        File keep = candidate == null ? null : readyFile(candidate);
        for (File item : files) {
            if (item.isFile() && !item.equals(keep)
                    && (item.getName().startsWith("atlas-") || item.getName().startsWith("apk-stage-"))) item.delete();
        }
    }

    private boolean elapsed(long now, long past, long interval) {
        return now < past || now - past >= interval;
    }

    private boolean hasNetwork() {
        ConnectivityManager manager = app.getSystemService(ConnectivityManager.class);
        return manager != null && manager.getActiveNetwork() != null;
    }

    private Network unmeteredLocalNetwork() {
        ConnectivityManager manager = app.getSystemService(ConnectivityManager.class);
        if (manager == null) return null;
        Network network = manager.getActiveNetwork();
        NetworkCapabilities caps = network == null ? null : manager.getNetworkCapabilities(network);
        if (caps == null || !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED)) return null;
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) return network;
        return null;
    }

    private String settledState(String fallback) {
        ReleaseManifest next = candidate;
        if (next == null) return fallback;
        if (exists(next)) return "ready";
        return "available";
    }

    private void change(String next) {
        state = next;
        for (Runnable listener : listeners) listener.run();
    }

    boolean canNotify() {
        NotificationManager manager = app.getSystemService(NotificationManager.class);
        return manager != null && manager.areNotificationsEnabled()
                && (Build.VERSION.SDK_INT < 33 || app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED);
    }

    void notificationsChanged() {
        executor.execute(() -> {
            change(state);
            notifyIfAvailable();
        });
    }

    private void notifyIfAvailable() {
        ReleaseManifest next = candidate;
        if (next == null || !canNotify()) return;
        NotificationManager manager = app.getSystemService(NotificationManager.class);
        if (manager == null) return;
        boolean ready = exists(next);
        String notice = next.code + (ready ? ":ready" : ":available");
        if (notice.equals(preferences.getString("last_notice", ""))) return;
        boolean ru = "ru".equals(language());
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, ru ? "Обновления" : "Bản nâng cấp", NotificationManager.IMPORTANCE_DEFAULT));
        Intent intent = new Intent(app, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra(MainActivity.SHOW_UPDATE, true);
        PendingIntent pending = PendingIntent.getActivity(app, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String heading = ru ? "Психология · обновление" : "Tâm lý học · Bản nâng cấp";
        String text = ru ? (ready ? "Готово к установке " : "Доступна версия ") + next.name
                         : (ready ? "Sẵn sàng cài đặt " : "Có phiên bản ") + next.name;
        Notification noticeObject = new Notification.Builder(app, CHANNEL)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle(heading)
                .setContentText(text)
                .setContentIntent(pending)
                .setAutoCancel(true)
                .build();
        try {
            manager.notify(NOTICE_ID, noticeObject);
            preferences.edit().putString("last_notice", notice).apply();
        } catch (SecurityException ignored) {
            // Permission can be revoked while the job is running.
        }
    }
}
