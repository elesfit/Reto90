# Reel 1 · Voz en ElevenLabs

La idea es que suene a alguien que te cuenta algo que sabe, no a un locutor vendiendo. Tono cercano, ritmo de conversación y una sola subida de energía, al final.

## Configuración

- **Voz:** lo ideal es clonar la tuya con *Instant Voice Clone*: 1 a 2 minutos de audio tuyo hablando tranquilo, sin música. Si no, buscá en la Voice Library «Spanish» y «Argentina» (o «Rioplatense») y elegí una voz masculina, joven y cálida, que no sea de locutor.
- **Modelo:** **Eleven v3**, que entiende las indicaciones entre corchetes.
  - Stability: **Natural**, ni Creative ni Robust.
  - Si la voz pierde el acento argentino, probá **Multilingual v2** con el texto B.
- **Multilingual v2:**
  - Stability 40–45 %;
  - Similarity 80 %;
  - Style 15–20 %;
  - Speaker boost activado;
  - Speed 0,95.
- Generá 3 o 4 tomas y quedate con la más natural. Si una frase sale rara, regenerá solo esa frase y yo la empalmo.

**Pronunciación.** El texto ya viene escrito así:
- «Elesfit», no «ELESFIT», para que no lo deletree;
- «reto» en minúscula, para que no lo lea como sigla;
- «primero de febrero», como se dice acá;
- los números en letras.

---

## Texto A · Eleven v3 (pegar tal cual)

```
[thoughtful] El primer mes de entrenamiento... no se ve.

Y por eso la mayoría abandona justo antes de que empiece lo bueno.

[curious] Semanas uno a cuatro. Levantás más peso, pero el músculo casi no cambió.
Lo que mejora es tu sistema nervioso: aprende a usar mejor el músculo que ya tenés.

Semanas cuatro a ocho. El músculo empieza a crecer. Se puede medir... aunque en el espejo todavía cueste verlo.

Semanas ocho a doce. Acá suelen aparecer los cambios que se notan. La ropa. La postura. La energía.

[exhales] Y algo más. Armar un hábito lleva, en promedio, sesenta y seis días.
A los noventa, entrenar ya no es un esfuerzo. [warmly] Es lo que hacés.

Por eso el reto Elesfit noventa dura noventa días. Arranca el primero de febrero, en grupo.

[excited] Comentá «reto» y te aviso primero. [thoughtful] El primer mes no se ve... El tercero, sí.
```

Si alguna indicación entre corchetes se escucha leída en voz alta, borrala y volvé a generar. Los «...» y los saltos de línea marcan las pausas.

---

## Texto B · Multilingual v2 (sin indicaciones, con pausas)

```
El primer mes de entrenamiento... no se ve. <break time="0.5s" />
Y por eso la mayoría abandona justo antes de que empiece lo bueno. <break time="0.6s" />
Semanas uno a cuatro. Levantás más peso, pero el músculo casi no cambió. <break time="0.3s" />
Lo que mejora es tu sistema nervioso: aprende a usar mejor el músculo que ya tenés. <break time="0.6s" />
Semanas cuatro a ocho. El músculo empieza a crecer. Se puede medir, aunque en el espejo todavía cueste verlo. <break time="0.6s" />
Semanas ocho a doce. Acá suelen aparecer los cambios que se notan: la ropa, la postura, la energía. <break time="0.7s" />
Y algo más. Armar un hábito lleva, en promedio, sesenta y seis días. <break time="0.4s" />
A los noventa, entrenar ya no es un esfuerzo. Es lo que hacés. <break time="0.7s" />
Por eso el reto Elesfit noventa dura noventa días. Arranca el primero de febrero, en grupo. <break time="0.5s" />
Comentá «reto» y te aviso primero. <break time="0.4s" /> El primer mes no se ve. El tercero, sí.
```

---

## Intención, frase por frase

Sirve para elegir la mejor toma.

| Frase | Cómo tiene que sonar |
|---|---|
| El primer mes… no se ve. | Bajo y seguro, como quien cuenta un secreto. La pausa antes de «no se ve» es el gancho. |
| Y por eso la mayoría abandona… | Con algo de empatía, sin dramatizar. «Lo bueno» se dice con una sonrisa. |
| Semanas uno a cuatro… | Explicando, curioso. El «pero» marca el contraste. |
| Lo que mejora es tu sistema nervioso… | Didáctico y tranquilo; acá el oyente aprende algo. |
| Semanas cuatro a ocho… | Un poco más de energía: ya hay avance. |
| Semanas ocho a doce… | Satisfacción. «La ropa. La postura. La energía.» con una pequeña pausa entre cada una. |
| Y algo más… sesenta y seis días. | Cambio de tema, como un dato extra que sorprende. |
| A los noventa… Es lo que hacés. | Cálido. Es la frase emocional del video. |
| Por eso el reto Elesfit noventa… | Natural, como contando un plan, no como anuncio. Sin subir el volumen. |
| Comentá «reto»… El tercero, sí. | Invitación amable; el cierre, bajo y con intención, como el arranque (loop). |

**Lo que hay que evitar:**
- la voz de locutor de radio, con todo acentuado;
- el entusiasmo forzado en «Reto Elesfit noventa»;
- terminar las frases subiendo el tono, como si fueran preguntas.

**Exportá** en MP3 de 44,1 kHz o en WAV, y llamalo `voz-reel1`.
