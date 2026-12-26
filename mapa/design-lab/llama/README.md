# Lab · Llama de racha (`mapa/design-lab/llama/`)

Prototipo aislado de la llama de racha animada para **Reto ELESFIT 90**, sin dependencias externas ni cambios fuera de esta carpeta.

## Archivos

- `llama.js`: módulo ES con `mountFlame(elemento, { size, intensity, lit })` → `{ setIntensity, destroy }`, más utilidades opcionales `STREAK_INTENSITY` e `intensityForDays(days)`.
- `index.html`: demo en 393 px con los tres tamaños (`112×140`, `104×130`, `22×27`), los cinco niveles de intensidad lado a lado (`0.15`, `0.35`, `0.55`, `0.75`, `1.00`), racha en `0` (`#8C8C8C` sin animación) sobre negro y sobre tarjeta de vidrio, y ampliación 4× de `22×27`.
- `captura-demo-393.png`: captura de la demo a 393 px CSS (2× DPR).
- `captura-22x27-ampliada.png`: captura ampliada 4× del SVG `22×27` (encendida y racha en `0`).
- `demo-393px.mp4`: video continuo de 16 segundos sin cortes (30 fps) a 393 px de ancho mostrando los tamaños grandes y los cinco niveles lado a lado.

## Uso rápido

```js
import { mountFlame, intensityForDays } from "./llama.js";

const ctrl = mountFlame(container, {
  size: "112x140",          // "112x140" | "104x130" | "22x27" | { width, height, webgl, sparks }
  intensity: intensityForDays(30), // 1-6d: 0.15, 7d: 0.35, 30d: 0.55, 60d: 0.75, 90d: 1.0
  lit: true                 // false -> contorno gris #8C8C8C quieto
});

ctrl.setIntensity(0.75);
// Al desmontar / cerrar modal:
ctrl.destroy();
```

## Peso del archivo

- `llama.js`: **31.077 bytes** (~30,3 KB sin minificar) / **10.598 bytes** (~10,3 KB con gzip).
- Cero dependencias, cero imágenes, cero fuentes externas requeridas por el módulo.

## Detalles técnicos implementados

- **Alfa premultiplicado (`premultipliedAlpha: true`)**: donde no hay calor ni halo, el píxel es `(0, 0, 0, 0)`. No genera borde oscuro sobre tarjetas de vidrio.
- **Canvas expandido sin mover el layout**: el canvas ocupa `190% × 175%` centrado sobre la caja nominal (`112×140` / `104×130`), con máscara suave a `0.0` antes de los bordes para que ni el halo ni las chispas se corten.
- **Apariencia rubí-vidrio esculpida y movimiento ascendente**: base redonda anclada y fundida suavemente abajo; cresta superior barrida en S hacia arriba-derecha, muesca izquierda viva, pliegue interior en S sombreado, normales 3D en tiempo real con reflejos especulares nítidos, corazón blanco esculpido en gota que irradia luz hacia las paredes rubí, volutas superiores y chispas muy finas con velocidades inconmensurables (`1.0`, `1.43`, `1.87`). El SVG `22×27` y la racha en `0` replican exactamente la misma silueta.
- **Paleta estricta**: solo `#000` (únicamente para sombra interna del relieve 3D, nunca hacia el borde exterior), `#A13036`, `#E6454D`, `#FFFFFF` (cero amarillo, dorado, naranja, verde ni azul) y `#8C8C8C` en racha `0`.
- **Android y estabilidad**: usa `highp` si está disponible (`mediump` de respaldo), ruido hash sin `sin()`, flujo advectado evaluado una sola vez por píxel, `uTime` arranca en `0` al montar (con envolvente cada 3600 s), resolución limitada a `DPR <= 2`, tope de **30 fps**, pausa automática con `IntersectionObserver` y `visibilitychange`, cuadro quieto con `prefers-reduced-motion: reduce`, paso automático al SVG si se pierde el contexto WebGL (`webglcontextlost`) y liberación explícita con `WEBGL_lose_context` + borrado de buffer/programa en `destroy()`.

## Medición de cuadros por segundo (aclaración honesta)

- **Equipo donde se midió:** máquina virtual remota **Linux x86_64** (4 vCPU Intel Xeon @ 2.30 GHz, sin GPU física) corriendo **Google Chrome headless con WebGL por software (SwiftShader)** — **esto NO cuenta como prueba en un celular Android real**.
- **Con 1 llama activa (`112×140` con chispas, uso real en la app):** el loop principal midió **57,4 fps** de `requestAnimationFrame`, con el render del shader limitado a **30 fps** exactos (`FRAME_MS = 1000 / 30`).
- **Con las 8 llamas WebGL simultáneas de la demo:** **12 fps** en SwiftShader por CPU (limitado por emular 8 shaders 3D a la vez sin GPU).
- **Cómo se grabó `demo-393px.mp4`:** capturado a 393 px CSS avanzando el reloj virtual en pasos exactos de `1/30 s` (480 cuadros reales del shader sin cortes = 16,0 s) para mostrar el movimiento real de 30 fps sin tirones del renderizador por CPU.

## Qué NO se pudo probar en este entorno

- **Celular Android real de gama media** (GPU Adreno/Mali real, consumo de batería, temperatura y comportamiento en `mediump` físico).
- **WebView nativo de Android / Capacitor y Safari en iOS** (incluyendo pérdidas reales de contexto al volver del segundo plano).
- **Pruebas táctiles en pantalla física** ni comportamiento real del ahorro de batería del sistema operativo.
