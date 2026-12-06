# Recursos para el mapa del Reto ELESFIT 90

Guía para generar con ChatGPT (u otra herramienta) todo lo que falta del mapa horizontal. Cada sección tiene los prompts listos para copiar, en inglés porque los generadores responden mejor así.

Prototipo actual: `mapa/prototipos/recorrido-horizontal.html` (rama `claude/mapa-recorrido-horizontal`).

---

## 0. Reglas para todo lo que generes

Para que todo combine con los personajes que ya tenés:

- **Adjuntá siempre una imagen de referencia**: el personaje que corresponda o, para fondos y jefes, una captura del hombre o la mujer. Así mantiene el estilo chibi pixel art.
- **Formato:** PNG con **fondo transparente**. Si no te da transparencia, pedí un fondo **magenta puro (#FF00FF) y plano**, que es el que mejor se recorta.
- **Animaciones:** **8 cuadros**, cada uno en un PNG aparte de **1024×1024**, personaje mirando a la derecha, **pies siempre en la misma línea**, misma escala que la referencia.
- **Sin cuadros interpolados:** solo cuadros dibujados. Los interpolados salen borrosos y no los uso.
- **Nada pegado al personaje** (rocas, piso, sombras grandes) y **nada que toque los bordes** de la imagen.
- **Sin texto, logos ni marcas de agua.**
- **Paleta:** negro, rojo de marca **#E6454D**, blanco y tonos cálidos.

### Cómo entregármelo

Un ZIP con esta estructura de carpetas (los nombres en minúscula y sin espacios):

```
hombre/<animacion>/<animacion>_01.png … _08.png
mujer/<animacion>/<animacion>_01.png … _08.png
jefes/<jefe>/<estado>/<estado>_01.png … _08.png
fondos/<zona>/<capa>.png
retratos/hombre.png, retratos/mujer.png
```

Si el ZIP pesa más de 25 MB, partilo en varias partes como la vez anterior.

---

## 1. Fondo del mapa

Fondos **en capas** que se mueven a distinta velocidad al deslizar (efecto parallax). Son **3 capas por cada una de las 4 zonas**, 12 imágenes en total.

| Zona (carpeta) | Semanas | Tema |
| --- | --- | --- |
| `fase1` | 1 a 4 | Barrio de noche, calle con gimnasio de barrio y luces cálidas |
| `fase2` | 5 a 8 | Zona industrial o gimnasio grande: más rojo, más intensidad |
| `fase3` | 9 a 12 | Sendero de montaña al atardecer rojo, rocas: la fase más dura |
| `final` | 13 | Estadio o podio con reflectores rojos, para el jefe final |

**Las 3 capas de cada zona:**

1. **`lejana.png`:** cielo y horizonte (siluetas de ciudad o montañas). Sin transparencia.
2. **`media.png`:** edificios, árboles o rocas, con fondo transparente.
3. **`cercana.png`:** suelo y objetos de primer plano en la parte de abajo, con fondo transparente.

**Medidas:** 4096×1024 px, que empalmen de izquierda a derecha (seamless).

**No dibujes el camino:** el camino, los días y los jefes los pongo yo encima, porque reaccionan a los datos. Por eso la franja del medio tiene que quedar tranquila.

### Prompt base

Cambiá `[THEME]` y `[LAYER]` en cada pedido:

```
2D side-scrolling game background layer, [THEME]. [LAYER]. Same chibi pixel-art style as the attached character, dark moody palette with black, deep red (#E6454D) accents and warm highlights. Wide panoramic 4096x1024 PNG, horizontally seamless (left and right edges match so it can tile), keep the middle horizontal band calm and low-contrast (a path will be drawn there), no characters, no text, no logos.
```

**Valores de `[LAYER]`:**

- Lejana: `Far layer: sky and distant horizon silhouettes, no transparency`
- Media: `Middle layer: buildings, trees or rocks, transparent background`
- Cercana: `Near layer: ground and foreground props only along the bottom edge, transparent background`

**Valores de `[THEME]`:**

- **Fase 1:** `night city street in a small neighborhood, a small local gym with a glowing red sign shape (no letters), warm street lights, parked bikes`
- **Fase 2:** `industrial district at night, big warehouse gym with large windows, metal structures, red neon light shapes (no letters), more intense atmosphere`
- **Fase 3:** `mountain trail at red sunset, rocky cliffs, pine trees, steep hills, dramatic sky`
- **Final:** `sports stadium at night with red spotlights, a victory podium in the distance, confetti in the air, epic atmosphere`

---

## 2. Jefes (lo más importante que falta)

Hoy los jefes son símbolos. Con ilustraciones animadas el mapa pasa a sentirse un juego de verdad.

**Cuáles:** 4 jefes, uno por fase y el final. Los jefes semanales siguen como símbolos (ver la sección 4, «Portal semanal», si querés reemplazarlos también).

**Estados de cada jefe** (8 cuadros cada uno):

| Estado (carpeta) | Cuándo se ve |
| --- | --- |
| `quieto` | La semana del jefe, esperando |
| `golpe` | Cuando el personaje lo ataca (al tocarlo en su semana) |
| `derrotado` | Cuando superás la semana; se desvanece o se rinde |

**Diseño sugerido** (que representen lo que hay que vencer en cada fase):

| Jefe (carpeta) | Idea |
| --- | --- |
| `fase1` | **La Pereza:** un sillón gigante con brazos y cara de sueño, envuelto en una manta |
| `fase2` | **La Excusa:** una sombra roja que cambia de forma, con relojes y carteles (sin letras) flotando alrededor |
| `fase3` | **El Cansancio:** un gigante de piedra pesado, con cadenas, en la montaña |
| `final` | **El Viejo Yo:** una versión oscura y desganada del personaje, más grande, rodeada de energía roja |

### Prompt base de jefe

```
Using the attached character as the style reference (same chibi pixel-art style, line weight and shading), create a game boss: [BOSS DESCRIPTION]. Sprite animation "[STATE]": 8 frames, each frame a separate 1024x1024 PNG with a fully transparent background, boss facing left (toward the player), feet on the same baseline in every frame, same scale in every frame, boss about 1.5 times taller than the attached character, nothing touching the frame edges, palette black, deep red #E6454D and warm highlights, no text.
```

**Valores de `[STATE]`:**

- `quieto`: `idle breathing, slightly menacing`
- `golpe`: `getting hit, recoiling backwards, then recovering`
- `derrotado`: `defeated, collapsing and dissolving into red particles`

**Valores de `[BOSS DESCRIPTION]`:**

- **Fase 1:** `"Laziness", a giant sleepy armchair monster with arms and a drowsy face, wrapped in a blanket`
- **Fase 2:** `"The Excuse", a shape-shifting red shadow creature with floating clocks and blank signs around it`
- **Fase 3:** `"Fatigue", a heavy stone giant with chains, standing on a mountain path`
- **Final:** `"The Old Self", a darker, tired, oversized version of the attached character, surrounded by red energy`

---

## 3. Animaciones nuevas del personaje

Para **hombre y mujer**: hacé primero una y usá la otra como referencia de la acción. Ordenadas por lo que más aportan:

| # | Animación (carpeta) | Para qué sirve en el mapa |
| --- | --- | --- |
| 1 | `checkin` | Se saca una foto o manda un mensaje con el celular. Va en el jefe del domingo, que pide el check-in |
| 2 | `comida` | Come de un plato o un bowl sano. Para el hábito de comida, la mitad de cada día cumplido |
| 3 | `levantarse` | Se cae y se vuelve a parar. Para cuando una semana no se superó: el mensaje es «seguí», no «perdiste» |
| 4 | `saludo` | Saluda con la mano. La primera vez que entrás, al elegir el personaje |
| 5 | `senalar` | Señala hacia adelante. Para guiar a quien recién empieza hacia el jefe o el próximo paso |
| 6 | `escalar` | **Solo si el mapa sube** en la fase 3. Sin roca ni piso pegado al personaje |

### Prompt base de animación

```
Using the attached character exactly (same face, hair, outfit, colors and chibi pixel-art style), create a sprite animation of [ACTION]. 8 frames, each frame a separate 1024x1024 PNG with a fully transparent background, character centered and facing right, feet on the same baseline in every frame, same scale as the reference, no props touching the frame edges, no extra objects attached to the character, no ground or rocks, no text.
```

**Valores de `[ACTION]`:**

- `checkin`: `taking a selfie with a smartphone, then checking the screen and giving a thumbs up`
- `comida`: `eating a healthy bowl (salad, rice and chicken) with a fork, happy`
- `levantarse`: `falling down to the ground, then getting back up determined and dusting off`
- `saludo`: `waving hello with one hand, friendly smile`
- `senalar`: `pointing forward to the right with determination, as if saying "let's go"`
- `escalar`: `climbing up a steep slope using hands and feet, moving up and to the right (no rock or ground drawn)`

---

## 4. Agregados

Cosas que no habíamos hablado y que conviene tener:

### 4.1 Retratos para el selector de personaje

Hoy la pantalla «Elegí tu personaje» usa un cuadro de la animación. Un retrato queda mejor y sirve también para el encabezado.

```
Using the attached character exactly, create a portrait (head and shoulders), facing slightly right, confident smile, 1024x1024 PNG with a fully transparent background, same chibi pixel-art style and colors, no text.
```

Uno para el hombre (`retratos/hombre.png`) y otro para la mujer (`retratos/mujer.png`).

### 4.2 Portal semanal (opcional)

Para reemplazar el símbolo de los jefes semanales (semanas comunes) por algo ilustrado, sin hacer 13 jefes distintos. Es un solo objeto con 3 estados: `bloqueado`, `activo` (brilla) y `abierto` (superado).

```
Game object in the same chibi pixel-art style as the attached character: a stone gate portal with red energy (#E6454D) inside, [STATE]. 1024x1024 PNG with a fully transparent background, front view, centered, no text.
```

**Valores de `[STATE]`:**

- `bloqueado`: `locked, dark, energy off, chains across it`
- `activo`: `active, glowing and pulsing red energy`
- `abierto`: `opened and conquered, golden light inside, a small flag on top`

Para `activo` alcanza con 4 a 8 cuadros del brillo; los otros dos pueden ser una sola imagen.

### 4.3 Correcciones del paquete HD actual

- **Mujer, `achievement`:** los dos últimos cuadros dibujados pierden la medalla. Hoy los corto. Si la regenerás, que termine con la medalla puesta.
- **Mujer, `climb`:** trae una roca pegada. Solo hace falta si al final el mapa sube (ver sección 3, `escalar`).

---

## 5. Checklist antes de mandármelo

- [ ] Fondo transparente (o magenta plano #FF00FF).
- [ ] 8 cuadros por animación, 1024×1024, sin interpolados.
- [ ] Personajes mirando a la derecha; jefes mirando a la izquierda.
- [ ] Pies en la misma línea en todos los cuadros.
- [ ] Nada tocando los bordes ni pegado al personaje.
- [ ] Sin texto ni logos.
- [ ] Carpetas con los nombres de arriba.
