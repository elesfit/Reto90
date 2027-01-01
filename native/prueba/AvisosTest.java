package com.elesfit.reto90.avisos;

import static org.junit.Assert.*;

import android.Manifest;
import android.app.NotificationManager;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.Context;
import android.os.Build;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Corre en un Android de verdad (emulador): prende los avisos con la app cerrada, igual que al tocar el botón. */
@RunWith(AndroidJUnit4.class)
public class AvisosTest {
  private Context c;
  @Before public void preparar() {
    c = InstrumentationRegistry.getInstrumentation().getTargetContext();
    if (Build.VERSION.SDK_INT >= 33) InstrumentationRegistry.getInstrumentation().getUiAutomation().grantRuntimePermission(c.getPackageName(), Manifest.permission.POST_NOTIFICATIONS);
    Avisos.vigilarCanal(c, false);
  }
  @Test public void laConsultaDelCanalQuedaProgramada() {
    Avisos.vigilarCanal(c, true);
    JobInfo j = c.getSystemService(JobScheduler.class).getPendingJob(Avisos.TRABAJO);
    assertNotNull(j); assertTrue(j.isPersisted()); assertTrue(j.isPeriodic());
    Avisos.vigilarCanal(c, false); assertNull(c.getSystemService(JobScheduler.class).getPendingJob(Avisos.TRABAJO));
  }
  @Test public void losRecordatoriosSePonenYSeMuestran() throws Exception {
    long m = System.currentTimeMillis() + 3600000L;
    Avisos.prefs(c).edit().putString("lista", "[{\"at\":" + m + ",\"titulo\":\"Hoy toca entrenar\",\"texto\":\"Rutina A\",\"ir\":\"semana\"}]").commit();
    Avisos.ponerAlarmas(c); RachaWidget.pintar(c);
    Avisos.mostrar(c, 0, Avisos.RECORDATORIOS, "Hoy toca entrenar", "Rutina A", "semana"); Thread.sleep(1500);
    assertTrue(c.getSystemService(NotificationManager.class).getActiveNotifications().length > 0);
    Avisos.apagarAlarmas(c); Avisos.prefs(c).edit().clear().commit();
  }
}
