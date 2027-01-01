package com.elesfit.reto90.avisos;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** Mira si Leandro escribió en el canal. Recibe solo el identificador del último mensaje, nunca el texto. */
public class CanalJob extends JobService {
  @Override public boolean onStartJob(JobParameters params) {
    new Thread(() -> { boolean repetir = false; try { mirar(); } catch (Exception e) { repetir = true; } jobFinished(params, repetir); }).start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters params) { return true; }

  private void mirar() throws Exception {
    SharedPreferences p = Avisos.prefs(this);
    String base = p.getString("api", ""), grupo = p.getString("grupo", "");
    if (!base.matches("https://api(-staging)?\\.elesfit\\.com\\.ar") || !grupo.matches("[a-z0-9]{3,12}")) return;
    HttpURLConnection h = (HttpURLConnection) new URL(base + "/v1/reto90/avisos/ultimo?grupo=" + grupo).openConnection();
    h.setConnectTimeout(10000); h.setReadTimeout(10000); h.setInstanceFollowRedirects(false);
    try {
      if (h.getResponseCode() != 200) return;
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] t = new byte[512];
      try (InputStream in = h.getInputStream()) { for (int n; (n = in.read(t)) > 0 && o.size() < 2048; ) o.write(t, 0, n); }
      String id = new JSONObject(o.toString("UTF-8")).optString("id", ""), antes = p.getString("canal", null);
      if (!id.matches("[A-Za-z0-9-]{8,60}") || id.equals(antes)) return;
      // Los identificadores nuevos ordenan antes: así un mensaje borrado no avisa de nuevo el anterior.
      boolean nuevo = antes != null && (antes.isEmpty() || id.compareTo(antes) < 0);
      p.edit().putString("canal", id).apply();
      if (nuevo) Avisos.mostrar(this, 400, Avisos.LEANDRO, "Leandro escribió un mensaje", "Tocá para leerlo en la app.", "canal");
    } finally { h.disconnect(); }
  }
}
