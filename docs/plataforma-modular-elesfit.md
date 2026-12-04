# ELESFIT — evolución modular (1 de diciembre de 2026)

Esta fase continúa el PR #8 en borrador. La prioridad de lanzamiento sigue siendo Reto ELESFIT 90. No se crea otra aplicación Firebase, base de datos o Worker productivo; D1 no se activa.

## Arquitectura

- Bienvenida ELESFIT y Firebase Auth único: registro, recuperación y login existente. El registro sigue creando una solicitud pendiente del reto; el usuario verificado puede acceder a su cuenta aun sin aprobación del reto.
- GET `/v1/platform/access`: requiere identidad Firebase verificada, perfil activo y `EDITION_LIMITER`. Solo devuelve fecha de servidor y permisos por módulo. `reto90` tiene estados `pending`, `blocked`, `prelaunch`, `read-write`, `read-only`. `coaching` siempre devuelve `development` y `allowed: false`; no hay rutas ni acceso de asesorías implementados. La inscripción del reto no otorgará permisos de asesorías.
- El dashboard presenta ambas tarjetas y permite abrir el mapa solo tras consultar nuevamente el Worker; la tarjeta futura está gris y deshabilitada. El mapa todavía es el mismo módulo `legacy-app.js`, no una copia nueva. Se revalida cada minuto y al recuperar foco; al volver al panel se limpia el servicio nativo y se recarga para no duplicar listeners del mapa.
- `prelaunch.js` comparte los nombres del almacenamiento local por proyecto Firebase + UID + edición y las claves de control inicial. El usuario puede guardar perfil, peso, cintura, cadera y tres fotos iniciales; las fotos quedan en IndexedDB, no se sincronizan ni se envían al entrenador. La configuración nativa de sensor solicita permisos sin arrancar el contador. No se crean registros semanales, entrenamientos ni pasos desde esta pantalla.
- La cuenta regresiva usa `serverNow` y tiempo monotónico del navegador. Llegar a cero solicita al servidor una nueva autorización; el reloj local no concede acceso. Se eliminó el selector de fecha `hoy` del mapa, y el snapshot de ranking usa días completos como el servidor.

## Calendario y administración

Primer grupo `ene27`: 2027-02-01 00:00 Argentina, equivalente a 2027-02-01T03:00:00Z; final de ventana: 2027-05-02T03:00:00Z (exclusivo). `abr27`: 10 de mayo a las 00:00 Argentina; fin 8 de agosto a las 00:00. El documento existente `editions/ELESFIT_90` debe cubrir ambas cohortes (`startAt`: febrero 1 03:00 UTC, `endAt`: agosto 8 03:00 UTC, ambos timestamps); verificar antes de desplegar. Los IDs históricos se conservan. Estado `upcoming` o `active` habilita automáticamente en fecha; `paused` bloquea; `finished` habilita historial solo tras el inicio de la cohorte. El Worker usa la intersección de la ventana configurada y los 90 días de su cohorte. No se modifica el calendario comercial de una cohorte para otorgar actividad retroactiva.

El panel admin incorpora estado de edición mediante `/admin/edition/status`, con autorización administrativa existente, `ADMIN_LIMITER`, motivo y commit atómico de estado + auditoría. Aprobación, asignación de cohorte, rechazo, suspensión y reactivación existentes sirven para gestionar excepciones de cuenta. No hay excepción que permita contabilizar antes de la fecha. Las reglas Firestore restringen progreso por cohorte y tiempo del servidor y editan estado de edición únicamente vía Worker privilegiado. El catálogo sigue accesible según allowlist.

## Builds

Se conserva `com.elesfit.reto90` para no romper la identidad Android; el nombre visible pasa a ELESFIT. La CI genera APK debug y AAB release sin firmar, ambos contra staging, no distribuibles a usuarios finales. Antes de Google Play se debe validar en teléfonos, definir firma de lanzamiento en un entorno seguro, generar AAB productivo con versión, políticas y revisión pertinentes. No subir claves de firma ni secretos.

## Validación

Pruebas unitarias nuevas de límites de fecha, cohorte, permisos, cuenta suspendida, countdown, almacenamiento inicial y control de edición. El script `scripts/test-platform-browser.mjs` prueba la navegación con Firebase/API sintéticos (requiere Playwright + Chromium); se añadió a CI. En el entorno local no se pudo iniciar Chromium por falta de ejecutable. No hay pruebas reales de servicios ni activación de producción.

Pendientes prioritarios: CI de esta fase, staging real, flujos de extremo a extremo, almacenamiento remoto privado de fotos y medidas (no prometer sincronización hasta tenerlo), validación antifraude, prueba física Android y firma AAB final. El módulo de asesorías queda deliberadamente sin funcionalidad.
