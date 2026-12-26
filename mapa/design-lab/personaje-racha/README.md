# Personaje de la racha y reacciones: encargo para pulir

`index.html` es un prototipo que funciona solo (abrirlo en el navegador). A Leandro le convence la idea, pero falta pulir. No está conectado a la app y no va en la versión del 3/1.

## Qué hay en el prototipo
- `KEY`: proporciones del cuerpo por día (1, 7, 14, 30, 60 y 90); los días intermedios se interpolan.
- `build()`: arma cuerpo, brazos, cresta y barra con cápsulas. `paint()`: las dibuja con un solo WebGL compartido y agrega los ojos en 2D.
- `celebrate()`: secuencia de sumar un día (dormido → salto con giro → bolita → pantalla roja → explosión → cae → número → barra → semana → botones).

## Lo que ya gustó: conservar
- Hecho de luz, sin contorno: blanco al centro, rojo al borde, se desvanece.
- Se pone más fuerte con la racha y levanta más peso.
- El orden de la secuencia de festejo.

## Lo que falta pulir
1. Volumen: el cuerpo es una mancha blanca; los músculos no se distinguen, sobre todo a los 60 y 90 días.
2. Manos: no se ve que agarren la barra, y la barra le tapa los ojos al subir.
3. Cara: más expresión con muy poco (solo ojos y cejas; probar una boca mínima).
4. Silueta: a los 30 días se ve bajo y ancho; cada etapa se tiene que reconocer solo por la silueta.
5. Peso: la barra tiene que sentirse pesada (anticipación, esfuerzo, rebote al apoyar).
6. Salto y explosión: transiciones más continuas, sin cambios bruscos de forma.
7. Versión corta del festejo, de unos 2 segundos, para los días comunes. La completa va el día 1, 7, 14, 30, 60 y 90.

## Reacciones: Fuerza, Fuego, Aplauso y Crack
Una propuesta anterior no gustó: objetos oscuros y realistas que a 28 px no se leían. Las nuevas tienen que parecer hechas de la misma luz que el personaje.
- Formas claras (blanco y rosado con borde rojo suave), una sola idea por ícono, de 2 a 4 piezas, silueta reconocible a 28 px. Sin caras, texto ni texturas.
- Fuerza: brazo flexionado con bíceps, o puño con barra. Fuego: la llama de la cresta del personaje. Aplauso: dos manos y tres rayitas de golpe. Crack: disco partido por un rayo.
- SVG escrito a mano, `viewBox="0 0 64 64"`, sin filtros ni imágenes. Movimiento al tocar en CSS, menos de 500 ms.
- Tienen que leerse sobre negro `#000`, gris `#1d1d1d`, rojo `#E6454D` (botón activo) y blanco (tema claro).
- Hoy los íconos están en `RX_ICON`, en `mapa/ui/comunidad.js`. No cambiar ese archivo todavía.

## Reglas
- Colores: `#000`, `#121212`, `#8C8C8C`, blanco, `#E6454D`, `#A13036` y mezclas entre ellos. Nada de amarillo, naranja, dorado, verde ni azul.
- Personaje original: no copiar a Duolingo, Calcifer ni a ningún otro.
- Sin librerías ni archivos externos. Fluido en un celular Android común; frenar cuando no se ve. Respetar `prefers-reduced-motion` y tener una imagen quieta si no hay WebGL.
- Todo lo visible en español rioplatense, sin prometer resultados.
- Trabajar solo dentro de `mapa/design-lab/personaje-racha/`, en una rama propia que salga de `claude/w1-personaje-racha`. Sin tocar `mapa/sw.js`, la app ni `main`, sin fusionar y sin publicar.

## Entrega
- `personaje.js`: `mountPersonaje(el, { dias, soloCabeza })` → `{ setDias(n), celebrar(desde, { corta }), destroy() }`.
- `reacciones.js`: `export const REACCIONES = { fuerza, fuego, aplauso, crack }`, cada una un texto SVG.
- `index.html` con: control de días, festejo completo y corto, las seis etapas a la misma escala, el personaje en 34 px, 112 px y grande, y las reacciones a 28 px y 96 px sobre los cuatro fondos.
- Capturas a 393 px y un video corto. Decir qué se probó y qué no.
