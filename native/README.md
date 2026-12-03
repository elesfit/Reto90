# App Android nativa ELESFIT 90

La web instalable no puede contar pasos de forma fiable cuando Android congela el navegador. Este módulo prepara un contenedor Android Capacitor con un servicio en primer plano (`TYPE_STEP_COUNTER`) y notificación persistente. Cuenta con la pantalla apagada y con la app minimizada mientras Android mantenga el servicio activo.

## Preparación
1. Instalar Node.js y Android Studio (SDK Android 35).
2. Desde `native/`: `npm ci`.
3. Ejecutar `bash scripts/prepare-android.sh`. El script genera el proyecto Capacitor, incorpora el plugin Java y declara los permisos/servicio en el manifiesto.
4. Para compilar localmente: `cd android && ./gradlew assembleDebug`. También se genera un APK de prueba automáticamente mediante GitHub Actions al actualizar el PR.

La app detecta `Capacitor.Plugins.StepCounter` automáticamente. En Chrome/PWA sin contenedor, el contador queda limitado al primer plano. El servicio nativo solo arranca cuando el usuario toca «Iniciar contador» y concede los permisos; Android muestra una notificación visible. Los fabricantes pueden detenerlo por optimización de batería.
