package fi.seikkailuhuone.kids;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.webkit.WebViewClient;

/**
 * "Seikkailuhuone" — PHONE build.
 *
 * A fullscreen WebView wrapper that shows the offline adventure room, which is
 * bundled inside the APK under assets/www/. No address bar, no network, no SD card.
 * Fully self-contained and offline.
 */
public class MainActivity extends Activity {

    private WebView web;
    private static final String HUB_URL = "file:///android_asset/www/index.html";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        try { s.setAllowFileAccessFromFileURLs(true); } catch (Throwable t) {}
        try { s.setAllowUniversalAccessFromFileURLs(true); } catch (Throwable t) {}
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        try { s.setMediaPlaybackRequiresUserGesture(false); } catch (Throwable t) {}
        try { s.setDatabasePath(getFilesDir().getPath()); } catch (Throwable t) {}

        web.setWebViewClient(new WebViewClient());

        setContentView(web);
        web.loadUrl(HUB_URL);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
