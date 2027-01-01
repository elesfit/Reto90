package com.elesfit.reto90.avisos;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

@CapacitorPlugin(name = "Avisos", permissions = { @Permission(alias = "avisos", strings = { Manifest.permission.POST_NOTIFICATIONS }) })
public class AvisosPlugin extends Plugin {
  private JSObject estadoDe() { return new JSObject().put("permiso", Avisos.permitido(getContext())); }
  @PluginMethod public void estado(PluginCall call) { call.resolve(estadoDe()); }

  /** Pide el permiso de Android. Si ya lo negó, abre la pantalla donde se cambia. */
  @PluginMethod public void pedir(PluginCall call) {
    if (Avisos.permitido(getContext())) { call.resolve(estadoDe()); return; }
    if (getPermissionState("avisos") == PermissionState.DENIED) {
      Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(i); call.resolve(estadoDe().put("ajustes", true)); return;
    }
    requestPermissionForAlias("avisos", call, "respuesta");
  }
  @PermissionCallback private void respuesta(PluginCall call) { call.resolve(estadoDe()); }

  /** Reemplaza todos los recordatorios por los que manda la app. */
  @PluginMethod public void programar(PluginCall call) {
    JSArray lista = call.getArray("lista", new JSArray());
    if (lista == null || lista.length() > Avisos.MAXIMO) { call.reject("Lista inválida"); return; }
    JSONArray limpia = new JSONArray();
    try {
      for (int n = 0; n < lista.length(); n++) {
        JSONObject a = lista.getJSONObject(n); String titulo = a.getString("titulo"), texto = a.getString("texto");
        if (titulo.length() > 80 || texto.length() > 240) { call.reject("Aviso inválido"); return; }
        limpia.put(new JSONObject().put("at", a.getLong("at")).put("titulo", titulo).put("texto", texto).put("ir", a.optString("ir")));
      }
    } catch (JSONException e) { call.reject("Lista inválida"); return; }
    Context c = getContext(); boolean canal = Boolean.TRUE.equals(call.getBoolean("canal", false));
    SharedPreferences.Editor e = Avisos.prefs(c).edit().putString("lista", limpia.toString());
    if (canal) { e.putString("api", call.getString("api", "")).putString("grupo", call.getString("grupo", "")); String visto = call.getString("visto"); if (visto != null) e.putString("canal", visto); }
    e.apply();
    // Un aviso que no se pudo poner nunca cierra la app.
    try { Avisos.canales(c); Avisos.ponerAlarmas(c); Avisos.vigilarCanal(c, canal); }
    catch (RuntimeException x) { Logger.error("Avisos", x); call.reject("No se pudieron programar los avisos"); return; }
    call.resolve(estadoDe().put("puestos", limpia.length()));
  }

  /** Al cerrar sesión: nada de la cuenta anterior queda en el teléfono. */
  @PluginMethod public void cancelar(PluginCall call) {
    Context c = getContext(); Avisos.prefs(c).edit().clear().apply();
    try { Avisos.apagarAlarmas(c); Avisos.vigilarCanal(c, false); RachaWidget.pintar(c); } catch (RuntimeException x) { Logger.error("Avisos", x); }
    call.resolve();
  }

  /** Lo que muestra el cuadro de la pantalla de inicio del teléfono. */
  @PluginMethod public void widget(PluginCall call) {
    Integer racha = call.getInt("racha"); String dia = call.getString("dia", ""), texto = call.getString("texto", ""), etapa = call.getString("etapa", "dia-1");
    if (racha == null || racha < 0 || racha > 91 || !dia.matches("\\d{4}-\\d{2}-\\d{2}") || texto.length() > 80 || !etapa.matches("dia-\\d{1,2}")) { call.reject("Datos inválidos"); return; }
    Avisos.prefs(getContext()).edit().putInt("w_racha", racha).putString("w_dia", dia).putString("w_texto", texto).putString("w_etapa", etapa).putBoolean("w_hecho", Boolean.TRUE.equals(call.getBoolean("hecho", false))).apply();
    try { RachaWidget.pintar(getContext()); } catch (RuntimeException x) { Logger.error("Cuadro de racha", x); }
    call.resolve();
  }

  /** Dónde tocó la persona: la app lo lee una vez y va a esa pantalla. */
  @PluginMethod public void destino(PluginCall call) {
    Intent i = getActivity().getIntent(); String ir = i == null ? null : i.getStringExtra("elesfit_ir"); if (i != null) i.removeExtra("elesfit_ir");
    call.resolve(new JSObject().put("ir", ir == null ? "" : ir));
  }
  @Override protected void handleOnNewIntent(Intent i) {
    super.handleOnNewIntent(i); String ir = i.getStringExtra("elesfit_ir");
    if (ir != null) { getActivity().setIntent(i); notifyListeners("abrir", new JSObject().put("ir", ir)); }
  }
}
