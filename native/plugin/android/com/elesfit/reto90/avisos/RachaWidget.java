package com.elesfit.reto90.avisos;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/** La racha en la pantalla de inicio del teléfono. Muestra lo último que guardó la app, sin consultar nada. */
public class RachaWidget extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) m.updateAppWidget(id, vista(c)); }

  static void pintar(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    for (int id : m.getAppWidgetIds(new ComponentName(c, RachaWidget.class))) m.updateAppWidget(id, vista(c));
  }

  private static RemoteViews vista(Context c) {
    SharedPreferences p = Avisos.prefs(c); int racha = p.getInt("w_racha", -1);
    SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US); f.setTimeZone(TimeZone.getTimeZone("America/Argentina/Buenos_Aires"));
    boolean hoy = f.format(new Date()).equals(p.getString("w_dia", ""));
    RemoteViews v = new RemoteViews(c.getPackageName(), Avisos.recurso(c, "layout", "widget_racha"));
    int foto = Avisos.recurso(c, "drawable", "widget_" + p.getString("w_etapa", "dia-1").replace('-', '_'));
    if (foto == 0) foto = Avisos.recurso(c, "drawable", "widget_dia_1");
    v.setImageViewResource(Avisos.recurso(c, "id", "widget_rafi"), foto);
    v.setTextViewText(Avisos.recurso(c, "id", "widget_n"), racha < 0 ? "–" : String.valueOf(racha));
    v.setTextViewText(Avisos.recurso(c, "id", "widget_u"), racha == 1 ? "día de racha" : "días de racha");
    // Si hoy no se abrió la app, no se adivina: el número es el de la última vez.
    v.setTextViewText(Avisos.recurso(c, "id", "widget_t"), racha < 0 ? "Abrí la app para empezar" : hoy ? p.getString("w_texto", "") : "Abrí la app y cargá tu día");
    v.setOnClickPendingIntent(Avisos.recurso(c, "id", "widget_todo"), PendingIntent.getActivity(c, 7900, Avisos.abrirApp(c, "racha"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    return v;
  }
}
