package io.github.stoooof1.tilawa;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import java.io.InputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private static final int AUDIO_PERMISSION = 1;
    private static final Map<String, String> LOCAL_HEADERS;
    static {
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        headers.put("X-Content-Type-Options", "nosniff");
        LOCAL_HEADERS = Collections.unmodifiableMap(headers);
    }

    private WebView web;
    private PermissionRequest pendingAudio;
    private boolean stopped;
    private boolean lightBars;
    private int topInset, rightInset, bottomInset, leftInset;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        configureWindow();
        if (Build.VERSION.SDK_INT >= 33) {
            setRecentsScreenshotEnabled(false);
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        try {
            makeWebView();
        } catch (RuntimeException unavailable) {
            showWebViewUnavailable();
        }
    }

    private void configureWindow() {
        Window window = getWindow();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    // The WebView runs only the packaged UI. All navigation and network requests are blocked.
    @SuppressLint("SetJavaScriptEnabled")
    private void makeWebView() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setSaveEnabled(false);
        web.setSaveFromParentEnabled(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 33) settings.setAlgorithmicDarkeningAllowed(false);

        web.addJavascriptInterface(new ChromeAppearance(), "TilawaAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serveLocalAsset(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                syncAppearance();
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                cancelAudioPermission();
                setContentView(new android.widget.FrameLayout(MainActivity.this));
                view.destroy();
                web = null;
                if (!stopped) {
                    try {
                        makeWebView();
                    } catch (RuntimeException unavailable) {
                        showWebViewUnavailable();
                    }
                } else {
                    showWebViewUnavailable();
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                handleAudioPermission(request);
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingAudio == request) pendingAudio = null;
            }
        });
        web.setOnApplyWindowInsetsListener((view, insets) -> {
            readInsets(insets);
            syncAppearance();
            return insets;
        });
        setContentView(web);
        web.requestApplyInsets();
        web.loadUrl(HOME);
    }

    private void showWebViewUnavailable() {
        TextView message = new TextView(this);
        message.setGravity(android.view.Gravity.CENTER);
        message.setPadding(40, 40, 40, 40);
        message.setTextSize(18);
        message.setText(R.string.webview_unavailable);
        setContentView(message);
    }

    private WebResourceResponse serveLocalAsset(Uri uri) {
        String path = uri.getPath();
        if (isLocal(uri) && path != null && path.matches("/[A-Za-z0-9/_\\-.]+") && !path.contains("..")) {
            String mime = contentType(path.substring(path.lastIndexOf('.') + 1));
            if (mime != null) {
                try {
                    InputStream data = getAssets().open(path.substring(1));
                    return new WebResourceResponse(mime, mime.startsWith("text/") ? "UTF-8" : null,
                        200, "OK", LOCAL_HEADERS, data);
                } catch (IOException missing) {
                    return unavailable();
                }
            }
        }
        return unavailable();
    }

    private static String contentType(String extension) {
        switch (extension) {
            case "html": return "text/html";
            case "js":
            case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "wasm": return "application/wasm";
            case "woff2": return "font/woff2";
            case "onnx": return "application/octet-stream";
            case "txt": return "text/plain";
            default: return null;
        }
    }

    private static WebResourceResponse unavailable() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", Collections.emptyMap(), null);
    }

    private static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private void handleAudioPermission(PermissionRequest request) {
        String[] resources = request.getResources();
        if (stopped || !isLocal(request.getOrigin()) || resources.length != 1
                || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0])) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else if (pendingAudio == null) {
            pendingAudio = request;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, AUDIO_PERMISSION);
        } else {
            request.deny();
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != AUDIO_PERMISSION || pendingAudio == null) return;
        PermissionRequest request = pendingAudio;
        pendingAudio = null;
        if (!stopped && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            request.deny();
        }
    }

    private void cancelAudioPermission() {
        if (pendingAudio != null) {
            pendingAudio.deny();
            pendingAudio = null;
        }
    }

    @Override
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.tilawaApp?.back()", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }

    @Override
    protected void onStart() {
        super.onStart();
        stopped = false;
        if (web != null) web.onResume();
    }

    @Override
    protected void onStop() {
        super.onStop();
        stopped = true;
        cancelAudioPermission();
        if (web != null) {
            WebView view = web;
            view.evaluateJavascript("window.tilawaApp?.suspend()", ignored -> {
                if (stopped && web == view) view.onPause();
            });
        }
    }

    @Override
    protected void onDestroy() {
        cancelAudioPermission();
        if (web != null) {
            web.removeJavascriptInterface("TilawaAndroid");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        syncAppearance();
    }

    private void readInsets(WindowInsets insets) {
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets safe = insets.getInsets(
                WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            topInset = safe.top;
            rightInset = safe.right;
            bottomInset = safe.bottom;
            leftInset = safe.left;
        } else {
            topInset = insets.getSystemWindowInsetTop();
            rightInset = insets.getSystemWindowInsetRight();
            bottomInset = insets.getSystemWindowInsetBottom();
            leftInset = insets.getSystemWindowInsetLeft();
        }
    }

    private void syncAppearance() {
        if (web == null) return;
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            == Configuration.UI_MODE_NIGHT_YES;
        float density = getResources().getDisplayMetrics().density;
        web.evaluateJavascript("window.tilawaApp?.device(" + dark + ","
            + Math.round(topInset / density) + "," + Math.round(rightInset / density) + ","
            + Math.round(bottomInset / density) + "," + Math.round(leftInset / density) + ")", null);
    }

    private final class ChromeAppearance {
        @JavascriptInterface
        public void lightSystemBars(boolean light) {
            runOnUiThread(() -> {
                if (light == lightBars) return;
                lightBars = light;
                Window window = getWindow();
                if (Build.VERSION.SDK_INT >= 30) {
                    WindowInsetsController controller = window.getInsetsController();
                    if (controller == null) return;
                    int bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    controller.setSystemBarsAppearance(light ? bars : 0, bars);
                } else {
                    View decor = window.getDecorView();
                    int bars = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    int flags = decor.getSystemUiVisibility();
                    decor.setSystemUiVisibility(light ? flags | bars : flags & ~bars);
                }
            });
        }
    }
}
