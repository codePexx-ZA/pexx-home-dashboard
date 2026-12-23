package com.pexxindustries.mobile;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebSettings;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Lay the dashboard out at the width set in index.html's viewport tag (1440 CSS px)
        // and zoom it to fit the screen, so it looks like the desktop app, not a zoomed phone page.
        WebSettings settings = getBridge().getWebView().getSettings();
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setTextZoom(100); // ignore the phone's font-size setting so the layout stays as designed
        // WebView forces text to at least 8 px by default; the login logo is drawn in 3 px characters.
        settings.setMinimumFontSize(1);
        settings.setMinimumLogicalFontSize(1);
        hideSystemBars();
        // The phone is a wall dashboard on permanent power: keep the screen on while Pexx is open.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    // Full screen: status and navigation bars hide; swipe from an edge to show them briefly.
    private void hideSystemBars() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }
}
