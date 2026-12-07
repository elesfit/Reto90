# Sprites del mapa (preparados)

Origen: carpeta de Drive «RETO 90 - SPRITES» (5 zips, 641 archivos). Se preparan en dos pasos:

1. `fuente/medir_escala.py <carpeta_extraida> fuente/medidas.json` mide, cuadro por cuadro,
   el tamaño de la cabeza respecto de `idle_01` (coincidencia de plantilla en varias escalas).
2. `fuente/preparar.py <carpeta_extraida> <esta_carpeta> fuente/medidas.json`.

Qué hace el script:
- Corrige el tinte violeta del pelo y la ropa en `hombre/walk`, `mujer/run` y `mujer/walk`
  (pasa los tonos violeta/magenta a castaño, sin tocar el rojo de la ropa).
- Iguala el tamaño cuadro a cuadro usando la cabeza (no la silueta, que cambia con los brazos
  o el trofeo). En las animaciones que arrancan paradas, el tamaño general se promedia con la
  altura del cuerpo, porque algunas tandas salieron con otras proporciones. Las poses
  acostadas sin cabeza reconocible no se tocan. Todas apoyan los pies en la misma línea.
  La escala aplicada a cada cuadro queda en `sprites.json`.
- Portal: el arco de piedra queda con el mismo ancho, alto (piso a hombro del arco) y piso en los cuatro estados
  (bloqueado, activo, se abre, abierto); solo cambia el interior.
- Jefes: los tres estados apoyan en el mismo piso.
- No exporta `climb` ni `escalar`: el mapa no tiene subidas.
- Reduce a tiras horizontales webp: personajes 256 px por cuadro, jefes 320, portal y
  efectos 224, objetos 96–192, fondos 2048×512.

Los originales siguen en Drive; acá solo van las versiones livianas para el prototipo.
