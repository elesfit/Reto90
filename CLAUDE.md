# Reto ELESFIT 90: reglas para toda la app

## Reglas fijas de Leandro (1/1/2027)

Mandan sobre el resto de este archivo. Antes de seguir, leer `HANDOFF.md`.

- **Trato:** llamarlo Leandro al empezar y al terminar cada tarea. Español rioplatense, corto y sin tecnicismos. Trabaja solo desde el celular: no mandarlo a buscar archivos.
- **Ser directo y modificar solo lo necesario**, para ahorrar tokens.
- **Tecnología:** solo HTML, CSS y JavaScript puros, más Three.js guardado en el repo si hace falta 3D. Sin React ni librerías de internet. Todo tiene que andar sin conexión.
- **Pantalla:** completa, sin bordes negros a los lados (`100vw`, fondo `#0A0A0A`). Las pantallas fijas no se desplazan (`100dvh`).
- **Colores:** negro total en el tema oscuro (`mapa/ui/negro.css`, confirmado el 1/1/2027), rojo `#E53935`.
- **Rafi:** llama roja con ojos blancos, sin brazos ni pies. Animaciones estilo Duolingo, en `css/motion.css` y `js/elesfit-motion.js`.

**Dónde está hoy lo que nombran esas reglas** (no crear copias):
- `css/motion.css` y `js/elesfit-motion.js` no existen con ese nombre. Son `mapa/ui/movimiento.css` y `mapa/ui/fiesta.js`, que expone `ElesfitMotion`.
- Three.js todavía no está en el repo. Rafi se dibuja con WebGL propio y con imágenes.
- El código todavía usa el rojo `#E6454D`. Falta pasarlo al de arriba; ver `HANDOFF.md`.
- La única parte que usa internet es la cuenta: el acceso de Firebase, el respaldo, el ranking y la comunidad.

---

App en HTML, CSS y JavaScript sin framework ni paso de armado (`mapa/`). No sumar React, Tailwind ni librerías de animación: lo mismo se hace con lo que ya hay.

**Pantalla**
- Fondo de borde a borde, sin franjas laterales. Acceso en `#0A0A0A`, `100dvh`, sin desplazamiento, respetando `env(safe-area-inset-*)`.
- Medidas compactas: `docs/reglas-pantallas-compactas.md` de la rama `coordinacion/estado`. Probar en 360×640 y 390×844, claro y oscuro.
- Nada tapa a nada: controles de 44 px o con 8 px de separación (`scripts/test-superposicion-browser.mjs`).

**Color y letra**
- Negro `#0A0A0A`/`#121212`, hojas `#161616`, bordes `#262626`, rojo `#E6454D`, rojo profundo `#A13036`, piso de botón `#991B1B`, gris `#8C8C8C`, blanco. Otros colores solo para dar sentido (racha, hielo, podio). Sin pasteles.
- Oswald, Teko y Poppins, guardadas en el repo.
- Dibujos de tarjetas: 64 px como máximo en Hoy, con menos opacidad y fundidos en la placa (`ui/fusion.css`). Ningún resplandor puede terminar en una línea: se apaga en varios pasos hasta cero.
- Barra de abajo de vidrio, con desenfoque corto (9 px): uno mayor deja ver un corte contra el borde de la pantalla.

**Movimiento**
- Resortes en `mapa/ui/movimiento.css`: `--r-rebote` premios, `--r-seco` botones, `--r-suave` hojas.
- Botón principal con piso: clases `.btn` o `.sc-go`. No inventar otro.
- Avisos: `toast("texto")` en `legacy-app.js`, que muestra a Rafi (`ui/aviso-rafi.js`).
- Paneles de premio: `encender(panel, { escena, inclina, colores })`, `titular()` y `contar()` de `ui/fiesta.js`. Desde archivos sin módulos: `ElesfitMotion.toast({ title, message, type })`, `.achievement({ title, subtitle, image, outfit })`, `.animateNumber()` y `.haptic()`.
- Premios: insignias, cofres, regalos, racha y podio pasan por la cola de `checkWins`, de a uno.
- Vibración solo con `vibrar()` (`ui/vibrar.js`), que respeta la preferencia de la persona.
- Todo tiene versión quieta con `prefers-reduced-motion`.

