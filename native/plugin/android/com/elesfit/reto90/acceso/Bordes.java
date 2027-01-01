package com.elesfit.reto90.acceso;

import android.app.Activity;
import android.view.View;
import android.view.ViewGroup.MarginLayoutParams;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

/** Android 15 dibuja la app debajo de la hora, los botones y el teclado: acá se le deja el lugar justo. */
public final class Bordes {
  private Bordes() {}

  public static void aplicar(Activity actividad, View web) {
    WindowCompat.getInsetsController(actividad.getWindow(), web).setAppearanceLightStatusBars(false);
    WindowCompat.getInsetsController(actividad.getWindow(), web).setAppearanceLightNavigationBars(false);
    ViewCompat.setOnApplyWindowInsetsListener(web, (vista, insets) -> {
      Insets borde = insets.getInsets(WindowInsetsCompat.Type.systemBars()
          | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
      MarginLayoutParams margen = (MarginLayoutParams) vista.getLayoutParams();
      if (margen.leftMargin != borde.left || margen.topMargin != borde.top
          || margen.rightMargin != borde.right || margen.bottomMargin != borde.bottom) {
        margen.setMargins(borde.left, borde.top, borde.right, borde.bottom);
        vista.setLayoutParams(margen);
      }
      return WindowInsetsCompat.CONSUMED;
    });
    ViewCompat.requestApplyInsets(web);
  }
}
