# W1 · E02: transiciones de lugar y registro de devoluciones (inactivo)

**Responsable:** Claude, W1 desde el 5/12/2026.
**Base:** PR #49 (`7914a0e`, Codex W1).
**Estado:** todo es lógica pura. No hay rutas, escrituras, cobros ni devoluciones reales. Las pruebas usan datos ficticios.

## Qué agrega esta rama

**`backend/lib/commercial-e02.js`**
- `transitionE02Seat({counter, seat, uid, event})`: decide qué le pasa a un lugar E02 después de una observación confiable del proveedor. Devuelve `null` cuando no hay cambio (una repetición es idempotente).

  | Lugar | Evento | Resultado |
  |---|---|---|
  | `held` | `provider-approved`, monto igual | `paid` con `paymentId`. El contador no cambia: la reserva ya ocupaba el lugar |
  | `held` | `provider-approved`, monto distinto | `review` (`amount-mismatch`). El lugar sigue ocupado |
  | `paid` | mismo `paymentId` | `null` |
  | `paid`, `awaiting-free-confirmation` o `confirmed-free` | `provider-approved` con otro pago | El lugar no cambia. Se devuelve `duplicateCharge`, una obligación por el monto completo |
  | `held` | `provider-canceled-unpaid` | `released`. Libera 1 del contador de su categoría |
  | `released` | `provider-approved` | `review` (`paid-after-release`). No retoma el cupo solo |
  | cualquier otro | `provider-canceled-unpaid` | `null` |

- `obligationIdFor(uid, paymentId)`: devuelve `ELESFIT_90_2027_E02__{uid}__{paymentId}`. Es un ID de documento válido para Firestore y no depende del orden. Reemplaza al `JSON.stringify([...])` de #49, que no era seguro como ID de documento. Si el `paymentId` no cumple `^[A-Za-z0-9_-]{1,64}$`, no se planifica.
- **Corrección en `planE02Difference`:** un pago a precio de participante hecho **después** de la publicación oficial (por una cotización vieja o una carrera con el checkout) también genera la diferencia a devolver. #49 la descartaba, y la persona perdía lo que pagó de más.

**`backend/lib/e02-refund-ledger.js`**: registro de obligaciones de devolución.

```
review-required --approveObligation(actor)--> approved
approved --beginRefundAttempt(attemptId, actor, amount)--> executing   (toma el lock)
executing --recordRefundOutcome(verified, refundId, amount)--> approved | settled
executing --recordRefundOutcome(failed)--> approved                    (libera el lock)
executing --recordRefundOutcome(unknown)--> uncertain                  (mantiene el lock)
uncertain --recordRefundOutcome(verified | failed)--> ...              (solo después de consultar al proveedor)
```

Reglas del registro:
- No se puede devolver más de lo que queda pendiente.
- Un mismo `refundId` no se registra dos veces.
- No hay un segundo intento mientras haya otro en `executing` o `uncertain`.
- El historial queda en `history`.
- `alreadyRefundedMinor` para `planE02Difference` se obtiene como la suma de `refunds[].amountMinor`.

## Interfaz exacta que necesita W2 (persistencia; no implementada acá)

**Contador por edición:** `commercialCapacity/ELESFIT_90_2027_E02`, con los campos `{editionId:"ELESFIT_90_2027_E02", founder:int, general:int}`.
- La forma es la de #49: un único número por categoría, que suma reservas y ventas.
- Es distinto del contador E01 `commercialCapacity/ELESFIT_90` (`founderHeld/founderSold/normalHeld/normalSold`). No se mezclan.

**Lugar por UID:** `editions/ELESFIT_90_2027_E02/participants/{uid}/commercial/seat`, con los campos:
`{uid, editionId, cohortId:"jun27", tier:"founder"|"general", offer, amountMinor, status, paymentId?, reviewReason?}`.

**Transacciones** (todas con precondición `updateTime`, dentro de un solo commit):
- **Reservar:** leer el contador y el lugar, llamar a `reserveE02` y escribir el contador, el lugar (create) y la orden.
- **Conciliar:** leer el contador, el lugar y la orden, llamar a `transitionE02Seat` y escribir lo que devuelva. Si trae `duplicateCharge`, crear también `commercialRefunds/{obligationId}` con `openObligation(duplicateCharge, {now})`.
- **Diferencias de mérito** (después de la publicación oficial de W3):
  1. Leer el pago aprobado, la concesión oficial, la inscripción E01 y `commercialRefunds/{obligationId}`, si existe.
  2. Calcular `planE02Difference` con `alreadyRefundedMinor` igual a la suma de lo ya devuelto.
  3. Crear la obligación solo si no existe: precondición de creación.
- **Pasos del registro:** leer el documento, aplicar la función pura y escribirlo con la precondición `updateTime`. Así, de dos intentos simultáneos solo uno se guarda.
- **Confirmación gratuita (CHAMPION)** y **autorización de acceso**: quedan en W2, como dice #49. Este módulo no las toca.

**Ruta y permisos:** a definir por W0/W2. La interfaz sugerida es solo admin, con auditoría en `adminAudit`. No hay ruta en esta rama.

## Interfaz exacta que necesita W3 (concesión oficial; no implementada acá)

W1 consume este registro, cargado por el servidor y nunca enviado por el navegador:

```
{ uid, editionId:"ELESFIT_90", cohortId:"ene27", status:"official",
  revision:"<string no vacío>", releasedAt:<ms epoch, >= 24/5/2027 00:00 AR>,
  recognitions:["FINISHER","TOP_5"|"ELITE"|"CHAMPION", ...] }
```

- Los identificadores coinciden con `prepareAwardRecipientPlan` de W3 (#39).
- El plan privado #39 **no** alcanza por sí solo: tiene que existir la concesión persistida con `status:"official"` y `releasedAt`.

## Decisiones pendientes de Leandro

**Decidido por Leandro (5/12/2026):** los precios personales (participante E01 y todos los de reconocimiento) salen del cupo general de 70, nunca del fundador de 30. Lo cubre la prueba `personal prices consume the general allocation of 70, never founder`.

1. **E01 `abr27`:** `prior()` solo reconoce `ene27`. Si existieran participantes E01 en `abr27`, no recibirían precio personal. Hoy W2 considera `abr27` un grupo legado sin uso.
2. **Medio y plazo de las devoluciones.** Un humano las ejecuta fuera del sistema. El registro solo anota lo que se verificó.

## Pruebas (datos ficticios)

`backend/tests/commercial-e02.test.js` y `backend/tests/e02-refund-ledger.test.js` corren dentro de la suite comercial de la CI, vía `commercial-capacity.test.js`.

Cubren:
- transiciones de lugar: pago, repetición, doble cobro, monto distinto, cancelación sin pago, pago tardío y lugar gratuito;
- IDs de obligación;
- devoluciones parciales hasta `settled`;
- bloqueo frente a intentos simultáneos;
- `unknown` exige consultar antes de reintentar;
- tope por intento y por total, y `refundId` repetido;
- el pago después de la publicación sigue debiendo la diferencia.

## Criterio de cierre de W1 para E02

- W2 persiste reserva, conciliación y registro con estas funciones.
- W3 entrega la concesión oficial con la forma indicada.
- Leandro decide los dos puntos pendientes.
- Una prueba de punta a punta con datos ficticios cubre reserva → pago → publicación → obligación → devolución verificada → `settled`.
- Mientras tanto, no se activa ninguna ruta ni cobro.
