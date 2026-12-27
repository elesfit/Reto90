# Personaje de la racha y reacciones: encargo para pulir

> **Aprobado por Leandro el 27/12: el personaje es Ráfaga, versión «cara oscura».** Llama roja con cara bordó casi negra y ojos blancos de luz, sin pupila ni boca. Punta en S, base redonda, luz en el piso. Seis etapas (1, 7, 14, 30, 60 y 90) y racha en cero: gris, apagada, ojos cerrados. La apariencia está cerrada: no se rediseña.
> Lo que más abajo contradiga esto (centro claro, ojos oscuros, dibujo en WebGL) quedó viejo. Del `index.html` de esta carpeta sirve el ritmo del festejo, no el dibujo. Las reacciones ya están rehechas en este estilo.

`index.html` es un prototipo que funciona solo (abrirlo en el navegador). A Leandro le convence la idea, pero falta pulir. No está conectado a la app y no va en la versión del 3/1.

**Cambio del 27/12 (decisión de Leandro): sin barra, sin cuerpo y sin músculos.** Es una sola forma simple, una llama con ojos que se hace más grande, como en Duolingo o TikTok. Reemplaza el encargo anterior.

## Qué hay en el prototipo
- `KEY`: tamaño, alto, lenguas de fuego y ojos por día (1, 7, 14, 30, 60 y 90); los días intermedios se interpolan.
- `FS`: la llama entera, dibujada en un WebGL compartido. `paint()`: la pinta y agrega los ojos en 2D.
- `celebrate()`: dormida → salto con giro → bolita → pantalla roja → explosión → cae → número → semana → botones.

## Lo que se conserva
- Una sola silueta, que se lee en chiquito. Sin cuerpo, brazos ni objetos.
- Rojo vivo que domina; blanco solo en el centro. Borde de luz, sin contorno.
- Tiene que parecer fuego: lenguas que suben, se doblan y sueltan llamitas.

## Lo que falta pulir
0. **Apariencia (lo primero).** A Leandro le gusta el personaje; quiere que se vea mejor terminado y más propio: silueta, ojos, volumen, luz y calidad del fuego. No es un pedido de más comportamientos ni de accesorios. Primero van 3 propuestas quietas y él elige; recién después se anima.
1. Fluidez en un celular Android común.
2. Salto y explosión: transiciones más continuas.
3. Versión corta del festejo, de unos 2 segundos, para los días comunes. La completa va el día 1, 7, 14, 30, 60 y 90.
4. Imagen quieta para cuando no hay WebGL.

## Reacciones: Fuerza, Fuego, Aplauso y Crack

**Ejemplo de base: `reacciones-ejemplo.html`** (27/12, falta que Leandro lo apruebe). Son las hermanas de Ráfaga: fuego rojo, cara bordó oscura, borde fino de luz y ojos blancos, sin boca. Fuerza es una pesa rusa decidida; Fuego, una Ráfaga chiquita; Aplauso, dos manos contentas; Crack, una estrella que guiña el ojo.

**Pedido de Leandro (27/12): que cada una se distinga.** Comparten cara oscura y ojos de luz; cambia el material: Fuerza, hierro gris; Fuego, rojo vivo; Aplauso, blanco de luz; Crack, bordó con borde blanco. Las termina Codex a partir de este ejemplo, después de Ráfaga. Falta resolver Aplauso sobre fondo blanco, donde casi desaparece.
Una propuesta anterior no gustó: objetos oscuros y realistas que a 28 px no se leían. Las nuevas tienen que parecer hechas de la misma luz que el personaje.
- Una sola idea por ícono, silueta reconocible a 28 px y una carita mínima. Un material distinto por fuera, cara oscura y ojos de luz. Sin texto ni texturas.
- Cada una se mueve según su carácter: la pesa cae y rebota, la llama se estira, las manos chocan dos veces, la estrella gira.
- SVG escrito a mano, `viewBox="0 0 64 64"`, sin filtros ni imágenes. Movimiento al tocar en CSS, menos de 700 ms.
- Tienen que leerse sobre negro `#000`, gris `#1d1d1d`, rojo `#E6454D` (botón activo) y blanco (tema claro).
- Hoy los íconos están en `RX_ICON`, en `mapa/ui/comunidad.js`. No cambiar ese archivo todavía.

## Reglas
- Colores: para la llama, además, el rojo vivo `#FF303B`. El resto: `#000`, `#121212`, `#8C8C8C`, blanco, `#E6454D`, `#A13036` y mezclas entre ellos. Nada de amarillo, naranja, dorado, verde ni azul.
- Personaje original: no copiar a Duolingo, Calcifer ni a ningún otro.
- Sin librerías ni archivos externos. Fluido en un celular Android común; frenar cuando no se ve. Respetar `prefers-reduced-motion` y tener una imagen quieta si no hay WebGL.
- Todo lo visible en español rioplatense, sin prometer resultados.
- Trabajar solo dentro de `mapa/design-lab/personaje-racha/`, en una rama propia que salga de `claude/w1-personaje-racha`. Sin tocar `mapa/sw.js`, la app ni `main`, sin fusionar y sin publicar.

## Entrega
- `personaje.js`: `mountPersonaje(el, { dias, soloCabeza })` → `{ setDias(n), celebrar(desde, { corta }), destroy() }`.
- `reacciones.js`: `export const REACCIONES = { fuerza, fuego, aplauso, crack }`, cada una un texto SVG.
- `index.html` con: control de días, festejo completo y corto, las seis etapas a la misma escala, el personaje en 34 px, 112 px y grande, y las reacciones a 28 px y 96 px sobre los cuatro fondos.
- Capturas a 393 px y un video corto. Decir qué se probó y qué no.
