# Prompts de los 48 ejercicios del reto en fotogramas

Son los 48 ejercicios únicos del plan: 25 de gimnasio y 23 de casa. "Plancha", "Plancha lateral" y "Dead bug" se comparten entre los dos lugares, y la variante de casa "Igual, con banda" se resuelve como el curl con extensión de tríceps con banda.

Cada animación se arma con **4 fotogramas clave**. La app los reproduce de ida y vuelta (**1-2-3-4-3-2**), unos 8 cuadros por segundo, así que no hace falta dibujar la vuelta.

## 1. El personaje: definilo una vez y usalo de referencia en todos

Primero generá la **hoja del personaje**: el mismo atleta de frente, de perfil y de espalda. Después usala como referencia en cada ejercicio.

> Character sheet, athletic fitness coach, short dark hair, light beard, fit muscular build (not bodybuilder), black fitted t-shirt with small red #E6454D details, black training shorts, black socks, red and black sneakers, front view, side view and back view, neutral standing pose, clean semi-realistic 3D illustration style, soft studio lighting, plain dark background #121212, full body, consistent proportions.

Si querés también una versión mujer, hacé otra hoja aparte con el mismo estilo y la misma ropa. Puede ir después.

## 2. Prompt base para cada fotograma

> Same character as the reference sheet, same outfit and proportions. [VIEW] view, full body visible with some margin, camera fixed at hip height, plain dark background #121212, soft studio light with a subtle red rim light, clean semi-realistic 3D illustration, correct exercise technique, neutral spine, no text, no logos, 1:1 square 1024×1024. Exercise: [EXERCISE]. Pose: [FRAME POSE].

**Reglas para que la animación no salte:**

- La cámara, el tamaño del cuerpo y la posición del equipo quedan **iguales** en los 4 cuadros.
- Generá el fotograma 1 y después pedí el 2, el 3 y el 4 **usando el anterior como referencia**, cambiando solo la pose. Usá la misma semilla si la herramienta lo permite.
- El equipo debe verse igual en todos los cuadros: banco, máquina, barra, mancuernas, banda, mochila o silla.
- Revisá la técnica antes de aprobar. Si un cuadro tiene un error (rodilla adentro, espalda redondeada), regeneralo.

**Entrega:** `ef-ex-<nombre>-f01.png` a `-f04.png`, con el nombre exacto de la lista. Yo armo el WebP animado y lo conecto al ▶ del ejercicio.

**Con una herramienta de video** (Higgsfield, Kling, etc.) también sirve:

1. Pedí un clip de 2 a 3 s con la misma cámara fija, de una repetición completa en loop.
2. Usá como imagen inicial tu fotograma 1.
3. Yo saco los cuadros y armo el loop.

---

## 3. Gimnasio (25)

### Fase 1

**01 · Sentadilla goblet** · `ef-ex-sentadilla-goblet` · vista lateral
- F1: Standing tall holding one dumbbell vertically against the chest with both hands, feet shoulder-width, elbows down.
- F2: Hips back and knees bending, a quarter down, chest up.
- F3: Half squat, thighs at 45°, knees tracking over toes.
- F4: Bottom position, thighs parallel to the floor, elbows inside the knees, torso upright, heels down.

**02 · Press de pecho en máquina** · `ef-ex-press-pecho-maquina` · vista lateral
- F1: Seated on a chest press machine, back against the pad, handles at chest level, elbows bent at 90°.
- F2: Arms pushing forward, a third extended.
- F3: Arms two thirds extended.
- F4: Arms fully extended without locking the elbows, shoulders down against the pad.

**03 · Remo en polea sentado** · `ef-ex-remo-polea-sentado` · vista lateral
- F1: Seated at a low cable row, feet on the platform, knees slightly bent, arms extended forward holding a V-handle, torso upright.
- F2: Pulling, elbows starting to bend, shoulder blades retracting.
- F3: Handle halfway to the torso, elbows close to the body.
- F4: Handle touching the lower ribs, elbows behind the torso, chest proud, shoulder blades squeezed.

