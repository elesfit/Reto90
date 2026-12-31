# Resumen de la sesión de Claude, 31/12/2026

## Hecho
- Cuatro cofres nuevos (cerrado y abierto) y cuatro marcos, en la app desde `6b05666` y `8de1db8`.
- Revisión de la Tarea 2 de Codex y sus dos correcciones (`020ed42`).
- **Tarea 4 completa** (`b43fb28`), hecha por Claude porque Codex estaba sin uso. No repetirla.
- Análisis de doce videos y de openui: `referencias/2026-12-31/videos-que-aplica.md`.

## Cómo funciona la Tarea 4
- Todo está en `mapa/ui/cofres.js` y `cofres.css`. Los cofres se ganan con la mejor racha.
- Se guarda en este celular (`S.cofres`), sin cambios en el servidor. En un celular nuevo los cofres ganados vuelven abiertos, pero hay que elegir otra vez marco, fondo y título.
- Los premios se ven en «Mi cuenta» y en el perfil propio de la comunidad. Los demás no los ven: eso es la Tarea 6 y necesita que el servidor compruebe que se ganaron.
- `assets/v/premios/premio-*.webp` ya no se usan; no se borraron.
- `renderPfStats()` en `legacy-app.js` no se muestra en ninguna pantalla (código viejo, no se tocó).

## Fallas que ya existían y siguen
- `test-backup-browser.mjs` no encuentra «9.100» en el ranking. Falla igual en `020ed42`.
- `test-inicio-pasos-browser.mjs` pasa, pero su parte de capturas (con `SHOT_DIR`) no llega a «Tu punto de partida». Falla igual en `020ed42`.

## Sigue
Orden: Tarea 7, 5, 3, 6, 8, 9. Antes de la 5, Leandro tiene que aprobar el texto legal de «seguir».
Staging sigue en v87 (`44a7fbb`); la rama está en v90. Nada publicado en producción.

---

# Segunda parte (31/12)

## Hecho en `claude/presencia-elesfit`
- Tarea 4 en **staging** con OK de Leandro: `b43fb28`.
- Guía de Rafi con «Anterior» y seis pasos (`e6c70b8`), con los íconos del menú real (`f9cc761`).
- Tarea 7, sin pasteles (`25a0041`). Tarea 8, historias, muro y cierres (`238504f`). Tarea 9, Mi cuenta y respaldo (`31f89aa`). Caché v91.
- **Error encontrado en staging:** «Compartir» desde un cofre abre el editor detrás de la ventana. Arreglado en `238504f`, falta desplegar.
- Propuesta de servidor y texto legal para 5, 3 y 6: `pedidos/2026-12-31-propuesta-seguir-podio-perfil.md`. Espera el OK.

## Pruebas
- App 303/303. El servidor no se tocó.
- Navegador, pasan: cierres 360 y 390, cofres (tres partes), entreno, comunidad, chispas, beta, privacidad, atlas, guía e inicio-pasos.
- Fallan, y ya fallaban en `b43fb28`: `platform` (busca el Monolito en Mi cuenta), `e01-navigation` (mide la lente vieja del menú) y `backup` (no encuentra «9.100» en el ranking). No se siguió más allá de ese punto en cada una.
- Sin probar: teléfono real.
- `presencia` también pasa después de las Tareas 8 y 9.

# Tercera parte (31/12): guía sobre la app real

Pedido de Leandro: que la guía se vea como sus ejemplos (app oscurecida, función iluminada, mascota sobre la tarjeta) y sumar las funciones del video. **Pidió no subir nada a staging todavía.**

## Hecho en `4d1e8e0` (`claude/presencia-elesfit`)
- Guía nueva: una invitación y seis pasos sobre las pantallas reales. `PASOS_GUIA` define pantalla y elemento iluminado. `guiaRafi.abrir({ pasos, alFin })` sirve para un aviso suelto.
- Rafi se presenta y reacciona al escribir el nombre.
- Antes del permiso de pasos de Android explica para qué es, con «Ahora no». Si la persona dice que no, el permiso no se pide.
- Saludo después de tres días o más sin entrar. Cuenta lo hecho, no lo que faltó. No sale si hay otro aviso abierto. Guarda el último día en el teléfono (clave `:visita`), sin tocar el servidor.
- Rafi en el muro vacío y en Progreso sin datos. «Podés mejorar» pasó a «Seguimos desde hoy».
- Corregido: el cierre de semana se pasaba 5 px a 360×640.

## Pruebas
- App 304/304.
- Navegador, pasan: guía completa, cierres 360 y 390, cofres (tres partes), entreno, comunidad, chispas, beta, privacidad, presencia, atlas e inicio-pasos.
- El permiso de pasos se comprobó con un contador simulado, no con Android real.
- Sin probar: teléfono real. `platform`, `e01-navigation` y `backup` ya fallaban antes y no se repitieron.

Capturas: `capturas/2026-12-31-guia-rafi/`. Los ejemplos de Leandro muestran a Rafi con brazos; el Rafi definitivo no tiene, así que mira hacia lo que explica en vez de señalar.

## Tareas 5, 3 y 6: seguir, podio y premios

Leandro dio el OK a los cuatro puntos de la propuesta para programarlos, sin subirlos.

- **Seguir** (`f1732ef`): buscador, seguidores y seguidos, pestaña «Siguiendo». «Amigos» son los que se siguen los dos.
- **Podio** (`b1c5178`): foto y acceso al perfil solo con los dos permisos (ranking y comunidad) y sin bloqueo.
- **Premios** (`0c03e85`): `mapa/data/racha.js` tiene la regla de la racha para la app y el servidor. `backend/lib/community-prizes.js` calcula la mejor racha con las semanas respaldadas y guarda solo lo ganado. Lo comprobado no se pierde si después se corta la racha. No suma puntos.
- **Texto legal**: aplicado en la rama. Se agregó una frase que no estaba en la propuesta: el marco y el título también acompañan el nombre o la foto en la comunidad y en el ranking.

**Pruebas:** 314 de la app y 378 de servidor sin fallas. En navegador: comunidad, chispas, presencia, cofres, cierres, guía, entreno, inicio, privacidad, beta, avisos, atlas, login con Google y superposición. No se corrieron `platform`, `e01-navigation` y `backup`, que ya fallaban antes de este trabajo, ni las tres de servidor que acá no pueden correr (`firestore-rules`, `storage-rules`, `workerd-telegram`).

**Sin probar:** un celular real y Firestore real. El buscador y los contadores usan consultas nuevas: hay que probarlos en staging.

**Pendiente:** mostrar el puesto del ranking en el perfil.
