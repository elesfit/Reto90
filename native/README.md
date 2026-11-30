# App Android nativa ELESFIT 90

La web instalable no puede contar pasos de forma fiable cuando Android congela el navegador. Este módulo prepara un contenedor Android Capacitor con un servicio en primer plano (`TYPE_STEP_COUNTER`) y notificación persistente. Cuenta con la pantalla apagada y con la app minimizada mientras Android mantenga el servicio activo.

## Preparación
1. Instalar Node.js y Android Studio (SDK Android 35).
2. Desde `native/`: `npm install` y `npx cap add android`.
3. Copiar los archivos de `plugin/android/` al árbol de código Java indicado en `android/README.md` y aplicar el manifiesto.
4. Compilar e instalar desde Android Studio; luego distribuir por un canal privado o Google Play.

La app detecta `Capacitor.Plugins.StepCounter` automáticamente. En Chrome/PWA sin contenedor, el contador queda limitado al primer plano. El servicio nativo solo arranca cuando el usuario toca «Iniciar contador» y concede los permisos; Android muestra una notificación visible. Los fabricantes pueden detenerlo por optimización de batería.