**04 · Hip thrust en máquina o banco** · `ef-ex-hip-thrust-banco` · vista lateral
- F1: Upper back resting on a flat bench, feet flat on the floor, barbell with pad across the hips, hips down near the floor.
- F2: Hips rising a third of the way.
- F3: Hips two thirds up.
- F4: Hips fully extended in line with knees and shoulders, shins vertical, chin tucked, glutes squeezed.

**05 · Plancha** · `ef-ex-plancha` · vista lateral (gimnasio y casa)
- F1: Forearm plank on a mat, elbows under the shoulders, body in a straight line from head to heels.
- F2: Same position, abdomen visibly braced.
- F3: Same position, breathing out, ribs slightly down.
- F4: Same as F2. Isometric hold: the changes are minimal, like a breathing animation.

**06 · Prensa** · `ef-ex-prensa` · vista lateral
- F1: Seated on a 45° leg press, feet shoulder-width on the platform, legs extended without locking the knees.
- F2: Knees bending, a third down.
- F3: Knees at 90°.
- F4: Deep position, knees close to the chest, lower back still on the pad.

**07 · Jalón al pecho** · `ef-ex-jalon-pecho` · vista lateral
- F1: Seated at a lat pulldown, thighs under the pads, arms fully extended overhead gripping a wide bar.
- F2: Pulling down, the bar at forehead height.
- F3: Bar at chin height, elbows going down and back.
- F4: Bar touching the upper chest, chest up, slight lean back, elbows pointing down.

**08 · Peso muerto rumano con mancuernas** · `ef-ex-peso-muerto-rumano-mancuernas` · vista lateral
- F1: Standing tall holding two dumbbells in front of the thighs, knees soft.
- F2: Hinging at the hips, dumbbells at knee height, back flat.
- F3: Dumbbells at mid-shin, hips pushed far back.
- F4: Maximum hinge with a neutral spine, torso almost parallel to the floor, dumbbells close to the legs, slight knee bend.

**09 · Press de hombro con mancuernas, sentado** · `ef-ex-press-hombro-mancuernas` · vista frontal
- F1: Seated on an upright bench, dumbbells at shoulder height, palms forward, elbows under the wrists.
- F2: Pressing up, a third.
- F3: Two thirds up.
- F4: Arms extended overhead, dumbbells close together without touching, core braced.

**10 · Dead bug** · `ef-ex-dead-bug` · vista lateral 3/4 (gimnasio y casa)
- F1: Lying on the back on a mat, arms pointing to the ceiling, hips and knees at 90°, lower back pressed to the floor.
- F2: The right arm starts going back overhead while the left leg starts extending.
- F3: The right arm and the left leg are almost extended, hovering above the floor.
- F4: The right arm is fully extended overhead and the left leg fully extended, both just above the floor, lower back still flat.

### Fase 2 y 3

**11 · Sentadilla con barra o en Smith** · `ef-ex-sentadilla-barra` · vista lateral
- F1: Standing with a barbell on the upper back, hands gripping it outside the shoulders, feet shoulder-width.
- F2: Hips back and knees bending, a quarter down.
- F3: Half squat.
- F4: Thighs parallel, chest up, knees over toes, bar over mid-foot.

**12 · Press de banca con mancuernas** · `ef-ex-press-banca-mancuernas` · vista lateral
- F1: Lying on a flat bench, feet on the floor, dumbbells pressed up over the chest.
- F2: Lowering, elbows starting to bend at 45° from the torso.
- F3: Dumbbells halfway down.
- F4: Dumbbells at chest level, elbows slightly below the bench line, shoulder blades retracted.

**13 · Remo con barra** · `ef-ex-remo-barra` · vista lateral
- F1: Hip-hinged at 45°, back flat, knees soft, arms extended holding a barbell below the knees.
- F2: Pulling, the bar rising to knee height.
- F3: Bar at mid-thigh, elbows bending back.
- F4: Bar touching the lower abdomen, elbows behind the torso, shoulder blades squeezed, torso angle unchanged.

**14 · Curl femoral en máquina** · `ef-ex-curl-femoral-maquina` · vista lateral
- F1: Lying face down on a leg curl machine, ankles under the pad, legs extended.
- F2: Knees bending at 30°.
- F3: Knees at 70°.
- F4: Knees at 110°, pad close to the glutes, hips pressed on the bench.

