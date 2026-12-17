# E01 · Control del link fundador antes del pago

Procedimiento operativo para la preventa fundador de la edición 1:
- Precio: $30.000.
- Ventana: del 5/1/2027 a las 00:00 hasta el 18/1/2027 a las 23:59, hora de Argentina.
- Cupos: 30.

Se aplica mientras el cobro sea por **link de pago + aprobación manual** (plan B). En esta pasada **no se cambió el checkout**.

## Qué garantiza hoy el sistema (PR #51 + reserva por link)

- **No aprueba más de 30 fundadores.** Cada aprobación del panel exige elegir el precio pagado. En el mismo commit descuenta un cupo de `commercialCapacity/ELESFIT_90`.
- **Si el cupo fundador está lleno, la aprobación se rechaza** ("No quedan cupos en ese precio") y la persona sigue pendiente. Se la puede aprobar como General.
- **No hay aprobación sin precio.** Ni el panel ni la API la aceptan.
- **El cupo se reserva al enviar el link** (botón "Link enviado: reservar cupo" en cada solicitud). Desde ese momento el lugar cuenta en el contador como *reservado*, por 48 h. Si no hay lugar, el panel no deja reservar ("No quedan cupos en ese precio") y no hay que mandar el link.
- **Los links vivos cuentan contra el límite.** Con 29 aprobados y 1 link reservado, el panel muestra "quedan 0" y no deja reservar ni aprobar a otra persona como Fundador.
- **Al aprobar a quien tenía la reserva, el lugar pasa de reservado a vendido** sin contarse dos veces. El precio de la aprobación tiene que ser el mismo del link.
- **Liberar a mano.** Si el link vence o la persona no paga, el botón "Liberar cupo (link vencido o sin pago)" devuelve el lugar. El panel marca en rojo las reservas vencidas. **No hay vencimiento automático:** una reserva vencida sigue ocupando el lugar hasta que la liberes.
- **Rechazar libera.** Si rechazás una solicitud con link reservado, el lugar vuelve en la misma operación.
- Cada reserva y cada liberación quedan en la auditoría.
- **No hay doble conteo con Mercado Pago de prueba.** Si la persona ya inició una orden de prueba (que reserva su lugar en otro contador), la aprobación manual se rechaza con un aviso.
- **El panel muestra el cupo** arriba de la lista de solicitudes, leído del contador del servidor. Por ejemplo: "Fundador: 29 aprobados de 30 · quedan 1". Si el contador no existe o no se puede leer, muestra que no hay que enviar links.
- **La cobranza automática de Mercado Pago está desactivada.** El build de staging fija `MP_SANDBOX_ENABLED=false`, y en producción el código no la habilita. El plan manual no depende de ella.

## Qué NO garantiza (lo controla este procedimiento)

- Que no paguen más de 30 personas a precio fundador. Un link de pago genérico lo puede usar cualquiera que lo reciba. El sistema controla a quién le *reservaste* el lugar, no quién pagó.
- Que reserves antes de mandar el link: el botón hay que apretarlo vos.
- Que solo pague quien está en la lista de espera.
- La fecha de cierre de la *aprobación*. Desde el 19/1 a las 00:00 el panel **no deja reservar links fundador** ("La preventa fundador cerró"), pero sí aprobar como Fundador a quien ya tenía link y pagó antes del cierre. Un pago hecho el 18/1 a las 23:50 se puede aprobar el 19/1 como Fundador.
- La fecha de apertura: el panel deja reservar links fundador antes del 5/1 (para poder probar en staging). No los mandes antes de la apertura.

## Procedimiento

1. **Una sola lista de control.** Usá una planilla privada, fuera del repositorio y sin compartir, con estas columnas:
   - usuario de la app;
   - fecha y hora de envío del link;
   - vence;
   - estado: `enviado`, `pagado`, `aprobado`, `vencido` o `devuelto`.

   El usuario es el que la persona creó en la app. Así el pago se cruza con la solicitud pendiente del panel. No anotes datos de tarjeta.
