package com.elesfit.reto90.steps;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.os.*;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public class StepCounterService extends Service implements SensorEventListener {
  public static final String ACTION_START = "com.elesfit.reto90.steps.START";
  public static final String EXTRA_UID = "participant_uid";
  public static final String EXTRA_EDITION_ID = "edition_id";
  private static final String PREFS_PREFIX = "elesfit_native_steps_";
  private static final String META_PREFS = "elesfit_native_steps_meta";
  private static final String META_NAMESPACE = "active_namespace";
  private static final String CHANNEL = "elesfit_steps";
  private static final int NOTIFICATION_ID = 901;

  private SensorManager sensorManager;
  private Sensor sensor;
  private SharedPreferences prefs;
  private String activeNamespace;

  public static String preferencesName(String uid, String editionId) {
    if (uid == null || !uid.matches("[A-Za-z0-9_-]{1,128}") ||
        editionId == null || !editionId.matches("[A-Za-z0-9_-]{1,64}")) {
      throw new IllegalArgumentException("Invalid participant namespace");
    }
    return PREFS_PREFIX + editionId + "_" + uid;
  }

  private String day() {
    SimpleDateFormat formatter = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
    formatter.setTimeZone(TimeZone.getTimeZone("America/Argentina/Buenos_Aires"));
    return formatter.format(new Date());
  }

  public static boolean isActiveNamespace(Context context, String namespace) {
    if (context == null || namespace == null) return false;
    String active = context.getSharedPreferences(META_PREFS, Context.MODE_PRIVATE)
      .getString(META_NAMESPACE, null);
    return namespace.equals(active);
  }

  // Clear the restart marker only for the session that is actually active.
  // commit() is intentional: logout must be durable before stopService returns.
  public static boolean clearActiveNamespace(Context context, String namespace) {
    if (context == null || namespace == null || !namespace.startsWith(PREFS_PREFIX)) return false;
    SharedPreferences meta = context.getSharedPreferences(META_PREFS, Context.MODE_PRIVATE);
    if (!namespace.equals(meta.getString(META_NAMESPACE, null))) return false;
    if (!meta.edit().remove(META_NAMESPACE).commit()) return false;
    // Persist the stopped state before returning to the logout caller; getToday()
    // must not briefly report an active counter after the restart marker is gone.
    context.getSharedPreferences(namespace, Context.MODE_PRIVATE)
      .edit().putBoolean("running", false).commit();
    return true;
  }

  @Override public void onCreate() {
    super.onCreate();
    sensorManager = (SensorManager)getSystemService(Context.SENSOR_SERVICE);
    sensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
    createChannel();
  }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    String namespace;
    if (intent == null) {
      // START_STICKY restarts the service with a null Intent after process death.
      // Resume only if the last authenticated app session had explicitly left it running.
      namespace = getSharedPreferences(META_PREFS, MODE_PRIVATE).getString(META_NAMESPACE, null);
      if (namespace == null || !namespace.matches("elesfit_native_steps_[A-Za-z0-9_-]{1,64}_[A-Za-z0-9_-]{1,128}")) {
        stopSelf(startId);
        return START_NOT_STICKY;
      }
      SharedPreferences previous = getSharedPreferences(namespace, MODE_PRIVATE);
      if (!previous.getBoolean("running", false)) {
        clearActiveNamespace(this, namespace);
        stopSelf(startId);
        return START_NOT_STICKY;
      }
    } else {
      if (!intent.hasExtra(EXTRA_UID) || !intent.hasExtra(EXTRA_EDITION_ID)) {
        // An invalid/stale start request has no trustworthy namespace; never
        // clear the active marker because it may belong to a newer account.
        stopSelf(startId);
        return START_NOT_STICKY;
      }
      try {
        namespace = preferencesName(intent.getStringExtra(EXTRA_UID), intent.getStringExtra(EXTRA_EDITION_ID));
      } catch (IllegalArgumentException invalid) {
        stopSelf(startId);
        return START_NOT_STICKY;
      }
    }

    if (namespace == null || sensor == null) {
      if (namespace != null) clearActiveNamespace(this, namespace);
      stopSelf(startId);
      return START_NOT_STICKY;
    }
    if (prefs != null && activeNamespace != null && !activeNamespace.equals(namespace)) {
      prefs.edit().putBoolean("running", false).apply();
    }
    activeNamespace = namespace;
    prefs = getSharedPreferences(namespace, MODE_PRIVATE);
    getSharedPreferences(META_PREFS, MODE_PRIVATE).edit().putString(META_NAMESPACE, namespace).apply();
    Notification notification = notification(prefs.getInt("today_steps", 0));
    try {
      if (Build.VERSION.SDK_INT >= 34) {
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
      } else {
        startForeground(NOTIFICATION_ID, notification);
      }
    } catch (RuntimeException startFailure) {
      clearActiveNamespace(this, namespace);
      stopSelf(startId);
      return START_NOT_STICKY;
    }

    boolean registered;
    try {
      // A repeated start for the same participant must keep one sensor
      // subscription rather than stacking registrations on the service.
      sensorManager.unregisterListener(this);
      registered = sensorManager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL);
    } catch (RuntimeException sensorFailure) {
      registered = false;
    }
    if (!registered) {
      clearActiveNamespace(this, namespace);
      stopForeground(true);
      stopSelf(startId);
      return START_NOT_STICKY;
    }
    prefs.edit().putBoolean("running", true).apply();
    return START_STICKY;
  }

  @Override public void onSensorChanged(SensorEvent event) {
    if (event.sensor.getType() != Sensor.TYPE_STEP_COUNTER || prefs == null) return;
    if (!isActiveNamespace(this, activeNamespace)) return;
    String today = day(), saved = prefs.getString("day", "");
    long raw = (long)event.values[0];
    int total = prefs.getInt("today_steps", 0);
    long last = prefs.getLong("last_raw", -1L);
    if (!today.equals(saved)) {
      // The hardware counter is cumulative since boot and does not timestamp
      // individual steps. If the first sample for this date arrives after
      // midnight, the delta since the previous sample may include yesterday's
      // steps. Reset the daily baseline instead of crediting an ambiguous
      // cross-midnight delta to the new day (conservative undercount is safer
      // than an inflated ranking). Steps after this first sample count normally.
      total = 0;
      last = raw;
    } else if (last < 0 || raw < last) {
      // First sample, or the device rebooted and the hardware counter reset.
      last = raw;
    } else if (raw > last) {
      long updatedTotal = (long)total + (raw - last);
      total = (int)Math.min(Integer.MAX_VALUE, updatedTotal);
      last = raw;
    }
    prefs.edit().putString("day", today).putInt("today_steps", total)
      .putLong("last_raw", last).putBoolean("running", true).apply();
    ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(NOTIFICATION_ID, notification(total));
  }

  @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}

  @Override public void onDestroy() {
    if (sensorManager != null) sensorManager.unregisterListener(this);
    if (prefs != null) prefs.edit().putBoolean("running", false).apply();
    if (activeNamespace != null) clearActiveNamespace(this, activeNamespace);
    super.onDestroy();
  }

  @Override public IBinder onBind(Intent intent) { return null; }

  private void createChannel() {
    if (Build.VERSION.SDK_INT >= 26) {
      NotificationChannel channel = new NotificationChannel(CHANNEL, "Contador de pasos ELESFIT", NotificationManager.IMPORTANCE_LOW);
      channel.setDescription("Indica que el contador de pasos está activo");
      ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(channel);
    }
  }

  private Notification notification(int steps) {
    return new NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(android.R.drawable.ic_menu_directions)
      .setContentTitle("ELESFIT 90 · Contador activo")
      .setContentText(steps + " pasos registrados hoy")
      .setOngoing(true).setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE).build();
  }
}
