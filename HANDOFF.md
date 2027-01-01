# Traspaso · 1/1/2027

Resumen para seguir en otro chat. Las reglas están en `CLAUDE.md`.

## Dónde está todo

- Repo `elesfit/Reto90`, rama **`claude/stoic-wright-llhj6u`** (sale de `claude/presencia-elesfit`).
- `main` es la página de venta publicada. **No tiene estos cambios, ni este archivo, ni `CLAUDE.md`.** El `index.html` de la raíz en esta rama es viejo: nunca ponerlo sobre el de `main`.
- Registro largo: rama `coordinacion/estado`, archivo `ESTADO.md`. Medidas de pantalla: `docs/reglas-pantallas-compactas.md` en esa rama.
- **Sin subir (1/1):** barra nueva, personaje del mapa, app maestra, textos sobre la historia y brillos (sw `v114`). Espera el OK de Leandro; lo publicado en prueba es `9f43259`.
- **Subido a prueba el 1/1:** servidor y app en `f5a3cba` (sw `v112`: qué falta hoy, control nuevo, resplandores sin corte y avisos de iPhone prendidos). El instalador de Android 353 sigue sirviendo: muestra la web de prueba.

## Archivos creados o cambiados

| Tema | Archivos en `mapa/` |
|---|---|
| Acceso | `auth-entry.js`, `auth-client.js`, `google-auth.js`, `ui/acceso.css` |
| Rafi, llama y atuendos | `ui/rafaga/` (`rafi.js`, `rafi-real.js`, `puestos.js`, `vestidos.js`, dibujos), `ui/vistas-racha.js`, `ui/aviso-rafi.js` |
| Animaciones de Rafi | `ui/salto.js`, `assets/rafi/salto.webp` y `assets/rafi/anima-*.webp` (calma, ánimo, triste, sorpresa; las muestra `ui/vistas-racha.js`) |
| Plantillas 9:16 | `ui/compartir.js`, `ui/texto-historia.js`; en la comunidad, `ui/comunidad.js` (`disenar`, `publicarImagen`) |
| Regalos, cofres y festejos | `ui/regalos.js`, `ui/cofres.js`, `ui/cierres.js`, `ui/graduacion.js`, `ui/fiesta.js`, `ui/fiesta.css`, `ui/movimiento.css` |
| Avisos | `ui/avisos.js`, `ui/avisos.css`, `data/recordatorios.js`, `assets/avisos/` |
| Sonidos | `ui/sonidos.js`, `sonidos/` (`CREDITS.md` dice cuál es cada uno) |
| Aspecto | `ui/negro.css` (oscuro), `ui/fusion.css` (dibujos y barra), `ui/luz.css` |
| Atlas y Progreso | `ui/atlas.js`, `ui/vivo.css`, `ui/progreso.js` |
| General | `index.html`, `legacy-app.js`, `boot-intro.js`, `sw.js`, `legal.html` |

Fuera de `mapa/`: `backend/lib/premios-service.js`, `backend/lib/community-channel-service.js` y `backend/routes.js` (premios en la cuenta), y `native/` (avisos, cuadro de inicio, acceso con Google y firma de Android).

## Qué quedó listo

