# App Android nativa ELESFIT 90

La app Android usa Capacitor para abrir el mapa web autenticado y agrega el plugin nativo `StepCounter`. En Chrome/PWA el contador queda limitado al primer plano; en Android nativo usa el sensor físico `TYPE_STEP_COUNTER` dentro de un servicio foreground con notificación persistente.

## Preparación y compilación

1. Instalar Node.js y Android Studio con SDK Android 35.
2. Desde `native/`: ejecutar `npm ci`.
3. Ejecutar `bash scripts/prepare-android.sh`.
4. Compilar con `cd android && ./gradlew assembleDebug`.

El workflow `.github/workflows/android-build.yml` compila el APK de depuración automáticamente en la rama `auth-access-control` y lo publica como artefacto de GitHub Actions.

## Seguridad y aislamiento

- El contador solo se inicia cuando el participante toca «Iniciar contador» y concede los permisos de actividad física y notificaciones.
- Cada llamada nativa recibe el UID autenticado por Firebase y la edición autorizada. El servicio guarda los pasos en preferencias separadas por UID + edición; no comparte el acumulado entre cuentas.
- Al cerrar sesión o cambiar de participante, la integración detiene el servicio antes de recargar la app.
- Al cerrar la hoja del día, el servicio puede seguir contando en segundo plano. Al volver a abrirla, el mapa recupera el total del día.
- El servicio requiere sensor físico compatible; si el dispositivo no lo tiene, el plugin informa el error y no inventa pasos.

La app nativa apunta a `https://elesfit.com.ar/Reto90/mapa/`. No distribuir ni probar con participantes reales hasta que el gate autenticado y el Worker estén desplegados y validados. El APK debug no es una versión de distribución firmada.

## Avisos y cuadro de la racha

- El plugin `Avisos` muestra recordatorios de entreno y racha con la app cerrada. La app calcula la lista con lo cargado en ese celular y Android la muestra con alarmas inexactas. No se manda ningún dato.
- Están apagados hasta que la persona los prende en **Avisos**. Android pide el permiso en ese momento. Al cerrar sesión se borran.
- Para los mensajes de Leandro, un trabajo de Android pregunta cada hora a `GET /v1/reto90/avisos/ultimo?grupo=…` cuál es el código del último mensaje. El pedido no lleva cuenta ni identificador; puede tardar más de una hora si el celular ahorra batería.
- El cuadro de inicio (`RachaWidget`) muestra la última racha guardada por la app. Si pasó el día sin abrirla, lo dice en vez de suponer.
