package com.elesfit.reto90.steps;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name="StepCounter", permissions={
  @Permission(alias="activity", strings={Manifest.permission.ACTIVITY_RECOGNITION}),
  @Permission(alias="notifications", strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class StepCounterPlugin extends Plugin {
  private String namespace(PluginCall call) {
    String uid = call.getString("uid");
    String editionId = call.getString("editionId");
    if (uid == null || !uid.matches("[A-Za-z0-9_-]{1,128}") ||
        editionId == null || !editionId.matches("[A-Za-z0-9_-]{1,64}")) {
      call.reject("Sesión o edición inválida para el contador de pasos");
      return null;
    }
    return StepCounterService.preferencesName(uid, editionId);
  }

  @PluginMethod public void start(PluginCall call) {
    if (namespace(call) == null) return;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && getPermissionState("activity") != PermissionState.GRANTED) {
      requestPermissionForAlias("activity", call, "startAfterPermission");
      return;
    }
    startWithNotifications(call);
  }

  // Prelaunch permission setup only. Never starts a service or records steps.
  @PluginMethod public void prepare(PluginCall call) {
    if (namespace(call) == null) return;
    android.hardware.SensorManager sm = (android.hardware.SensorManager)getContext().getSystemService(Context.SENSOR_SERVICE);
    if (sm == null || sm.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_COUNTER) == null) { call.reject("Sin sensor compatible"); return; }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && getPermissionState("activity") != PermissionState.GRANTED) {
      requestPermissionForAlias("activity", call, "prepareAfterPermission"); return;
    }
    call.resolve(new JSObject().put("prepared", true));
  }

  @PermissionCallback private void prepareAfterPermission(PluginCall call) {
    if (getPermissionState("activity") == PermissionState.GRANTED) call.resolve(new JSObject().put("prepared", true));
    else call.reject("Necesitás permitir el acceso a la actividad física");
  }

  @PermissionCallback private void startAfterPermission(PluginCall call) {
    if (getPermissionState("activity") == PermissionState.GRANTED) startWithNotifications(call);
    else call.reject("Necesitás permitir el acceso a la actividad física");
  }

  private void startWithNotifications(PluginCall call) {
    if (namespace(call) == null) return;
    if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
      requestPermissionForAlias("notifications", call, "startAfterNotifications");
      return;
    }
    startService(call);
  }

  @PermissionCallback private void startAfterNotifications(PluginCall call) {
    startService(call);
  }

  private void startService(PluginCall call) {
    if (namespace(call) == null) return;
    try {
      android.hardware.SensorManager sm = (android.hardware.SensorManager)getContext().getSystemService(Context.SENSOR_SERVICE);
      if (sm.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_COUNTER) == null) {
        call.reject("Este dispositivo no tiene sensor de pasos compatible");
        return;
      }
      String uid = call.getString("uid"), editionId = call.getString("editionId");
      Intent intent = new Intent(getContext(), StepCounterService.class)
        .setAction(StepCounterService.ACTION_START)
        .putExtra(StepCounterService.EXTRA_UID, uid)
        .putExtra(StepCounterService.EXTRA_EDITION_ID, editionId);
      ContextCompat.startForegroundService(getContext(), intent);
      call.resolve(new JSObject().put("started", true));
    } catch (Exception e) {
      call.reject("No se pudo iniciar el contador de pasos", e);
    }
  }

  @PluginMethod public void stop(PluginCall call) {
    String requestedNamespace = namespace(call);
    if (requestedNamespace == null) return;
    boolean activeSession = StepCounterService.isActiveNamespace(getContext(), requestedNamespace);
    boolean stopped = false;
    if (activeSession) {
      // Remove the sticky-restart marker before stopping so logout cannot revive
      // the previous participant's sensor service after Android process death.
      stopped = StepCounterService.clearActiveNamespace(getContext(), requestedNamespace);
      if (stopped) getContext().stopService(new Intent(getContext(), StepCounterService.class));
    }
    // Solo el borrado confirmado elimina el último total. No tocar otra sesión.
    if (stopped && Boolean.TRUE.equals(call.getBoolean("erase"))) {
      if (!getContext().getSharedPreferences(requestedNamespace, Context.MODE_PRIVATE).edit().clear().commit()) {
        call.reject("No se pudo limpiar el contador local");
        return;
      }
    }
    call.resolve(new JSObject().put("stopped", stopped));
  }

  @PluginMethod public void getToday(PluginCall call) {
    String name = namespace(call);
    if (name == null) return;
    // Do not expose another participant's dormant local counter by accepting
    // an arbitrary UID from JavaScript. Reads are limited to the active session.
    if (!StepCounterService.isActiveNamespace(getContext(), name)) {
      call.reject("No hay un contador activo para esta sesión");
      return;
    }
    android.content.SharedPreferences prefs = getContext().getSharedPreferences(name, Context.MODE_PRIVATE);
    call.resolve(new JSObject()
      .put("steps", prefs.getInt("today_steps", 0))
      .put("day", prefs.getString("day", ""))
      .put("running", prefs.getBoolean("running", false)));
  }
}
