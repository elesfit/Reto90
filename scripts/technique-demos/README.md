# Demostraciones 2D ELESFIT · piloto

Personaje ilustrado original, dibujado con código (`render.html`), sin fotogramas ni trazos de terceros.
Las referencias externas se usaron solo como guía de encuadre (vista lateral, cuerpo completo, cámara fija) y de duración (una repetición, unos 4–5 s).

- Esqueleto con longitudes fijas (`L`) y cinemática inversa de dos huesos: el mismo personaje sirve para cualquier ejercicio.
- Cada demo es una función `draw(t)` y una línea de tiempo `[duración, desde, hasta]` que empieza y termina en la posición inicial.
- `node scripts/technique-demos/export.mjs` regenera `assets/exercises/<id>/male/v1/video.mp4` y `poster.webp`.

| Demo | ID del inventario | Variante exacta |
|---|---|---|
| `goblet` | `ef-ex-1760` | Sentadilla goblet con mancuerna |
| `row` | `ef-ex-0861` | Remo en polea sentado (polea baja) |
| `thrust` | `ef-reto-hip-thrust-banco` | Hip thrust en banco, peso corporal |

Estado: **piloto**. Se lista en `mapa/data/exercise-media-pilot.json` y los pasos escritos (borrador) en `exercise-steps-pilot.json`.
La app los usa solo en staging y Design Preview; producción sigue leyendo únicamente `exercise-media.json`.
