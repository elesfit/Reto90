# Reto ELESFIT 90: todos los prompts de sprites del mapa

Guía completa, desde los primeros prompts hasta los últimos, para generar **todo** lo del mapa horizontal:
- personajes;
- animaciones;
- retratos;
- jefes;
- portales;
- fondos;
- objetos y efectos.

Los prompts están en inglés porque los generadores responden mejor así; las explicaciones, en castellano.

- **Prototipo:** `mapa/prototipos/recorrido-horizontal.html` (rama `claude/mapa-recorrido-horizontal`).
- **Guía anterior:** `PROMPTS-RECURSOS.md`. Este archivo la incluye completa y le suma todo lo demás.

---

## Índice

0. Historia: qué se generó y con qué
1. Reglas para todo lo que generes
2. Personajes: fichas, piezas y planillas (los primeros prompts)
3. Personajes en PixelLab (lo que generé desde acá)
4. Las 14 animaciones del paquete HD (para regenerarlas mejor)
5. Animaciones nuevas (6)
6. Retratos
7. Jefes de fase y jefe final (4 jefes × 3 estados)
8. Portal semanal (jefes de las semanas comunes)
9. Fondos del mapa (4 zonas × 3 capas)
10. Objetos y efectos del camino (nuevo)
11. Correcciones del paquete HD actual
12. ¿Se puede generar desde acá? Herramientas y costos
13. Formato de entrega y checklist

---

## 0. Historia: qué se generó y con qué

| Etapa | Qué | Herramienta | Estado |
| --- | --- | --- | --- |
| 1 | Fichas de personaje estilo webtoon digital (sección 2) | ChatGPT o Gemini | Descartado: Leandro prefirió el estilo de la app al «digital» |
| 2 | Hombre y mujer de costado, 88 px, caminata de 6 cuadros (sección 3) | PixelLab, desde este entorno | Reemplazado por las hojas de ChatGPT; los archivos siguen en `sprites/` sin usar |
| 3 | Hojas de sprites hombre y mujer, chibi pixel art | ChatGPT (Leandro) | Reemplazado por el paquete HD |
| 4 | **Paquete HD:** 14 animaciones por personaje, 1024 px (sección 4) | ChatGPT (Leandro) | **En uso.** Se usan idle, walk, run, ready, workout, victory, level_up, champion, jump, achievement y sleep |
| 5 | Guía de fondos, jefes, animaciones nuevas, retratos y portal (`PROMPTS-RECURSOS.md`) | — | Pendiente de generar |

**El estilo que manda hoy es el del paquete HD:** chibi pixel art con cabeza grande, contorno oscuro, ropa negra con detalles rojos #E6454D y zapatillas con suela roja. Todo lo nuevo tiene que salir en ese estilo, así que **adjuntá siempre una imagen del paquete HD como referencia**.

---

## 1. Reglas para todo lo que generes

