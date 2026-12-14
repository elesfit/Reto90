# Reel 1 · Prompts para los fondos que faltan

Son para los seis tramos del Reel 1 que hoy son solo gráficos sobre negro. Cada prompt ya incluye el estilo, así que se pega entero en Flow o en Gemini (Veo).

## Cómo generarlos

- **Formato:** vertical 9:16. En Flow, elegí 9:16 antes de generar. En Gemini, el prompt ya lo pide, pero revisá que salga vertical.
- **Duración:** 8 s, o lo máximo que permita la herramienta. Yo los recorto al tramo.
- **Sonido:** sin audio, o se lo saco yo al montar.
- **Variantes:** generá dos o tres de cada uno y quedate con la que tenga el movimiento más suave y sin deformaciones en manos y pies.
- **Nombres:** guardalos con el nombre de la tabla, en la carpeta `flow` de Drive.
- **Prioridad:** si no llegás con todos, empezá por B, D y E.

| # | Archivo | Tramo del Reel | Lo que dice la voz |
|---|---|---|---|
| A | `fondo-a-gancho.mp4` | 0:03,7–0:06,3 | «Faltar un día no arruina tu hábito» |
| B | `fondo-b-estudio.mp4` | 0:06,3–0:20,6 | El estudio de la Universidad de Londres |
| C | `fondo-c-cuerpo.mp4` | 0:20,6–0:23,5 | «Mientras tanto, el cuerpo va por su lado» |
| D | `fondo-d-dolor.mp4` | 0:23,5–0:29,9 | Semana 1, el dolor |
| E | `fondo-e-dia90.mp4` | 0:50,7–0:56,3 | «Al día noventa, ir ya no se negocia» |
| F | `fondo-f-cierre.mp4` (opcional) | 0:56,3–0:59,2 | «Guardalo», «si faltaste un día, tranqui» |

B dura 14 s en el Reel. Si la herramienta da 8 s, generá dos tomas distintas (B1 y B2) y las encadeno.

## Prompts

### A · Gancho

```
Vertical 9:16 video. Close-up of a pair of black training shoes and a black gym bag resting on a dark concrete floor next to a closed door, early morning. The camera is almost still, with a very slow push-in. Cinematic, dark moody lighting, deep blacks, a single red accent light (#E6454D) from the side, soft haze, shallow depth of field, 50mm lens, realistic textures. No people, no faces, no text, no logos, no brand names, no green tones.
```

### B · Estudio (fondo para los números)

```
Vertical 9:16 video. Wide shot of a dark gym with several people training in the background, completely out of focus: someone lifting dumbbells, someone on a bench, someone walking between machines. Slow, smooth lateral camera move. The upper half of the frame stays dark and empty so text can be placed over it. Cinematic, dark moody lighting, deep blacks, a single red accent light (#E6454D), soft haze, very shallow depth of field, 50mm lens, natural motion. No faces visible, no text, no logos, no brand names, no green tones.
```

Para B2, cambiá la primera frase por: *Medium shot of a dark gym with weight racks and benches, two people training out of focus in the background.*

### C · El cuerpo va por su lado

```
Vertical 9:16 video. A person seen from behind walks into a dark gym toward a barbell rack, only legs, back and shoulders visible, head out of frame. Slow follow camera at waist height. Cinematic, dark moody lighting, deep blacks, a single red accent light (#E6454D) from the side, soft haze, shallow depth of field, 50mm lens, natural walking motion. No faces visible, no text, no logos, no brand names, no green tones.
```

### D · Semana 1, el dolor

```
Vertical 9:16 video. The morning after a hard workout: a person in shorts slowly and stiffly sits down on a gym bench, then rubs the front of their thigh with one hand, tired body language, muscles sore. Face out of frame, framed from the chest down. Static camera with a very slow push-in. Cinematic, dark moody lighting, deep blacks, a single red accent light (#E6454D) from the side, soft haze, shallow depth of field, 50mm lens, realistic skin texture, natural motion. No text, no logos, no brand names, no green tones.
```

Si el dolor no se nota, probá esta otra versión: *A person slowly walking down a few stairs, holding the handrail, legs stiff and sore, only legs and hand visible.*

### E · Día 90, no se negocia

```
Vertical 9:16 video. Close-up of two hands firmly tying the laces of black training shoes on a gym bench, quick and determined movements, then the person stands up and walks out of frame. Face out of frame. Static camera. Cinematic, dark moody lighting, deep blacks, a strong red rim light (#E6454D), soft haze, shallow depth of field, 50mm lens, realistic textures, natural motion. No text, no logos, no brand names, no green tones.
```

### F · Cierre (opcional)

```
Vertical 9:16 video. A black towel resting on an empty gym bench, a water bottle beside it, the gym dark and quiet. Almost still camera with a very slow push-in, light haze drifting. Cinematic, dark moody lighting, deep blacks, a single red accent light (#E6454D), shallow depth of field, 50mm lens. No people, no text, no logos, no brand names, no green tones.
```

## Si algo sale mal

- **Aparece texto o un logo:** regenerá. Si se repite, agregá al final: *Absolutely no writing anywhere in the frame.*
- **Se ve una cara:** agregá *The head is always out of frame.*
- **Sale muy claro:** agregá *Low-key lighting, 80% of the frame in shadow.*
- **Sale horizontal:** recortarlo a vertical pierde mucha calidad; mejor regenerarlo en 9:16.
- **Manos o pies deformes:** usá otra variante. Si aparecen poco tiempo, igual puedo recortar la parte buena.
