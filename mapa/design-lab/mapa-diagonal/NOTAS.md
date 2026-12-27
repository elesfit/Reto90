# Mapa diagonal · Tanda 1

Rama `codex/mapa-diagonal`, creada desde `claude/w1-pulido` en `0e3747e`. La referencia de cámara, luz, escala y estilo es la lámina aprobada en `5427fa6`. En [la lámina de referencia](lamina-prueba.png) se corrigió la tela del espectro a bordó y negro, con `#4D0F16` como referencia de tono. Se verificó que los píxeles fuera de la zona del espectro siguen iguales.

## Revisión

[La prueba de la tanda](prueba-tanda1.png) muestra los ocho cuadros de cada tira en orden de izquierda a derecha, a tamaño nativo, sobre hueso y negro. Las marcas junto a los pies indican la línea de apoyo. Abajo están el retrato a 256 y 72 px y las dos plataformas. Las flechas del lateral derecho señalan la unión de dos repeticiones del suelo. Las guías y los textos solo están en la prueba.

| Archivo | Cuadros | Tamaño por cuadro | Apoyo desde arriba | Bytes |
| --- | ---: | ---: | ---: | ---: |
| hombre-quieto.webp | 8 | 256 × 256 | 232 px | 97 676 |
| hombre-camina.webp | 8 | 256 × 256 | 232 px | 103 210 |
| jefe1-quieto.webp | 8 | 320 × 320 | 290 px | 147 514 |
| jefe1-retrato.webp | 1 | 512 × 512 | — | 38 956 |
| semana-pendiente.webp | 1 | 256 × 256 | — | 13 394 |
| semana-actual.webp | 1 | 256 × 256 | — | 14 594 |
| suelo-fase1.webp | 1 | 1080 × 1920 | — | 138 158 |

## Cómo se hicieron

- **Atleta.** Separé la cabeza, el tronco, la ropa, los brazos, las piernas y las zapatillas del dibujo aprobado. En la respiración, los pies quedan fijos. Para caminar hacia abajo y a la derecha, usé el mismo pelo y la misma cara con un giro fijo de la mirada. Articulé hombros, codos, caderas, rodillas y tobillos. El pie que avanza se eleva mientras el otro apoya. La tira admite reflejo horizontal.
- **Sillón.** Separé el respaldo, la manta y los brazos de la base fija. Los párpados se cierran lentamente y vuelven a abrirse. Para el retrato frontal usé ImageGen con la lámina como referencia.
- **Suelo.** Partí de una versión del barrio vacío creada con ImageGen. Alineé los cordones, ajusté la transición de las hojas en los laterales y desplacé el punto de repetición hasta un tramo continuo de vereda. La zona central queda libre. Reduje la paleta antes de comprimir en WebP sin pérdida para conservar la coincidencia exacta de los extremos.
- **Paradas.** Dibujé los dos estados con la misma geometría vectorial de piedra biselada. El centro de la superficie está en (128, 107). El aro y la superficie de la semana actual reciben luz roja.
- **Herramientas.** ImageGen para la ilustración y el ajuste localizado de la tela, JavaScript con Canvas y Sharp para las máscaras, la animación por piezas, las formas vectoriales, la composición, la codificación y las medidas.

## Comprobaciones y límites

Las [medidas](medidas.json) corresponden a los WebP decodificados. En cada cuadro se midió el margen contando toda la transparencia parcial, incluida la sombra. Para determinar el apoyo se tomó el borde inferior de la última fila de píxeles con alfa de al menos 128 sobre 255. El ancho de la cabeza se midió en la silueta superior del atleta, por encima de los hombros, con el mismo umbral.

- El ancho de la cabeza es de 82 px en los 16 cuadros. El apoyo se mantiene a 232 px en ambas tiras y a 290 px en los ocho cuadros del sillón.
- El menor margen de los recursos transparentes es de 11 px. Los siete archivos cumplen los límites de peso.
- Las dos plataformas tienen canales alfa idénticos. La primera y la última fila del suelo coinciden píxel por píxel y el suelo es opaco.
- Revisé las secuencias cuadro por cuadro y comparé el paso del último al primero. Falta comprobar la cadencia de la caminata con el desplazamiento real del mapa y la lectura en un teléfono físico. La integración en la app y las demás tandas quedan fuera de esta entrega.