**15 · Elevaciones laterales** · `ef-ex-elevaciones-laterales` · vista frontal
- F1: Standing, dumbbells at the sides, slight elbow bend, slight forward lean.
- F2: Arms rising out to the sides at 30°.
- F3: Arms at 60°.
- F4: Arms at shoulder height (90°), elbows slightly bent and leading, wrists neutral.

**16 · Curl de bíceps con mancuernas** · `ef-ex-curl-biceps-mancuernas` · vista lateral 3/4
- F1: Standing, arms extended at the sides holding dumbbells, palms forward, elbows at the ribs.
- F2: Curling, forearms at 45°.
- F3: Forearms at 90°.
- F4: Dumbbells at shoulder height, elbows fixed at the sides, biceps contracted.

**17 · Peso muerto rumano con barra** · `ef-ex-peso-muerto-rumano-barra` · vista lateral
- F1: Standing tall holding a barbell in front of the thighs, overhand grip, knees soft.
- F2: Hinging, bar at knee height.
- F3: Bar below the knees, hips far back.
- F4: Bar at mid-shin, torso near parallel, flat back, bar close to the legs.

**18 · Jalón al pecho o dominadas asistidas** · `ef-ex-dominada-asistida` · vista lateral
- F1: Kneeling on an assisted pull-up machine pad, arms fully extended gripping the handles overhead.
- F2: Pulling up, elbows bending.
- F3: Head halfway to the bar.
- F4: Chin above the handles, chest up, elbows down and back.

**19 · Press inclinado con mancuernas** · `ef-ex-press-inclinado-mancuernas` · vista lateral
- F1: Lying on a 30° incline bench, dumbbells pressed up above the upper chest.
- F2: Lowering, elbows bending.
- F3: Halfway down.
- F4: Dumbbells at upper chest level, elbows at 45° from the torso.

**20 · Zancadas caminando** · `ef-ex-zancadas-caminando` · vista lateral
- F1: Standing tall holding dumbbells at the sides.
- F2: Stepping forward with the right leg, heel landing.
- F3: Descending, both knees bending.
- F4: Lunge bottom, the front knee at 90° over the ankle, the back knee just above the floor, torso upright.

**21 · Extensión de tríceps en polea** · `ef-ex-extension-triceps-polea` · vista lateral
- F1: Standing at a high cable, holding a rope, elbows bent at 90° and pinned at the sides.
- F2: Pushing down, forearms at 45° below horizontal.
- F3: Almost extended.
- F4: Arms fully extended, rope ends split apart next to the thighs, elbows still pinned.

**22 · Plancha lateral** · `ef-ex-plancha-lateral` · vista frontal (gimnasio y casa)
- F1: Side plank on the right forearm, elbow under the shoulder, feet stacked, body in a straight line.
- F2: Same, hips slightly higher and core braced.
- F3: Same, breathing out.
- F4: Same as F2. Isometric hold with minimal changes.

### Día C (opcional, fase 3)

**23 · Hip thrust** · `ef-ex-hip-thrust` · vista lateral
- F1: Upper back on a bench, barbell on the hips, hips low.
- F2: Hips rising.
- F3: Two thirds up.
- F4: Full hip extension, shins vertical, glutes squeezed, ribs down.

**24 · Curl de bíceps + extensión de tríceps (alternados)** · `ef-ex-curl-triceps-alternado` · vista lateral 3/4
- F1: Standing with dumbbells, arms at the sides.
- F2: Top of a biceps curl, dumbbells at the shoulders.
- F3: Dumbbell held overhead with both hands, elbows pointing up (start of the triceps extension).
- F4: The dumbbell lowered behind the head, elbows bent and pointing up.

**25 · Abdominal en polea o crunch** · `ef-ex-crunch-polea` · vista lateral
- F1: Kneeling facing a high cable, holding a rope beside the head, hips high, torso upright.
- F2: Crunching, the spine starting to flex.
- F3: Halfway, elbows moving toward the thighs.
- F4: Full crunch, elbows near the knees, hips not moving.

