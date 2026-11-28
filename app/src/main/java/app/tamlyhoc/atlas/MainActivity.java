package app.tamlyhoc.atlas;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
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

import java.io.ByteArrayInputStream;
import java.io.File;
import java.util.Collections;

public final class MainActivity extends Activity {
    static final String SHOW_UPDATE = "app.tamlyhoc.atlas.SHOW_UPDATE";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/assets/index.html";
    private static final int NOTIFICATION_PERMISSION = 19;

    private WebView web;
    private AppUpdater updates;
    private boolean pageReady;
    private boolean showUpdates;
    private boolean waitingForInstallPermission;
    private final Runnable listener = () -> runOnUiThread(this::publishUpdateState);

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        updates = AppUpdater.get(this);
        if (state != null) waitingForInstallPermission = state.getBoolean("waitingForInstall");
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
        if (web != null) web.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override protected void onDestroy() {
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
    }
}
