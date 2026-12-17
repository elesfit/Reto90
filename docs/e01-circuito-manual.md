# E01 · Circuito manual de venta, de punta a punta

**Responsable:** W1 (Claude). Revisado el 17/12/2026 sobre la candidata [#74](https://github.com/elesfit/Reto90/pull/74) (`0e72264`), la landing de `main` (`02572c4`), la página legal de la candidata y los procedimientos `e01-control-link-fundador.md` y `e01-devolucion-manual.md`.
**Alcance:** plan B (link de Mercado Pago + aprobación manual desde el panel). El cobro automático sigue apagado. Este documento no cambia código, no cobra y no publica nada.

Es la guía de un solo lugar para Leandro durante la venta (5 al 31/1/2027). El detalle técnico de cada pieza sigue en los dos procedimientos citados.

## Datos fijos

| Dato | Valor |
| --- | --- |
| Preventa fundador | 5/1 00:00 → 18/1 23:59 (hora Argentina), 30 cupos, $30.000, solo lista de espera |
| Inscripción general | 19/1 → 31/1 23:59, 70 cupos, $39.000, se pide por WhatsApp desde la landing |
| Inicio / fin | lunes 1/2/2027 → sábado 1/5/2027 |
| Acceso | dentro de las 24 h de confirmado el pago (landing y legal) |
| Grupo de WhatsApp | se suma dentro de las 24 h de confirmado el pago (landing) |
| Arrepentimiento | hasta el 10/2/2027, devolución del 100 % por el mismo medio |
| Cohorte en el panel | siempre **Febrero 2027** («Mayo 2027» es la cohorte de prueba de staging) |

## La planilla (privada, fuera del repo)

Una fila por persona. Sin datos de tarjeta.

| Columna | Ejemplo |
| --- | --- |
| Usuario de la app | `juan.p` |
| Precio | Fundador / General |
| Link enviado (fecha y hora) | 5/1 10:20 |
| Vence | 7/1 10:20 |
| Estado | `pendiente` · `enviado` · `pagado` · `aprobado` · `grupo` · `vencido` · `devuelto` · `retirado` |
| Comprobante (id de Mercado Pago) | — |
| Notas | «pasó de fundador a general», «arrepentimiento EF-…» |

## Paso a paso de una venta

| # | Qué pasa | Qué hace Leandro | En el panel |
| --- | --- | --- | --- |
| 1 | La persona escribe por WhatsApp (botón de la landing). | Le manda el mensaje **M1** con el link de la app para crear la cuenta. | — |
| 2 | Crea la cuenta y envía la solicitud. | Busca su usuario en el panel. | Inscripciones: aparece pendiente. |
| 3 | — | Elige el precio y reserva el cupo. **Si el panel no confirma, no se manda el link.** | «Link enviado: reservar cupo» → «Cupo reservado por 48 h». |
| 4 | — | Manda **M2** con el link de pago. Anota `enviado` y el vencimiento. | — |
| 5 | Paga y manda el comprobante con su usuario. | Verifica en Mercado Pago que esté acreditado y el monto exacto. | — |
| 6 | — | Aprueba con el mismo precio y cohorte Febrero 2027. | «Aprobar solicitud» → «Inscripción aprobada, cupo descontado». |
| 7 | Ya entra a la app y ve la cuenta regresiva hasta el 1/2. | Manda **M3** y lo suma al grupo. Anota `aprobado` y `grupo`. | — |

Todo dentro de las 24 h desde el pago (paso 5 → 7).

### Casos especiales

| Caso | Qué hacer |
| --- | --- |
| Pasaron 48 h y no pagó | «Liberar cupo (link vencido o sin pago)». Planilla: `vencido`. Si el link era personal, desactivarlo. El lugar pasa al siguiente. **No hay vencimiento automático: revisar las reservas en rojo todos los días.** |
| Pagó después de liberado | Se aprueba solo si queda lugar en ese precio. Si no, caso siguiente. |
| No quedan cupos fundador | No forzar. Ofrecer **M4**: General pagando la diferencia de $9.000, o devolución por el mismo medio (decisión de Leandro, 5/12). |
| Pagó alguien que no estaba en la lista o con un link ajeno | No aprobar como fundador sin decisión explícita de Leandro. |
| Monto distinto | No aprobar. Pedir aclaración; si corresponde, devolver la diferencia o pedir el faltante. |
| Pago fundador del 18/1 aprobado el 19/1 | Se aprueba como Fundador: cuenta la fecha del pago. Desde el 19/1 el panel no deja reservar links fundador nuevos. |
| Link fundador filtrado | Desactivarlo, generar otro y reenviarlo por privado solo a quienes estén `enviado`. |
| Cierre 31/1 23:59 | Desactivar los links. Los pagos acreditados antes del cierre se aprueban aunque sea después. |

### Arrepentimiento y devolución (hasta el 10/2)

1. Llega por WhatsApp o, cuando esté prendido en producción, por el formulario (número `EF-…`). Leandro responde con **M5** dentro de las 24 h (la página legal lo promete).
2. Cruzar con la planilla para obtener el usuario de la app.
3. Devolver el 100 % por el mismo medio. Guardar el comprobante fuera del repo. Planilla: `devuelto`.
4. Panel → **Participantes** → «Retirar de E01», motivo sin datos personales, confirmar. Debe decir «La cuenta sigue activa y el cupo sigue ocupado». **No usar «Suspender»:** bloquea toda la cuenta.
5. Sacarlo del grupo. Planilla: `retirado`.
6. El cupo **no** vuelve a la venta (decisión de Leandro). No liberar nada.

## Mensajes

**M1 · Crear la cuenta**
> ¡Hola! Para reservarte el lugar en el Reto ELESFIT 90 primero creá tu cuenta acá: [link de la app]. Elegí un usuario y tocá «Enviar solicitud». Cuando la tengas, pasame tu usuario por acá y te reservo el cupo.

**M2 · Link de pago (fundador o general)**
> ¡Listo, te reservé el cupo [fundador/general]! Precio: $[30.000/39.000], en un pago o en cuotas con tarjeta. Link de pago: [link]. El link y la reserva **vencen en 48 h** ([día y hora]). Cuando pagues, mandame el comprobante por acá junto con tu usuario de la app.

**M3 · Aprobado**
> ¡Pago confirmado! Ya estás adentro del Reto ELESFIT 90. Entrá a la app con tu usuario: vas a ver la cuenta regresiva hasta el lunes 1 de febrero. Te sumo ahora al grupo de participantes.

**M4 · Se agotaron los fundador**
> Te escribo porque los 30 cupos fundador se completaron justo antes de tu pago. Tenés dos opciones: quedarte con un cupo general abonando la diferencia de $9.000, o que te devuelva el 100 % por el mismo medio en que pagaste. ¿Qué preferís?

**M5 · Arrepentimiento recibido**
> Recibí tu pedido de cancelación. Te devuelvo el 100 % por el mismo medio en que pagaste; la acreditación puede tardar hasta 10 días hábiles según tu banco o tarjeta. Te aviso cuando esté hecha.

## Diferencias encontradas (17/12/2026)

| # | Dónde | Qué no coincide | Propuesta | Decide / hace |
| --- | --- | --- | --- | --- |
| 1 | Página legal (candidata) y `docs/condiciones-comerciales-borrador.md` | Prometen «podés ceder tu lugar a otra persona hasta el 31/1». El panel **no tiene cómo cederlo**: retirar a uno deja el cupo ocupado y aprobar al otro consume un cupo nuevo. | **A)** sacar la cesión de los términos antes de que sean vigentes (recomendado: no hay tiempo para código nuevo antes del 5/1), o **B)** W1 programa «Ceder lugar» (mismo precio, sin tocar el contador) después de la prueba interna. Mientras tanto, no ofrecer cesiones. | Leandro; texto en `claude/textos-condiciones-dec03` (W1) y `mapa/legal.html` (W0 integra) |
| 2 | `docs/preventa-fundador-plan.md` | Dice que la general tiene «link público en la página»; desde #73 se pide por WhatsApp. | Corregido en `claude/w1-preventa-plan-v2`. | W1 |
| 3 | Mismo plan | Arrepentimiento «10 días corridos desde el pago»; la landing y la legal dicen hasta el 10/2. | Corregido (la landing manda). | W1 |
| 4 | Mismo plan, mensajes | El link se manda sin cuenta previa, sin reserva de 48 h y sin pedir el comprobante con el usuario. Los recordatorios reenvían el mismo link a quien ya venció. | Mensajes reescritos con M1–M3; los recordatorios solo avisan y el link se manda de nuevo con una reserva nueva. | W1 |
| 5 | Mismo plan | Grupo de WhatsApp el 1/2; la landing promete sumar al grupo dentro de las 24 h del pago. | Sumar al grupo al aprobar (paso 7). | W1; Leandro confirma |
| 6 | `e01-devolucion-manual.md` | Decía que el retiro y el formulario estaban «sin integrar». Ya están en #74. | Actualizado en esta rama. | W1 |
| 7 | Página legal en staging con opt-in de QA | Dice que el formulario «aún no está operativo» mientras en staging sí lo está. Solo afecta a staging. | Avisar en la prueba interna; no tocar el texto de producción. | W0 si quiere ajustarlo |
| 8 | Reservas de 48 h | No vencen solas. Con 30 cupos y links vivos, un olvido frena la venta. | Revisión diaria (09:00 y 21:00) de las reservas en rojo durante la preventa. | Leandro |
| 9 | Link de Mercado Pago fundador | Si es un link genérico, cualquiera que lo reciba puede pagar. | Usar un link por persona si la cuenta de Mercado Pago lo permite; si no, nunca publicarlo. | Leandro |

## Antes del 5/1 (checklist de Leandro)

- [ ] Links de Mercado Pago creados: fundador $30.000 y general $39.000. **No probarlos con pagos reales sin decidirlo explícitamente.**
- [ ] Planilla privada armada con las columnas de arriba.
- [ ] Grupo de WhatsApp de participantes creado, vacío.
- [ ] Decisión sobre la cesión de lugar (diferencia 1).
- [ ] Producción publicada el 3/1 con contador Fundador 0/30 y General 0/70 (condición: prueba interna sin bloqueantes).
- [ ] Monotributo inscripto.
- [ ] Horario de respuesta de WhatsApp durante la preventa.
