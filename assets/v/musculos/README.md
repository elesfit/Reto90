# Cuerpo por capas

`front-base.webp` y `back-base.webp` son el cuerpo; cada `<vista>-<grupo>.webp` es un grupo muscular en rojo, del mismo tamaño y en la misma posición (318 × 795, fondo transparente). La app apila las capas y enciende las que trabajó la persona (`mapa/ui/cuerpo.js`).

Son imágenes del Atlas muscular 3D: Free Muscles (tiralonghipol), basado en Z-Anatomy y BodyParts3D (© DBCLS), adaptado por ELESFIT. Licencia CC BY-SA 4.0. Ver `mapa/atlas3d/CREDITOS.md`.

Para cambiar el dibujo alcanza con reemplazar estos archivos con los mismos nombres. Si las proporciones cambian, ajustar `aspect-ratio` en `mapa/ui/entreno.css`; si el dibujo nuevo es propio, sacar el crédito de `cuerpo.js`.
