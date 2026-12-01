# Biblioteca multimedia ELESFIT — contrato inicial

## Datos comprobados

Origen: [exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset), commit `7455efae41b330c265e7cd4b78dfa848e7ce5ebd`. El JSON original contiene 1.324 filas; se importan solo ID, nombre, categoría, equipo y músculos (sin imágenes, GIF, URLs, identificadores multimedia ni instrucciones). La licencia y el aviso del origen distinguen los datos MIT de los recursos de Gym visual; se conserva el aviso MIT junto al catálogo. No utilizar los recursos de Gym visual. Los nombres originales están en inglés y las clasificaciones requieren revisión antes de publicarlas como recomendaciones clínicas o técnicas.

`mapa/data/exercise-catalog.json` contiene 1.324 IDs no consecutivos, prefijo `ef-ex-` más el ID de cuatro dígitos original. No renumerar ni reutilizar IDs; futuras traducciones y correcciones se añaden sin cambiar el ID. La variante de presentación `male`/`female` no implica restricción de acceso: 2.648 posiciones lógicas, no 2.648 archivos. Algunos nombres del origen describen una variante o una cámara; no agrupar registros automáticamente.

Importación reproducible: `node scripts/import-exercise-catalog.mjs /ruta/exercises.json 7455efae41b330c265e7cd4b78dfa848e7ce5ebd`. Verificar revisión y licencia antes de importar futuros commits.

## Recursos propios y revisión

El manifiesto `mapa/data/exercise-media.json` comienza vacío. Una entrada válida contiene `exerciseId`, `variant`, `revision` (entero positivo), `status: "approved"`, `owner: "ELESFIT"`. La entrada se incorpora únicamente después de verificar el ID, variante, derechos de uso, técnica del ejercicio, encuadre de cuerpo completo, calidad y que existen ambos archivos. No copiar automáticamente trabajos de la otra sesión. La ruta derivada es `assets/exercises/<exerciseId>/<variant>/v<revision>/video.mp4` y `poster.webp`. Nunca admitir URLs arbitrarias. Un video pendiente no se muestra; la rutina actual sigue siendo utilizable.

El almacenamiento inicial es un contrato de rutas, no un bucket creado ni una decisión de alojar miles de videos en Git. Para producción, verificar volumen, derechos, costes de CDN/almacenamiento y control de acceso antes de elegir el destino. Si la demostración es exclusiva del servicio, servirla con autorización backend y URL de corta duración (no incluir URLs firmadas en el catálogo público). Las fotos privadas del participante nunca pertenecen a esta biblioteca. No se ha contratado almacenamiento ni se han consumido créditos.

`exercise-catalog.js` indexa y filtra nombres, músculos, categorías y equipo, permite consultar disponibilidad por variante y carga los metadatos únicamente cuando la vista lo solicita. Los videos aprobados se montan individualmente con `preload="none"`; utilizar un póster optimizado, controles accesibles y no precargar vídeos en el service worker. A futuro medir la primera carga real, usar paginación/virtualización para la biblioteca y adaptar calidad al ancho de banda.

`reto-exercise-associations.js` asocia la rutina, posición, contexto gimnasio/casa y etiqueta exacta al catálogo, sin modificar el calendario ni la prescripción existente. En siete rutinas hay 76 posiciones, 12 ya asociadas a 8 IDs; 64 permanecen en revisión, incluyendo alternativas múltiples. Validar todas con el entrenador y confirmar la demostración antes de enlazar en la UI definitiva. No inferir equivalencia por similitud de nombre. Ningún video está aprobado ni publicado mediante este módulo.