- **Referencia siempre:** adjuntá el personaje que corresponda o, para fondos, jefes y objetos, una captura del hombre o la mujer del paquete HD.
- **Fondo transparente.** Si el generador no lo da, pedí fondo **magenta puro (#FF00FF), plano**, que es el que mejor se recorta.
- **Animaciones:**
  - **8 cuadros**, cada uno en un PNG aparte de **1024×1024** (o una hoja en grilla pareja, sección 4.2);
  - personaje mirando a la **derecha**, jefes a la **izquierda**;
  - **pies siempre en la misma línea** y **misma escala** en todos los cuadros.
- **Solo cuadros dibujados**, sin cuadros interpolados. Los interpolados del paquete HD salen borrosos y no los uso.
- **Nada pegado al personaje** (rocas, piso, sombras grandes) y **nada que toque los bordes**.
- **Sin texto, logos, números ni marcas de agua.**
- **Paleta:** negro, rojo de marca **#E6454D**, blanco y tonos cálidos. Dorado solo para trofeo, medalla y portal superado.
- **Bordes nítidos:** sin brillo ni halo hacia el fondo, porque el halo se nota al recortar.

Frase para agregar al final de cualquier prompt de sprite:

```
Export as PNG with a fully transparent background (no green or colored background), hard clean pixel edges with no anti-aliasing or glow into the background, character always facing right, feet on the same baseline in every frame, same scale in every frame, nothing touching the image edges, no text, no logos, no watermark.
```

---

## 2. Personajes: fichas, piezas y planillas (los primeros prompts)

> **Nota:** las fichas 2.1 y 2.2 son las originales, en estilo webtoon con luz de neón. Ese estilo se descartó. En 2.3 están las mismas fichas adaptadas al estilo actual (chibi pixel art). Para regenerar, usá 2.3.

### 2.1 Ficha del hombre (original, estilo webtoon)

```
Original 2D character design sheet for a fitness game app. Athletic man in his 30s, realistic fit proportions (not a bodybuilder), short dark hair, determined expression. Outfit: black fitted training t-shirt, black training shorts, black sneakers with red soles, thin red accent lines on the clothes. Art style: clean modern Korean webtoon-inspired illustration, bold outlines, flat cel shading with a subtle red neon rim light, dark "digital system" game aesthetic. Show 3 views side by side: full side view facing right, front view, back view. Same character, same scale, neutral standing pose, arms relaxed. Plain flat dark grey background (#121212), no text, no logos, no watermark. Color palette limited to black, white, dark grey and red #E6454D.
```

### 2.2 Ficha de la mujer (original, estilo webtoon)

Adjuntá la imagen del hombre elegido.

```
Using the attached character as the exact style reference (same art style, line weight, shading, rim light, proportions system and color palette), create his female counterpart for the same fitness game app. Athletic woman in her 30s, realistic fit proportions, hair in a high ponytail, determined expression. Outfit: black sports top, black fitted leggings, black sneakers with red soles, thin red accent lines. Show 3 views side by side: full side view facing right, front view, back view. Same scale as the male character, neutral standing pose. Plain flat dark grey background (#121212), no text, no logos, no watermark. Palette: black, white, dark grey, red #E6454D.
```

### 2.3 Fichas en el estilo actual (chibi pixel art), recomendadas

**Hombre:**

```
Original 2D character design sheet for a fitness game, chibi pixel-art style: big head, compact athletic body, thick dark outline, simple cel shading. Fit man in his 30s, short dark hair, determined friendly expression. Outfit: black fitted t-shirt with thin red (#E6454D) accent lines, black training shorts, black sneakers with red soles. Show 4 views side by side at the same scale: side view facing right, front view, back view, three-quarter view. Neutral standing pose, arms relaxed, feet on the same baseline. Fully transparent background (or flat magenta #FF00FF), no text, no logos, no watermark. Palette: black, white, warm skin tones, red #E6454D.
```

**Mujer** (adjuntá el hombre):

```
Using the attached character as the exact style reference (same chibi pixel-art style, head-to-body ratio, outline, shading and palette), create his female counterpart. Fit woman in her 30s, dark hair in a high ponytail, determined friendly expression. Outfit: black sports top with thin red (#E6454D) accent lines, black fitted leggings, black sneakers with red soles. Same 4 views at the same scale: side view facing right, front, back, three-quarter. Neutral standing pose, feet on the same baseline. Fully transparent background (or flat magenta #FF00FF), no text, no logos, no watermark.
```

### 2.4 Personaje en piezas (para animarlo por código)

Uno por personaje, con su ficha adjunta. Sirve si los generadores no mantienen la cara igual entre cuadros: con las piezas armo el esqueleto y lo animo yo.

```
Using the attached character exactly (same face, hair, outfit, style and colors), create a 2D cut-out animation rig sheet, side view facing right. Separate every body part as its own piece, laid out apart from each other with clear space between them, nothing overlapping: head (with hair/ponytail), neck, torso, pelvis/hips, upper arm, forearm, hand (for both left and right arm), thigh, shin, foot with sneaker (for both left and right leg). Each piece slightly extended at the joints (rounded ends) so they can overlap when assembled. Also include one small image of the fully assembled character in the same side pose for reference. Flat transparent or plain flat #121212 background, no shadows on the ground, no text, no logos.
```

### 2.5 Planilla de caminata directa (poco confiable)

```
Using the attached character exactly, create a 2D game sprite sheet: walk cycle, side view facing right, 8 frames in a single horizontal row, each frame the same size and the character at the same scale and same ground line, evenly spaced. Identical face, hair, outfit and colors in every frame. Smooth looping walk. Plain flat #121212 background, no text, no frame numbers, no logos.
```

### 2.6 Agregado para pedir mejor calidad

Es lo que te pasé cuando los bordes se veían mal. Va al final de cualquier pedido de hoja:

```
Export as PNG with a fully transparent background (no green or colored background), hard clean pixel edges with no anti-aliasing or glow into the background, each frame the same size on a uniform grid with even spacing, character always facing right, feet on the same baseline in every frame. Higher resolution: about 256 px tall per frame.
```

---

## 3. Personajes en PixelLab (lo que generé desde acá)

Generados con la herramienta `create_character` de PixelLab: vista de costado, 88 px, y después la caminata con `animate_character` (6 cuadros). Usaron unas 6 de las 40 generaciones del plan de prueba.

**Hombre:**

```
athletic fit man in his 30s, short dark hair, black fitted t-shirt with thin red accent lines, black training shorts, black sneakers with red soles, determined look
```

**Mujer:**

```
athletic fit woman in her 30s, dark hair in a high ponytail, black sports top with thin red accent lines, black fitted leggings, black sneakers with red soles, determined look
```

Salen en pixel art chico (88 px). Se ven bien de lejos, pero no combinan con el paquete HD de 1024 px. Si se usa PixelLab, conviene hacer **todo** el set ahí, para que todo tenga el mismo estilo (ver la sección 12).

---

## 4. Las 14 animaciones del paquete HD (para regenerarlas mejor)

El paquete actual trae estas 14 animaciones por personaje, pero varias tienen cuadros interpolados (borrosos). Estos prompts sirven para regenerarlas con cuadros dibujados.

### 4.1 Prompt base (cuadros separados, recomendado)

```
Using the attached character exactly (same face, hair, outfit, colors and chibi pixel-art style), create a sprite animation of [ACTION]. [N] frames, each frame a separate 1024x1024 PNG with a fully transparent background, character centered and facing right, feet on the same baseline in every frame, same scale as the reference, no props touching the frame edges, no extra objects attached to the character, no ground or rocks, no text.
```

### 4.2 Variante en hoja (si el generador no da archivos separados)

```
Using the attached character exactly (same face, hair, outfit, colors and chibi pixel-art style), create a sprite sheet of [ACTION]: [N] frames in a single horizontal row on a uniform grid, every cell the same size with even spacing, character facing right at the same scale and on the same ground line in every cell, about 256 px tall. Fully transparent background (or flat magenta #FF00FF), hard pixel edges, no glow, no frame numbers, no text.
```

### 4.3 Las 14 acciones

| Carpeta | Uso en el mapa | En uso | Cuadros | `[ACTION]` |
| --- | --- | --- | --- | --- |
| `idle` | Parado en el día de hoy | Sí | 8 | `idle breathing in place, relaxed athletic stance, subtle chest and shoulder movement, seamless loop` |
| `walk` | Avanza hasta 7 días | Sí | 8 | `walking forward to the right, natural arm swing, seamless walk cycle loop` |
| `run` | Avanza más de 7 días | Sí | 8 | `running forward to the right, energetic athletic run cycle, seamless loop` |
| `ready` | Fin de semana frente al jefe sin vencer; al tocar el jefe activo | Sí | 8 | `fighting-ready stance facing right, fists up, bouncing lightly on the toes, focused, seamless loop` |
| `workout` | Al tocar el personaje | Sí | 8 | `doing a dumbbell bicep curl with one dumbbell, then switching arms, seamless loop` |
| `victory` | Jefe semanal vencido | Sí | 8 | `celebrating a win: jumping slightly with one fist in the air, big smile, then landing back to stance` |
| `level_up` | Cruza de fase; jefe de fase vencido | Sí | 8 | `powering up: crouching, then rising with a burst of red energy aura around the body (aura must stay inside the frame), then calm stance` |
| `champion` | Día 91 cumplido; jefe final vencido | Sí | 8 | `lifting a golden trophy above the head with both hands, proud, confetti-free, trophy stays fully inside the frame` |
| `jump` | Al marcar el día como cumplido | Sí | 8 | `jumping in place with joy: crouch, jump up, peak, land, recover` |
| `achievement` | La semana llega a 5 de 7 | Sí | 8 | `putting on a golden medal around the neck, then proudly showing it, ending with the medal still on` |
| `sleep` | Los 2 días anteriores sin cumplir | Sí | 8 | `sleeping lying down on the side, slow breathing loop, no "zzz" letters` |
| `rest` | (sin usar) | No | 6 | `resting: sitting on the floor, wiping sweat, drinking water from a bottle, catching breath` |
| `warm_up` | (sin usar) | No | 8 | `warming up: arm circles and light stretches in place, seamless loop` |
| `climb` | Solo si el mapa sube | No | 8 | `climbing up a steep slope using hands and feet, moving up and to the right, no rock or ground drawn` |

**Para la medalla, el trofeo y la mancuerna:** pedí que el objeto sea del mismo tamaño en todos los cuadros y que nunca salga del cuadro.

---

## 5. Animaciones nuevas (6)

Para **hombre y mujer**. Hacé primero una y usá la otra como referencia de la acción. Prompt: el de la sección 4.1.

| # | Carpeta | Para qué sirve en el mapa | `[ACTION]` |
| --- | --- | --- | --- |
| 1 | `checkin` | Jefe del domingo, que pide el check-in | `taking a selfie with a smartphone, then checking the screen and giving a thumbs up` |
| 2 | `comida` | Hábito de comida (la mitad de cada día cumplido) | `eating a healthy bowl (salad, rice and chicken) with a fork, happy` |
| 3 | `levantarse` | Semana no superada: el mensaje es «seguí», no «perdiste» | `falling down to the ground, then getting back up determined and dusting off` |
| 4 | `saludo` | Primera vez que entrás, al elegir el personaje | `waving hello with one hand, friendly smile` |
| 5 | `senalar` | Guiar a quien recién empieza hacia el próximo paso | `pointing forward to the right with determination, as if saying "let's go"` |
| 6 | `escalar` | Solo si el mapa sube en la fase 3 | `climbing up a steep slope using hands and feet, moving up and to the right (no rock or ground drawn)` |

---

## 6. Retratos

Para la pantalla «Elegí tu personaje» y el encabezado.

```
Using the attached character exactly, create a portrait (head and shoulders), facing slightly right, confident smile, 1024x1024 PNG with a fully transparent background, same chibi pixel-art style and colors, no text.
```

Archivos: `retratos/hombre.png` y `retratos/mujer.png`.

**Agregado:** una variante «elegido», para cuando se toca el retrato en el selector:

```
Same portrait as the attached one, but cheering with one fist raised next to the face, big smile, a thin red (#E6454D) glow outline around the character only, 1024x1024 PNG, fully transparent background, no text.
```

---

## 7. Jefes de fase y jefe final (4 jefes × 3 estados)

| Carpeta | Semana | Jefe | Idea |
| --- | --- | --- | --- |
| `fase1` | 4 | **La Pereza** | Sillón gigante con brazos y cara de sueño, envuelto en una manta |
| `fase2` | 8 | **La Excusa** | Sombra roja que cambia de forma, con relojes y carteles en blanco flotando |
| `fase3` | 12 | **El Cansancio** | Gigante de piedra pesado, con cadenas, en la montaña |
| `final` | 13 | **El Viejo Yo** | Versión oscura y desganada del personaje, más grande, con energía roja |

| Estado (carpeta) | Cuándo se ve | `[STATE]` |
| --- | --- | --- |
| `quieto` | La semana del jefe, esperando | `idle breathing, slightly menacing` |
| `golpe` | Cuando el personaje lo ataca | `getting hit, recoiling backwards, then recovering` |
| `derrotado` | Al superar la semana | `defeated, collapsing and dissolving into red particles` |

### Prompt base de jefe

```
Using the attached character as the style reference (same chibi pixel-art style, line weight and shading), create a game boss: [BOSS DESCRIPTION]. Sprite animation "[STATE]": 8 frames, each frame a separate 1024x1024 PNG with a fully transparent background, boss facing left (toward the player), feet on the same baseline in every frame, same scale in every frame, boss about 1.5 times taller than the attached character, nothing touching the frame edges, palette black, deep red #E6454D and warm highlights, no text.
```

**`[BOSS DESCRIPTION]`:**

- **Fase 1:** `"Laziness", a giant sleepy armchair monster with arms and a drowsy face, wrapped in a blanket`
- **Fase 2:** `"The Excuse", a shape-shifting red shadow creature with floating clocks and blank signs around it`
- **Fase 3:** `"Fatigue", a heavy stone giant with chains, standing on a mountain path`
- **Final:** `"The Old Self", a darker, tired, oversized version of the attached character, surrounded by red energy`

**Agregado: ficha del jefe antes de animarlo.** Conviene aprobar el diseño quieto antes de pedir los 24 cuadros:

```
Using the attached character as the style reference, create a character design sheet for a game boss: [BOSS DESCRIPTION]. Show front view and side view facing left, same scale, next to a small copy of the attached character for size comparison (boss about 1.5 times taller). Fully transparent background, chibi pixel-art style, palette black, deep red #E6454D and warm highlights, no text.
```

---

## 8. Portal semanal (jefes de las semanas comunes)

Un solo objeto con 3 estados, para las 9 semanas que no son de fase, así no hacen falta 13 jefes distintos.

```
Game object in the same chibi pixel-art style as the attached character: a stone gate portal with red energy (#E6454D) inside, [STATE]. 1024x1024 PNG with a fully transparent background, front view, centered, no text.
```

| Estado (carpeta) | `[STATE]` | Cuadros |
| --- | --- | --- |
| `bloqueado` | `locked, dark, energy off, chains across it` | 1 |
| `activo` | `active, glowing and pulsing red energy` | 4 a 8, en loop |
| `abierto` | `opened and conquered, golden light inside, a small flag on top` | 1 |

**Agregado: la transición «se abre»** (de activo a abierto, al vencer la semana):

```
Same stone gate portal as the attached one: animation of the portal being conquered, the chains break, the red energy turns into golden light and a small flag rises on top. 8 frames, each a separate 1024x1024 PNG, fully transparent background, front view, centered, same scale in every frame, no text.
```

---

## 9. Fondos del mapa (4 zonas × 3 capas)

Fondos en capas que se mueven a distinta velocidad al deslizar (parallax): 12 imágenes de **4096×1024**, que empalmen de izquierda a derecha.

| Zona (carpeta) | Semanas | `[THEME]` |
| --- | --- | --- |
| `fase1` | 1 a 4 | `night city street in a small neighborhood, a small local gym with a glowing red sign shape (no letters), warm street lights, parked bikes` |
| `fase2` | 5 a 8 | `industrial district at night, big warehouse gym with large windows, metal structures, red neon light shapes (no letters), more intense atmosphere` |
| `fase3` | 9 a 12 | `mountain trail at red sunset, rocky cliffs, pine trees, steep hills, dramatic sky` |
| `final` | 13 | `sports stadium at night with red spotlights, a victory podium in the distance, confetti in the air, epic atmosphere` |

| Capa (archivo) | `[LAYER]` |
| --- | --- |
| `lejana.png` | `Far layer: sky and distant horizon silhouettes, no transparency` |
| `media.png` | `Middle layer: buildings, trees or rocks, transparent background` |
| `cercana.png` | `Near layer: ground and foreground props only along the bottom edge, transparent background` |

### Prompt base de fondo

```
2D side-scrolling game background layer, [THEME]. [LAYER]. Same chibi pixel-art style as the attached character, dark moody palette with black, deep red (#E6454D) accents and warm highlights. Wide panoramic 4096x1024 PNG, horizontally seamless (left and right edges match so it can tile), keep the middle horizontal band calm and low-contrast (a path will be drawn there), no characters, no text, no logos.
```

**No dibujes el camino:** el camino, los días y los jefes los pongo yo encima, porque reaccionan a los datos.

**Agregado: transiciones entre zonas.** Una pieza de 1024×1024 por cada cambio de fase, que tapa la unión entre dos fondos distintos:

```
2D side-scrolling game transition piece in the same chibi pixel-art style as the attached character: [TRANSITION]. 1024x1024 PNG with a transparent background, the object stands on the bottom edge, no text, no logos.
```

- Fase 1 → 2: `a tall chain-link fence with an open gate and a red warning light`
- Fase 2 → 3: `a wooden trail sign post and big rocks where the city ends and the mountain trail begins (blank sign, no letters)`
- Fase 3 → final: `a stadium entrance arch with red banners (no letters) and spotlights`

---

## 10. Objetos y efectos del camino (nuevo)

Hoy son formas dibujadas por código. Ilustrados dan más sensación de juego. Prompt base:

```
Game object in the same chibi pixel-art style as the attached character: [OBJECT]. [SIZE] PNG with a fully transparent background, centered, front view, nothing touching the edges, palette black, white, red #E6454D and gold, no text, no numbers.
```

| Archivo | `[OBJECT]` | Tamaño |
| --- | --- | --- |
| `objetos/dia-cumplido.png` | `a small round stone marker with a glowing red check mark shape carved on top` | 256×256 |
| `objetos/dia-pendiente.png` | `the same small round stone marker, plain and unlit` | 256×256 |
| `objetos/dia-hoy.png` | `the same small round stone marker with a pulsing red glow ring around it` (4 cuadros) | 256×256 |
| `objetos/bandera-fase.png` | `a tall red banner flag on a pole marking a checkpoint, waving` (6 cuadros) | 512×512 |
| `objetos/cofre.png` | `a small treasure chest opening with golden light, reward for completing a phase` (6 cuadros) | 512×512 |
| `objetos/medalla.png` | `a golden medal with a red ribbon` | 256×256 |
| `objetos/trofeo.png` | `a golden trophy cup with red details` | 512×512 |

**Efectos** (8 cuadros cada uno, 512×512, fondo transparente):

```
Pixel-art game visual effect, same style as the attached character: [EFFECT]. 8 frames, each a separate 512x512 PNG with a fully transparent background, centered, no text.
```

- `efectos/golpe`: `a red impact burst with small sparks, quick and punchy`
- `efectos/subir-nivel`: `a column of red energy rising with small golden particles`
- `efectos/confeti`: `red, white and gold confetti burst falling down`
- `efectos/polvo`: `small dust puff at ground level, for landing or running`

---

## 11. Correcciones del paquete HD actual

- **Mujer, `achievement`:** los dos últimos cuadros pierden la medalla; hoy los corto. Si la regenerás, que termine con la medalla puesta.
- **Mujer, `climb`:** trae una roca pegada. Solo hace falta si el mapa sube.
- **Todas:** el paquete mezcla cuadros dibujados con interpolados (marcados así en `manifest-original.json`). Uso solo los dibujados. Si regenerás, pedí todos los cuadros dibujados.
- **Auras y objetos que tocan el borde** (level_up, champion): pedí que queden dentro del cuadro.

---

## 12. ¿Se puede generar desde acá? Herramientas y costos

Revisado el 6/12/2026:

| Herramienta | Conectada | Saldo | Qué puede hacer | Limitación |
| --- | --- | --- | --- | --- |
| **PixelLab** | Sí (clave en el entorno) | **34 de 40 generaciones** del plan de prueba | Personajes (`create_character`), animaciones de plantilla y personalizadas (`animate_character`), retratos (`create_portrait_character`), objetos y objetos animados (`create_map_object`, `animate_object`), escenarios de juego de costado (`create_sidescroller_tileset`), imágenes (`create_image_pixflux`) y quitar fondo | Pixel art chico (decenas a pocos cientos de px), no 1024 px. Un trabajo a la vez. No va a copiar exacto el estilo del paquete HD |
| **Higgsfield** | Sí | 8,5 créditos, plan gratis | Imágenes con referencia (fichas, jefes quietos, fondos, objetos) | Con ese saldo alcanza para muy pocas imágenes; no arma animaciones cuadro por cuadro |
| **ChatGPT** (tu cuenta) | No, se usa a mano | Tu plan | Lo que ya hiciste: hojas y cuadros en el estilo actual | Hay que pedir y bajar de a una |
| **Modelos abiertos** (ComfyUI, Stable Diffusion con LoRA de sprites) | No | — | Animaciones consistentes con un modelo entrenado con tus personajes | Necesitan GPU, y este entorno no tiene. Se puede alquilar una (Higgsfield ofrece GPU de pago), pero tiene costo y lleva configuración |

### Mi recomendación

1. **Mantener el estilo del paquete HD**, porque ya está en el prototipo y te gusta. Lo nuevo de personajes (secciones 5 y 6) generalo en ChatGPT con estos prompts y adjuntando un cuadro del paquete.
2. **Probar desde acá con PixelLab lo que no es personaje** y donde un estilo distinto molesta menos: objetos (sección 10), portal (sección 8) y efectos. Calculo entre 10 y 15 generaciones, pero lo confirmo con el saldo después de la primera prueba.
3. **Jefes:** primero la ficha quieta (sección 7, agregado). Puedo probar una en Higgsfield con tu saldo y, si te gusta el diseño, animarla en ChatGPT o PixelLab.
4. **Fondos:** son imágenes grandes y únicas. ChatGPT o Higgsfield andan mejor que PixelLab para 4096×1024.

**Lo único que no puedo prometer** es que una herramienta automática mantenga la cara y la ropa idénticas en 8 cuadros. Si falla, el plan B es la sección 2.4: el personaje en piezas, animado por código.

---

## 13. Formato de entrega y checklist

```
hombre/<animacion>/<animacion>_01.png … _08.png
mujer/<animacion>/<animacion>_01.png … _08.png
retratos/hombre.png, retratos/mujer.png (+ hombre-elegido.png, mujer-elegido.png)
jefes/<jefe>/<estado>/<estado>_01.png … _08.png   (jefes: fase1, fase2, fase3, final)
jefes/<jefe>/ficha.png
portal/bloqueado.png, portal/activo/activo_01..08.png, portal/abierto.png, portal/abrir/abrir_01..08.png
fondos/<zona>/lejana.png, media.png, cercana.png   (zonas: fase1, fase2, fase3, final)
fondos/transiciones/1a2.png, 2a3.png, 3afinal.png
objetos/*.png
efectos/<efecto>/<efecto>_01..08.png
```

Nombres en minúscula, sin espacios ni tildes. Si el ZIP pesa más de 25 MB, partilo en varias partes.

- [ ] Fondo transparente (o magenta plano #FF00FF).
- [ ] 8 cuadros dibujados por animación, sin interpolados.
- [ ] Personajes mirando a la derecha; jefes a la izquierda.
- [ ] Pies en la misma línea y misma escala en todos los cuadros.
- [ ] Nada tocando los bordes ni pegado al personaje.
- [ ] Sin texto, números ni logos.
- [ ] Carpetas con los nombres de arriba.

### Qué agregué respecto de lo que ya te había pasado

- Las fichas en el estilo actual (2.3), porque las originales eran del estilo descartado.
- Los prompts para regenerar las 14 animaciones del paquete HD, con la variante en hoja (sección 4).
- El retrato «elegido» (sección 6).
- La ficha del jefe antes de animarlo (sección 7).
- La animación del portal al abrirse (sección 8).
- Las piezas de transición entre zonas del fondo (sección 9).
- Objetos del camino y efectos (sección 10).
- El análisis de qué se puede generar desde acá (sección 12).
