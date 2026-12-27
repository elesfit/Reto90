# Mapa diagonal

## Tanda 1 · Referencia en `52bddcc`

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

## Tanda 2

[La segunda prueba](prueba-tanda2.png) muestra los ocho cuadros de cada tira sobre hueso y negro a escala 1:1. Las marcas rojas indican el apoyo. A la derecha, las flechas marcan dónde empieza la segunda copia de cada suelo. Abajo se comparan las tres paradas y los cuatro retratos a **72 px**. Para ver esas medidas, abrir el PNG al 100 %.

### Dibujo y movimiento

- En `hombre-camina.webp` suavicé las uniones de los codos y el lateral del short. Se conservan la pose, la secuencia y el apoyo. Tras recomprimir la tira pesa 109 726 bytes. La prueba y la tabla de la primera tanda documentan la versión anterior.
- La atleta usa el mismo dibujo de la lámina en todos los cuadros. Separé cabeza, coleta, tronco, brazos y zapatillas. La mirada se orienta hacia la derecha al caminar y la coleta acompaña el paso con un pequeño retraso.
- En el espectro se mueven la tela, las garras y los colgantes. Los relojes y carteles son de hueso y gris. El gigante respira con el pecho y sube los puños con las cadenas. Para el atleta oscuro conservé la cara, el pelo y la ropa de la lámina y animé el aura en otra capa.
- Los tres retratos nuevos son ilustraciones frontales hechas con ImageGen a partir de la referencia. También usé ImageGen para los ambientes. Para separar las piezas, animar, componer las paradas, ajustar los empalmes y medir los archivos usé JavaScript, Canvas y Sharp.
- Las semanas superada e incompleta comparten la geometría de la pendiente. La plataforma del jefe tiene un segundo nivel y un aro rojo. El centro superior de cada parada está en [medidas.json](medidas.json).

### Verificación

Revisé las filas claras y oscuras y la lectura de los retratos a tamaño de uso. Medí los 21 WebP de ambas tandas después de decodificarlos.

- Los 32 cuadros de atletas apoyan a 232 px. Los 32 de jefes apoyan a 290 px, tomando en el espectro la punta inferior de la tela. El margen mínimo contando las sombras es de 9 px. Todos cumplen los límites de dimensiones y peso.
- El canal alfa de las cuatro semanas coincide píxel por píxel. Los cuatro suelos son opacos y la primera y última fila de cada uno son idénticas. En los tres nuevos, los 648 px centrales quedan lisos en toda la altura.
- Falta probar la cadencia con el desplazamiento de la app y revisar los detalles más finos de las cadenas y del aura en un teléfono físico. Los golpes, festejos y derrotas quedan para la tanda 3.
