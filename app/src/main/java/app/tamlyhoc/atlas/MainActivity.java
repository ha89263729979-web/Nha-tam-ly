package app.tamlyhoc.atlas;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.UriPermission;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicReference;

public final class MainActivity extends Activity {
    static final String SHOW_UPDATE = "app.tamlyhoc.atlas.SHOW_UPDATE";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/assets/index.html";
    private static final int NOTIFICATION_PERMISSION = 19;
    private static final int PDF_REQUEST = 20;
    private static final String PDF_TYPE = "application/pdf";

    private WebView web;
    private AppUpdater updates;
    private QuizDocuments quizDocuments;
    private boolean pageReady;
    private boolean showUpdates;
    private boolean waitingForInstallPermission;
    private String pdfToken;
    private final AtomicReference<PdfSelection> pdfResult = new AtomicReference<>();
    private final Runnable listener = () -> runOnUiThread(this::publishUpdateState);

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        updates = AppUpdater.get(this);
        quizDocuments = new QuizDocuments(this, new QuizDocuments.Host() {
            @Override public void script(String javascript) {
                if (web != null && pageReady && !isFinishing()) web.evaluateJavascript(javascript, null);
            }

            @Override public void toast(String vi, String ru) {
                if (!isFinishing() && !isDestroyed()) localizedToast(vi, ru);
            }
        }, state);
        if (state != null) {
            waitingForInstallPermission = state.getBoolean("waitingForInstall");
            pdfToken = state.getString("pdfToken");
            String resultToken = state.getString("pdfResultToken");
            if (resultToken != null) {
                pdfResult.set(new PdfSelection(resultToken, state.getString("pdfResultStatus"),
                        contentUri(state.getString("pdfResultUri"))));
            }
        }
        takeIntent(getIntent());

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(true);
        bars.setAppearanceLightNavigationBars(true);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xfff9f6ef);
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, windowInsets) -> {
            Insets system = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            view.setPadding(system.left, system.top, system.right, Math.max(ime.bottom, system.bottom));
            return windowInsets;
        });

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web = new WebView(this);
        web.setBackgroundColor(0xfff9f6ef);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        web.addJavascriptInterface(new AtlasBridge(), "AtlasAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri address = request.getUrl();
                if (sameOrigin(address) && "GET".equals(request.getMethod())) {
                    WebResourceResponse asset = loader.shouldInterceptRequest(address);
                    if (asset != null) return asset;
                }
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri address = request.getUrl();
                if (sameOrigin(address) && "/assets/index.html".equals(address.getPath())) return false;
                if (request.isForMainFrame() && request.hasGesture() && "https".equals(address.getScheme())
                        && address.getUserInfo() == null && address.getHost() != null && !sameOrigin(address)) {
                    launch(new Intent(Intent.ACTION_VIEW, address), "Không tìm thấy trình duyệt.", "Браузер не найден.");
                }
                return true;
            }

            @Override public void onPageFinished(WebView view, String url) {
                if (!sameOrigin(Uri.parse(url))) return;
                pageReady = true;
                publishUpdateState();
                openUpdatesIfRequested();
                publishPdfResult();
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        if (state == null || web.restoreState(state) == null) web.loadUrl(START_URL);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        updates.schedule();
    }

    private boolean sameOrigin(Uri uri) {
        return "https".equals(uri.getScheme()) && ASSET_HOST.equals(uri.getHost())
                && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    @Override protected void onStart() {
        super.onStart();
        updates.addListener(listener);
        updates.refresh(false, null);
    }

    @Override protected void onResume() {
        super.onResume();
        if (waitingForInstallPermission) {
            waitingForInstallPermission = false;
            if (getPackageManager().canRequestPackageInstalls()) install();
        }
        updates.notificationsChanged();
    }

    @Override protected void onStop() {
        updates.removeListener(listener);
        super.onStop();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        takeIntent(intent);
        openUpdatesIfRequested();
    }

    private void takeIntent(Intent intent) {
        if (intent != null && intent.getBooleanExtra(SHOW_UPDATE, false)) {
            showUpdates = true;
            intent.removeExtra(SHOW_UPDATE);
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putBoolean("waitingForInstall", waitingForInstallPermission);
        state.putString("pdfToken", pdfToken);
        quizDocuments.save(state);
        PdfSelection result = pdfResult.get();
        if (result != null) {
            state.putString("pdfResultToken", result.token);
            state.putString("pdfResultStatus", result.status);
            if (result.uri != null) state.putString("pdfResultUri", result.uri.toString());
        }
        if (web != null) web.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override protected void onDestroy() {
        quizDocuments.clearStage();
        if (web != null) {
            web.removeJavascriptInterface("AtlasAndroid");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override @SuppressWarnings("deprecation") public void onBackPressed() {
        goBack();
    }

    private void goBack() {
        if (web == null || !pageReady) {
            finish();
            return;
        }
        web.evaluateJavascript("window.atlasBack ? window.atlasBack() : false", result -> {
            if (!"true".equals(result)) finish();
        });
    }

    private void publishUpdateState() {
        if (web != null && pageReady && !isFinishing()) {
            web.evaluateJavascript("window.atlasUpdateChanged && window.atlasUpdateChanged()", null);
        }
    }

    private void openUpdatesIfRequested() {
        if (showUpdates && pageReady && web != null) {
            showUpdates = false;
            web.evaluateJavascript("if (!document.getElementById('release-dialog').open) { document.getElementById('update-button').click(); }", null);
        }
    }

    private void launch(Intent intent, String vi, String ru) {
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException | SecurityException e) {
            localizedToast(vi, ru);
        }
    }

    private void localizedToast(String vi, String ru) {
        Toast.makeText(this, "ru".equals(updates.language()) ? ru : vi, Toast.LENGTH_LONG).show();
    }

    @SuppressWarnings("deprecation")
    private void pickPdf(String token) {
        if (token == null || !token.matches("[0-9a-f]{32}") || pdfToken != null) return;
        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType(PDF_TYPE)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        pdfToken = token;
        try {
            startActivityForResult(pick, PDF_REQUEST);
        } catch (ActivityNotFoundException | SecurityException e) {
            pdfToken = null;
            pdfResult.set(new PdfSelection(token, "error", null));
            publishPdfResult();
        }
    }

    @Override @SuppressWarnings("deprecation")
    protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        if (requestCode == QuizDocuments.OPEN || requestCode == QuizDocuments.CREATE) {
            quizDocuments.result(requestCode, resultCode, result);
            return;
        }
        if (requestCode != PDF_REQUEST || pdfToken == null) return;
        String token = pdfToken;
        pdfToken = null;
        if (resultCode != RESULT_OK || result == null || result.getData() == null) {
            pdfResult.set(new PdfSelection(token, "cancel", null));
        } else {
            Uri uri = contentUri(result.getData().toString());
            try {
                if (uri == null) throw new SecurityException("Invalid document URI");
                if (!hasPdfPermission(uri)) {
                    if ((result.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) == 0) {
                        throw new SecurityException("Missing read permission");
                    }
                    getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                pdfResult.set(new PdfSelection(token, "ok", uri));
            } catch (SecurityException | IllegalArgumentException e) {
                pdfResult.set(new PdfSelection(token, "error", null));
            }
        }
        publishPdfResult();
    }

    private void publishPdfResult() {
        if (web != null && pageReady && pdfResult.get() != null && !isFinishing()) {
            web.evaluateJavascript("window.atlasPdfAvailable && window.atlasPdfAvailable()", null);
        }
    }

    private static Uri contentUri(String value) {
        if (value == null || value.isEmpty()) return null;
        Uri uri = Uri.parse(value);
        return "content".equals(uri.getScheme()) && uri.getAuthority() != null ? uri : null;
    }

    private boolean hasPdfPermission(Uri uri) {
        for (UriPermission permission : getContentResolver().getPersistedUriPermissions()) {
            if (permission.isReadPermission() && uri.equals(permission.getUri())) return true;
        }
        return false;
    }

    private String pdfName(Uri uri) {
        try (Cursor metadata = getContentResolver().query(uri,
                new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (metadata != null && metadata.moveToFirst()) {
                String name = metadata.getString(0);
                if (name != null && !name.trim().isEmpty()) return name;
            }
        } catch (RuntimeException ignored) {
            // Providers can become unavailable between choosing and reading metadata.
        }
        return "PDF";
    }

    private String takePdfResult() {
        PdfSelection result = pdfResult.getAndSet(null);
        if (result == null) return "";
        try {
            JSONObject payload = new JSONObject().put("token", result.token).put("status", result.status);
            if (result.uri != null) {
                payload.put("uri", result.uri.toString()).put("name", pdfName(result.uri));
            }
            return payload.toString();
        } catch (JSONException e) {
            return "";
        }
    }

    private void openPdf(String value) {
        Uri uri = contentUri(value);
        if (uri == null || !hasPdfPermission(uri)) {
            localizedToast("Hãy chọn lại PDF từ nơi lưu.", "Выберите PDF заново по месту хранения.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, PDF_TYPE);
        intent.setClipData(ClipData.newRawUri("PDF", uri));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        launch(intent, "Chưa mở được ứng dụng đọc PDF.", "Не удалось открыть приложение для чтения PDF.");
    }

    private void releasePdf(String value) {
        Uri uri = contentUri(value);
        if (uri != null && hasPdfPermission(uri)) {
            try {
                getContentResolver().releasePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (SecurityException | IllegalArgumentException ignored) {
                // Access might already have been revoked by the storage provider.
            }
        }
    }

    private static final class PdfSelection {
        final String token;
        final String status;
        final Uri uri;

        PdfSelection(String token, String status, Uri uri) {
            this.token = token;
            this.status = status;
            this.uri = uri;
        }
    }

    private void install() {
        if (!getPackageManager().canRequestPackageInstalls()) {
            waitingForInstallPermission = true;
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.fromParts("package", getPackageName(), null));
            launch(settings, "Chưa mở được quyền cài đặt.", "Не удалось открыть разрешения установки.");
            return;
        }
        updates.verifyForInstall(file -> runOnUiThread(() -> {
            if (!isFinishing() && !isDestroyed()) {
                if (file == null) localizedToast("Chưa xác minh được APK.", "Не удалось проверить APK.");
                else showInstaller(file);
            }
        }));
    }

    private void showInstaller(File file) {
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".updates", file);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.setClipData(ClipData.newRawUri("APK", uri));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        launch(intent, "Không mở được trình cài đặt Android.", "Не удалось открыть установщик Android.");
    }

    private void enableNotifications() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
                && (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
                    || !getPreferences(MODE_PRIVATE).getBoolean("askedNotifications", false))) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("askedNotifications", true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATION_PERMISSION);
            return;
        }
        Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        launch(settings, "Chưa mở được cài đặt thông báo.", "Не удалось открыть настройки уведомлений.");
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grants) {
        super.onRequestPermissionsResult(requestCode, permissions, grants);
        if (requestCode == NOTIFICATION_PERMISSION) updates.notificationsChanged();
    }

    private final class AtlasBridge {
        @JavascriptInterface public String initialLanguage() { return updates.language(); }
        @JavascriptInterface public void setLanguage(String language) { updates.setLanguage(language); }
        @JavascriptInterface public String getUpdateState() { return updates.snapshot(); }
        @JavascriptInterface public void checkUpdate() { updates.refresh(true, null); }
        @JavascriptInterface public void downloadUpdate() { updates.manualDownload(); }
        @JavascriptInterface public void installUpdate() { runOnUiThread(MainActivity.this::install); }
        @JavascriptInterface public void enableNotifications() { runOnUiThread(MainActivity.this::enableNotifications); }
        @JavascriptInterface public void pickPdf(String token) { runOnUiThread(() -> MainActivity.this.pickPdf(token)); }
        @JavascriptInterface public String takePdfResult() { return MainActivity.this.takePdfResult(); }
        @JavascriptInterface public void openPdf(String uri) { runOnUiThread(() -> MainActivity.this.openPdf(uri)); }
        @JavascriptInterface public void releasePdf(String uri) { MainActivity.this.releasePdf(uri); }
        @JavascriptInterface public void pickQuizBanks(String token) { runOnUiThread(() -> quizDocuments.pick(token)); }
        @JavascriptInterface public boolean beginQuizExport(String name) { return quizDocuments.begin(name); }
        @JavascriptInterface public boolean appendQuizExport(String part) { return quizDocuments.append(part); }
        @JavascriptInterface public void finishQuizExport() { runOnUiThread(quizDocuments::finish); }
    }
}
