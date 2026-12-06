# Prototipo: pantallas al ganar una insignia

- `../insignias-desbloqueo.html`: prototipo autónomo (abre sin servidor). Datos ficticios, no se conecta a la app.
- `fuente.html`: el mismo prototipo sin los assets; el build reemplaza `/*ASSETS*/` por `const SP=…` (sprites achievement, level_up, champion y victory del mapa horizontal) y `const BI=…` (las 30 PNG de 256 px de `mapa/assets/awards/monolito/assets/256/`).

Todas las insignias abren pantalla completa con fondo animado (rayos que giran, brillo que late, anillos y chispas). Tres intensidades: controles (días 1, 30, 60), fases y premios del grupo, y final (día 90, Finisher, podio). El modo «Con revisión» muestra primero «Revisión pendiente», como pide el EPS.

Pendiente de decidir: si los controles de día pasan por revisión y si Resiliencia se festeja en privado. No está integrado en `mapa/ui/eps-monolito-view.js`.
