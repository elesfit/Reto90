# Mapa diagonal · Prueba de cámara

La rama `codex/mapa-diagonal` parte de `claude/w1-pulido` en `0e3747e`.

## Listo para revisión

[La lámina de prueba](lamina-prueba.png) es un PNG de 1024 × 1536 px. Arriba están el hombre y la mujer, en el centro el sillón y el espectro, y abajo el gigante de piedra y el atleta oscuro. Los seis están quietos sobre una propuesta de suelo de la fase 1, el barrio de noche. Comparten la escala de escena y los jefes tienen mayor tamaño que los atletas.

## Herramientas y referencias

Usé el generador de imágenes de OpenAI (ImageGen) para dibujar la escena completa. Revisé las seis tiras originales de `mapa/prototipos/mapa-sprites/`. Adjunté al generador las de los dos atletas y los tres primeros jefes. Para el jefe final usé al hombre como modelo y describí los rasgos de su versión oscura, incluida el aura roja. Verifiqué el formato y las dimensiones con ImageMagick.

## Qué falta validar

La inclinación de unos 45° y la escala se ajustaron a ojo. Conviene revisar en especial cuánto se ve de la parte superior del sillón y si el atleta oscuro conserva suficiente parecido con el original. El suelo está integrado en la lámina. Todavía falta preparar y probar su repetición vertical.

Quedan pendientes la aprobación de la cámara y, después, las tiras animadas, los retratos, los suelos independientes, las paradas, la lámina final y `medidas.json`. Las líneas de apoyo, los márgenes, la transparencia y los límites de peso de cada WebP se verificarán al preparar los cuadros individuales.
