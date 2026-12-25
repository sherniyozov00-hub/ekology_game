package uz.tozaferma.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.BitmapFactory;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Eslatmalar: o'yin "hosil qachon pishadi" ro'yxatini beradi, vaqti kelganda xabarni telefonning o'zi chiqaradi. Internet va server kerak emas */
public class Eslatma extends BroadcastReceiver {
  static final String XOTIRA = "eslatma", ROYXAT = "royxat", KANAL = "hosil", VAQT = "uz.tozaferma.app.VAQT";
  private static final int MOST = 8, IMMUTABLE = 0x04000000;

  /** Yangi ro'yxat: eskilari bekor qilinadi. json — [{at, title, text}] */
  static void plan(Context c, String json) {
    c.getSharedPreferences(XOTIRA, 0).edit().putString(ROYXAT, json).apply();
    AlarmManager soat = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    JSONArray l; try { l = new JSONArray(json); } catch (JSONException e) { l = new JSONArray(); }
    long now = System.currentTimeMillis();
    for (int i = 0; i < MOST; i++) {
      JSONObject o = l.optJSONObject(i);
      PendingIntent p = signal(c, i, o);
      if (o == null || o.optLong("at") <= now) soat.cancel(p);
      else soat.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, o.optLong("at"), p);
    }
  }

  private static PendingIntent signal(Context c, int i, JSONObject o) {
    Intent t = new Intent(c, Eslatma.class).setAction(VAQT);
    if (o != null) t.putExtra("title", o.optString("title")).putExtra("text", o.optString("text"));
    return PendingIntent.getBroadcast(c, i, t, PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE);
  }

  static boolean allowed(Context c) {
    if (Build.VERSION.SDK_INT < 24) return true;
    try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(c.getSystemService(Context.NOTIFICATION_SERVICE)); } catch (Exception e) { return true; }
  }

  /** Android 8 dan boshlab har bir xabar o'z bo'limida turadi: o'yinchi uni sozlamadan o'chirib qo'ya oladi */
  static void channel(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object o = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(KANAL, c.getString(R.string.kanal), 3);
      NotificationManager.class.getMethod("createNotificationChannel", k).invoke(c.getSystemService(Context.NOTIFICATION_SERVICE), o);
    } catch (Exception e) { /* eski telefon */ }
  }

  @Override public void onReceive(Context c, Intent t) {
    // Telefon o'chib yonganda va ilova yangilanganda soatlar o'chib ketadi, ro'yxatdan qayta qo'yiladi
    if (!VAQT.equals(t.getAction())) { plan(c, c.getSharedPreferences(XOTIRA, 0).getString(ROYXAT, "[]")); return; }
    if (Main.ochiq || !allowed(c)) return;   // o'yin ochiq tursa, xabar kerak emas
    String text = t.getStringExtra("text"); if (text == null || text.length() == 0) return;
    channel(c);
    Intent open = new Intent(c, Main.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    Notification.Builder b = new Notification.Builder(c).setSmallIcon(R.drawable.ic_xabar).setColor(0xff3c8a2b).setContentTitle(t.getStringExtra("title")).setContentText(text)
      .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | IMMUTABLE));
    try { b.setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.mipmap.ic_fon)); } catch (RuntimeException e) { /* rasmsiz ham bo'laveradi */ }
    if (Build.VERSION.SDK_INT >= 26) try { Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, KANAL); } catch (Exception e) { return; }
    ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(1, b.build());   // bitta xabar turadi: yangisi eskisining o'rniga chiqadi
  }
}
