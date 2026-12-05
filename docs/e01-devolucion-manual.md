# E01 · Devolución manual (arrepentimiento)

**Responsable:** W1 (Claude). Revisado sobre PR #53 (`81f8121`), PR #28 de W0 (`28f9f47`) y ESTADO.md el 5/12/2026.
**Reglas de Leandro:**
- La devolución se hace **por el mismo medio por el que pagó** la persona.
- **El cupo devuelto sigue ocupado.** El contador no se toca.
- Se retira **solo el acceso a E01**: sin bloquear la cuenta y sin borrar su historial.

Nada de esto ejecuta devoluciones ni llama a Mercado Pago. Todo lo verificado se hizo con cuentas ficticias.

## Qué puede hacer hoy el operador

| Paso | ¿Existe hoy? | Dónde | Verificado |
|---|---|---|---|
| Recibir el pedido | **Parcial.** El formulario del #28 guarda nombre, contacto, fecha de pago y motivo, y da un número `EF-…` con estado `received`. Está solo en staging, apagado por defecto y sin integrar. En producción no existe: el pedido llega por mensaje o mail. | #28 `withdrawal-service.js`; bandeja de solo lectura en el panel (#28) | Las 3 pruebas del #28 pasan en una copia aparte, sin modificarlo |
| Identificar a la persona en la app | **No.** El pedido no trae el usuario de la app. Hay que cruzar nombre, contacto y fecha de pago con la planilla privada del procedimiento del link fundador. | Planilla privada | — |
| Registrar la devolución | **No.** No hay campo, estado ni ruta para anotarla. El pedido del #28 queda en `received` para siempre. | Planilla privada | — |
| Retirar solo el acceso a E01 | **No existe.** Rechazar solo sirve para inscripciones pendientes. Aprobar y reservar link tampoco aplican. | — | `e01-refund-today.test.js`, prueba 1 |
| Suspender la cuenta | Existe, pero **es global**: la plataforma entera responde 403. **No usarla para una devolución.** | Panel: "Estado de cuenta" | prueba 2 |
| Mantener el cupo ocupado | **Sí, por defecto.** Ninguna acción lo libera. | `commercialCapacity/ELESFIT_90` | prueba 1 |
| Conservar el historial | **Sí.** Ninguna acción admin borra progreso ni ranking. | — | pruebas 2 y 3 |

## Checklist del operador (hoy)

1. **Recibí el pedido.** Anotá en la planilla la fecha, el canal y el número `EF-…` si vino por el formulario.
2. **Identificá a la persona.** Cruzá nombre, contacto y fecha de pago con la planilla de links y pagos para obtener su **usuario de la app**. Si no coincide, pedile el usuario. No pidas datos bancarios ni de tarjeta.
3. **Confirmá que corresponde.** Revisá plazo y condiciones según los términos vigentes; el texto legal es el borrador del PR #24, en revisión. Si hay dudas, decide Leandro.
4. **Devolvé por el mismo medio.** Mismo Mercado Pago o misma cuenta de origen, por el monto pagado. Guardá el comprobante **fuera del repositorio**.
5. **Registrá la devolución en la planilla:** fecha, monto, medio, identificador del comprobante, usuario de la app y número `EF-…`. Estado: `devuelto`.
6. **Acceso a E01:** hoy **no hay forma** de retirarlo solo para E01.
   - **No suspendas la cuenta.**
   - Marcá en la planilla `acceso E01 pendiente de retiro` y avisá a W2 con el usuario. El faltante está descrito abajo.
   - Antes del 1/2 la persona solo ve la pantalla de preparación (prelaunch). El retiro tiene que existir antes del inicio.
7. **Cupo:** no hagas nada. El lugar sigue contado como vendido. No liberes ni reasignes.
8. **Avisale a la persona** que la devolución fue hecha y por qué medio.

## Caso de prueba para W0 (staging, cuentas ficticias)

**Hoy, para confirmar el faltante:**
1. Inicializá el contador con `scripts/init-staging-manual-capacity.mjs`. Registrá `devolucion.prueba` y aprobala como Fundador desde el panel. El contador debería quedar en `founderSold +1`.
2. Si `WITHDRAWAL_FORM_ENABLED=true` en staging, enviá un pedido ficticio desde `arrepentimiento.html` con el mismo nombre. Debería aparecer en la bandeja con el número `EF-…` y estado `received`.
3. Intentá rechazar a `devolucion.prueba` desde el panel. Resultado esperado: **no hay forma**; la solicitud ya no figura entre las pendientes, y la API responde error sin escribir.
4. No suspendas la cuenta. Confirmá que `devolucion.prueba` sigue viendo E01 (prelaunch) y que el contador no cambió.

**Para aceptar el cambio de W2, cuando exista:**
1. Con la misma cuenta, ejecutá la acción "Retirar de E01" con un motivo.
2. Resultado esperado:
   - la cuenta sigue iniciando sesión y el módulo `reto90` queda `blocked`;
   - `participants/{uid}.accountStatus` sigue en `active`;
   - el progreso y el historial siguen existiendo;
   - el contador no cambia;
   - la persona desaparece del ranking;
   - queda un evento de auditoría `enrollment.withdrawn`.
3. Repetir la acción sobre la misma persona responde error sin escribir.

