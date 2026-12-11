# Recursos para los Reels de lanzamiento

Borrador de Claude (W1 comunicación), 11/12/2026. Complementa `docs/w1-reels-lanzamiento.md`.

**Quién hace qué:**
- **Leandro:** genera los clips en Flow, junta los efectos de sonido y graba la voz.
- **Claude:** arma el montaje con las capturas de la app, los textos animados, los subtítulos y el sonido, y entrega el MP4.

## 1. Capturas de la app (ya listas)

Son de la última versión integrada, la candidata [#72](https://github.com/elesfit/Reto90/pull/72) `aa1fa93`, con datos de ejemplo («Alex Demo»). Tamaño 1080 × 1920, vertical.

| Archivo | Pantalla | Reel |
|---|---|---|
| `app-carga.png` | Carga: EF blanco sobre negro con línea roja | 3 (apertura) |
| `app-welcome.png` | «Tu mapa del Reto 90»: nombre, casa o gimnasio | 3 |
| `app-personaje.png` | Elegir personaje | 3 |
| `app-mapa.png` | Mapa con personaje, semana 13, días cumplidos | 1, 2, 3 |
| `app-inicio.png` | Inicio: racha, semana, pasos | 3 |
| `app-semana.png` | Entrenar: sesión, ejercicio, series kg × reps | 1, 3 |
| `app-progreso.png` | Evolución: constancia de 90 días | 1 |
| `app-nutricion.png` | Guía de alimentación | 3 |
| `app-perfil.png` | Perfil y estadísticas | — |
| `largo-*.png` | Inicio, Entrenar, Evolución, Nutrición y Perfil completos, para paneo vertical | 3 |
| `app-ranking.png` | Ranking «en preparación» | **no usar** |
| `app-comunidad.png` | Comunidad con cartel «EJEMPLO» | **no usar** (el muro no está confirmado para E01) |

## 2. Clips para generar en Flow

Instrucciones para generar:
- Formato 9:16; si una opción no está, generá en 16:9 y yo lo recorto.
- Modelo Veo, la duración más corta que ofrezca. **Sin audio**: el sonido lo pongo yo.
- Generá 2 o 3 variantes de cada clip y quedate con la más natural (manos y metal sin deformaciones).

Pegá este bloque de estilo al final de cada prompt:

```
Style: cinematic vertical 9:16 shot, dark moody gym, deep blacks, single red accent light (#E6454D) from the side, soft haze, shallow depth of field, 50mm lens, slow smooth camera move, realistic skin and metal textures, natural motion. No faces visible, no text, no logos, no brand names, no green tones.
```

### Reel 1 · Lo que le pasa al cuerpo en 90 días

| # | Uso | Prompt |
|---|---|---|
| F1 | Gancho | A gym mirror reflecting a dark empty training area, the image starts out of focus and snaps into sharp focus, a barbell rack visible in the reflection. |
| F2 | Semanas 1-4 | Close-up of two hands sliding a black weight plate onto a loaded barbell and locking the collar, chalk dust floating in the red light. |
| F3 | Sistema nervioso | Side view of a barbell being pressed upward smoothly by a person lying on a bench, only arms and bar in frame, the bar rises steadily. |
| F4 | Semanas 4-8 | Close-up of a flexible tape measure wrapped around a muscular upper arm, the tape tightens slightly, only the arm visible. |
| F5 | Semanas 4-8 | Person seen from behind standing in front of a gym mirror, shoulders and back only, head out of frame, subtle breathing. |
| F6 | Semanas 8-12 | Feet in black training shoes climbing concrete stairs two steps at a time, low camera angle, energetic. |
| F15 | Ya no se usa (era el gancho de la versión 3) | Split-screen close-up of two arms: the left arm performs a slow dumbbell curl, the right arm rests still holding a dumbbell; both arms are lit by the same red side light. Only arms visible. |
| F7 | Hábito | Close-up of hands tying black training shoe laces on a gym floor, quick confident movement. |

### Reel 2 · Por qué abandonás en enero

| # | Uso | Prompt |
|---|---|---|
| F8 | Gancho | Close-up of a paper wall calendar page for January being torn off and falling, dark room, red side light. |
| F9 | En juego | Dumbbells lying abandoned on the floor of an empty dark gym at night, slow push-in. |
| F10 | Error 2 | A gym bag dropped on the floor next to a door, untouched, slow dolly out, melancholic. |
| F11 | Error 3 | One person seen from behind walking alone into a large empty dark gym, head out of focus in the distance. |
| F12 | Opcional, no se usa en los Reels 1 y 2 | Overhead shot of several hands (different people) gripping the same long barbell together, team spirit, red rim light. |

### Reel 3 · El anuncio

| # | Uso | Prompt |
|---|---|---|
| F13 | Apertura | A smartphone lying face up on a dark gym bench, the screen lights up with a soft white glow (screen content will be replaced), red reflection on the glass. |
| F14 | Grupo | Close-up of hands chalking up and gripping a barbell, ready to lift, slow motion. |

Para F13, si Flow pone algo en la pantalla del celular, no pasa nada: yo encima pongo la captura real de la app.

**Imágenes fijas (Imagen en Flow), opcionales:**
- Cuadro abstracto rojo y negro de una fibra muscular con impulsos eléctricos, para el bloque del sistema nervioso.
- Calendario de 90 días minimalista, fondo negro, círculos tachados en rojo.

## 3. Efectos de sonido

Bajalos de **Pixabay Sound Effects** o de **Mixkit** (gratis y con licencia para redes), en WAV o MP3. Nombralos así:

| Archivo | Qué es | Dónde va |
|---|---|---|
| `whoosh-1.wav`, `whoosh-2.wav` | Whoosh corto de transición | Cambios de bloque |
| `pop.wav` | Pop o click suave | Cada tarjeta de texto que aparece |
| `impact.wav` | Golpe grave cinematográfico | Gancho y logo 90 |
| `riser.wav` | Subida de 2 a 3 s | Antes de «Reto ELESFIT 90» |
| `clank.wav` | Disco o barra de metal | Plano de carga de discos |
| `tick.wav` | Tic de reloj | Contador «66 días» y cuenta regresiva |
| `paper-tear.wav` | Hoja que se arranca | Calendario de enero (Reel 2) |
| `shutter.wav` | Obturador o «captura de pantalla» | Entrada de las capturas de la app |
| `notification.wav` | Notificación genérica (no la de WhatsApp) | Cierre «Comentá RETO» |
| `swipe.wav` | Deslizar en el celular | Paneo de las pantallas largas |

## 4. Voz

- Grabá cada guion con el celular en un lugar silencioso, a unos 20 cm. Hacé dos tomas por Reel.
- Nombralos `voz-reel1.m4a`, `voz-reel2.m4a` y `voz-reel3.m4a`.

## 5. Entrega

Subí todo a una carpeta de Google Drive llamada **«Reels lanzamiento E01»**, con subcarpetas `flow`, `sfx` y `voz`, y pasame el nombre. Yo armo primero el Reel 1 como prueba.