---

## 4. Casa (23 más: Plancha, Plancha lateral y Dead bug ya están arriba)

**26 · Sentadilla goblet con mochila o mancuerna** · `ef-ex-sentadilla-goblet-mochila` · vista lateral
- F1: Standing, hugging a filled backpack against the chest, feet shoulder-width, at home (simple living room, plain).
- F2: A quarter down.
- F3: Half squat.
- F4: Thighs parallel, torso upright, heels down.

**27 · Flexiones inclinadas en mesa o banco** · `ef-ex-flexion-inclinada` · vista lateral
- F1: Hands on the edge of a sturdy table, arms extended, body straight in an inclined plank.
- F2: Bending the elbows, chest moving toward the table.
- F3: Halfway down.
- F4: Chest close to the table edge, elbows at 45°, body straight.

**28 · Remo con mancuerna o banda** · `ef-ex-remo-banda` · vista lateral
- F1: Seated on the floor, legs extended, resistance band looped around the feet, arms extended holding the ends.
- F2: Pulling, elbows bending.
- F3: Hands halfway.
- F4: Hands at the lower ribs, elbows behind, shoulder blades squeezed.

**29 · Puente de glúteos** · `ef-ex-puente-gluteos` · vista lateral
- F1: Lying on the back on a mat, knees bent, feet flat, arms at the sides, hips on the floor.
- F2: Hips rising a third.
- F3: Two thirds up.
- F4: Hips fully up in line with knees and shoulders, glutes squeezed.

**30 · Zancada estática** · `ef-ex-zancada-estatica` · vista lateral
- F1: Split stance, right foot forward, left foot back on the toes, standing tall.
- F2: Lowering, both knees bending.
- F3: Halfway.
- F4: Bottom, the front knee at 90°, the back knee just above the floor, torso upright.

**31 · Remo con banda o remo invertido bajo una mesa firme** · `ef-ex-remo-invertido-mesa` · vista lateral
- F1: Lying under a sturdy table, holding its edge with both hands, arms extended, heels on the floor, body straight.
- F2: Pulling the chest up, elbows bending.
- F3: Halfway up.
- F4: Chest near the table edge, body straight from head to heels, shoulder blades squeezed.

**32 · Peso muerto rumano con mochila** · `ef-ex-peso-muerto-rumano-mochila` · vista lateral
- F1: Standing holding a filled backpack by the handles in front of the thighs.
- F2: Hinging, the backpack at the knees.
- F3: Backpack below the knees.
- F4: Maximum hinge with a flat back, the backpack at mid-shin.

**33 · Press de hombro con banda o mancuernas** · `ef-ex-press-hombro-banda` · vista frontal
- F1: Standing on a resistance band, handles at shoulder height, palms forward.
- F2: Pressing up a third, the band stretching.
- F3: Two thirds.
- F4: Arms fully extended overhead, core braced.

**34 · Sentadilla búlgara** · `ef-ex-sentadilla-bulgara` · vista lateral
- F1: Rear foot on a chair or sofa behind, front foot forward, standing tall.
- F2: Lowering, the front knee bending.
- F3: Halfway.
- F4: Bottom, the front thigh near parallel, the back knee close to the floor, torso slightly forward.

**35 · Flexiones (completas o de rodillas)** · `ef-ex-flexiones` · vista lateral
- F1: High plank on hands, arms extended, body straight.
- F2: Lowering, elbows bending at 45°.
- F3: Halfway.
- F4: Chest just above the floor, body straight, elbows at 45°.

**36 · Remo unilateral con mancuerna o mochila** · `ef-ex-remo-unilateral` · vista lateral
- F1: The left hand and left knee on a chair, back flat, the right arm hanging holding a dumbbell.
- F2: Pulling, the elbow bending.
- F3: Dumbbell halfway up.
- F4: Dumbbell at the hip, elbow high and close to the body, back still flat.

**37 · Curl femoral deslizante con toalla** · `ef-ex-curl-femoral-toalla` · vista lateral
- F1: Lying on the back, heels on a towel on a smooth floor, hips lifted in a bridge, legs almost extended.
- F2: Pulling the heels toward the glutes, a third.
- F3: Two thirds, hips still up.
- F4: Heels close to the glutes, knees bent at 90°, hips high.

