# Ranking y contador de pasos · ELESFIT 90

## Arquitectura actual

El ranking nuevo de esta rama utiliza Firebase Auth + Firestore a través de `https://api.elesfit.com.ar`, implementado en `backend/routes.js` y `backend/lib/ranking-service.js`. No se debe activar el backend antiguo D1 de `backend/ranking/` ni copiar `mapa/ranking-background.js` de la rama anterior: aquel flujo usa tokens, códigos de invitación e identidades enviadas por el navegador y no es compatible con la autorización Firebase actual.

El cliente autenticado ya tiene métodos para consentimiento, sincronización de progreso y consulta de leaderboard. La pantalla de ranking y el envío de progreso todavía deben integrarse. El componente de fuerza requiere cerrar una fórmula que no se invente ni se cambie sin aprobación; los contadores de entrenamiento y pasos también deberán migrarse a eventos verificables en servidor antes de considerar el ranking antifraude.

## Pasos en segundo plano

La PWA no puede mantener sensores activos cuando Android suspende la página. El contenedor Android Capacitor incluye el plugin `StepCounter` y un servicio foreground que usa `Sensor.TYPE_STEP_COUNTER`, persiste el total diario y muestra una notificación visible.

La integración del mapa utiliza el plugin nativo cuando está disponible y conserva el contador por movimiento como alternativa para navegador. El contador nativo solo registra el día actual; los días anteriores se cargan manualmente. El total nativo se particiona por UID autenticado + edición para impedir que dos cuentas compartan los pasos guardados en el mismo teléfono.

## Pendiente

- Compilar el APK en CI y revisar el artefacto.
- Probar en teléfono Android real: permisos, pantalla apagada, app minimizada, reinicio del proceso, cambio de día, logout y cambio de cuenta.
- Conectar ranking y progreso al backend Firebase nuevo, sin reutilizar el servicio D1 antiguo.
- Desplegar y configurar el Worker, límites compartidos y secretos mediante el panel de Cloudflare antes de pruebas end-to-end.
