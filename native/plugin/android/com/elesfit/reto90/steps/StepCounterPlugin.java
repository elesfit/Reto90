package com.elesfit.reto90.steps;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name="StepCounter", permissions={@Permission(alias="activity", strings={Manifest.permission.ACTIVITY_RECOGNITION}), @Permission(alias="notifications", strings={Manifest.permission.POST_NOTIFICATIONS})})
public class StepCounterPlugin extends Plugin {
  @PluginMethod public void start(PluginCall call) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && getPermissionState("activity") != PermissionState.GRANTED) {
      requestPermissionForAlias("activity", call, "startAfterPermission"); return;
    }
    startWithNotifications(call);
  }
  @PermissionCallback private void startAfterPermission(PluginCall call) {
    if (getPermissionState("activity") == PermissionState.GRANTED) startWithNotifications(call);
    else call.reject("Necesitás permitir el acceso a la actividad física");
  }
  private void startWithNotifications(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
      requestPermissionForAlias("notifications", call, "startAfterNotifications"); return;
    }
    startService(call);
  }
  @PermissionCallback private void startAfterNotifications(PluginCall call) {
    startService(call); // Android puede permitir el servicio aunque el usuario oculte las notificaciones.
  }
  private void startService(PluginCall call) {
    try {
      android.hardware.SensorManager sm=(android.hardware.SensorManager)getContext().getSystemService(android.content.Context.SENSOR_SERVICE);
      if(sm.getDefaultSensor(android.hardware.Sensor.TYPE_STEP_COUNTER)==null){call.reject("Este dispositivo no tiene sensor de pasos compatible");return;}
      ContextCompat.startForegroundService(getContext(), new Intent(getContext(), StepCounterService.class).setAction(StepCounterService.ACTION_START)); call.resolve(new JSObject().put("started", true)); }
    catch (Exception e) { call.reject("No se pudo iniciar el contador de pasos", e); }
  }
  @PluginMethod public void stop(PluginCall call) { getContext().stopService(new Intent(getContext(), StepCounterService.class)); call.resolve(new JSObject().put("stopped", true)); }
  @PluginMethod public void getToday(PluginCall call) {
    android.content.SharedPreferences p=getContext().getSharedPreferences(StepCounterService.PREFS,0);
    call.resolve(new JSObject().put("steps",p.getInt("today_steps",0)).put("running",p.getBoolean("running",false)));
  }
}
