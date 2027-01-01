package com.elesfit.reto90.avisos;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recibe la alarma de un recordatorio, y vuelve a ponerlas cuando el teléfono se reinicia o la app se actualiza. */
public class AvisosReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String que = i.getAction() == null ? "" : i.getAction();
    if (que.startsWith("com.elesfit.reto90.AVISO.")) {
      Avisos.mostrar(c, i.getIntExtra("n", 0), Avisos.RECORDATORIOS, i.getStringExtra("titulo"), i.getStringExtra("texto"), i.getStringExtra("ir"));
    } else if (Intent.ACTION_BOOT_COMPLETED.equals(que) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(que)) {
      Avisos.ponerAlarmas(c);
    }
  }
}
