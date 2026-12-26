# Ideas de los videos de referencia para el Reto 90

Fuente: 7 videos y 1 imagen que mandó Leandro el 26/12. Todo se puede hacer con lo que ya usa la app (HTML, CSS y JS), sin librerías nuevas ni cambios de servidor salvo donde se aclara. Colores siempre de la marca (rojo #E6454D sobre negro), nunca verde ni amarillo.

## Antes del 1/2 (chico, se nota mucho, bajo riesgo)

| # | Idea | De qué video | Dónde va |
|---|---|---|---|
| 1 | **Temporizador de descanso entre series.** Al tocar el tick arranca un anillo rojo con 60/90 s, con pausa y +15 s; vibra al terminar. | Widgets oscuros con anillo (Lull) | Entrenar, debajo de la serie hecha |
| 2 | **Tick con rebote y vibración corta.** La palomita entra con un pequeño resorte y el celular vibra 10 ms. El contador `0/3` del ejercicio sube con animación. | Micro-interacciones (Inbox, 20 micro) | Entrenar |
| 3 | **Celebración de racha al completar el día.** Pantalla corta: llama que crece, número que cambia de 4 a 5, los 7 días de la semana con tilde y un botón «Seguir». | Duolingo | Hoy, al completar pasos + comida + entreno |
| 4 | **Barra de abajo tipo «píldora».** La pestaña activa se agranda y muestra su nombre dentro de una píldora de vidrio; las otras quedan solo con ícono. | Liquid glass navigation (Name Pill) | Barra de 4 pestañas |
| 5 | **Pantalla de acceso a pantalla completa.** Foto del gimnasio sin caras de fondo, logo arriba, y abajo dos botones grandes: «Ingresar» y «Crear cuenta». | Imagen EverGym | Registro / ingreso |

## Después del lanzamiento

| # | Idea | De qué video | Nota |
|---|---|---|---|
| 6 | **Notas por voz.** Mantener apretado el micrófono y dictar «cómo me sentí»; se escribe solo en Notas de la sesión. | Hold to talk | Usa el dictado del celular; nada se sube |
| 7 | **Racha con un amigo y «empujón».** Si los dos cumplen, suman racha juntos; si uno no cumplió, el otro le manda un empujón. | Duolingo | Necesita servidor (comunidad) |
| 8 | **Misión del día con barra que se llena.** «Cumplí 7.000 pasos» con la barra que avanza y una mini recompensa al llenarse. | Duolingo | Se apoya en la lista de Hoy |
| 9 | **Deslizar para confirmar** al cerrar la sesión de entrenamiento, para que no se marque por error. | 20 micro (slide to confirm) | Entrenar |
| 10 | **«Deshacer» unos segundos** al borrar una serie, una publicación o un comentario. | Inbox (undo) | Entrenar y Comunidad |
| 11 | **Reacciones** en la comunidad: mantener apretado «fuerza» y elegir entre 3 (fuerza, fuego, aplauso). | 20 micro (reaction pick) | Necesita servidor |
| 12 | **Nutrición con tarjetas grandes de comida** y chips para elegir (gimnasio/casa, desayuno/almuerzo), como el menú de jugos. | Menú CrowdZone | También sirve para la página de venta |

## Lo que no conviene

- **Neumorfismo claro** (botones en relieve sobre gris claro): no va con la marca negra y roja y cuesta leerlo al sol.
- **Muchas animaciones a la vez**: cada pantalla con una sola animación principal. Todas respetan «reducir movimiento» del celular.

## Quién lo hace

Las ideas 1 a 5 son de la app (W2). Las puede hacer Antigravity sobre `claude/w1-inicio-sin-foto`, que ya trae las 4 pestañas, las insignias y el Hoy sin foto. La 7 y la 11 tocan servidor: después del 1/2.
