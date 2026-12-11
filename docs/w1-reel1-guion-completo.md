# Reel 1 · Guion completo (versión 8)

**Tema:** qué le pasa al cuerpo y a la cabeza en 90 días de entrenamiento.
**Duración:** ~60 s en 9 bloques.
**Fuente principal:** Universidad de Londres, 2010, con 96 personas. Es la única cita en el video. Lo demás se explica a partir de ahí.
**Sin el reto:** no se menciona. Sin palabra clave para comentar.

## 1. Voz en off (ElevenLabs v4, con indicaciones)

```
[playful] Tu cerebro va al gimnasio. Vos solo te llevás el crédito...
[calm] Faltar un día no arruina tu hábito.
[calm] Lo dice un estudio de la Universidad de Londres que siguió a noventa y seis personas armando un hábito nuevo. En promedio, tardaron sesenta y seis días en automatizarlo. Y varió mucho: de dieciocho a más de doscientos cincuenta días.
[matter-of-fact] Mientras tanto, el cuerpo va por su lado. Semana uno: te duele todo al día siguiente. Es normal, y no significa que entrenaste mejor.
[calm] Semanas dos a cuatro: levantás más, pero te ves igual. Lo que cambia es el sistema nervioso, que aprende a usar los músculos que ya tenés.
[confidential] Semana cuatro: empieza el crecimiento real. Antes de eso, parte de lo que ves es hinchazón.
[upbeat] Semanas ocho a doce: la ropa te queda distinta, y subís la escalera sin cansarte tanto.
[confident] Por eso, al día noventa, ir ya no se negocia. Ya es parte de lo que hacés.
[warm] Guardalo. Y si faltaste un día, tranqui: no arruina tu hábito.
```

**Respaldo sin indicaciones:** si v4 las lee en voz alta, usá el texto de `docs/w1-reel1-elevenlabs.md`, sección «Respaldo».

## 2. Bloques, tiempos y pantalla

Tiempos estimados según la cantidad de palabras (≈2,7 palabras por segundo). Se ajustan al grabar.

| # | Inicio | Dura | Bloque | Pantalla | Imagen |
|---|---|---|---|---|---|
| 1 | 0,0 s | 4,0 s | Absurdo | Sin texto | Primer cuadro: cerebro con mancuerna, en un gimnasio oscuro con luz roja (F16, nuevo prompt). Tiene que llamar la atención sin explicarse |
| 2 | 4,0 s | 2,7 s | Gancho | FALTAR **NO ARRUINA** NADA | Calendario con un día tachado en rojo (animación) |
| 3 | 6,7 s | 15,0 s | Estudio | **96 PERSONAS** · **66 DÍAS** | Cuadrícula de 96 puntos que se llenan; contador que llega a 66; barra de 18 a más de 250 días. Cartel: «Universidad de Londres, 2010» |
| 4 | 21,7 s | 9,0 s | Semana 1 | SEMANA 1 · **DOLOR** | Bajada de escaleras con las piernas cargadas (F6, nuevo prompt). Después, un tilde rojo de «2.ª vez» |
| 5 | 30,7 s | 9,0 s | Semanas 2 a 4 | 2–4 · **MÁS FUERZA, MISMO CUERPO** | Animación de señal nerviosa que recorre un brazo en rojo, y barra que sube (F3) |
| 6 | 39,7 s | 5,5 s | Semana 4 | SEMANA 4 · **CRECE DE VERDAD** | Cinta métrica en el brazo (F4) |
| 7 | 45,2 s | 5,5 s | Semanas 8 a 12 | 8–12 · **SE VE** | Espalda frente al espejo (F5). La línea de 12 semanas se llena en rojo |
| 8 | 50,7 s | 5,5 s | Día 90 | AL DÍA 90 · **NO SE NEGOCIA** | Calendario de 90 días con el último casillero marcado (animación) |
| 9 | 56,2 s | 4,5 s | Loop | FALTASTE UN DÍA · **TRANQUI** | Vuelve el primer cuadro (cerebro con mancuerna). Así el loop cierra |

**Duración total:** unos 60 s. Si la toma pasa de 62 s, se recorta la frase «Ya es parte de lo que hacés» (ahorra unos 3 s).

## 3. Evidencia en pantalla

- **Una sola cita:** «Universidad de Londres, 2010 · 96 personas», en el bloque 3.
- Etiqueta chica, gris, abajo a la izquierda, durante todo el bloque.
- No se muestran los otros estudios que se citaban antes (McHugh, Moritani, Damas, Lally en formato de cartel).

## 4. Clips de Flow

Usá el bloque de estilo de `docs/w1-reels-recursos.md` al final de cada prompt. Duración: 6 s por clip, salvo el F16 (4 s). Modelo: el que elijas tras la prueba con F2 y F3.

| # | Bloque | Prompt |
|---|---|---|
| F16 | 1 · Absurdo (nuevo) | A human brain shaped like a muscle, gripping a dumbbell in a dark empty gym, slow push-in, surreal but realistic lighting. |
| F6b | 4 · Semana 1 (nuevo) | Feet in black training shoes descending concrete stairs one step at a time, low camera angle, slow and heavy, legs tired. |
| F3 | 5 · Semanas 2 a 4 | Side view of a barbell being pressed upward smoothly by a person lying on a bench, only arms and bar in frame, the bar rises steadily. |
| F4 | 6 · Semana 4 | Close-up of a flexible tape measure wrapped around a muscular upper arm, the tape tightens slightly, only the arm visible. |
| F5 | 7 · Semanas 8 a 12 | Person seen from behind standing in front of a gym mirror, shoulders and back only, head out of frame, subtle breathing. |

**Animaciones (no Flow):** calendario con un día tachado (bloque 2), cuadrícula de 96 puntos y contador a 66 (bloque 3), señal nerviosa (bloque 5), línea de 12 semanas (bloque 7), calendario de 90 días (bloque 8).

## 5. Efectos de sonido

| Archivo | Dónde |
|---|---|
| `impact.wav` | Primer cuadro (bloque 1) |
| `whoosh-1.wav` | Entre el bloque 1 y el 2 |
| `pop.wav` | Cada tarjeta de texto y el cartel de evidencia |
| `tick.wav` | Contador de 66 días (bloque 3) |
| `swipe.wav` | Línea de 12 semanas (bloque 7) |
| `whoosh-2.wav` | Entre el bloque 8 y el 9 (vuelta al loop) |

Pixabay o Mixkit. Para el latido no hace falta, porque en esta versión no hay pulso.

## 6. Qué cambió frente a la versión anterior

- **Apertura:** frase absurda y primer cuadro sin texto. La expresión de «¿qué?» la pone el que mira.
- **Evidencia:** un solo estudio, en español, con número de personas.
- **Coherencia:** el gancho habla del hábito, el cuerpo se explica en orden y el cierre vuelve al gancho.
- **Cierre:** «Guardalo» y loop con el primer cuadro.

## 7. Pendientes

- Leandro regraba la voz con este texto. El audio anterior (59,4 s) ya no sirve.
- Cuando llegue el audio nuevo, recalculo los tiempos reales.
- Confirmar el prompt F16 y el F6b en Flow.

---
Cuando haya audio, se usa `docs/w1-reel1-elevenlabs.md` para la toma y este documento para el montaje.
