# Prototipo: pantallas al ganar una insignia

- `index.html`: el prototipo. Carga por `fetch` `insignias-assets.json` (las 30 PNG de 256 px) e `insignias-hires.json` (cara de 640 px y mapa de relieve de cada insignia); se abre con un servidor local (`python3 -m http.server` en esta carpeta). Datos ficticios, no se conecta a la app.

Todas las insignias abren pantalla completa con fondo animado del color de cada insignia (brillo que late, un anillo suave y chispas, sin rayos). La insignia gira en 3D: se extruye apilando capas de su silueta (sin modelo 3D), con el reverso alineado a la silueta para que las ranuras coincidan con el canto y se puede arrastrar. Los controles de día se ganan directo, sin revisión (decisión de Leandro, 6/12). Tres intensidades: controles (días 1, 30, 60), fases y premios del grupo, y final (día 90, Finisher, podio). El modo «Con revisión» muestra primero «Revisión pendiente», como pide el EPS.

Pendiente de decidir: si Resiliencia se festeja en privado. No está integrado en `mapa/ui/eps-monolito-view.js`.

Desde el 6/12 (pedido de Leandro):
- Las de mayor nivel destacan: nivel 2 suma un brillo que recorre la insignia; el nivel máximo (día 90, Finisher, podio) entra de golpe con destello y sacudida, doble giro, halo, más chispas y doble confeti, y el título salta.
- Tamaños parejos: al cargar, cada PNG se recorta a su silueta y se reescala igual (los originales tienen márgenes distintos: Día 1 medía 117 px de alto y Top 5, 167).
- Reverso: placa del color de la insignia con borde y el logo ELESFIT (`assets/logo-elesfit.png`) grabado en la parte de abajo, sin color.
- Los sprites incluyen también `victory` (lo usa Top 5).
- Nitidez y relieve: la cara de la insignia usa los PNG de 1024 px recortados a la silueta y reducidos a 640 px (webp). `relieve-hires.py` (lee `hi/*-earned.png`, copia de `assets/1024/`) genera la cara y un mapa de relieve compacto (pendientes en R y G, silueta en B); el navegador calcula con él las capas de brillo y sombra para luz desde la izquierda y la derecha, y al girar las mezcla según el ángulo. Salida: `insignias-hires.json`.
- Reverso: frase corta grabada de cada insignia sobre el logo (por ejemplo, Día 1 «Acá empieza todo», Champion «Nadie cumplió mejor», Compañerismo «Nadie llega solo»). Las 15 están en `index.html`, campo `ph`.
- Zoom: botón +, doble toque, rueda del mouse o pellizco (hasta 2,2x).
- La versión de 5,7 MB en un solo archivo no se veía en el celular de Leandro; ahora la página pesa 49 KB y carga los datos aparte (2,9 MB en total).
- Canto cerrado: `contorno.py` saca el contorno de cada insignia (con sus muescas) y lo guarda en `insignias-hires.json` (`p`). El canto se arma con una cara por tramo del contorno, sombreada según su orientación; ya no son capas sueltas, así que de perfil la insignia se ve sólida.
- Sombra en el piso, que se achica al ponerla de perfil y acompaña la flotación y el zoom.
- Zoom con pellizco en toda la pantalla de la insignia (también gestos de Safari en iPhone); doble toque y rueda del mouse siguen funcionando. Se sacó el botón +.
- Resiliencia (decisión de Leandro): la pantalla muestra «Solo vos ves esta insignia hasta que decidas compartirla.»; el anuncio al grupo va solo con consentimiento.
- Aura: brillo que sigue la silueta de cada insignia, en su color, generado en el navegador (sombra difusa del contorno). Es un plano dentro de la insignia 3D (en el medio de su espesor), así que gira con ella y coincide con su forma desde cualquier ángulo. Late suave, más intensa en el nivel máximo y más tenue en los controles.
- Sin personaje (decisión de Leandro): se sacaron los sprites del mapa de todas las pantallas; la carga baja a 1,6 MB.
- Foco de luz: un resplandor muy sutil y redondeado (sin forma de cono) baja desde arriba sobre la insignia y deja un reflejo en el piso, en su color; más tenue en los controles y más intenso en el nivel máximo.
- Sin texto de ayuda para girar o pellizcar (decisión de Leandro: suma ruido).
- Compartir (historia 9:16): fondo y aura del color de la insignia, la insignia con su aura y un reflejo en el piso, su nombre y su frase, el avance de la colección (15 puntos y «N de 15 insignias»), el logo del 90 con «EDICIÓN 2027» y «elesfit.com.ar/Reto90». Todo dentro de la zona segura de Instagram (13 % libre arriba y abajo). Sin nombre ni datos personales o de salud.
- Reverso: frase, logo ELESFIT y «RETO 90 · 2027» grabado debajo, como sello de edición (decisión de Leandro).
