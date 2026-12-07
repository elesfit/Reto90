# Prompts de recursos de la app ELESFIT 90

Guía para generar el fuego, los laureles, las placas, las insignias y los premios de racha. Cuando los tengas, la app los toma en lugar de los provisorios actuales: el fuego dibujado en código y las 4 medallas que se repiten.

## Reglas para todos los recursos

- **Colores:** rojo `#E6454D`, rojo oscuro `#A13036`, negro, `#121212`, gris `#8C8C8C`, blanco y detalles dorados. Nada de verde, azul ni violeta.
- **Formato:** PNG de 1024×1024 con **fondo transparente**. Si la herramienta no da transparencia, usá fondo negro liso `#000000` y yo lo recorto.
- **Sin texto ni números adentro** (salvo los que se indican). El nombre y el valor los escribe la app abajo.
- **El mismo estilo en toda la serie:** generá primero una pieza, aprobala y usala como referencia (imagen de estilo) para las demás.
- **La versión bloqueada no hace falta:** la app la arma sola, en gris oscuro.
- **Nombres de archivo:** usá exactamente los que figuran en cada sección. Así los conecto sin renombrar.

**Estilo base** (pegalo al principio de cada prompt):

> Premium mobile fitness app icon, 3D rendered emblem, glossy enamel and brushed gold metal, deep red (#E6454D, #A13036) and black palette with gold accents, soft studio rim light, subtle red glow, centered, front view, clean silhouette readable at 64 px, no text, no letters, transparent background, high detail, consistent icon set.

## Animaciones en fotogramas: cómo se arman

Para lo que se mueve (el fuego, los cofres que se abren):

1. Generá el **fotograma 1** con el prompt de estilo.
2. Pedí cada fotograma siguiente **usando el anterior como referencia**, cambiando solo lo que dice la lista. Usá la misma semilla si la herramienta lo permite.
3. Mantené el encuadre fijo: el objeto en el mismo lugar y del mismo tamaño en todos los cuadros.
4. El último fotograma tiene que empalmar con el primero, para que el loop no salte.
5. Entregá los PNG numerados (`-f01.png`, `-f02.png`…). Yo los paso a WebP animado a 10–12 cuadros por segundo.

Si la herramienta genera video (Higgsfield, Kling, etc.), un clip de 2 s en loop sobre fondo negro también sirve. Yo lo convierto.

---

## 1. Fuego de racha

**Estático, 3 estados:**

| Archivo | Prompt (después del estilo base) |
|---|---|
| `racha-fuego-apagado.png` | A small extinguished flame emblem, only a thin wisp of grey smoke rising from a dark red ember, matte, no glow. |
| `racha-fuego.png` | A stylized flame emblem, teardrop shape with two inner layers, outer flame deep red #E6454D fading to #A13036 at the base, inner core warm white-orange, gentle red glow. |
| `racha-fuego-grande.png` | A powerful large flame emblem with three tongues of fire, intense red and gold sparks around it, bright white-hot core, strong red glow, epic. |

**Animado, `racha-fuego-f01…f08.png` (loop de 8 fotogramas):**

> Same stylized red flame emblem as reference, identical size and position, frame N of an 8-frame seamless flicker loop.

| Cuadro | Qué cambia |
|---|---|
| f01 | Llama en reposo, punta centrada. |
| f02 | La punta se inclina un poco a la izquierda y el núcleo crece apenas. |
| f03 | La punta se estira hacia arriba (un 8 % más alta). |
| f04 | La punta se inclina a la derecha y la lengua lateral izquierda sube. |
| f05 | La llama baja un poco y se ensancha. |
| f06 | La punta vuelve a subir, con 2 chispas doradas saliendo. |
| f07 | La punta se inclina a la izquierda y las chispas se desvanecen. |
| f08 | Casi igual a f01, para cerrar el loop. |

## 2. Laureles del podio

**Archivos:** `podio-laurel-oro.png`, `podio-laurel-plata.png`, `podio-laurel-bronce.png`.

> Circular laurel wreath frame, open at the top, two branches of metallic leaves meeting at the bottom with a small ribbon knot, empty center (the user photo goes inside), [GOLD polished metal with warm highlights | SILVER polished metal with cool highlights | BRONZE copper metal with warm brown highlights], subtle red ribbon at the bottom knot.

El centro tiene que quedar vacío y transparente: ahí va la foto o la inicial de cada persona.

**Opcional, corona para el primer puesto (`podio-corona.png`):**

> Small gold crown emblem with three points and a red gem in the center.

## 3. Placas de nivel del ranking (5 niveles)

**Archivos:** `nivel-1.png` a `nivel-5.png`. Un escudo hexagonal que se vuelve más importante en cada nivel.

> Hexagonal shield badge, faceted center gem.

| Nivel | Prompt |
|---|---|
| 1 · Inicio | Dark steel hexagon shield, small matte red gem, no wings. |
| 2 · Constante | Bronze hexagon shield, glossy red gem. |
| 3 · Fuerte | Silver hexagon shield, bright red gem, small side wings. |
| 4 · Élite | Gold hexagon shield, large red gem, spread wings. |
| 5 · Leyenda | Black and gold hexagon shield with a red glow, ruby gem, large wings, small flame on top. |

## 4. Insignias (6 categorías × 4 niveles = 24)

Dentro de cada categoría se usa el **mismo dibujo**, y se ve más rico en cada nivel:

- **Nivel 1:** base de bronce mate.
- **Nivel 2:** plata.
- **Nivel 3:** oro.
- **Nivel 4:** oro, rubí y brillo rojo.

**Archivos:** `insignia-<categoría>-<nivel>.png`, por ejemplo `insignia-entrenos-1.png`.

**Base para todas:**

> Badge emblem on a trapezoid pedestal base, the icon floats above the base, [bronze | silver | gold | gold with ruby accents and red glow] finish.

| Categoría (archivo) | Ícono | Se gana con |
|---|---|---|
| `entrenos` | A dumbbell crossing a target with two arrows. | 1, 10, 20 y 36 sesiones. |
| `rachas` | A flame inside a star with chevron ribbons. | 7, 14, 30 y 60 días de racha. |
| `pasos` | Two footprints with motion lines. | 50.000, 250.000, 500.000 y 1 millón de pasos. |
| `habitos` | A plate with fork and a check mark. | 7, 30, 60 y 90 días de hábito. |
| `controles` | A camera and measuring tape with a check. | Controles de los días 1, 30, 60 y 90. |
| `fases` | A mountain with a flag on the summit; the number of peaks grows 1→4. | Semana 1, fase 1, fase 2 y día 90. |

**Insignia general (`insignia-total.png`):**

> Gold trophy with laurel branches and a red star, small gold stars above.

Va arriba de la pantalla de insignias, al lado del porcentaje.

## 5. Premios de racha (7, 30, 60 y 90 días)

**Archivos:** `premio-7.png`, `premio-30.png`, `premio-60.png`, `premio-90.png` (cerrado), y `premio-<n>-abierto.png` (abierto).

> Treasure chest emblem, [dark steel with red trim (7) | bronze with red trim (30) | silver with red trim (60) | gold with ruby trim and red glow (90)].

Abierto: lid open, warm red-gold light and small sparks coming out.

**Opcional, animación de apertura en 6 fotogramas (`premio-90-f01…f06.png`):**

| Cuadro | Qué pasa |
|---|---|
| f01 | Cerrado. |
| f02 | Tiembla a la izquierda. |
| f03 | Tiembla a la derecha y asoma luz por la ranura. |
| f04 | La tapa se abre un 30 %. |
| f05 | Se abre del todo, con un estallido de luz. |
| f06 | Abierto, con chispas suaves. |

## 6. Orden sugerido

1. `racha-fuego.png`: con eso defino el estilo.
2. Los laureles y la corona del podio.
3. Las 6 insignias de nivel 3 (oro). Las demás salen cambiando solo el material.
4. Las placas de nivel y los premios.
5. Las animaciones.

Pasámelos por el chat o subilos a una carpeta y aviso cuando estén conectados.
