# Pedido para Antigravity · 29/12/2026

Cuatro tareas, cada una en su rama. **Ahora hacé solo la 1 y la 2**, entregá y pará. La 3 y la 4 arrancan cuando Leandro lo diga.

## Tarea 1 · `antigravity/reacciones-guia` (corta, va primero)
En la guía de Rafi, pantalla 3, el texto manda a un botón equivocado. Reemplazalo por este, tal cual:

> Ahí ves tu entrenamiento, cargás tus pasos y marcás tu comida. ¿Tenés una duda? Tocá «Mi cuenta», arriba, y después «Escribir a Leandro».

Ajustá la prueba que mira ese texto. No cambies nada más.

## Tarea 2 · `antigravity/botones` (desde `claude/w1-letras-app`, 8863b16)
Leandro vio botones casi superpuestos en varias pantallas.

1. Escribí `scripts/test-superposicion-browser.mjs`, que recorra la app con datos ficticios y mida los botones y enlaces visibles. Tiene que avisar cuando dos se pisan, cuando quedan a menos de 8 px y uno mide menos de 44 px, o cuando la barra de abajo o el botón «+» tapan un botón al final del desplazamiento.
2. Tamaños: 360×640, 390×844 y 412×915. También con letra grande (texto al 130%) y en tema claro.
3. Pantallas: Hoy, Entrenar, hoja de entrenamiento, reproductor, «¡Entreno terminado!», festejo de racha y de insignia, Reto, Evolución, Comunidad, publicar, comentarios, Chispas, perfil, Ajustes, ingreso y registro.
4. Primero entregá la lista con captura de cada caso. Después corregí **solo espacios, tamaños y posición**: no cambies el diseño, los textos ni lo que hace cada botón. Los casos dudosos quedan en la lista para que decida Leandro.

No toques `mapa/ui/rafaga.js`, `racha.js`, `sonidos.js`, `reproductor.js` ni las partes de sonido y festejos de `legacy-app.js`: las tiene Codex. Si el arreglo está ahí, anotalo.

## Tarea 3 · `antigravity/beta` (desde `claude/w1-letras-app`, 8863b16) · ESPERÁ EL OK DE LEANDRO
Acceso anticipado y gratis para los alumnos que elija Leandro, con **la app completa**, fotos incluidas. Va en el entorno separado (el que hoy es staging), con su propia base de datos. Contexto: `docs/w1-piloto-cerrado.md` (rama `claude/w1-e01-cierre-comercial`) y PR #78 (`claude/calendario-piloto-enero`, 42b44c3). El PR sale de una base vieja: traé el cambio, no lo fusiones. Donde ese documento diga «datos inventados», «fotos de objetos» o «24/1», vale este pedido.

**Cómo funciona**
- Del lunes 11/1/2027 al domingo 31/1/2027 a las 23:59, hora argentina.
- Leandro crea y aprueba cada cuenta desde el panel. Nadie entra solo.
- Usan todo: entrenamientos, pasos, comida, medallas, insignias, racha, ranking, comunidad con fotos y compartir en redes.
- Desde el 1/2 a las 00:00 no se puede leer ni guardar. Lo corta **el servidor**, no solo la pantalla.

**Qué hacer**
1. Permitir `2027-01-11` y `2027-04-12` como fechas en `scripts/staging-calendar.mjs` y `scripts/build-worker-staging.mjs`. Otros valores se siguen rechazando.
2. Fecha de fin `ELESFIT_STAGING_BETA_END`, solo en ese entorno. Vacía: todo funciona como hoy. En producción, el armado tiene que fallar si aparece.
3. Aviso la primera vez que entran, con botón «Entendido»:
   > **Estás probando la app antes que nadie.** La usás completa y gratis hasta el 31 de enero. El 1 de febrero arranca el reto y todos empiezan de cero: tu avance, tus medallas y tus publicaciones de esta prueba se borran. Para seguir, inscribite antes del 31 de enero.
