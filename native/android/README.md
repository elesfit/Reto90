# Integración Android

El proyecto Android se genera con Capacitor desde `native/`. El script `scripts/prepare-android.sh` copia el plugin Java, registra `StepCounterPlugin` en `MainActivity` e inserta permisos y el servicio foreground en el manifiesto. El workflow de esta rama prepara APKs con `ELESFIT_ANDROID_STAGING=1`, que apunta a `/Reto90-staging/mapa/`; el build manual de staging debe usar la misma variable. Sin ella, la configuración mantiene la URL productiva `/Reto90/mapa/`.

Permisos declarados: `ACTIVITY_RECOGNITION`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_HEALTH` y `POST_NOTIFICATIONS`. El servicio usa `TYPE_STEP_COUNTER`; no simula datos si el sensor físico no está disponible.

Las preferencias del contador se particionan por UID y edición. No distribuir el APK hasta probar en dispositivos Android físicos y validar el gate de autenticación contra el Worker desplegado.
