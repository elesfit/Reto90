# E01 · Devolución manual (arrepentimiento)

**Responsable:** W1 (Claude). Revisado sobre PR #53 (`81f8121`), PR #28 de W0 (`28f9f47`) y ESTADO.md el 5/12/2026.
**Actualización 17/12/2026:** el retiro y la bandeja del formulario ya están en la candidata #74 (`0e72264`). Guía operativa completa en `docs/e01-circuito-manual.md`.
**Actualización 5/12/2026:** W2 no había empezado «Retirar de E01», así que W1 lo implementó en la rama `claude/e01-withdraw` (apilada sobre #53 y #54). Ver [Retiro de E01: implementado](#retiro-de-e01-implementado).
**Reglas de Leandro:**
- La devolución se hace **por el mismo medio por el que pagó** la persona.
- **El cupo devuelto sigue ocupado.** El contador no se toca.
- Se retira **solo el acceso a E01**: sin bloquear la cuenta y sin borrar su historial.

Nada de esto ejecuta devoluciones ni llama a Mercado Pago. Todo lo verificado se hizo con cuentas ficticias.

## Qué puede hacer hoy el operador

| Paso | ¿Existe hoy? | Dónde | Verificado |
|---|---|---|---|
| Recibir el pedido | **Parcial.** El formulario del #28 guarda nombre, contacto, fecha de pago y motivo, y da un número `EF-…` con estado `received`. Integrado en la candidata (#70, #74); en staging se prende solo con el opt-in de QA interna. En producción sigue apagado (la página legal lo aclara): el pedido llega por mensaje o mail. | #28 `withdrawal-service.js`; bandeja de solo lectura en el panel (#28) | Las 3 pruebas del #28 pasan en una copia aparte, sin modificarlo |
| Identificar a la persona en la app | **No.** El pedido no trae el usuario de la app. Hay que cruzar nombre, contacto y fecha de pago con la planilla privada del procedimiento del link fundador. | Planilla privada | — |
| Registrar la devolución | **No.** No hay campo, estado ni ruta para anotarla. El pedido del #28 queda en `received` para siempre. | Planilla privada | — |
| Retirar solo el acceso a E01 | **Sí.** Integrado en la candidata (#69 → #72 → #74). Rechazar, aprobar y reservar link siguen sin aplicar a una persona aprobada. | Panel: «Retirar de E01 (devolución aprobada)» | `e01-refund-today.test.js`, pruebas 1, 3 a 6, y el recorrido en navegador |
| Suspender la cuenta | Existe, pero **es global**: la plataforma entera responde 403. **No usarla para una devolución.** | Panel: "Estado de cuenta" | prueba 2 |
| Mantener el cupo ocupado | **Sí, por defecto.** Ninguna acción lo libera. | `commercialCapacity/ELESFIT_90` | prueba 1 |
| Conservar el historial | **Sí.** Ninguna acción admin borra progreso ni ranking. | — | pruebas 2 y 3 |

## Checklist del operador (hoy)

1. **Recibí el pedido.** Anotá en la planilla la fecha, el canal y el número `EF-…` si vino por el formulario.
2. **Identificá a la persona.** Cruzá nombre, contacto y fecha de pago con la planilla de links y pagos para obtener su **usuario de la app**. Si no coincide, pedile el usuario. No pidas datos bancarios ni de tarjeta.
3. **Confirmá que corresponde.** Revisá plazo y condiciones según los términos vigentes; el texto legal es el borrador del PR #24, en revisión. Si hay dudas, decide Leandro.
4. **Devolvé por el mismo medio.** Mismo Mercado Pago o misma cuenta de origen, por el monto pagado. Guardá el comprobante **fuera del repositorio**.
5. **Registrá la devolución en la planilla:** fecha, monto, medio, identificador del comprobante, usuario de la app y número `EF-…`. Estado: `devuelto`.
6. **Retirá el acceso a E01** (cuando la rama esté integrada):
   - En el panel, bloque «Retirar de E01», buscá el **usuario de la app** y comprobá que dice `Inscripción: Aprobada`.
   - Escribí el motivo sin datos personales (por ejemplo, `Devolución por arrepentimiento, reintegro por el mismo medio`). El sistema rechaza motivos con mail o teléfono.
   - Marcá la confirmación y tocá «Retirar de E01». Debe decir `Inscripción: Retirada de E01 · Cuenta: activa`.
   - **No suspendas la cuenta.** Suspender bloquea toda la plataforma.
   - No se puede deshacer desde el panel. Si te equivocaste de persona, avisá a Leandro y a W1.
   - Si producción todavía no tiene la candidata publicada: anotá `acceso E01 pendiente de retiro` en la planilla.
7. **Cupo:** no hagas nada. El lugar sigue contado como vendido. No liberes ni reasignes.
8. **Avisale a la persona** que la devolución fue hecha y por qué medio.

## Caso de prueba para W0 (staging, cuentas ficticias)

**Hoy, para confirmar el faltante:**
1. Inicializá el contador con `scripts/init-staging-manual-capacity.mjs`. Registrá `devolucion.prueba` y aprobala como Fundador desde el panel. El contador debería quedar en `founderSold +1`.
2. Si `WITHDRAWAL_FORM_ENABLED=true` en staging, enviá un pedido ficticio desde `arrepentimiento.html` con el mismo nombre. Debería aparecer en la bandeja con el número `EF-…` y estado `received`.
3. Intentá rechazar a `devolucion.prueba` desde el panel. Resultado esperado: **no hay forma**; la solicitud ya no figura entre las pendientes, y la API responde error sin escribir.
4. No suspendas la cuenta. Confirmá que `devolucion.prueba` sigue viendo E01 (prelaunch) y que el contador no cambió.

**Para aceptar el retiro (rama `claude/e01-withdraw`, cuando W0 la integre):**
1. Con la misma cuenta, en el panel: «Retirar de E01» → buscar `devolucion.prueba` → motivo → confirmar → «Retirar de E01».
2. Resultado esperado:
   - la cuenta sigue iniciando sesión y el módulo `reto90` queda `blocked`;
   - `participants/{uid}.accountStatus` sigue en `active`;
   - el progreso y el historial siguen existiendo;
   - el contador no cambia;
   - la persona desaparece del ranking;
   - queda un evento de auditoría `enrollment.withdrawn`.
3. Repetir la acción sobre la misma persona responde error sin escribir. El panel ya no ofrece el botón.
4. Buscar a una persona pendiente o rechazada muestra su estado y no ofrece retirarla.

Las pruebas automatizadas equivalentes están en `backend/tests/e01-refund-today.test.js` y en el paso 7 de `scripts/test-e01-manual-browser.mjs`.

## Retiro de E01: implementado

**Decidido por Leandro (5/12/2026):** cuando se aprueba una devolución, la persona pierde **solo el acceso a E01**. La cuenta queda activa, se conserva el historial, el cupo no vuelve a venta y **no hay modo solo lectura**: E01 queda `blocked`.

W2 no tenía trabajo abierto sobre esto (sin PR ni rama al 5/12/2026), así que W1 lo implementó según la especificación de #54:

| Pieza | Qué hace |
|---|---|
| `admin-policy.js` | Agrega `withdrawn` a `ENROLLMENT_STATES`. `planEnrollmentWithdrawal(enrollment, reason)` solo acepta `approved → withdrawn`, con el mismo control de motivo que el rechazo (3 a 120 caracteres, sin mail ni teléfono). No existe vuelta atrás: aprobar y rechazar solo aceptan `pending`. |
| `admin-service.js` · `withdrawAdminEnrollment` | Solo admin. Un commit con dos escrituras: la inscripción (precondición `updateTime`) con `{status:"withdrawn", withdrawnAt, withdrawnBy, withdrawalReason}` y `adminAudit/{id}` con `{action:"enrollment.withdrawn", actorUid, targetUid, targetUsername, fromStatus:"approved", toStatus:"withdrawn", groupId, capacityTier, reason}`. No escribe `participants`, `commercialCapacity`, `usernames` ni progreso. Conserva `groupId` y `capacityTier` como historial. Rechaza con 409 `not-approved` si no está aprobada, 409 si el admin intenta retirarse a sí mismo y 403 si no es admin. |
| `admin-service.js` · `findAdminEnrollmentByUsername` | Solo admin y solo lectura. Por usuario devuelve `enrollmentId`, estado de inscripción y cuenta, grupo, precio, `reviewedAt`, `withdrawnAt` y `withdrawalReason`. No devuelve mail ni IDs de revisores. |
| `routes.js` | `GET /admin/enrollments/lookup?username=` (`ADMIN_LIMITER`, `admin-read`) y `POST /admin/enrollments/withdraw` con `{enrollmentId, reason}` (`ADMIN_LIMITER`, `admin-write`). Las dos fallan cerradas sin limitador y están en `ADMIN_ROUTE_CASES`. |
| Panel | Bloque «Retirar de E01 (devolución aprobada)» en «Estado de cuenta»: búsqueda por usuario, motivo obligatorio, casilla de confirmación y estado final. Solo muestra el botón para inscripciones aprobadas. La suspensión queda debajo, con la aclaración de que bloquea toda la cuenta. |

**Sin cambios en:** `platform-policy.js` (ya devolvía `blocked` para cualquier estado que no sea `approved` ni `pending`), Firestore Rules (`enrollmentIsApproved` exige `approved`), EPS, ranking, premios y el contador.

**Probado con cuentas ficticias:**
- `backend/tests/e01-refund-today.test.js` (6 pruebas):
  - el retiro hace un solo commit con la inscripción y la auditoría;
  - la cuenta sigue activa, `getPlatformAccess` da `ok:true` con `reto90: blocked`, y el historial, el contador y el índice de usuario no se escriben;
  - un segundo retiro, y aprobar, rechazar, reservar o liberar después, fallan sin escribir;
  - pendiente, rechazado, motivo inválido, participante, token desconocido y autorretiro fallan sin escribir;
  - la búsqueda funciona en cualquier estado, es solo admin y no escribe.
- `backend/tests/routes.test.js`: las dos rutas nuevas fallan cerradas sin `ADMIN_LIMITER` y con un limitador que rechaza.
- `mapa/tests/admin-client.test.js`: URL y cuerpo, motivo obligatorio sin pedido al servidor y mensaje `not-approved`.
- `scripts/test-e01-manual-browser.mjs`, paso 7: con el panel real y la API real en memoria, búsqueda de usuario inexistente, motivo y confirmación obligatorios, retiro, auditoría visible y segundo retiro rechazado. El participante sigue con sesión, ve «Acceso no habilitado» en E01, y los otros participantes no se ven afectados.

**No verificado:** staging real, Firebase real, Firestore Rules en el emulador con un documento `withdrawn` (se dedujo del código de las reglas) y la pantalla de la app para una persona retirada más allá del texto de la tarjeta.

## Qué tiene que validar W3: exclusión de ranking, EPS y premios

El retiro solo cambia `enrollments/ELESFIT_90_{uid}.status` a `withdrawn`. W1 no tocó EPS ni premios. W3 tiene que comprobar, con una cuenta ficticia retirada **después** de haber acumulado progreso, cada punto con una prueba verde en su CI:

1. **Ranking actual.** `backend/lib/ranking-service.js` (alrededor de la línea 163) filtra con `enrollment.status === "approved" && enrollment.groupId === access.groupId`.
   - Prueba: participante aprobado con progreso, aparece; se retira, desaparece del ranking de su cohorte, y el resto del orden se recalcula sin hueco.
2. **EPS: cola de revisión admin.** `authorizeEpsAdminTarget` usa `challengeAccess`, que da `blocked` para `withdrawn`, así que la cola responde 404.
   - Prueba con `withdrawn`: `readAdminEpsQueue` no devuelve evidencias de esa persona.
3. **EPS: proyección privada (`enrollmentApproved`).** `eps-integration.mjs` (`participantProjection`, `cohortProjection`) y `eps-review-commands.mjs` excluyen `enrollmentApproved !== true`. Hoy **nadie escribe** ese campo en esta rama: lo arma el roster autorizado de W2/W3.
   - Condición: `enrollmentApproved` se calcula como `enrollment.status === "approved"` **en cada lectura del roster**. Nunca se copia como «alguna vez aprobada» ni queda guardado sin refrescar.
   - Prueba: roster con un `withdrawn`, `enrollmentApproved:false`, no entra en `cohortProjection` y `participantProjection` falla.
4. **Premios y reconocimientos.** `prepareAwardRecipientPlan` (#39) y la entrega (#38) no están en esta rama.
   - Condición: la elegibilidad se lee de la inscripción al momento de preparar el plan **y** al momento de entregar. Una persona retirada entre los dos pasos queda fuera.
   - Prueba: un `withdrawn` no figura en el plan, aunque tenga puntaje o mención calculados antes del retiro, y una entrega preparada antes del retiro no se ejecuta para esa persona.
5. **Lo que no hay que hacer:** no borrar ni modificar el progreso de la persona retirada (el historial se conserva) y no reactivar nada desde EPS.

Criterio de cierre: los cinco puntos con pruebas `withdrawn` en verde en la CI de W3, antes del 1/2/2027.

## Faltante para registrar la devolución (W1, coordinado con W0)

- El pedido del #28 tiene un solo estado (`received`) y no guarda el usuario de la app.
- Propuesta para cuando W0 integre el #28: estados `received → refunded | declined`, con `refundRecordedAt`, `refundMethod:"same-source"`, `refundReference` (identificador del comprobante, sin datos bancarios) y `username`, con auditoría.
- Hasta entonces, la planilla privada es el registro.
- Para W0: el #28 está armado sobre una candidata vieja (por ejemplo, quita `authorizeEpsAdminTarget`). Va a tener conflictos con #51 y #53 en `admin-service.js`, `routes.js`, `admin-client.js` y `admin.js`.