- **Acceso:** una sola pantalla sin desplazamiento. Rafi sigue lo que se escribe y nunca mira la contraseña.
- **Rafi:** llama en movimiento, atuendos adaptados a su forma, vistas según la racha y salto.
- **Cierre en Android, causa y arreglo:** faltaba el permiso `ACCESS_NETWORK_STATE` y la app se cerraba al prender los avisos con la app cerrada. El instalador 347 tiene esa falla; el **353** ya está arreglado y se lo mandó a Leandro. La acción `emulador` de `android-build.yml` prende los avisos en un Android 15 virtual: correrla antes de cada `firmar`.
- **Cuatro animaciones nuevas** (1/1): se les sacó cuerpo, brazos y pies. Con una prenda puesta se ve el dibujo quieto con la prenda.
- **Fondo de los premios** (pedido de Leandro, 1/1): obsidiana `#09090D`, resplandor carmesí y dorado, foco suave y 16 brasas (`--obsidiana` en `ui/fiesta.css`). **No volver a los rayos que giran.** El tercio de arriba queda libre.
- **Plantillas para compartir** (1/1): Vidrio, Editorial y Fuego, con un toque; texto propio que se arrastra; salida de 1080 × 1920 dibujada con el mismo código que la vista previa. Solo datos reales: la app no mide calorías de un entreno, así que no van.
- **Mi día** (`cosasDeHoy`, `abrirMiDia` en `legacy-app.js`, `ui/dia.css`): con el entreno hecho, el botón rojo de Hoy dice «Ver qué me falta hoy» o «Día completo», y ya no manda a una rutina que no empezó.
- **Control del reto:** todo a la vista, lo que falta primero y en rojo. En Hoy titila y hay un punto rojo en Progreso. Prueba: `scripts/test-dia-browser.mjs`.
- **Insignias nuevas** (1/1, dibujos de Leandro): cada nivel tiene su propio objeto, en negro con detalles bronce, plata, oro o rojo. No reutilizar dibujos de botones ni repetir el mismo objeto cambiando la base. Ninguna lleva pedestal, tampoco los trofeos de jefes (pedido de Leandro).
- **Barra de abajo** (1/1): `ui/barra.css` es el único archivo que la dibuja, con la misma píldora blanca de las pestañas.
- **Personaje del mapa:** contento si entrenó o si la semana va bien (80 % o más); nunca cansado (`ui/camino.js`).
- **App maestra** (`mapa/maestra/`): todas las pantallas, festejos, insignias y publicaciones con datos de ejemplo, para marcar «Me gusta» o «Cambiar» con una nota. Solo abre en la web de prueba. No va en `SHELL` a propósito: es para revisar y no tiene que pesar en el celular de la gente. Una animación nueva se agrega en `maestra/escenas.js`. Prueba: `scripts/test-maestra-browser.mjs`.
- **Textos sobre la historia** (`ui/texto-historia.js` y `.css`): hasta 12 textos con 4 fondos, 4 letras, 6 colores, alineación, tamaño, giro y tacho. Se dibujan en el lienzo también al escribir: lo que se ve es lo que se guarda. Letras nuevas guardadas: Playfair Display y Space Mono. Prueba: `scripts/test-texto-historia-browser.mjs`.
- **Resplandores cortados en cuadrado** (1/1): venían dibujados en las insignias, los logros y la luna; se limpiaron. En Hoy, la máscara recortaba el brillo: no volver a poner máscara a un dibujo con `drop-shadow`.
- **Versiones mezcladas:** `sw.js` baja cada versión con `cache: "reload"`. Sin eso, el celular podía guardar archivos de hace minutos (así se vieron los rayos viejos en «Mi racha»).
- **Animaciones:** regalo semanal, cofres, podio, cierres de semana y fase, insignias. Cada logro tiene la suya; la de inicio no se reutiliza.
- **Sonidos:** 17 de Leandro y 7 de Pixabay. Falta que los escuche en el teléfono.
- **Avisos:** campanita, pantalla, recordatorios con la app cerrada y cuadro de inicio en Android.
- **Tema oscuro casi negro** y texto de privacidad aprobado.
- **Pruebas al cerrar:** 383 de app y Android, 397 de servidor y todas las de navegador. Android compila. Nada se probó en un teléfono real.

## Qué falta hacer

### 1. Pantalla «Hoy»: hecha, falta el OK de Leandro

En la rama `claude/stoic-wright-llhj6u`, ya en la web de prueba. Tres bloques: calendario con entreno o descanso; control, comida y pasos; y entrenos, minutos y cofre en tres columnas.

- Se quitó la fila de Accesos. «Ver todo», al lado del día, es la única entrada a la pantalla «Todo»: no quitarlo.
- «Cambios RETO ELESFIT 90» pasó a «Todo».
- El desafío del fin de semana quedó debajo de los tres bloques.

### 2. Colores

**Decidido por Leandro (1/1): queda el negro total.** Las tarjetas oscuras siguen como en `mapa/ui/negro.css`; no pasarlas a `#161616`. Falta cambiar el rojo `#E6454D` por `#E53935`. Hay pruebas que comparan colores exactos.

### 3. Avisos en iPhone: prendidos en la prueba (OK de Leandro, 1/1)

Archivos: `backend/lib/push-service.js`, `mapa/ui/avisos-web.js` y el final de `mapa/sw.js`. Solo andan con la web agregada al inicio (iOS 16.4 o más). El servidor guarda la dirección de avisos del celular y los horarios, nunca el texto.

- El servidor de prueba se sube desde `elesfit/Reto90-staging`, rama **`claude/stoic-wright-llhj6u`** (`deploy-staging-worker.yml`). Esa versión crea la clave `PUSH_VAPID_JWK` si falta y deja la tarea de cada hora (`1 * * * *`). **La rama `claude/staging-worker-health-check` ya no sirve:** exige cero tareas y los apagaría.
- No borrar ni cambiar la clave: los celulares ya anotados dejarían de recibir avisos.
- Falta probarlo en un iPhone real y mirar el límite de pedidos del plan de Cloudflare: cada aviso es un pedido.

### 4. Lo hace Leandro

Los dos primeros tienen guía: https://claude.ai/artifact/4wjH1j9vpHFqaLsS1xJV51

- Habilitar Cloud Vision API en el proyecto de prueba, para la revisión automática de fotos. El código ya está.
- Registrar la app de Android en Firebase, para entrar con Google.
- Cinco videos (Bienvenida, fases 1, 2 y 3, Cierre) y una foto.

### 5. Antes de cada fecha

- **Beta 11/1:** fechas de la beta, entorno separado para alumnos y prueba en teléfono.
- **Cobros:** domicilio comercial, ARCA y revisión del abogado. Nunca publicar el domicilio particular.
- **Lanzamiento 1/2:** claves del servidor real, página de descarga, y prueba completa de registro y respaldo.
