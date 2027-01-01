# Traspaso · 1/1/2027

Resumen para seguir en otro chat. Las reglas están en `CLAUDE.md`.

## Dónde está todo

- Repo `elesfit/Reto90`, rama **`claude/presencia-elesfit`**. Último commit de código: `3a5c0f1`.
- `main` es la página de venta publicada. **No tiene estos cambios, ni este archivo, ni `CLAUDE.md`.** El `index.html` de la raíz en esta rama es viejo: nunca ponerlo sobre el de `main`.
- Registro largo: rama `coordinacion/estado`, archivo `ESTADO.md`. Medidas de pantalla: `docs/reglas-pantallas-compactas.md` en esa rama.
- La web de prueba muestra `16c3634`, anterior a todo lo de esta sesión. **Nada de lo de abajo está subido.**

## Archivos creados o cambiados

| Tema | Archivos en `mapa/` |
|---|---|
| Acceso | `auth-entry.js`, `auth-client.js`, `google-auth.js`, `ui/acceso.css` |
| Rafi, llama y atuendos | `ui/rafaga/` (`rafi.js`, `rafi-real.js`, `puestos.js`, `vestidos.js`, dibujos), `ui/vistas-racha.js`, `ui/aviso-rafi.js` |
| Salto de Rafi | `ui/salto.js`, `assets/rafi/salto.webp` |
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
- **Animaciones:** regalo semanal, cofres, podio, cierres de semana y fase, insignias. Cada logro tiene la suya; la de inicio no se reutiliza.
- **Sonidos:** 17 de Leandro y 7 de Pixabay. Falta que los escuche en el teléfono.
- **Avisos:** campanita, pantalla, recordatorios con la app cerrada y cuadro de inicio en Android.
- **Tema oscuro casi negro** y texto de privacidad aprobado.
- **Pruebas al cerrar:** 383 de app y Android, 397 de servidor y todas las de navegador. Android compila. Nada se probó en un teléfono real.

## Qué falta hacer

### 1. Próxima tarea: pantalla «Hoy»

Compactarla en **3 bloques unidos** y **quitar los accesos repetidos**. No está empezada.

- Está en `mapa/index.html` (`#v-inicio`), con estilos en `ui/hoy.css`, `ui/cristal.css`, `ui/fusion.css` y `ui/negro.css`.
- Hoy tiene: cabecera con días, entreno o descanso con ideas, control, Comida y Pasos, tres datos (entrenos, minutos, cofre) y Accesos (Atlas, Nutrición, Logros, Leandro, Ver todo).
- Esos accesos también están en «Todo». Revisar que cada pantalla siga teniendo entrada antes de quitar el suyo.
- Leandro no detalló qué va en cada bloque: mostrarle una propuesta antes de programar.
- Prueba: `scripts/test-hoy-browser.mjs`, en 360×640 y 390×844, claro y oscuro.

### 2. Colores

Pasar a tarjetas `#161616`, bordes `#242424` y rojo `#E53935`. El 1/1 Leandro también pidió un oscuro «casi negro total», y por eso `negro.css` es más oscuro que `#161616`. **Confirmar con él cuál queda.** Hay pruebas que comparan colores exactos.

### 3. Espera el OK de Leandro

- Subir a la web de prueba: primero el servidor, después la app.
- Armar el instalador de prueba de Android.

### 4. Lo hace Leandro

- Habilitar Cloud Vision API en el proyecto de prueba, para la revisión automática de fotos. El código ya está.
- Registrar la app de Android en Firebase, para entrar con Google.
- Cinco videos (Bienvenida, fases 1, 2 y 3, Cierre) y una foto.
- Cuatro animaciones más de Rafi: sorpresa, ánimo, triste y dormido. Sin pies ni brazos.

### 5. Antes de cada fecha

- **Beta 11/1:** fechas de la beta, entorno separado para alumnos y prueba en teléfono.
- **Cobros:** domicilio comercial, ARCA y revisión del abogado. Nunca publicar el domicilio particular.
- **Lanzamiento 1/2:** claves del servidor real, página de descarga, y prueba completa de registro y respaldo.

### 6. Para decidir

- Avisos en iPhone con la app cerrada: hay que guardar un dato de cada teléfono en el servidor.
- Cambiar por Rafi el dibujo viejo con brazos de la invitación a Comunidad.
