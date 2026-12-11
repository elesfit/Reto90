# Reel 1 · Voz en ElevenLabs (versión 8, apertura absurda y una sola fuente)

Explica qué le pasa al cuerpo y a la cabeza en 90 días. Hay un solo estudio como evidencia, y lo demás se explica a partir de él. Suena a alguien que sabe y lo cuenta claro, no a anuncio ni a locutor.

## Configuración (modelo v4)

- **Modelo:** v4, que acepta indicaciones de tono entre corchetes.
- **Voz:** tu voz clonada o, si no, una voz argentina masculina y cálida.
- **Tomas:** generá 3 o 4. Si una frase sale rara, regenerá solo esa frase.
- **Duración esperada:** unos 55 a 60 s. Si pasa de 62 s, recorto.
- **Números:** ya están escritos en letras.

## Texto para pegar en v4 (con indicaciones)

```
[playful] Tu cerebro va al gimnasio. Vos solo te llevás el crédito.

[curious] ¿Qué? [calm] Faltar un día no arruina tu hábito.

[calm] Lo dice un estudio de la Universidad de Londres que siguió a noventa y seis personas armando un hábito nuevo. En promedio, tardaron sesenta y seis días en automatizarlo. Y varió mucho: de dieciocho a más de doscientos cincuenta días.

[matter-of-fact] Mientras tanto, el cuerpo va por su lado. Semana uno: te duele todo al día siguiente. Es normal, y no significa que entrenaste mejor.

[calm] Semanas dos a cuatro: levantás más, pero te ves igual. Lo que cambia es el sistema nervioso, que aprende a usar los músculos que ya tenés.

[confidential] Semana cuatro: empieza el crecimiento real. Antes de eso, parte de lo que ves es hinchazón.

[upbeat] Semanas ocho a doce: la ropa te queda distinta, y subís la escalera sin cansarte tanto.

[confident] Por eso, al día noventa, ir ya no se negocia. Ya es parte de lo que hacés.

[warm] Guardalo. Y si faltaste un día, tranqui: no arruina tu hábito.
```

## Respaldo: texto sin indicaciones

Usalo solo si v4 lee las indicaciones en voz alta en todas las tomas.

```
Tu cerebro va al gimnasio. Vos solo te llevás el crédito.

¿Qué? Faltar un día no arruina tu hábito.

Lo dice un estudio de la Universidad de Londres que siguió a noventa y seis personas armando un hábito nuevo. En promedio, tardaron sesenta y seis días en automatizarlo. Y varió mucho: de dieciocho a más de doscientos cincuenta días.

Mientras tanto, el cuerpo va por su lado. Semana uno: te duele todo al día siguiente. Es normal, y no significa que entrenaste mejor.

Semanas dos a cuatro: levantás más, pero te ves igual. Lo que cambia es el sistema nervioso, que aprende a usar los músculos que ya tenés.

Semana cuatro: empieza el crecimiento real. Antes de eso, parte de lo que ves es hinchazón.

Semanas ocho a doce: la ropa te queda distinta, y subís la escalera sin cansarte tanto.

Por eso, al día noventa, ir ya no se negocia. Ya es parte de lo que hacés.

Guardalo. Y si faltaste un día, tranqui: no arruina tu hábito.
```

## Intención, frase por frase

| Frase | Cómo tiene que sonar |
|---|---|
| Tu cerebro va al gimnasio… | Divertido, con cara de estar contando un secreto. |
| ¿Qué? | Pausa de un segundo. Es la reacción del que mira. |
| Faltar un día no arruina tu hábito. | Directo, como respuesta al «¿qué?». Es lo contrario de lo que cree la mayoría. |
| Lo dice un estudio de la Universidad de Londres… | Claro y con autoridad. El número de personas se dice despacio. |
| Mientras tanto, el cuerpo va por su lado. | Cambio de tono, como quien pasa de un tema a otro. |
| Semana uno… | Natural, tranquilizador. «No significa que entrenaste mejor» con un poco de énfasis. |
| Semana cuatro… | Honesto, como contando algo que pocos dicen. |
| Por eso, al día noventa… | Convencido, bajando el ritmo. |
| Guardalo… | Cercano y calmo. Repite el gancho, así el loop cierra el video. |

**Lo que hay que evitar:**
- la voz de locutor o de anuncio;
- terminar las frases subiendo el tono;
- leer el estudio como una lista de datos.

**Exportá** en MP3 de 44,1 kHz o en WAV, con el nombre `voz-reel1`.
