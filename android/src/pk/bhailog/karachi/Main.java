package pk.bhailog.karachi;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** The game runs in the phone's own browser engine, from files inside the app. Nothing is fetched from the internet. */
public class Main extends Activity {
  private static final String HOME = "https://game.bhailog.karachi/";
  private static final int SONGS = 7;
  private static final Map<String, String> TYPES = new HashMap<>();
  static {
    String[][] t = {{"html", "text/html"}, {"js", "text/javascript"}, {"css", "text/css"}, {"json", "application/json"}, {"webmanifest", "application/manifest+json"}, {"svg", "image/svg+xml"}, {"webp", "image/webp"}, {"jpg", "image/jpeg"}, {"png", "image/png"}, {"woff2", "font/woff2"}, {"woff", "font/woff"}, {"mp3", "audio/mpeg"}, {"wav", "audio/wav"}, {"bin", "application/octet-stream"}};
    for (String[] p : t) TYPES.put(p[0], p[1]);
  }
  private WebView web;
  private ValueCallback<Uri[]> picked;
  private long back;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    open();
  }

  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xff231b16);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setSupportZoom(false);
    s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        return u.toString().startsWith(HOME) ? file(u.getPath()) : null;
      }
      /** Links out of the game, such as YouTube Music, open in their own app. */
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (r.getUrl().toString().startsWith(HOME)) return false;
        leave(r.getUrl());
        return true;
      }
      /** Android took the memory back: start again from the last save instead of closing. */
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        v.destroy();
        open();
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = done;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(i, SONGS); } catch (RuntimeException e) { picked = null; return false; }
        return true;
      }
      @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean gesture, android.os.Message m) {
        WebView w = new WebView(Main.this);
        w.setWebViewClient(new WebViewClient() {
          @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest r) { leave(r.getUrl()); x.destroy(); return true; }
        });
        ((WebView.WebViewTransport) m.obj).setWebView(w);
        m.sendToTarget();
        return true;
      }
    });
    s.setSupportMultipleWindows(true);
    setContentView(web);
    web.loadUrl(HOME + "index.html");
    wide();
  }

  private void leave(Uri u) {
    String k = u.getScheme();
    if (!"https".equals(k) && !"http".equals(k)) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (RuntimeException e) { Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show(); }
  }

  private WebResourceResponse file(String path) {
    String name = path == null || path.equals("/") ? "index.html" : path.substring(1);
    String type = TYPES.get(name.substring(name.lastIndexOf('.') + 1).toLowerCase());
    Map<String, String> h = new HashMap<>();
    h.put("Cache-Control", "no-cache");
    try {
      InputStream in = getAssets().open("www/" + name);
      boolean text = type != null && (type.startsWith("text/") || type.contains("json"));
      return new WebResourceResponse(type == null ? "application/octet-stream" : type, text ? "utf-8" : null, 200, "OK", h, in);
    } catch (IOException e) {
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new java.io.ByteArrayInputStream(new byte[0]));
    }
  }

  /** The whole screen, with the system bars out of the way until you swipe for them. */
  private void wide() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) wide(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { if (isFinishing()) web.destroy(); super.onDestroy(); }

  /** Back pauses the game first; twice from the first screen leaves it. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){var b=document.body.classList,o=['#songs','#guide','#map','#order'].some(function(s){var e=document.querySelector(s);return e&&!e.hidden});if(b.contains('play')||o){dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return 1}return 0})()", v -> {
      if ("1".equals(v)) return;
      long now = System.currentTimeMillis();
      if (now - back < 2500) finish(); else { back = now; Toast.makeText(this, "Press back again to leave", Toast.LENGTH_SHORT).show(); }
    });
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code != SONGS || picked == null) { super.onActivityResult(code, result, data); return; }
    Uri[] out = null;
    if (result == RESULT_OK && data != null) {
      if (data.getClipData() != null) { out = new Uri[data.getClipData().getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = data.getClipData().getItemAt(i).getUri(); }
      else if (data.getData() != null) out = new Uri[] {data.getData()};
    }
    picked.onReceiveValue(out);
    picked = null;
  }
}