2. **Primero la cuenta, después el link.** Mandá el link solo a quien está en la lista de espera **y** ya tiene su solicitud pendiente en el panel.
3. **Uno por persona, por mensaje privado.** Nunca lo publiques en historias, grupos ni estados. Junto al link, mandá siempre el mismo texto:
   - el precio;
   - que el link vence a las 48 h;
   - que mande el comprobante por este chat con su usuario de la app.
4. **Reservá el cupo antes de mandar el link.** En la solicitud de esa persona elegí el precio y apretá **"Link enviado: reservar cupo"**. Solo si el panel confirma "Cupo reservado por 48 h", mandá el link. Si responde "No quedan cupos" o el panel no puede leer el cupo, no se envía. El sistema ya hace la cuenta `aprobados + links reservados ≤ 30`; la planilla queda como respaldo.
5. **Vencimiento a las 48 h.** Revisá a diario las reservas marcadas en rojo ("VENCIÓ"). Si no pagó, apretá **"Liberar cupo"**, marcalo `vencido` en la planilla y ese lugar pasa al siguiente de la lista. Si el link era personal, desactivalo, si Mercado Pago te lo permite en tu cuenta. Antes de prometer el vencimiento en el mensaje, confirmá en tu panel de Mercado Pago cómo vencen o se desactivan los links.
6. **Al recibir un pago:**
   1. Verificá en Mercado Pago que esté acreditado y que el monto sea $30.000.
   2. Cruzá el comprobante con el usuario de la planilla.
   3. Si todo coincide, aprobá desde el panel con **Fundador · $30.000**. La cohorte es siempre **Febrero 2027**: la edición 1 tiene un solo grupo. El panel todavía muestra "Mayo 2027" porque staging lo usa como segunda cohorte de prueba; **no lo elijas**. Si tenía link reservado, el precio ya aparece elegido y el lugar pasa de reservado a vendido.
   4. Si pagó después de que liberaste su reserva, la aprobación como Fundador solo entra si queda lugar; si no, seguí el punto 7.
7. **Casos que no entran como Fundador:**
   - **El pagador no está en la lista o pagó un link que no era para él:** no lo apruebes como Fundador sin tu decisión explícita.
   - **El panel responde "No quedan cupos":** no lo fuerces. Ofrecé una de dos opciones, según las condiciones comerciales vigentes:
     - aprobarlo como **General** pagando la diferencia ($9.000);
     - devolverle el pago **por el mismo medio por el que pagó** (misma cuenta o mismo Mercado Pago de origen). Decisión de Leandro, 5/12/2026.

   Registrá la decisión en la planilla.
8. **Si el link se filtró:** desactivalo en Mercado Pago, generá uno nuevo y reenvialo por privado solo a quienes tengan `enviado` sin pagar. Los pagos que entren por el link filtrado se tratan como en el punto 7.
9. **Cierre del 18/1 a las 23:59:** desactivá los links fundador. Los pagos fundador acreditados antes del cierre se aprueban como Fundador aunque los apruebes después. Los que se acrediten después del cierre siguen el punto 7.

## Antes de la primera venta (staging y luego producción, con OK de Leandro)

- Crear el contador con `scripts/init-staging-manual-capacity.mjs`:
  - Es repetible.
  - No pisa conteos existentes.
  - Solo acepta los proyectos `elesfit-90-staging` o `demo-*`.
- Para producción hace falta otro paso, autorizado por Leandro. El script rechaza el proyecto de producción a propósito.
- Si antes de activar el contador ya hubo aprobaciones manuales fundador, el conteo inicial **no** es 0. Hay que cargarlo a mano una sola vez, con la cifra real, antes de aprobar a nadie más. El script nunca lo corrige.

## Pendiente técnico

- **Unificar contadores.** El checkout de Mercado Pago de prueba reserva en su propio contador (`sandboxCommercialCapacity`). Mientras esté desactivado no afecta la preventa manual; antes de activarlo hay que decidir si se unifica con `commercialCapacity`, para no vender más de 30 entre los dos caminos.
- **Vencimiento automático** de reservas a las 48 h: no está hecho a propósito (no hay tareas programadas en el backend). Se libera a mano desde el panel.
