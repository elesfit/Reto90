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

La rama incluye API administrativa protegida para listar, aprobar y rechazar inscripciones, asignar cohortes, suspender/reactivar cuentas, consultar auditoría y registrar/corregir la revisión del ranking. El panel estático en `mapa/admin/` incluye el formulario de revisión: puntaje de medidas/fotos (0–100), fuerza (0–100), controles completados (0–4) y motivo. El servidor resuelve el usuario a UID, verifica cuenta activa e inscripción aprobada, exige administrador verificado + allowlist y escribe revisión y auditoría en un único commit Firestore con precondición de concurrencia. Falta verificar y configurar el primer administrador, el binding `ADMIN_LIMITER`, los permisos IAM y probarlo en staging. No se debe activar el backend antiguo D1 ni fusionar/desplegar hasta completar esos pasos y las pruebas end-to-end.

## Pasos en segundo plano

La PWA no puede mantener sensores activos cuando Android suspende la página. El contenedor Android Capacitor incluye el plugin `StepCounter` y un servicio foreground que usa `Sensor.TYPE_STEP_COUNTER`, persiste el total diario y muestra una notificación visible.

La integración del mapa utiliza el plugin nativo cuando está disponible y conserva el contador por movimiento como alternativa para navegador. El contador nativo solo registra el día actual; los días anteriores se cargan manualmente. El total nativo se particiona por UID autenticado + edición para impedir que dos cuentas compartan los pasos guardados en el mismo teléfono. Al cambiar de fecha, el servicio reinicia el total diario y toma la primera lectura del sensor como nueva referencia. `TYPE_STEP_COUNTER` solo entrega un acumulado desde el arranque y no permite separar con exactitud un delta que atraviesa medianoche: por eso se descarta ese delta ambiguo en lugar de atribuir pasos del día anterior al nuevo día. Es una decisión conservadora que puede subcontar los pasos hechos entre medianoche y la primera lectura posterior; desde esa primera lectura, los incrementos se suman normalmente. Si el dispositivo se reinicia y el sensor vuelve a cero, el servicio establece una nueva referencia.

El mapa refresca el contador cada 15 segundos y solo persiste/sincroniza cuando cambia el total, para evitar escrituras repetidas. El servicio nativo puede continuar contando con la pantalla apagada y la app minimizada; debe probarse en teléfonos Android reales, porque el comportamiento también depende del fabricante y de sus políticas de batería. Al cerrar sesión o cambiar de UID, el desmontaje espera la llamada `StepCounter.stop()` antes de recargar, para no dejar el servicio foreground asociado a la sesión anterior.


El servicio usa `START_STICKY` para recuperarse de una muerte inesperada del proceso, pero solo reanuda si Android lo recrea con `Intent` nulo, conserva un namespace activo y ese namespace seguía marcado como `running`. En logout, el plugin elimina el marcador de reinicio y persiste `running=false` antes de detener el servicio; si el sensor no existe o el estado guardado no permite reanudar, limpia el namespace y no deja un contador reportado como activo. Esto evita que una cuenta anterior reaparezca tras cerrar sesión o que el cliente lea temporalmente un estado activo obsoleto.

El workflow Android ahora instala dependencias con `npm ci`, cancela builds anteriores de la misma rama y publica el artefacto con nombre `elesfit90-android-staging-debug`. Los cambios recientes del ciclo de vida y este workflow requieren una nueva compilación CI antes de distribuir cualquier APK.

El método nativo `getToday()` también exige que el namespace consultado sea el activo en ese momento; no permite leer directamente el contador local de otra cuenta usando un UID arbitrario desde JavaScript. La app solo lo consulta después de iniciar el contador para la sesión autenticada.

El servicio también comprueba el resultado de `SensorManager.registerListener()`: si Android rechaza el registro o falla el inicio del foreground service, limpia la sesión y no informa que el contador está funcionando. Antes de iniciar una nueva lectura elimina la suscripción anterior para evitar registros duplicados al volver a abrir el contador.

La interfaz del mapa espera hasta 2,4 segundos a que `getToday()` confirme `running=true` después de solicitar el inicio. Si el servicio no queda operativo, muestra un error en lugar de anunciar falsamente que el contador está activo. Se añadieron pruebas estáticas de regresión para este contrato y para el aislamiento de lectura/logout del plugin Android.

Los caminos de error del servicio detienen únicamente el `startId` que falló (`stopSelf(startId)`), para que una orden inválida antigua no cierre una solicitud de inicio posterior de otra sesión.

## Verificaciones

- Última CI confirmada: commit `34137d7`, 190 pruebas aprobadas, 0 fallos (122 backend + 60 cliente/HTML + 8 Firestore Rules Emulator). Desde entonces se modificaron backend, reglas y cliente: hay diez pruebas de regresión nuevas pendientes de CI (4 cliente: arranque, aislamiento Android, corte diario/órdenes inválidas y texto de fotos; 5 backend: calendario por cohorte/fecha, denominadores no manipulables, paginación del ranking y límite de lectura; 1 Firestore Rules: claim admin exige email verificado y perfil activo). El total esperado de 200 pruebas aún no está aprobado. - El leaderboard pagina todas las lecturas hasta 1.000 documentos, revalida consentimiento/cuenta/inscripción y limita la concurrencia a 25 participantes por lote; si supera el máximo, responde 503 en lugar de mostrar una clasificación parcial. La revisión administrativa recalcula con la misma ventana autoritativa del servidor y no reutiliza denominadores antiguos.
- Compilación Android debug del commit `e5179c1`: `BUILD SUCCESSFUL` y artefacto publicado en GitHub Actions. Los cambios posteriores de staging, ciclo de vida del servicio y confirmación de arranque requieren una nueva compilación antes de distribuir un APK.
- El workflow Android prepara ahora un artefacto `elesfit90-android-staging-debug` usando `npm ci` y validando que la URL embebida apunte a staging.
- Pendiente prueba física: permisos, pantalla apagada, app minimizada, cambio de día, cierre de sesión, cambio de cuenta y sensor no compatible.
- Pendiente: configurar Cloudflare, desplegar Worker en un entorno de prueba y completar el recorrido registro/verificación/aprobación/login.

El APK debug no es una versión de distribución firmada. No distribuirlo ni probarlo con participantes reales hasta que el frontend autenticado y el Worker estén desplegados y validados.