4. Línea chica y fija en Hoy: «Prueba gratis · te quedan N días». El último día: «Prueba gratis · hoy es el último día». Los días salen de la hora del servidor, no del celular.
5. Aviso en pantalla cuando faltan 7, 3 y 1 días, una vez cada uno, sin tapar un entrenamiento ni un festejo:
   > **Tu prueba termina en N días.** El 1 de febrero todos arrancan de cero. Si querés seguir, asegurá tu lugar.

   Botones «Quiero seguir» (abre https://elesfit.com.ar/Reto90/) y «Ahora no». Con 1 día: «Tu prueba termina mañana».
6. Pantalla al terminar: «La prueba terminó. ¡Gracias por ser de los primeros! El reto arranca el 1 de febrero.», con los botones «Quiero seguir» y «Escribir a Leandro» (el WhatsApp que ya usa la app).
7. Al compartir un logro en redes, ofrecer copiar la mención `@elesfit.ar`. No se publica ni se etiqueta nada solo.
8. Casilla **opcional y desmarcada** en el primer ingreso; se puede cambiar en Ajustes, y el panel muestra quién aceptó y la fecha:
   > Permito que ELESFIT comparta en sus redes lo que publique en la comunidad durante esta prueba. Puedo retirar el permiso cuando quiera.
9. Pruebas del servidor: último segundo permitido, primer segundo cortado, leer y guardar, comunidad incluida, y producción sin cambios.

**No hagas:** crear cuentas, borrar datos ni inventar publicaciones o alumnos. Los textos los aprueba Leandro: no los cambies.

## Tarea 4 · `antigravity/inicio-pasos` (desde `antigravity/beta`) · ESPERÁ EL OK DE LEANDRO
Sirve para la beta y también para el reto.

**4.1 Tu punto de partida.** Después de la guía de Rafi, una pantalla que se puede saltear: objetivo, peso, cintura y cadera. Todo opcional.
- Usá los campos y límites del control inicial que ya existe (`TESTS` en `legacy-app.js`). Lo cargado acá aparece en ese control: no se pide dos veces.
- Texto: «Es opcional y privado. Sirve para ver tu cambio. No se muestra en la comunidad ni en el ranking.»
- No pidas enfermedades, lesiones, medicación, embarazo, documento ni dirección.

**4.2 Pasos a mano con captura.** Hoy la captura semanal existe (`data-pk="sc-N"`), pero es optativa y poco visible.
- Android con sensor: sigue automático y no pide captura.
- iPhone, o Android sin sensor: se cargan a mano y se pide **una captura por semana** del resumen de otra app, donde se vean los días y los pasos.
- Sin captura los pasos se guardan igual, pero dicen «Falta tu captura». Con captura: «Captura cargada». Nunca «verificado»: eso lo decide Leandro. No cambies el puntaje del ranking.
- La captura sigue en el celular y va con «Mandar mi semana a Leandro», como ahora. No la subas al servidor.
- Recomendación: «Podés usar la app que ya trae tu celular: Salud en iPhone, Samsung Health en Samsung o Google Fit en otros Android. Más adelante vamos a sumar la conexión automática.» Antes de escribirla, comprobá en las tiendas oficiales que cada app siga disponible y cómo se llama hoy. Si alguna no está, avisá y proponé otra.

**4.3 Recuperar los datos al reinstalar.** El respaldo en la cuenta ya existe (`mapa/data/account-backup.js`), pero hay que activarlo a mano.
- En el primer ingreso, ofrecelo con un botón principal «Guardar mi avance en mi cuenta» y otro «Ahora no». Si dice que no, recordalo una vez por semana.
- Al reinstalar o cambiar de celular, si la cuenta tiene avance: «Encontramos tu avance de esta etapa», con «Recuperar mi avance» y «Empezar vacío». «Empezar vacío» no borra lo que hay en la cuenta.
- Solo de la misma etapa: nunca mezclar la beta con el reto, ni una edición con otra.
- Aclarar que las fotos de los controles, las capturas y las notas no se recuperan, porque quedan en el celular.
- Prueba en navegador: cargar datos, vaciar el almacenamiento, entrar de nuevo y recuperar. Otra con una cuenta de otra edición, que no tiene que ofrecer nada.

## Reglas (valen para todo)
- No publiques en producción, no toques `main`, no fusiones PR, no despliegues a staging. Eso lo decide Leandro.
- No actives cobros ni reembolsos. Mercado Pago sigue apagado en staging.
- No subas claves, correos ni datos reales. Para probar, solo cuentas y datos ficticios.
- No borres ramas, stashes ni archivos que no creaste. No fuerces un push.
- Trabajá solo en tu rama y en los archivos de tu pedido. Si necesitás tocar otro, anotalo y avisá.
- Colores y letras de la marca. Sin emojis. Textos en español rioplatense, simples.
- No digas que algo está probado si no lo probaste. Lo que no puedas correr, decilo.

## Pruebas
`node --test mapa/tests/*.test.*` · `node --test native/tests/*.test.js` · `node --test backend/tests/*.test.*` · todas las `scripts/test-*-browser.mjs` · `node scripts/check-secret-boundary.mjs`

## Entrega
Commit, push de tu rama, una fila en `ESTADO.md` (rama `coordinacion/estado`) y un mensaje con: rama, SHA completo, qué hiciste, resultado de cada prueba, qué falta y capturas a 390×844 y 360×640. Después PARÁ y esperá.
