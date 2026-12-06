# Prototipo: pantallas al ganar una insignia

- `../insignias-desbloqueo.html`: prototipo autónomo (abre sin servidor). Datos ficticios, no se conecta a la app.
- `fuente.html`: el mismo prototipo sin los assets; el build reemplaza `/*ASSETS*/` por `const SP=…` (sprites achievement, level_up, champion y victory del mapa horizontal) y `const BI=…` (las 30 PNG de 256 px de `mapa/assets/awards/monolito/assets/256/`).

Todas las insignias abren pantalla completa con fondo animado del color de cada insignia (brillo que late, un anillo suave y chispas, sin rayos). La insignia gira en 3D: se extruye apilando capas de su silueta (sin modelo 3D), con el reverso alineado a la silueta para que las ranuras coincidan con el canto y se puede arrastrar. Los controles de día se ganan directo, sin revisión (decisión de Leandro, 6/12). Tres intensidades: controles (días 1, 30, 60), fases y premios del grupo, y final (día 90, Finisher, podio). El modo «Con revisión» muestra primero «Revisión pendiente», como pide el EPS.

Pendiente de decidir: si Resiliencia se festeja en privado. No está integrado en `mapa/ui/eps-monolito-view.js`.
