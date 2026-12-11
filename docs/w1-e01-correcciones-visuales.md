# W1 · Correcciones visuales de E01

Revisión con la Design Preview generada desde la candidata [#72](https://github.com/elesfit/Reto90/pull/72) `aa1fa93`, a 360 × 640 px. Claude solo documenta: el arreglo lo hace el dueño de cada archivo, coordinándolo en ESTADO.

| # | Pantalla | Problema | Propuesta | Dueño |
|---|---|---|---|---|
| V1 ✅ | Reto 90 (mapa) | La tarjeta dice «Día 90 · Sáb» pero «Días cumplidos 50/**91**». El reto dura 90 días (1/2 al 1/5), aunque las 13 semanas sumen 91. | Usar el mismo total en toda la app («/90»), o explicar que el día 91 es el cierre. | Arreglado en `claude/mapa-cierre-90` `6025979` (`recorrido-sprites.html`, archivo del #67) |
| V2 ✅ | Reto 90 (mapa) | En el borde derecho del mapa se ve un texto cortado («To…»). | Recortar o reubicar la etiqueta dentro del marco. | Arreglado en `claude/mapa-cierre-90` `6025979`: las etiquetas que quedan a medio salir se ocultan y el borde se desvanece |
| V3 | Ranking | En la muestra solo se ve «Ranking EPS en preparación». | Para la revisión del 29/12, definir qué ve el participante antes del arranque. | W3 |

## V3 · Qué ve el participante en «Ranking» (propuesta para Leandro)

Hoy dice «RANKING EPS EN PREPARACIÓN… cuando el sistema EPS esté conectado y validado». Para alguien que pagó suena a algo roto y usa palabras internas («EPS», «conectado»).

Lo que ya está decidido y no cambia:
- el puntaje es por cumplir el plan (7 categorías); peso, fotos y aspecto no puntúan;
- se aparece en la tabla solo con consentimiento;
- el ranking es provisional hasta el cierre: carga hasta el 2/5, revisión del 3 al 9/5, provisional el 10/5, reclamos hasta el 15/5 y definitivo el 24/5;
- W3 tiene preparada la tabla pública **solo sobre resultados revisados**, y la lectura del puntaje propio (`/eps/self`) está apagada por defecto.

**Propuesta (opción B, sin funciones nuevas):**

| Momento | Qué ve | Texto |
|---|---|---|
| Antes del 1/2 | Explicación, consentimiento y la vista «Así se va a ver» | **EL RANKING ARRANCA EL 1 DE FEBRERO.** Sumás puntos por cumplir tu plan: entrenamientos, check-ins, pasos, hábitos y controles. El peso, las fotos y el aspecto no puntúan. |
| 1/2 al 2/5 | Su propio puntaje provisional, si W3 activa `/eps/self`; si no, su constancia (días y entrenos cumplidos) | **TU PUNTAJE VA SUMANDO.** Es provisional: se revisa al final del reto. La tabla con todo el grupo se publica el 10 de mayo. |
| 3/5 al 9/5 | Aviso de revisión | **ESTAMOS REVISANDO LOS REGISTROS.** El 10 de mayo ves la tabla provisional. |
| 10/5 al 23/5 | Tabla provisional (solo quienes aceptaron) | **TABLA PROVISIONAL.** Si ves un error, tenés tiempo de reclamar hasta el 15 de mayo. |
| Desde el 24/5 | Tabla final y reconocimientos | **RESULTADO FINAL.** |

**Alternativa (opción A):** tabla provisional visible desde la primera semana, actualizada cada lunes. Motiva más, pero W3 tendría que publicar resultados no revisados. Es una función nueva, y por la regla del 11/12 no entra hasta que pase staging.

Si Leandro elige B, los textos se cambian en `legacy-app.js` (vista ranking) y `mapa/index.html`. Lo coordino con W2 y W3 antes de tocar sus archivos.

Se agregan filas a medida que avanza la revisión.
