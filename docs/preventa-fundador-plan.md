# Plan de preventa fundador — Reto ELESFIT 90

Borrador de Claude (3/12/2026) para que Leandro lo ajuste. No se publica nada de esto sin su OK.

**Actualización 17/12/2026 (W1):** alineado con la landing de `main` (`02572c4`, general por WhatsApp), la página legal y el circuito manual de la candidata #74. Paso a paso operativo y mensajes M1–M5 en `docs/e01-circuito-manual.md` (rama `claude/w1-circuito-manual-e01`). Producción se publica el 3/1 si la prueba interna no deja bloqueantes.

## Hechos que fija la landing (en `main`)

| Dato | Valor |
| --- | --- |
| Lista de espera | abierta hasta el 4/1 (hoy la página manda a WhatsApp) |
| Preventa fundador | **mar 5/1 → lun 18/1**, 30 cupos, **$30.000**, link de pago privado, solo para la lista |
| Inscripción general | **mar 19/1 → dom 31/1 (23:59)**, 70 cupos, **$39.000**, se pide por WhatsApp desde la página y el link va por privado (plan B, #73) |
| Inicio / fin | lun 1/2/2027 → sáb 1/5/2027 |
| Garantía | pedido hasta el 8/5, respuesta en 5 días hábiles |
| Arrepentimiento | hasta el 10/2/2027 (10 días corridos después del inicio), devolución del 100 % |
| Acceso a la app y grupo de WhatsApp | dentro de las 24 h de confirmado el pago (antes del 1/2 la app muestra la cuenta regresiva) |
| Reserva de cupo | se reserva en el panel antes de mandar el link; el link y la reserva vencen a las 48 h |

## Calendario

| Cuándo | Qué | Quién |
| --- | --- | --- |
| Dic (ya) | Captar lista de espera: 2 Reels por semana + historia fija con el botón a WhatsApp. Anotar en una planilla: nombre, teléfono, fecha de alta. | Claude (guiones), Leandro (grabar) |
| 21/12 | Primer aviso a la lista: "La preventa abre el 5 de enero". Sin link todavía. | Leandro |
| 28/12 – 3/1 | Pausa festiva: solo una historia de recordatorio. | Leandro |
| Dom 3/1 | Producción publicada (si la prueba interna pasó). Contador Fundador 0/30, General 0/70. | Codex + Leandro |
| **Mar 5/1** | Se abre la preventa: mensaje privado a cada persona de la lista para que cree la cuenta; a quien ya la tiene, reserva en el panel y link de pago fundador. | Leandro |
| Todos los días 5–18/1 | Revisar reservas vencidas (en rojo) a la mañana y a la noche y liberarlas. | Leandro |
| Vie 8/1 | Recordatorio a quienes no pagaron + "quedan X cupos". | Leandro |
| Mié 13/1 | Prueba social: resultado o testimonio real (con permiso). | Claude (texto), Leandro |
| Vie 15/1 | "Faltan 3 días" a la lista. | Leandro |
| **Lun 18/1** | Último día del precio fundador. Mensaje a la mañana y a la noche. | Leandro |
| **Mar 19/1** | Se abre la inscripción general: Reel + historia + aviso a la Comunidad. | Todos |
| Lun 25/1 | "Una semana para cerrar" + FAQ en historias. | Claude |
| Jue 28/1 | Aviso de que quedan pocos cupos (solo si es verdad). | Leandro |
| **Dom 31/1** | Cierre a las 23:59. Último aviso a las 18:00. | Leandro |
| Lun 1/2 | Arranque: la app abre la semana 1 y mensaje de bienvenida en el grupo (cada participante ya estaba en el grupo desde su aprobación). | Todos |

## Mensajes borrador

**Aviso a la lista (21/12)**
> Hola {nombre}! Te anotaste en la lista de espera del Reto ELESFIT 90. El 5 de enero abro la preventa exclusiva para vos: 30 cupos a $30.000 (después el precio es $39.000). Ese día te mando el link por acá. Si querés prepararte, escribime tu objetivo y tu lugar de entrenamiento (casa o gimnasio).

**Apertura (5/1), a quien todavía no tiene cuenta**
> Hola {nombre}! Ya está abierta la preventa del Reto ELESFIT 90: tu precio fundador es $30.000, hasta el 18 de enero o hasta agotar los 30 cupos. Para reservarte el lugar, creá tu cuenta acá: {LINK_APP} y tocá «Enviar solicitud». Pasame tu usuario y te mando el link de pago.

**Link de pago (cuando ya tiene la solicitud y reservaste el cupo en el panel)**
> ¡Listo, te reservé el cupo fundador! $30.000, en un pago o en cuotas con tarjeta. Link: {LINK_FUNDADOR}. El link y la reserva vencen en 48 h ({día y hora}). Cuando pagues, mandame el comprobante con tu usuario de la app y en menos de 24 horas te doy el acceso y te sumo al grupo.

**Recordatorio (8/1 y 15/1), sin link**
> Hola {nombre}! Te recuerdo que el precio fundador de $30.000 sigue hasta el 18 de enero (quedan {N} cupos). Si querés tu lugar, avisame y te reservo uno nuevo con su link.

*(Si su reserva venció, se libera en el panel y el link se manda de nuevo solo después de reservar otra vez. No reenviar links viejos.)*

**Último día (18/1), sin link**
> {nombre}, hoy es el último día del precio fundador. Mañana el reto pasa a $39.000. Si lo querés, escribime hoy y te reservo el lugar.

**Comunidad, apertura general (19/1)**
> Ya está abierta la inscripción general del Reto ELESFIT 90: $39.000, 70 cupos, hasta el 31 de enero. Empezamos el lunes 1 de febrero y dura 90 días. Toda la info en elesfit.com.ar/Reto90: desde ahí me escribís por WhatsApp y te reservo el lugar.

## Qué hay que tener resuelto antes del 5/1

1. **Links de pago** de Mercado Pago, fundador ($30.000) y general ($39.000), creados por Leandro. Si la cuenta lo permite, uno por persona. No probarlos con pagos reales sin decidirlo explícitamente.
2. **Conteo de cupos:** resuelto en el panel. Cuenta reservas de 48 h y pagos aprobados; no deja pasar de 30 fundador ni de 70 general (`docs/e01-control-link-fundador.md`).
3. **Acceso en 24 h:** plan B manual, con producción publicada el 3/1. Confirmación formal de Leandro el 4/1.
4. **Si se agotan los 30 fundador antes del 18/1:** resuelto el 5/12. Quien pagó sin lugar elige General pagando la diferencia ($9.000) o devolución del 100 % por el mismo medio.
5. **Quién responde WhatsApp** durante la preventa y en qué horario. Pendiente de Leandro.
6. **Cesión de lugar:** la página legal la promete y el panel no la permite. Decisión de Leandro (ver diferencia 1 de `docs/e01-circuito-manual.md`).
7. **Monotributo** antes del 5/1 y validación legal del arrepentimiento y las devoluciones.
