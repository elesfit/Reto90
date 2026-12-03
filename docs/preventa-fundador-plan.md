# Plan de preventa fundador — Reto ELESFIT 90

Borrador de Claude (3/12/2026) para que Leandro lo ajuste. No se publica nada de esto sin su OK.

## Hechos que fija la landing (en `main`)

| Dato | Valor |
| --- | --- |
| Lista de espera | abierta hasta el 4/1 (hoy la página manda a WhatsApp) |
| Preventa fundador | **mar 5/1 → lun 18/1**, 30 cupos, **$30.000**, link de pago privado, solo para la lista |
| Inscripción general | **mar 19/1 → dom 31/1 (23:59)**, 70 cupos, **$39.000**, link público en la página |
| Inicio / fin | lun 1/2/2027 → sáb 1/5/2027 |
| Garantía | pedido hasta el 8/5, respuesta en 5 días hábiles |
| Arrepentimiento | 10 días corridos desde el pago |
| Acceso a la app | dentro de las 24 h de confirmado el pago |

## Calendario

| Cuándo | Qué | Quién |
| --- | --- | --- |
| Dic (ya) | Captar lista de espera: 2 Reels por semana + historia fija con el botón a WhatsApp. Anotar en una planilla: nombre, teléfono, fecha de alta. | Claude (guiones), Leandro (grabar) |
| 21/12 | Primer aviso a la lista: "La preventa abre el 5 de enero". Sin link todavía. | Leandro |
| 28/12 – 3/1 | Pausa festiva: solo una historia de recordatorio. | Leandro |
| **Mar 5/1** | Se abre la preventa: mensaje privado a cada persona de la lista con el link de pago fundador. | Leandro |
| Vie 8/1 | Recordatorio a quienes no pagaron + "quedan X cupos". | Leandro |
| Mié 13/1 | Prueba social: resultado o testimonio real (con permiso). | Claude (texto), Leandro |
| Vie 15/1 | "Faltan 3 días" a la lista. | Leandro |
| **Lun 18/1** | Último día del precio fundador. Mensaje a la mañana y a la noche. | Leandro |
| **Mar 19/1** | Se abre la inscripción general: Reel + historia + aviso a la Comunidad. | Todos |
| Lun 25/1 | "Una semana para cerrar" + FAQ en historias. | Claude |
| Jue 28/1 | Aviso de que quedan pocos cupos (solo si es verdad). | Leandro |
| **Dom 31/1** | Cierre a las 23:59. Último aviso a las 18:00. | Leandro |
| Lun 1/2 | Arranque: bienvenida en la comunidad de WhatsApp y acceso a la app. | Todos |

## Mensajes borrador

**Aviso a la lista (21/12)**
> Hola {nombre}! Te anotaste en la lista de espera del Reto ELESFIT 90. El 5 de enero abro la preventa exclusiva para vos: 30 cupos a $30.000 (después el precio es $39.000). Ese día te mando el link por acá. Si querés prepararte, escribime tu objetivo y tu lugar de entrenamiento (casa o gimnasio).

**Apertura (5/1)**
> Hola {nombre}! Ya está abierta la preventa del Reto ELESFIT 90. Tu precio fundador: $30.000, hasta el 18 de enero o hasta agotar los 30 cupos. Link de pago: {LINK_FUNDADOR}. Cuando se confirma el pago recibís el acceso a la app en menos de 24 horas. Cualquier duda, me escribís.

**Recordatorio (8/1 y 15/1)**
> Hola {nombre}! Te recuerdo que tu precio fundador de $30.000 sigue disponible hasta el 18 de enero (quedan {N} cupos). Link: {LINK_FUNDADOR}

**Último día (18/1)**
> {nombre}, hoy es el último día del precio fundador. Mañana el reto pasa a $39.000. Link: {LINK_FUNDADOR}

**Comunidad, apertura general (19/1)**
> Ya está abierta la inscripción general del Reto ELESFIT 90: $39.000, 70 cupos, hasta el 31 de enero. Empezamos el lunes 1 de febrero y dura 90 días. Toda la info y el link en elesfit.com.ar/Reto90

## Qué hay que tener resuelto antes del 5/1

1. **Link de pago fundador** de Mercado Pago, distinto del general, creado y probado con un pago real chico (Leandro).
2. **Cómo se cuentan los 30 cupos**: con pago confirmado, no con interés. Definir quién lleva el contador y si lo ves en el panel admin (Codex).
3. **Acceso en 24 h**: confirmar con Codex si el 5/1 funciona el pago automático o el plan B manual. La landing promete las 24 h en ambos casos.
4. **Qué pasa si se agotan los 30 cupos antes del 18/1**: propongo cortar el link, avisar a la lista y que quien quede afuera pase al general a $39.000. Decide Leandro.
5. **Quién responde WhatsApp** durante la preventa y en qué horario.
6. Validar con tu asesor legal el arrepentimiento y las devoluciones (ver `ESTADO.md`).
