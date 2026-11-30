# Ranking y contador de pasos · ELESFIT 90

## Arquitectura actual

El ranking de esta rama utiliza Firebase Auth + Firestore a través de `https://api.elesfit.com.ar`, implementado en `backend/routes.js` y `backend/lib/ranking-service.js`. No se debe activar el backend antiguo D1 de `backend/ranking/` ni copiar `mapa/ranking-background.js` de la rama anterior: aquel flujo usa tokens, códigos de invitación e identidades enviadas por el navegador y no es compatible con la autorización Firebase actual.

La interfaz del mapa ya incluye:
- Consentimiento voluntario, nombre público y revocación.
- Consulta del estado de consentimiento desde el servidor.
- Sincronización del snapshot de progreso cuando existe consentimiento.
- Consulta de leaderboard, sin exponer UID, correo ni datos privados.
- Verificación en servidor del estado de cuenta, consentimiento, inscripción aprobada y ciclo de vida de la edición antes de mostrar una entrada.

El snapshot del cliente calcula las sesiones y días transcurridos para mostrar el avance, pero el backend vuelve a calcular los denominadores del ranking desde la cohorte asignada y la fecha de Argentina; ignora los denominadores enviados por el navegador y no permite adelantar el calendario. Los entrenamientos completados y los días de pasos siguen siendo declaraciones del cliente y aún requieren antifraude. El cliente puede calcular un valor orientativo de fuerza y controles para la interfaz, pero el backend ignora esos dos valores al puntuar: solo acepta `strengthScore` y `completedControls` desde el documento privado de revisión del entrenador. Si faltan o son inválidos, valen cero.

**El ranking que existe hoy es una vista técnica, no una clasificación oficial.** La inscripción aprobada recibe `groupId` desde el servidor (`ene27` o `abr27`); la autorización devuelve esa cohorte, el cliente no puede cambiarla y el leaderboard devuelve únicamente el grupo del usuario autenticado. No deben usarse los puestos para premios hasta completar la revisión del entrenador para el 40% de medidas/fotos y una fase antifraude que derive más métricas de eventos verificables en servidor.

El leaderboard requiere sesión autenticada, filtra por el grupo asignado en servidor y revalida inscripción, consentimiento y estado de la edición. Lecturas y escrituras requieren `RANKING_LIMITER`; la autorización de edición requiere `EDITION_LIMITER`. El Worker y sus bindings todavía no están desplegados.

La rama incluye API administrativa protegida para listar, aprobar y rechazar inscripciones, asignar cohortes, suspender/reactivar cuentas, consultar auditoría y registrar/corregir la revisión del ranking. El panel estático en `mapa/admin/` incluye el formulario de revisión: puntaje de medidas/fotos (0–100), fuerza (0–100), controles completados (0–4) y motivo. El servidor resuelve el usuario a UID, verifica cuenta activa e inscripción aprobada, exige administrador verificado + allowlist y escribe revisión y auditoría en un único commit Firestore con precondición de concurrencia. El acceso administrativo directo por SDK exige además `adminAccess/{uid}.enabled == true`, registro privado que solo puede provisionar un proceso privilegiado. Falta verificar y configurar el primer administrador, el binding `ADMIN_LIMITER`, los permisos IAM y probarlo en staging. No se debe activar el backend antiguo D1 ni fusionar/desplegar hasta completar esos pasos y las pruebas end-to-end.

## Pasos en segundo plano

La PWA no puede mantener sensores activos cuando Android suspende la página. El contenedor Android Capacitor incluye el plugin `StepCounter` y un servicio foreground que usa `Sensor.TYPE_STEP_COUNTER`, persiste el total diario y muestra una notificación visible.

La integración del mapa utiliza el plugin nativo cuando está disponible y conserva el contador por movimiento como alternativa para navegador. El contador nativo solo registra el día actual; los días anteriores se cargan manualmente. El total nativo se particiona por UID autenticado + edición para impedir que dos cuentas compartan los pasos guardados en el mismo teléfono. Al cambiar de fecha, el servicio reinicia el total diario y toma la primera lectura del sensor como nueva referencia. `TYPE_STEP_COUNTER` solo entrega un acumulado desde el arranque y no permite separar con exactitud un delta que atraviesa medianoche: por eso se descarta ese delta ambiguo en lugar de atribuir pasos del día anterior al nuevo día. Es una decisión conservadora que puede subcontar los pasos hechos entre medianoche y la primera lectura posterior; desde esa primera lectura, los incrementos se suman normalmente. Si el dispositivo se reinicia y el sensor vuelve a cero, el servicio establece una nueva referencia.

