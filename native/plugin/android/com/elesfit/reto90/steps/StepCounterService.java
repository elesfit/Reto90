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

public class StepCounterService extends Service implements SensorEventListener {
  public static final String PREFS="elesfit_native_steps", ACTION_START="com.elesfit.reto90.steps.START";
  private static final String CHANNEL="elesfit_steps"; private static final int NOTIFICATION_ID=901;
  private SensorManager sensorManager; private Sensor sensor; private android.content.SharedPreferences prefs;
  private String day(){return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());}
  @Override public void onCreate(){super.onCreate();sensorManager=(SensorManager)getSystemService(Context.SENSOR_SERVICE);sensor=sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);prefs=getSharedPreferences(PREFS,0);createChannel();}
  @Override public int onStartCommand(Intent intent,int flags,int startId){if(sensor==null){stopSelf();return START_NOT_STICKY;}Notification n=notification(prefs.getInt("today_steps",0));if(Build.VERSION.SDK_INT>=34)ServiceCompat.startForeground(this,NOTIFICATION_ID,n,ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);else startForeground(NOTIFICATION_ID,n);prefs.edit().putBoolean("running",true).apply();sensorManager.registerListener(this,sensor,SensorManager.SENSOR_DELAY_NORMAL);return START_STICKY;}
  @Override public void onSensorChanged(SensorEvent event){if(event.sensor.getType()!=Sensor.TYPE_STEP_COUNTER)return;String today=day(),saved=prefs.getString("day","");long raw=(long)event.values[0];int total=prefs.getInt("today_steps",0);long last=prefs.getLong("last_raw",-1L);if(!today.equals(saved)){total=0;last=raw;}else if(last<0||raw<last){last=raw;}else if(raw>last){total+=(int)(raw-last);last=raw;}prefs.edit().putString("day",today).putInt("today_steps",total).putLong("last_raw",last).putBoolean("running",true).apply();((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(NOTIFICATION_ID,notification(total));}
  @Override public void onAccuracyChanged(Sensor sensor,int accuracy){}
  @Override public void onDestroy(){if(sensorManager!=null)sensorManager.unregisterListener(this);if(prefs!=null)prefs.edit().putBoolean("running",false).apply();super.onDestroy();}
  @Override public IBinder onBind(Intent intent){return null;}
  private void createChannel(){if(Build.VERSION.SDK_INT>=26){NotificationChannel c=new NotificationChannel(CHANNEL,"Contador de pasos ELESFIT",NotificationManager.IMPORTANCE_LOW);c.setDescription("Indica que el contador de pasos está activo");((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);}}
  private Notification notification(int steps){return new NotificationCompat.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_directions).setContentTitle("ELESFIT 90 · Contador activo").setContentText(steps+" pasos registrados hoy").setOngoing(true).setOnlyAlertOnce(true).setCategory(NotificationCompat.CATEGORY_SERVICE).build();}
}
