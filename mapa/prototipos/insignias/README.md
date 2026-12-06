# Prototipo: pantallas al ganar una insignia

- `../insignias-desbloqueo.html`: prototipo autónomo (abre sin servidor). Datos ficticios, no se conecta a la app.
- `fuente.html`: el mismo prototipo sin los assets; el build reemplaza `/*ASSETS*/` por `const SP=…` (sprites achievement, level_up, champion y victory del mapa horizontal) y `const BI=…` (las 30 PNG de 256 px de `mapa/assets/awards/monolito/assets/256/`).

Todas las insignias abren pantalla completa con fondo animado del color de cada insignia (brillo que late, un anillo suave y chispas, sin rayos). La insignia gira en 3D: se extruye apilando capas de su silueta (sin modelo 3D), con el reverso alineado a la silueta para que las ranuras coincidan con el canto y se puede arrastrar. Los controles de día se ganan directo, sin revisión (decisión de Leandro, 6/12). Tres intensidades: controles (días 1, 30, 60), fases y premios del grupo, y final (día 90, Finisher, podio). El modo «Con revisión» muestra primero «Revisión pendiente», como pide el EPS.

Pendiente de decidir: si Resiliencia se festeja en privado. No está integrado en `mapa/ui/eps-monolito-view.js`.

Desde el 6/12 (pedido de Leandro):
- Las de mayor nivel destacan: nivel 2 suma un brillo que recorre la insignia; el nivel máximo (día 90, Finisher, podio) entra de golpe con destello y sacudida, doble giro, halo, más chispas y doble confeti, y el título salta.
- Tamaños parejos: al cargar, cada PNG se recorta a su silueta y se reescala igual (los originales tienen márgenes distintos: Día 1 medía 117 px de alto y Top 5, 167).
- Reverso: placa del color de la insignia con borde y el logo ELESFIT (`assets/logo-elesfit.png`) grabado en la parte de abajo, sin color.
- Los sprites incluyen también `victory` (lo usa Top 5).
- Nitidez y relieve: la cara de la insignia usa los PNG de 1024 px recortados a la silueta y reducidos a 640 px (webp). `relieve-hires.py` (lee `hi/*-earned.png`, copia de `assets/1024/`) genera además dos pares de capas de relieve (brillo y sombra, con luz desde la izquierda y desde la derecha) a partir de la luminancia y el borde; al girar, la app mezcla esas capas según el ángulo y la luz parece moverse sobre los detalles. Salida: `const HI=…` que reemplaza `/*HIRES*/` en `fuente.html`.
