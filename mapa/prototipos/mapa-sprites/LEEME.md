# Sprites del mapa (preparados)

Origen: carpeta de Drive «RETO 90 - SPRITES» (5 zips, 641 archivos). Se preparan con
`fuente/preparar.py <carpeta_extraida> <esta_carpeta>`.

Qué hace el script:
- Corrige el tinte violeta del pelo y la ropa en `hombre/walk`, `mujer/run` y `mujer/walk`
  (pasa los tonos violeta/magenta a castaño, sin tocar el rojo de la ropa).
- Iguala tamaño y apoyo de pies entre animaciones: todas apoyan en la misma línea y
  `saludo`, `senalar`, `victory`, `level_up` y `checkin` se escalan a la altura de `idle`
  (la escala aplicada queda en `sprites.json`).
- Reduce a tiras horizontales webp: personajes 256 px por cuadro, jefes 320, portal y
  efectos 224, objetos 96–192, fondos 2048×512.

Los originales siguen en Drive; acá solo van las versiones livianas para el prototipo.
