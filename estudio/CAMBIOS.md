# Registro de Estudio · 2 de enero de 2027

| Versión | Entrega |
| --- | --- |
| 3.0 | Performance. Marca, Última serie y Ascenso. |
| 3.1 | Signature. Serie, Tramo y Huella. Fondos alternativos para Marca y Última serie. |
| 3.2 | Rafi. Encendido, Semana y Volví. Nueve niveles de racha y semana final de seis días. |
| 3.3 | Monolito. Relieve con 15 insignias, Podio provisional y Firma con la insignia FINISHER. |
| 3.4 | Photo y Recap. Silueta, Pie de foto, Tinta, Balance, Constelación y Puntaje. |
| 4.0 | Galería, 13 stickers, capas de texto y tres efectos generales. Exportación PNG y WebM. |
| 4.1 | Orden de capas agregadas, controles táctiles, cuatro movimientos independientes con inicio configurable, opción de MP4 y alternativa WebM. |

## Procedencia y estado de pruebas

El archivo histórico incluye los HTML 3.x en historial, el HTML 4.0 en la raíz y las muestras de las seis colecciones. Incluye recursos de Reto90, fotos deportivas de muestra, dos fondos aportados para Performance y la colección oficial ELESFIT AWARDS 2027 / E01.

Se comprobó el renderizado de las 54 combinaciones en Qt WebEngine, el orden de las capas, el movimiento por elemento, la eliminación, el restablecimiento y la desactivación de kilos al cambiar la plantilla. Se generó un WebM de 72 cuadros a 720 × 1280. Para la demo 4.1 se codificó localmente esa secuencia a H.264 con FFmpeg y se empaquetó con el escritor MP4 de Estudio. Se verificó que los 72 cuadros decodificados coinciden con los de entrada.

El entorno de prueba carece de VideoEncoder. La generación de AVC directamente en el navegador y el uso desde Android físico siguen pendientes. El ZIP de Monolito se dividió en dos partes para el transporte al repositorio. Este registro cubre el editor independiente y sus muestras. No incluye cambios en el código de la app activa.
