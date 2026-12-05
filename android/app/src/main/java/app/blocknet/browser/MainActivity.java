package app.blocknet.browser;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * Thin Android host. The renderer is the fictional browser; this class only
 * makes the window immersive and forwards blr:// / blockrooms:// deep links into it.
 */
public class MainActivity extends BridgeActivity {

    private static final String[] SCHEMES = {"blr://", "blockrooms://"};
    private static final int MAX_DELIVER_ATTEMPTS = 60;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyImmersiveMode();
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        String url = deepLinkFrom(getIntent());
        if (url != null) {
            deliver(url, 0);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String url = deepLinkFrom(intent);
        if (url != null) {
            deliver(url, 0);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveMode();
        }
    }

    private String deepLinkFrom(Intent intent) {
        if (intent == null) return null;
        if (intent.getData() == null) return null;
        String url = intent.getData().toString();
        for (String scheme : SCHEMES) {
            if (url.startsWith(scheme)) return url;
        }
        return null;
    }

    /**
     * The web shell may not have booted yet, so poll until it exposes
     * window.__blocknetDeepLink instead of firing once into the void.
     */
    private void deliver(final String url, final int attempt) {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null || attempt > MAX_DELIVER_ATTEMPTS) return;
        String script = "(function(){ if (!window.__blocknetDeepLink) return '0';"
                + " window.__blocknetDeepLink(" + jsString(url) + "); return '1'; })()";
        webView.evaluateJavascript(script, new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (value == null || !value.contains("1")) {
                    webView.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            deliver(url, attempt + 1);
                        }
                    }, 300);
                }
            }
        });
    }

    private static String jsString(String value) {
        return "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private void applyImmersiveMode() {
        Window window = getWindow();
        window.setFlags(
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS);
        View decor = window.getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
}