package uz.tozaferma.app;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Toza ferma: o'yin fayllari (assets/) to'liq ekranli WebView ichida, internetsiz ochiladi */
public class Main extends Activity {
  /** Android ilovalar ichidagi fayllar uchun ajratilgan manzil: tarmoqqa chiqmaydi, saqlangan o'yin shu manzilga bog'lanadi, shuning uchun o'zgartirilmaydi */
  private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  private WebView web;
  private long backAt;
  private int left, right;
  /** Ashula tanlash oynasi javobini kutayotgan sahifa */
  private ValueCallback<Uri[]> picked;
  private static final int SONG = 71, RUXSAT = 72;
  private static final String XABAR = "android.permission.POST_NOTIFICATIONS";
  /** O'yin hozir ekranda turibdimi: shunda telefonga xabar chiqarilmaydi */
  static boolean ochiq;

  /** Sahifa bilan ko'prik (src/remind.ts): eslatmalar ro'yxati va ruxsat so'rash */
  private final class Kopr {
    @JavascriptInterface public void plan(String json) { Eslatma.plan(getApplicationContext(), json); }
    @JavascriptInterface public boolean allowed() { return Eslatma.allowed(Main.this); }
    @JavascriptInterface public void ask() { runOnUiThread(new Runnable() { @Override public void run() { ruxsat(); } }); }
  }

  /** Android 13 dan boshlab xabar uchun ruxsat so'raladi. Undan oldin yoki rad etilgan bo'lsa, telefon sozlamasidagi joyi ochiladi */
  private void ruxsat() {
    Eslatma.channel(this);
    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(XABAR) != PackageManager.PERMISSION_GRANTED) {
      boolean asked = getPreferences(0).getBoolean("sorandi", false);
      if (!asked || shouldShowRequestPermissionRationale(XABAR)) { getPreferences(0).edit().putBoolean("sorandi", true).apply(); requestPermissions(new String[] { XABAR }, RUXSAT); return; }
    }
    if (!Eslatma.allowed(this)) try { startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()).putExtra("app_package", getPackageName()).putExtra("app_uid", getApplicationInfo().uid)); } catch (ActivityNotFoundException e) { /* bunday sozlama yo'q */ }
  }
  @Override public void onRequestPermissionsResult(int code, String[] what, int[] ok) { super.onRequestPermissionsResult(code, what, ok); if (code == RUXSAT) javob(); }
  /** Ruxsat o'zgargan bo'lishi mumkin: sahifa eslatmalarni qayta tuzadi */
  private void javob() { web.evaluateJavascript("window.eslatmaJavob&&eslatmaJavob()", null); }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    requestWindowFeature(Window.FEATURE_NO_TITLE);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) cutout();
    open();
  }

  /** Rasm kamera o'yig'i ostigacha cho'ziladi, tugmalar esa undan chetda turadi (insets) */
  private void cutout() {
    try {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1);
      getWindow().setAttributes(p);
    } catch (Exception e) { /* eski telefon: qora hoshiya qoladi */ }
  }

  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(0x5f, 0x9e, 0x3f));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHorizontalScrollBarEnabled(false);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setUseWideViewPort(true);
    s.setSupportZoom(false);
    s.setTextZoom(100);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(true);   // o'yinchi tanlagan ashula fayli content:// orqali o'qiladi
    s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    web.setWebChromeClient(new WebChromeClient() {
      /** "Ashula qo'shish": telefonning o'z fayl tanlash oynasi ochiladi. Ruxsat so'ralmaydi, faqat tanlangan fayl beriladi */
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> back, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = back;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(i, SONG); } catch (ActivityNotFoundException e) { picked = null; back.onReceiveValue(null); }
        return true;
      }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return file(r); }
      @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith(HOME); }
      @Override public void onPageFinished(WebView v, String url) { edges(); }
      /** Xotira yetmay o'yin yopilsa, ilova qulamaydi: oxirgi saqlangan joydan qayta ochiladi */
      public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        if (v != web) return true;
        ((ViewGroup) v.getParent()).removeView(v); v.destroy(); open(); immersive();
        return true;
      }
    });
    web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { read(in); edges(); return in; }
    });
    web.addJavascriptInterface(new Kopr(), "Eslatma");   // sahifa faqat ilova ichidan ochiladi, begona sahifa bu ko'prikni ko'rmaydi
    setContentView(web);
    web.loadUrl(HOME);
    web.requestFocus();
  }

  @Override protected void onActivityResult(int code, int ok, Intent data) {
    super.onActivityResult(code, ok, data);
    if (code != SONG || picked == null) return;
    Uri[] out = null;
    if (ok == RESULT_OK && data != null) {
      ClipData many = data.getClipData();
      if (many != null && many.getItemCount() > 0) { out = new Uri[many.getItemCount()]; for (int i = 0; i < out.length; i++) out[i] = many.getItemAt(i).getUri(); }
      else if (data.getData() != null) out = new Uri[] { data.getData() };
    }
    picked.onReceiveValue(out); picked = null;
  }

  /** Faqat ilova ichidagi fayllar beriladi, qolgan har qanday so'rov 404 */
  private WebResourceResponse file(WebResourceRequest r) {
    String path = r.getUrl().getPath();
    Map<String, String> head = new HashMap<String, String>();
    head.put("Cache-Control", "no-store");
    if (HOST.equals(r.getUrl().getHost()) && path != null && !path.contains("..")) {
      try {
        InputStream in = getAssets().open(path.substring(1));
        boolean page = path.endsWith(".html");
        return new WebResourceResponse(page ? "text/html" : path.endsWith(".glb") ? "model/gltf-binary" : path.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream", page ? "utf-8" : null, 200, "OK", head, in);
      } catch (IOException e) { /* yo'q fayl */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", head, new ByteArrayInputStream(new byte[0]));
  }

  private void read(WindowInsets in) {
    left = right = 0;
    if (Build.VERSION.SDK_INT < 28) return;
    try {
      Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
      if (c == null) return;
      left = (Integer) c.getClass().getMethod("getSafeInsetLeft").invoke(c);
      right = (Integer) c.getClass().getMethod("getSafeInsetRight").invoke(c);
    } catch (Exception e) { /* o'yiqsiz telefon */ }
  }

  /** Kamera o'yig'i kengligi sahifaga CSS o'lchovida uzatiladi */
  private void edges() {
    float d = getResources().getDisplayMetrics().density;
    web.evaluateJavascript("(function(s){s.setProperty('--chap','" + Math.round(left / d) + "px');s.setProperty('--ong','" + Math.round(right / d) + "px')})(document.documentElement.style)", null);
  }

  @SuppressWarnings("deprecation") private void immersive() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) immersive(); }
  @Override protected void onResume() { super.onResume(); ochiq = true; web.onResume(); immersive(); javob(); ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll(); }
  @Override protected void onPause() { ochiq = false; web.evaluateJavascript("window.eslat&&eslat()", null); web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { ((ViewGroup) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }

  /** Orqaga: avval o'yindagi ochiq oyna yopiladi, bo'lmasa ikki marta bosilganda chiqiladi */
  @SuppressWarnings("deprecation") @Override public void onBackPressed() {
    web.evaluateJavascript("window.ortga?String(ortga()):'false'", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) {
        if (v != null && v.contains("true")) return;
        long now = System.currentTimeMillis();
        if (now - backAt < 2500) { finish(); return; }
        backAt = now;
        Toast.makeText(Main.this, R.string.chiqish, Toast.LENGTH_SHORT).show();
      }
    });
  }
}
