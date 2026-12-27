# Cuerpo por capas

`front-base.webp` y `back-base.webp` son el cuerpo; cada `<vista>-<grupo>.webp` es un grupo muscular en rojo, del mismo tamaño y en la misma posición (488 × 950, fondo transparente). La app apila las capas y enciende las que trabajó la persona (`mapa/ui/cuerpo.js`).

Dibujo propio de ELESFIT, hecho con Codex en diciembre de 2026. El original y el programa que lo corta en capas están en `mapa/design-lab/musculos/`: `python3 -I mapa/design-lab/musculos/capas.py` vuelve a generar todo.

Si cambian las proporciones, ajustar `aspect-ratio` en `mapa/ui/entreno.css`.
