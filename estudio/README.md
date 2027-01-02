# ELESFIT Estudio 4.3
[Preparar Estudio 4.6 para staging](integracion/STAGING.md)

[Piloto local 4.5 y pruebas de sesión](integracion/README.md#piloto-local-con-sesión--45)

[Integración E01 y pruebas](integracion/README.md) · [Vista de las 18 muestras](muestras/ELESFIT-E01-Prueba-43.jpg)

Editor independiente para historias, publicaciones y stickers. Descargá [el HTML completo](ELESFIT-Estudio-v4.3.html) y abrilo en Chrome. Las fuentes, los gráficos, las fotos de muestra y las miniaturas están incluidos. No necesita servidor. Los cambios se descartan al cerrar.

[Catálogo de los 18 diseños](muestras/ELESFIT-18-Plantillas.jpg) · [Video de ejemplo](muestras/ELESFIT-Estudio-4.2-Rafi.webm) · [Registro de cambios](CAMBIOS.md)

[Guía de Android y prueba de video](MOVIL.md)

## Edición desde el teléfono

1. Abrí «18 plantillas», seleccioná un diseño y elegí 9:16, 4:5 o 1:1.
2. Revisá los datos. Para usar tu foto, entrá en Photo → Silueta o Pie de foto y abrí «Fondo y encuadre».
3. Tocá un texto del lienzo o agregá uno con «+ Texto». Arrastrá la capa, cambiá su tamaño o elegí el color. Los valores se editan desde Datos.
4. Agregá stickers desde Rafi. «Al fondo» y «Al frente» cambian el orden entre las capas agregadas. El diseño base queda debajo. Cada plantilla y formato conserva su propia distribución durante la sesión.
5. Elegí Subir, Aparecer, Latido o Flotar y un inicio para cada elemento. En Animar, elegí «Solo capas» o combiná las capas con un efecto general. Sin efectos activos, «Solo capas» genera un video estático.
6. Guardá PNG o elegí una duración y exportá video. Revisá el formato indicado al terminar. La transparencia de Tinta se conserva en el PNG. Los videos usan fondo opaco.

## Alcance

Las seis colecciones son Performance, Signature, Rafi, Monolito, Photo y Recap. Hay tres plantillas por colección. Los PNG se generan a 1080 px de ancho. El video es silencioso a 720 px de ancho y 18 cuadros por segundo. Se intenta MP4 mediante WebCodecs y H.264. En navegadores sin codificador compatible se intenta WebM mediante WebP. Los archivos grandes y la codificación pueden demandar memoria y tiempo en el teléfono.

Este prototipo no lee cuentas, resultados, permisos ni datos de Firebase. No concede premios ni puntos EPS. Las confirmaciones son manuales y los valores precargados son ejemplos. Los kilos se desactivan al cambiar de diseño. La galería usa miniaturas fijas. La concesión real de premios, el ranking, el consentimiento y la verificación del puntaje quedan pendientes de la integración.

## Mantenimiento

El editor se guarda en una carpeta independiente sobre la base del compositor 50998cd. No se conecta con el menú, el service worker ni el despliegue de Reto90. El HTML 4.0 es la fuente local de recursos de la compilación. Conservá ese archivo sin cambios. La versión 4.3 generada funciona sola.

Desde esta carpeta ejecutá `python3 src/build.py` para reconstruir el HTML. Editá la interfaz y el motor de dibujo en `src/editor.html.in` y el exportador AVC en `src/mp4.js`.

## Verificación

- Para ejecutar también las pruebas móviles, generá un HTML local con `python3 tests/prepare.py --mobile prueba-movil.html` y abrilo en un navegador. La consola debe mostrar «PASS móvil». La prueba simula la API de compartir, no abre aplicaciones externas y recorre cuatro anchos en un iframe.

- Ejecutá `python3 tests/prepare.py` y abrí el archivo temporal prueba-local.html en un navegador. La consola debe mostrar «PASS 54 + capas». El script recorre las 18 plantillas en los tres tamaños y prueba controles de privacidad, orden, movimiento y restablecimiento.
- Para probar el contenedor con Node y FFmpeg, usá `node tests/mp4.cjs muestras/ELESFIT-Estudio-4.1-Demo.mp4 prueba.mp4`. Se verifican la cantidad de cuadros y la igualdad de los fotogramas decodificados.
- Para recuperar el ZIP de Monolito, uní sus partes en orden con `cat muestras/ELESFIT-Monolito-23-PNG.zip.part0{0,1} > Monolito.zip` en Bash. Los demás ZIP se abren directamente.
- Verificá las copias registradas mediante `sha256sum -c SHA256SUMS` en Linux.

Antes de integrar, probar en Android físico la edición táctil, selección de fotos, cancelación, descarga y menú de compartir. Verificar la ruta nativa de VideoEncoder en un dispositivo con AVC y comprobar la reproducción del MP4 en el destino.
