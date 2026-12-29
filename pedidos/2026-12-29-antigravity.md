# Pedido para Antigravity · 29/12/2026

Tres tareas, cada una en su rama, en este orden. Podés entregar cada una apenas esté.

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

## Tarea 3 · `antigravity/beta` (desde `claude/w1-letras-app`, 8863b16)
Acceso anticipado y gratis para los alumnos que elija Leandro. **Va en staging, separado del reto real.** Base: `docs/w1-piloto-cerrado.md` (rama `claude/w1-e01-cierre-comercial`) y PR #78 (`claude/calendario-piloto-enero`, 42b44c3). El PR sale de una base vieja: traé el cambio, no lo fusiones.

**Cómo funciona**
- Empieza el lunes 11/1/2027 y termina el domingo 31/1/2027 a las 23:59, hora argentina.
- Leandro crea y aprueba cada cuenta desde el panel. Nadie entra solo.
- Usan todo: entrenamientos, pasos, comida, medallas, insignias, racha, ranking y comunidad.
- Desde el 1/2 a las 00:00 no se puede entrar ni guardar. Lo tiene que cortar **el servidor**, no solo la pantalla.
- Nada pasa a producción: el reto real arranca vacío porque usa otra base de datos.

**Qué hacer**
1. Permitir `2027-01-11` y `2027-04-12` como fechas de prueba en `scripts/staging-calendar.mjs` y `scripts/build-worker-staging.mjs`. Los otros valores se siguen rechazando.
2. Una fecha de fin para la beta (`ELESFIT_STAGING_BETA_END`), que solo exista en staging. Con el valor vacío, todo funciona como hoy. En producción tiene que fallar el armado si aparece.
3. Aviso la primera vez que entran, con un botón «Entendido»:
   > **Estás probando la app antes que nadie.** Podés usar todo gratis hasta el 31 de enero. El 1 de febrero arranca el reto y todos empiezan de cero: lo que cargues ahora se borra. Para seguir, tenés que inscribirte.
4. Una línea fija y chica en Hoy: «Versión de prueba · hasta el 31 de enero».
5. Pantalla al terminar: «La prueba terminó. ¡Gracias por ayudarnos! Si querés hacer el reto, escribime.», con el botón de WhatsApp que ya usa la app.
6. Pruebas del servidor: último segundo permitido, primer segundo cortado, rutas de leer y guardar, comunidad incluida, y producción sin cambios.

**No hagas:** crear cuentas, borrar datos ni inventar publicaciones o alumnos en la comunidad.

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