**Rafi**
- Llama roja, interior oscuro, ojos blancos, **sin brazos ni manos**.
- **Nunca mira la contraseña**, tampoco cuando se muestra.
- Atuendos: la prenda manda y la llama toma su forma (`ui/rafaga/puestos.js`; los dibujos quietos los viste `vestidos.js`). Lo rígido no se dobla, la tela sí. Con gorra, gorro o casco la llama no asoma; con vincha, corona, cabezal y auriculares sale por arriba; en el casco de astronauta queda adentro. Nunca un PNG suelto encima.
- Escenas de racha: en `mapa/ui/escenas-racha.js` (semanas 1 a 5), `escenas-racha-2.js` (6 a 9) y `escenas-racha-3.js` (10 a 13), con lo común en `racha-piezas.js`, con Rafi dibujado por `mapa/ui/rafi-plano.js`. **Rafi en 2D y sin imágenes, todo por código. Los objetos pueden ser 3D cuando ganan con volumen (Leandro, 2/1/2027, cambia lo anterior):** están en `mapa/ui/objetos-3d.js`, sin librerías (pesas, corona, bolos, cohete, globos, pelotas, estrellas, reloj, cañón, copa, caja sorpresa, arco y pelota de fútbol, yoyó, torta y ladrillos); `pieza()` los apoya en la escena y, si el teléfono no puede, devuelve false y se usa el dibujo 2D, que se conserva. Las formas se juntan con `suma()`, nunca con `push(...lista)`, que se corta en algunos teléfonos. No usar código de LYGIA: su licencia no permite apps comerciales. Rafi conserva siempre su aspecto: borde encendido que se funde hacia el interior oscuro, brillo propio, cuerpo bajo y ancho, ojos separados y boca fina (plano y liso perdía su aspecto). **Los objetos se dibujan en el estilo de Rafi, con sus colores propios (Leandro, 2/1/2027):** borde encendido que se funde hacia un centro más oscuro del mismo color y un resplandor tenue; nada de plástico ni metal con reflejos duros. Minimalista: sin rayos de fondo ni confeti de más. **Cada objeto 3D nuevo o rehecho parte de buscar su técnica en `github.com/petergpt/cpp-3d-styles` (Leandro, 2/1/2027; licencia MIT):** es un programa de video en C++, así que la técnica se vuelve a escribir en `objetos-3d.js` y se nombra el estudio usado. Hechos: huevo (90, porcelana con luz adentro: `brasa`), estrella (625, lámina inflada) y corona (63 y 232, oro y piedras talladas), gelatina (381), nube (548), burbuja (605), pétalo (43), copos de crema de la torta (57), cristal (164 y 296) y globo aerostático (145). Lo que se repite en un cuadro va con `varias` o `quieta`, para no pesarle al teléfono. En 3D lo hace `objetos-3d.js` (`claro` para lo muy chico, `halo` para el resplandor). **El hielo es su propia llama congelada, nunca un bloque ni grietas pintadas:** `mapa/ui/hielo-3d.js`, con grosor y partido en trozos de verdad. **Los hitos 7, 30, 60 y 90 están en `mapa/ui/escenas-hitos.js`; el color nuevo nunca aparece de golpe: lo cargan y le sube desde abajo** (el 60 lo carga el planeta violeta). Las semanas completas ya rehechas (14, 21, 28, 35, 42, 49, 56, 63 y 70) están en `mapa/ui/escenas-semanas.js`. Orden de trabajo: 30, 60 y 90; después las semanales, alguna intermedia y el resto. Los que siguen en 2D llevan el acabado de `mapa/ui/relieve.js` (2/1/2027): sombra de borde duro y brillo, con la luz siempre de arriba a la izquierda. Se aplica solo a todo lo que dibujan las escenas; lo que va sin acabado se dibuja dentro de `liso()`, y lo mullido (nubes, humo) con `bulto()`. La idea sale de los estilos 136 y 625 de `github.com/petergpt/cpp-3d-styles`, que solo se mira. **La llama cambia de color con la racha** (`colorDe`): roja hasta el 29, azul desde el 30, violeta desde el 60, dorada desde el 75 y de todos los colores a los 90; en esos días el color nuevo le sube en vivo (`tenir`, `cambia`). Lo que él enciende usa `COLOR.vivo`, nunca un rojo fijo. Fuente: las rachas de Duolingo en la colección Open UI (`github.com/21ar/open-ui`), que solo se mira, no se copia ni se instala. Receta: empieza gris con el número gris; se aplasta hasta ser pastilla y ahí cambia de color; sale como gota; cae, rebota y el número toma color. Cada día suma una idea propia; las semanas completas (7, 14, 21…) son más largas. Hechas las 39 principales: 1, 3, 7, 9, 11, 14, 16, 18, 21, 23, 25, 28, 30, 32, 35, 37, 39, 42, 44, 46, 49, 51, 53, 56, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 81, 84, 86, 88 y 90. Falta: una distinta para cada uno de los 90 días. Los dibujos y videos anteriores quedan en `docs/material/racha/`, fuera de la app.
- La animación de inicio (`boot-intro.js`) es solo del inicio. Cada logro tiene la suya. La racha no lleva un aro alrededor de Rafi (Leandro lo sacó); el avance lo muestran los días, y el de hoy cae y se sella.
- No reprocha: avisa, acompaña y festeja.

**Cuidado**
- Sin claves ni datos reales en el repo, que es público. Sin inventar datos ni promesas.
- Nadie publica en `main` ni en producción sin el OK de Leandro.
- Un archivo nuevo de `mapa/` se agrega a `SHELL` en `mapa/sw.js`.
- Funciona sin conexión: nada se pide a servidores de terceros para mostrar la app (ni scripts, ni letras, ni imágenes).
- Avisos: campanita y pantalla en `ui/avisos.js`; recordatorios con la app cerrada en `data/recordatorios.js` y `native/plugin/.../avisos`. Apagados hasta que la persona los prende.
- Herramientas o skills de terceros sirven para revisar, pero no agregan dependencias a la app.
- Pruebas: `node --test mapa/tests/*.test.* native/tests/*.test.js` y `scripts/test-*-browser.mjs`.

- Tema oscuro casi negro: `mapa/ui/negro.css` va último. Las placas nuevas no llevan velo blanco en oscuro.
- Sonidos: un archivo por momento en `mapa/sonidos/` (ver `CREDITS.md`). Los botones y Rafi van con `sonarToque`; los premios, con `sonar`. Nunca dos encima.
- Rafi no tiene pies ni brazos. El salto (`assets/rafi/salto.webp`) sale al completar la semana y al llegar a los pasos; no va en la presentación.
