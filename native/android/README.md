# Integración Android

Después de ejecutar `npx cap add android`, copiar el contenido de `native/plugin/android/` a `android/app/src/main/java/` conservando las carpetas. Reemplazar `MainActivity.java` por el incluido.

Agregar al `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_HEALTH" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<application ...>
  <service android:name="com.elesfit.reto90.steps.StepCounterService" android:exported="false" android:foregroundServiceType="health" />
</application>
```

Configurar compileSdk/targetSdk 35. El servicio requiere sensor físico `TYPE_STEP_COUNTER`; si el teléfono no lo incluye, el plugin devuelve un error en lugar de simular pasos.

Antes de distribuir: sincronizar Gradle, compilar un APK/AAB firmado y probar en teléfonos físicos. Este entorno no incluye JDK/Android SDK, por eso no se pudo ejecutar una compilación real aquí.
