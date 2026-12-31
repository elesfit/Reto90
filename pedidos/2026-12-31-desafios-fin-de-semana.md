# Desafíos de fin de semana: texto para que Leandro lea y apruebe

Estado: **BORRADOR. Nada programado ni publicado.** Decisión tomada: el premio es un Escudo extra, sin puntos dobles.

## Texto propuesto para las reglas

> **Desafíos de fin de semana.** Algunos fines de semana la app propone un desafío que va del sábado a las 0:00 al domingo a las 23:59, hora de Argentina. Participar es voluntario. Si lo cumplís y lo registrás dentro de ese plazo, ganás un Escudo extra.
>
> **Qué hace el Escudo extra.** Si un día de entreno no llegás, el Escudo cuida tu racha y ese día no la corta ni le suma. Se usa solo, después del Escudo que ya tenés cada 30 días. Podés tener un Escudo extra guardado a la vez y vence cuando termina tu edición.
>
> **Qué no hace.** Los desafíos y los Escudos no suman puntos al ranking, no son un premio en dinero y no se cambian ni se pasan a otra persona. No participar no te quita nada.
>
> **Tu salud primero.** Si estás lesionado, enfermo o cansado, no lo hagas. Ningún desafío reemplaza la indicación de un profesional.

## Dos desafíos para empezar

| Desafío | Cómo se cumple |
|---|---|
| Fin de semana en movimiento | La meta de pasos de tu fase, el sábado y el domingo |
| Dos días de comida | Marcar la comida cumplida el sábado y el domingo |

Los pasos usan la meta de cada fase (7.000, 8.000 o 9.000 por día) y no 16.000 fijos: así no se le pide de más a quien recién empieza.

## Qué cambia en lo técnico si se aprueba

- La regla de la racha es la misma en la app y en el servidor: hay que cambiarla en los dos lados y desplegar el Worker de prueba.
- Los datos que se usan (pasos y comida del día) ya se guardan. No se pide ningún dato nuevo.

## Resultado

Aprobado por Leandro el 31/12 y en la web de prueba (`d52eb78`). Corrección: sí se guarda un dato nuevo, un sí o no por fin de semana, para saber que se cargó en término.