**38 · Elevaciones laterales con banda o botellas** · `ef-ex-elevaciones-laterales-botellas` · vista frontal
- F1: Standing holding two full water bottles at the sides.
- F2: Arms rising to 30°.
- F3: 60°.
- F4: Shoulder height, elbows slightly bent.

**39 · Curl de bíceps con banda o mochila** · `ef-ex-curl-biceps-banda` · vista lateral 3/4
- F1: Standing on a resistance band, arms extended holding the handles, palms forward.
- F2: Curling, forearms at 45°.
- F3: 90°.
- F4: Hands at the shoulders, elbows fixed at the sides.

**40 · Peso muerto rumano a una pierna** · `ef-ex-peso-muerto-una-pierna` · vista lateral
- F1: Standing on the right leg, a dumbbell in the left hand, slight knee bend.
- F2: Hinging forward, the left leg lifting behind.
- F3: Torso at 45°, the left leg in line with the torso.
- F4: Torso near parallel, the left leg extended back in a straight line, hips square, the weight near the floor.

**41 · Dominadas asistidas con banda o remo invertido** · `ef-ex-dominada-banda` · vista lateral
- F1: Hanging from a doorway pull-up bar, a resistance band looped under one knee, arms extended.
- F2: Pulling up, elbows bending.
- F3: Halfway.
- F4: Chin above the bar, chest up.

**42 · Flexiones lentas (3 segundos al bajar)** · `ef-ex-flexiones-lentas` · vista lateral
- F1: High plank on hands, body straight.
- F2: A third down (slow).
- F3: Two thirds down.
- F4: Chest just above the floor. Same poses as the push-up; the app plays it slower.

**43 · Zancadas hacia atrás** · `ef-ex-zancada-atras` · vista lateral
- F1: Standing tall, feet together.
- F2: Stepping back with the left leg, toes landing.
- F3: Lowering.
- F4: Bottom, the front knee at 90°, the back knee just above the floor.

**44 · Fondos en silla** · `ef-ex-fondos-silla` · vista lateral
- F1: Hands on the front edge of a sturdy chair behind the body, legs bent with feet on the floor, arms extended.
- F2: Lowering, elbows bending back.
- F3: Halfway.
- F4: Elbows at 90°, hips close to the chair, shoulders down.

**45 · Puente de glúteos a una pierna** · `ef-ex-puente-una-pierna` · vista lateral
- F1: Lying on the back, the left foot flat, the right leg extended in the air, hips down.
- F2: Hips rising.
- F3: Two thirds.
- F4: Hips fully up, the extended leg in line with the torso, pelvis level.

**46 · Elevaciones laterales con banda** · `ef-ex-elevaciones-laterales-banda` · vista frontal
- F1: Standing on a resistance band, handles at the sides.
- F2: Arms rising to 30°, the band stretching.
- F3: 60°.
- F4: Shoulder height.

**47 · Curl + extensión de tríceps con banda (alternados)** · `ef-ex-curl-triceps-banda` · vista lateral 3/4
- F1: Standing on a band, arms extended.
- F2: Top of the biceps curl with the band.
- F3: Turned away from the anchor (band under the back foot), hands behind the head, elbows pointing up.
- F4: Arms extended overhead, the band stretched (triceps extension).

**48 · Crunch inverso** · `ef-ex-crunch-inverso` · vista lateral
- F1: Lying on the back on a mat, hands at the sides, hips and knees at 90°.
- F2: Curling the pelvis up, knees moving toward the chest.
- F3: Hips lifting off the mat.
- F4: Knees close to the chest, the lower back lifted, controlled.

---

## 5. Prioridad sugerida

Empezá por los ejercicios de la fase 1, porque son los que se ven primero:

- **Gimnasio:** 01 a 10.
- **Casa:** 26 a 33, más Plancha (05) y Dead bug (10).

Ya hay demos propias de prueba de la sentadilla goblet, el remo y el hip thrust. Tus fotogramas, una vez aprobados, las reemplazan.
