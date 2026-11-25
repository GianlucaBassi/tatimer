package app.tatimer;

import android.os.Bundle;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // A gym timer must never let the TV fall into the screensaver.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /**
     * Leaving the app (Home, another app) closes it: a timer left running in the
     * background would keep ticking and sounding with nobody watching.
     */
    @Override
    public void onStop() {
        super.onStop();
        if (!isChangingConfigurations()) {
            finish();
        }
    }

    /**
     * The WebView does not reliably deliver media keys and Menu to JavaScript,
     * so they are forwarded as `tvkey` events (see src/remote.ts).
     * D-pad, OK and Back keep their default handling.
     */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        String key = remoteKey(event.getKeyCode());
        if (key == null || getBridge() == null) {
            return super.dispatchKeyEvent(event);
        }
        int action = event.getAction();
        if (action == KeyEvent.ACTION_DOWN || action == KeyEvent.ACTION_UP) {
            String type = action == KeyEvent.ACTION_DOWN ? "down" : "up";
            boolean repeat = event.getRepeatCount() > 0;
            String js = "window.dispatchEvent(new CustomEvent('tvkey',{detail:{key:'" + key + "',type:'" + type + "',repeat:" + repeat + "}}))";
            WebView webView = getBridge().getWebView();
            webView.post(() -> webView.evaluateJavascript(js, null));
        }
        return true;
    }

    private static String remoteKey(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_MEDIA_PLAY:
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
                return "playPause";
            case KeyEvent.KEYCODE_MEDIA_REWIND:
                return "rewind";
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD:
                return "fastForward";
            case KeyEvent.KEYCODE_MENU:
                return "menu";
            default:
                return null;
        }
    }
}
