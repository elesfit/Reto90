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
| 4.2 | Prueba de codificación y reproducción local, envío de video, selección de fotos protegida contra cargas tardías y controles móviles. |

## Procedencia y estado de pruebas

El archivo histórico incluye los HTML 3.x en historial, el HTML 4.0 en la raíz y las muestras de las seis colecciones. Incluye recursos de Reto90, fotos deportivas de muestra, dos fondos aportados para Performance y la colección oficial ELESFIT AWARDS 2027 / E01.

Se comprobó el renderizado de las 54 combinaciones en Qt WebEngine, el orden de las capas, el movimiento por elemento, la eliminación, el restablecimiento y la desactivación de kilos al cambiar la plantilla. Se generó un WebM de 72 cuadros a 720 × 1280. Para la demo 4.1 se codificó localmente esa secuencia a H.264 con FFmpeg y se empaquetó con el escritor MP4 de Estudio. Se verificó que los 72 cuadros decodificados coinciden con los de entrada.

El entorno de prueba carece de VideoEncoder. La generación de AVC directamente en el navegador y el uso desde Android físico siguen pendientes. El ZIP de Monolito se dividió en dos partes para el transporte al repositorio. Este registro cubre el editor independiente y sus muestras. No incluye cambios en el código de la app activa.

## Verificación de 4.2

Se ejecutaron las 54 combinaciones en cada uno de cuatro anchos de 320, 360, 390 y 412 px con altura de 800 px. No se detectó desbordamiento horizontal del documento. Se verificaron carga JPG, selección cancelada, entrada inválida, sustitución rápida, restablecimiento, cierre de exportación y doble toque. La prueba de envío usa un servicio simulado para comprobar éxito, falta de soporte, cancelación y permiso denegado.

La opción automática utilizó WebM al no existir VideoEncoder en Qt WebEngine. El clip de Rafi generado en la prueba se decodificó sin errores con FFmpeg, con 72 cuadros VP8 de 720 × 1280 en cuatro segundos. El reproductor del navegador sin pantalla no confirmó reproducción. La prueba del teléfono se mantiene como pendiente, incluida la codificación nativa de H.264. No hubo cambios en la app, Firebase, staging ni producción.

## 4.3 · Adaptador de datos E01

Se agregó un adaptador de solo lectura para las 18 plantillas sin modificar las entradas de Reto90. Se probaron 54 imágenes PNG con datos ficticios y diez casos de validación. También se verificó que la imagen no se entregue al vencer la sesión ni al cambiar los datos durante el render. Quedan fuera de esta prueba las cuentas reales, la entrega de premios oficiales y el dispositivo Android físico. El editor independiente continúa en modo manual.

## 4.4 · Piloto local de sesión

Se preparó un parche opcional para el compositor con nueve diseños, lectura actualizada de datos y doble consulta de acceso. Se aplicó en una copia temporal y se comprobó la sintaxis de ambos módulos. Pasaron 25 pruebas de Node y nueve exportaciones de 1080 × 1080 en Qt WebEngine con respuestas simuladas. No se probó el mapa completo autenticado. El editor independiente sigue en 4.3.

## 4.5 · Selector completo de prueba

Se añadieron nueve opciones al piloto local. Se comprobaron 18 imágenes cuadradas en Qt WebEngine, con 36 verificaciones simuladas de acceso, y pasaron 36 pruebas de Node. Se aplicó y revirtió el parche en una copia, comparando ambos archivos con los originales. La prueba del contenedor MP4 conservó los 72 cuadros de una fuente AVC de 720 × 1280 al decodificar con FFmpeg. No se ejecutó el codificador nativo Android ni se inició sesión en staging. Los resultados de MONOLITO siguen siendo muestras y la respuesta de EPS privado requiere verificación. El HTML manual permanece en 4.3.

## 4.6 · Integración opcional en el paquete de staging

Se incorporó el selector plegable al compositor de la copia generada y se mantuvo el otro piloto de publicación limitado a localhost. Se probaron el empaquetador y los módulos relevantes con una copia parcial del repo, configuración ficticia y 40 pruebas de Node. En Qt WebEngine se verificó una exportación de progreso de 1080 × 1920 y su cancelación al cerrar. Se corrigió la compatibilidad de los rectángulos redondeados y del selector de vibración en la copia de staging. No hubo despliegue, inicio de sesión, prueba de Android ni cambios de producción.