Las pruebas automatizadas equivalentes están en `backend/tests/e01-refund-today.test.js`. La prueba 3 simula el estado objetivo escribiendo el documento a mano; no es una función existente.

## Faltante exacto para W2: retirar solo el acceso a E01

Lo que **ya** funciona si la inscripción pasa a un estado que no sea `approved` ni `pending`:
- `challengeAccess` (`backend/lib/platform-policy.js`) devuelve `blocked` para E01 y la cuenta sigue activa (prueba 3);
- Firestore Rules: `enrollmentIsApproved` exige `approved`, así que las lecturas y escrituras de E01 desde el cliente quedan cerradas sin cambiar reglas;
- el ranking (`ranking-service.js`, filtro por `enrollment.status === "approved"`) deja de mostrar a la persona;
- nada borra historial ni toca el contador.

Lo que **falta** (propuesta de interfaz; la implementa W2):
1. `admin-policy.js`: agregar el estado `withdrawn` a `ENROLLMENT_STATES` y `planEnrollmentWithdrawal(enrollment, reason)`, solo de `approved` a `withdrawn`, con motivo validado como en `requireReason`. Hoy cualquier estado desconocido hace fallar todas las acciones (prueba 3), así que no se puede escribir a mano.
2. `admin-service.js`: `withdrawAdminEnrollment(env, idToken, enrollmentId, reason)`, solo admin. Un commit con:
   - actualización de `enrollments/ELESFIT_90_{uid}` con precondición `updateTime`, con los campos `{status:"withdrawn", withdrawnAt, withdrawnBy, withdrawalReason}`;
   - creación de `adminAudit/{id}` con `{action:"enrollment.withdrawn", targetUid, targetUsername, fromStatus:"approved", toStatus:"withdrawn", capacityTier, reason}`.

   **No** escribe en `participants/{uid}`, ni en `commercialCapacity`, ni en el progreso.
3. `routes.js`: `POST /admin/enrollments/withdraw` con `{enrollmentId, reason}`, `ADMIN_LIMITER` y token bearer de admin. Agregarla a `ADMIN_ROUTE_CASES`.
4. Panel: la lista actual muestra solo pendientes. Hace falta buscar por usuario una inscripción aprobada y un botón "Retirar de E01" con motivo obligatorio y confirmación.
5. **Decidido por Leandro (5/12/2026):** cuando se aprueba una devolución, la persona pierde **solo el acceso a E01**:
   - la cuenta queda activa;
   - se conserva el historial;
   - el cupo no vuelve a venta;
   - **no hay modo solo lectura por ahora**: E01 queda `blocked`, que es lo que ya devuelve `challengeAccess` para `withdrawn`.

## Tareas listas para implementar

### W2: retiro de E01
Implementar los puntos 1 a 4 de arriba. Criterio de cierre: el caso de aceptación de W0 de este documento pasa en staging, más pruebas que cubran lo siguiente:
- **Retiro:** `approved → withdrawn` en un solo commit con auditoría `enrollment.withdrawn`.
- **Cuenta:** `participants/{uid}.accountStatus` sigue en `active`, y `getPlatformAccess` responde `ok:true` con `reto90.state === "blocked"`.
- **Sin borrados:** no se borra ni se modifica ningún documento de progreso.
- **Cupo:** `commercialCapacity/ELESFIT_90` no cambia.
- **Repetición y estados:** retirar dos veces falla sin escribir; retirar a una persona `pending` o `rejected` falla.
- **Permisos:** un participante no puede llamar a la ruta (403), y sin `ADMIN_LIMITER` la ruta falla cerrada.
- **Sin solo lectura:** no agregar `read-only` para `withdrawn`.

Antes del 1/2/2027.

### W3: exclusión de EPS, ranking y premios
Comprobar con una cuenta ficticia retirada:
1. **Ranking:** no aparece en el ranking de su cohorte. Hoy `ranking-service.js` filtra por `enrollment.status === "approved"`; falta la prueba con `withdrawn`.
2. **EPS:** no entra en la cola admin (`authorizeEpsAdminTarget` vía `challengeAccess`), y su proyección privada queda con `enrollmentApproved:false`. El retiro de W2 tiene que actualizar esa copia, o W3 la regenera.
3. **Premios y reconocimientos:** no aparece en el plan de destinatarios (`prepareAwardRecipientPlan`, #39) ni en las entregas (#38). Si ya tenía una mención o un premio calculado antes del retiro, queda excluido.

Criterio de cierre: una prueba por cada punto con `withdrawn`, verde en la CI de W3.

## Faltante para registrar la devolución (W1, coordinado con W0)

- El pedido del #28 tiene un solo estado (`received`) y no guarda el usuario de la app.
- Propuesta para cuando W0 integre el #28: estados `received → refunded | declined`, con `refundRecordedAt`, `refundMethod:"same-source"`, `refundReference` (identificador del comprobante, sin datos bancarios) y `username`, con auditoría.
- Hasta entonces, la planilla privada es el registro.
- Para W0: el #28 está armado sobre una candidata vieja (por ejemplo, quita `authorizeEpsAdminTarget`). Va a tener conflictos con #51 y #53 en `admin-service.js`, `routes.js`, `admin-client.js` y `admin.js`.