El mapa refresca el contador cada 15 segundos y solo persiste/sincroniza cuando cambia el total, para evitar escrituras repetidas. El servicio nativo puede continuar contando con la pantalla apagada y la app minimizada; debe probarse en teléfonos Android reales, porque el comportamiento también depende del fabricante y de sus políticas de batería. Al cerrar sesión o cambiar de UID, el desmontaje espera la llamada `StepCounter.stop()` antes de recargar, para no dejar el servicio foreground asociado a la sesión anterior.


El servicio usa `START_STICKY` para recuperarse de una muerte inesperada del proceso, pero solo reanuda si Android lo recrea con `Intent` nulo, conserva un namespace activo y ese namespace seguía marcado como `running`. En logout, el plugin elimina el marcador de reinicio y persiste `running=false` antes de detener el servicio; si el sensor no existe o el estado guardado no permite reanudar, limpia el namespace y no deja un contador reportado como activo. Esto evita que una cuenta anterior reaparezca tras cerrar sesión o que el cliente lea temporalmente un estado activo obsoleto.

El workflow Android instala dependencias desde `native/package.json` con `npm install`, cancela builds anteriores de la misma rama y publica el artefacto `elesfit90-android-staging-debug`. Se retiró el `package-lock.json` malformado; el workflow genera uno temporal durante la compilación. Antes de un release mantenible debe regenerarse y versionarse un lockfile válido para fijar las dependencias transitivas.

Las fotos del control permanecen en IndexedDB local por proyecto Firebase + UID + edición; no hay sincronización automática con el entrenador. El cliente limita JPEG/PNG/WebP a 20 MiB de entrada, 40 megapíxeles y 8 MiB comprimidos; al desmontar libera URLs temporales y cierra IndexedDB. Esto no sustituye la futura API privada autenticada con R2.

El método nativo `getToday()` también exige que el namespace consultado sea el activo en ese momento; no permite leer directamente el contador local de otra cuenta usando un UID arbitrario desde JavaScript. La app solo lo consulta después de iniciar el contador para la sesión autenticada.

El servicio también comprueba el resultado de `SensorManager.registerListener()`: si Android rechaza el registro o falla el inicio del foreground service, limpia la sesión y no informa que el contador está funcionando. Antes de iniciar una nueva lectura elimina la suscripción anterior para evitar registros duplicados al volver a abrir el contador.

La interfaz del mapa espera hasta 2,4 segundos a que `getToday()` confirme `running=true` después de solicitar el inicio. Si el servicio no queda operativo, muestra un error en lugar de anunciar falsamente que el contador está activo. Se añadieron pruebas estáticas de regresión para este contrato y para el aislamiento de lectura/logout del plugin Android.

Los caminos de error del servicio detienen únicamente el `startId` que falló (`stopSelf(startId)`), para que una orden inválida antigua no cierre una solicitud de inicio posterior de otra sesión.

## Verificaciones

- CI backend + cliente + Firestore Rules confirmada en el commit `7a67e21`: **202 pruebas aprobadas, 0 fallos** (127 backend + 65 cliente/HTML + 10 Firestore Rules Emulator). Incluye límites y limpieza de fotos locales, y el registro privado `adminAccess/{uid}` para el acceso administrativo directo.
- Build Android staging debug confirmado en el commit `749c797`: `BUILD SUCCESSFUL`; GitHub Actions subió el artefacto `elesfit90-android-staging-debug` (run [46521993256](https://github.com/elesfit/Reto90/actions/runs/46521993256)). El script verificó que la configuración embebida apunte a `https://elesfit.com.ar/Reto90-staging/mapa/`.
- El APK es de depuración y usa la URL de staging; no está firmado para distribución ni debe usarse con participantes reales.
- Pendiente prueba física Android: permisos, pantalla apagada, app minimizada, cambio de día, cierre de sesión, cambio de cuenta y sensor no compatible.
- Pendiente: configurar Firebase/Cloudflare staging, desplegar el Worker de prueba y completar el recorrido registro/verificación/aprobación/login.

El APK debug no es una versión de distribución firmada. No distribuirlo ni probarlo con participantes reales hasta que el frontend autenticado y el Worker estén desplegados y validados.
