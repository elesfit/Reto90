# W1 · Correcciones visuales de E01

Revisión con la Design Preview generada desde la candidata [#72](https://github.com/elesfit/Reto90/pull/72) `aa1fa93`, a 360 × 640 px. Claude solo documenta: el arreglo lo hace el dueño de cada archivo, coordinándolo en ESTADO.

| # | Pantalla | Problema | Propuesta | Dueño |
|---|---|---|---|---|
| V1 | Reto 90 (mapa) | La tarjeta dice «Día 90 · Sáb» pero «Días cumplidos 50/**91**». El reto dura 90 días (1/2 al 1/5), aunque las 13 semanas sumen 91. | Usar el mismo total en toda la app («/90»), o explicar que el día 91 es el cierre. | W2 (`legacy-app.js`) |
| V2 | Reto 90 (mapa) | En el borde derecho del mapa se ve un texto cortado («To…»). | Recortar o reubicar la etiqueta dentro del marco. | W2 / Claude (sprites del mapa) |
| V3 | Ranking | En la muestra solo se ve «Ranking EPS en preparación». | Para la revisión del 29/12, definir qué ve el participante antes del arranque. | W3 |

Se agregan filas a medida que avanza la revisión.
