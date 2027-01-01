package com.elesfit.reto90.avisos;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Avisos con la app cerrada. Los recordatorios los calcula la app y los guarda este teléfono:
 * no se manda nada a ningún servidor. Se usan alarmas sin hora exacta, que no piden permiso especial.
 */
final class Avisos {
  static final String PREFS = "elesfit_avisos", RECORDATORIOS = "recordatorios", LEANDRO = "leandro";
  static final int MAXIMO = 24, BASE = 7100, TRABAJO = 7099;
  private Avisos() {}

  static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

  static boolean permitido(Context c) {
    return Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
  }

  static void canales(Context c) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
    NotificationManager m = c.getSystemService(NotificationManager.class);
    m.createNotificationChannel(new NotificationChannel(RECORDATORIOS, "Recordatorios del reto", NotificationManager.IMPORTANCE_DEFAULT));
    m.createNotificationChannel(new NotificationChannel(LEANDRO, "Mensajes de Leandro", NotificationManager.IMPORTANCE_DEFAULT));
  }

  private static PendingIntent alarma(Context c, int n, JSONObject aviso) {
    Intent i = new Intent(c, AvisosReceiver.class).setAction("com.elesfit.reto90.AVISO." + n);
    if (aviso != null) i.putExtra("titulo", aviso.optString("titulo")).putExtra("texto", aviso.optString("texto")).putExtra("ir", aviso.optString("ir")).putExtra("n", n);
    return PendingIntent.getBroadcast(c, BASE + n, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
  }

  static void apagarAlarmas(Context c) {
    AlarmManager m = c.getSystemService(AlarmManager.class);
    for (int n = 0; n < MAXIMO; n++) m.cancel(alarma(c, n, null));
  }

  /** Vuelve a poner lo guardado. También después de reiniciar el teléfono, que borra las alarmas. */
  static void ponerAlarmas(Context c) {
    apagarAlarmas(c);
    AlarmManager m = c.getSystemService(AlarmManager.class);
    try {
      JSONArray lista = new JSONArray(prefs(c).getString("lista", "[]"));
      for (int n = 0; n < Math.min(MAXIMO, lista.length()); n++) {
        JSONObject a = lista.getJSONObject(n); long cuando = a.getLong("at");
        if (cuando > System.currentTimeMillis()) m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, alarma(c, n, a));
      }
    } catch (org.json.JSONException e) { prefs(c).edit().remove("lista").apply(); }
  }

  /** Cada hora, con internet, pregunta si Leandro escribió. La consulta no lleva datos de la persona. */
  static void vigilarCanal(Context c, boolean prender) {
    JobScheduler s = c.getSystemService(JobScheduler.class);
    if (!prender) { s.cancel(TRABAJO); return; }
    if (s.getPendingJob(TRABAJO) != null) return;
    s.schedule(new JobInfo.Builder(TRABAJO, new ComponentName(c, CanalJob.class))
      .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(60 * 60 * 1000L).setPersisted(true).build());
  }

  static void mostrar(Context c, int id, String canal, String titulo, String texto, String ir) {
    if (!permitido(c) || titulo == null || titulo.isEmpty()) return;
    canales(c);
    PendingIntent abrir = PendingIntent.getActivity(c, BASE + 500 + id, abrirApp(c, ir), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    NotificationCompat.Builder b = new NotificationCompat.Builder(c, canal)
      .setSmallIcon(recurso(c, "drawable", "aviso_llama")).setColor(0xFFE6454D).setContentTitle(titulo).setContentText(texto)
      .setStyle(new NotificationCompat.BigTextStyle().bigText(texto)).setContentIntent(abrir).setAutoCancel(true);
    c.getSystemService(NotificationManager.class).notify(BASE + id, b.build());
  }

  static Intent abrirApp(Context c, String ir) {
    Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    if (i == null) i = new Intent();
    if (ir != null && ir.matches("[a-z]{1,20}")) i.putExtra("elesfit_ir", ir);
    return i.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
  }

  static int recurso(Context c, String tipo, String nombre) { return c.getResources().getIdentifier(nombre, tipo, c.getPackageName()); }
}
