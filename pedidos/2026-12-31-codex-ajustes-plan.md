# Ajustes al plan de Codex (Tareas 2 a 9)

Pedido de Leandro, 31/12/2026. Rama `claude/presencia-elesfit`, revisado sobre `a733109`.

Este archivo corrige y completa el plan de tareas. **Si algo del plan dice lo contrario, vale lo de acá.** Se mantiene la forma de trabajo: una tarea por vez, parar al terminar y esperar el OK de Leandro. Sin tocar `main`, producción ni cobros. Solo cuentas y datos ficticios.

## Reglas para todas las tareas

1. **Sin colores pastel**, ni en la app ni en las publicaciones, en vista clara y oscura (detalle en la Tarea 7).
2. **Sin verde, dorado, amarillo ni azul en la interfaz.** El plan los pide en varios lugares: reemplazarlos por rojo `#E6454D`, bordó `#7d1a23`, blanco y grises. El bronce queda solo dentro de las ilustraciones. Los seis personajes de reacción conservan sus colores.
3. **Animaciones:** toda animación nueva respeta `prefers-reduced-motion` y deja visible el estado final. No tapar un campo que se está completando: usar la espera que ya existe en `winsBusy()`.
4. **Datos reales o nada.** Si el servidor no entrega un dato, no mostrar ese elemento.
5. Conservar visible el aviso «Posición provisional. Puede cambiar después de la revisión final del reto.»

---

## Tarea 2 (en curso): Mapa

- Estrellas o llamitas en **rojo**, no en bronce ni dorado.
- **Decir qué falta.** `weekPct()` cuenta 3 entrenos, 5 días de hábitos, el check-in y, en algunas semanas, el control. Hoy alguien con los 3 entrenos hechos ve «Incompleta · 67 %» sin explicación. Al tocar la semana, listar cada requisito con su estado y un botón que lleve a lo pendiente. En la etiqueta: «Parcial · faltan 2 cosas».
- Los pasos no entran en ese porcentaje. Mostrarlos en el resumen, sin dar a entender que completan la semana.
- La condición para vencer al jefe sale de la regla vigente `phaseWon`: promedio de la fase de 80 % o más. No inventar otra.
- No mostrar la semana de los amigos: es un dato que el servidor no comparte y nadie autorizó publicar.

**Tarea 2 aprobada el 31/12 en `fb0d203`.** Dos correcciones, en un commit aparte y antes de la Tarea 4:

1. En `listaRequisitos`, si `weekState(n)` es `"closed"`, los entrenos y hábitos sin hacer muestran «No completado», sin botón ni flecha: hoy llevan a algo que ya no se puede marcar. El check-in y el control conservan el botón solo si todavía se pueden completar. En el mapa, una semana cerrada dice «Parcial · 67 %» en lugar de «faltan 2 cosas».
2. `scripts/test-entreno-browser.mjs:202` espera «Ana». Desde la Tarea 1 el perfil propio muestra «Atleta de prueba». Actualizar la prueba, no la app.

## Tarea 3: Ranking y podio

> **En espera.** La forma y el texto legal están en [la propuesta](2026-12-31-propuesta-seguir-podio-perfil.md). No empezar sin el OK de Leandro.

- Primer puesto: más alto y en rojo, **sin corona ni brillo dorado**. Subidas y bajadas en blanco y gris, sin verde.
- El ranking del servidor hoy entrega nombre, puntos y cuál es la fila propia. **No entrega** foto, racha, puesto anterior, total semanal ni relación. Antes de programar, proponer qué campos agregar y esperar el OK.
- Aceptar el ranking y sumarse a la comunidad son **dos permisos distintos**. Foto y perfil tocable solo si la persona aceptó ambos. Si no, inicial y fila sin enlace. Nunca enviar el `uid`: usar el identificador público de la comunidad.
- El filtro «Amigos» pasa a llamarse **«Siguiendo»**.

## Tarea 4: Cofres y avisos

> **Hecha por Claude el 31/12/2026** en `020ed42` (correcciones de la Tarea 2) y `b43fb28`. No repetirla. Falta el OK de Leandro. Detalle en [docs/sesion-claude-2026-12-31.md](../docs/sesion-claude-2026-12-31.md).

**Lo que pasa hoy:** al llegar a 7, 30, 60 o 90 días no sale ningún aviso. `renderRacha` solo cambia el dibujo. `checkWins()` avisa la racha y las insignias, pero no los cofres.

**Un error para corregir:** el cofre se abre con la racha **actual** (`st >= t`). Si la racha se corta, un cofre ya ganado vuelve a verse cerrado. Usar la **mejor** racha (`bestStreak`), que ya se calcula.

**Aviso al ganarlo**
1. Agregar los cofres a `checkWins()` y a la fila `winQueue`. Orden: racha, cofre, insignia. Nunca dos ventanas a la vez.
2. Pantalla completa con la secuencia de cuatro pasos del plan. El toque abre el cofre. Partículas rojas, bordó y blancas, **sin doradas**.
3. Botones: «Compartir» y «Seguir».
4. Si cierra sin abrirlo, el cofre queda como «Listo para abrir» en Mi racha, con brillo rojo y movimiento suave, y un punto rojo sobre el contador de racha de la cabecera hasta que lo abra.
5. Quien ya superó una meta antes de esta versión recibe el cofre para abrir, una sola vez. Si son varios, se abren en fila.

**Guardar qué cofres se abrieron:** `winKey()` vive solo en ese celular. El estado «abierto» tiene que viajar con el respaldo de la cuenta. Revisar antes que el validador del servidor acepte el campo nuevo y no rompa respaldos anteriores. Si hay que cambiar el servidor, avisar.

**Contenido de cada cofre.** **Fondos, marcos, títulos y efectos confirmados por Leandro el 31/12.** Referencia: [perfiles](../referencias/2026-12-31/perfiles-cofres.png), con nombres inventados.

| Cofre | Fondo | Marco | Título | Efecto |
|---|---|---|---|---|
| 7 días | `fase-1` | `marco-7.webp` | Constante | Ninguno |
| 30 días | `fase-2` | `marco-30.webp` | Imparable | Un brillo recorre el marco |
| 60 días | `fase-3` | `marco-60.webp` | De acero | Chispas rojas en la portada |
| 90 días | `fase-4` | `marco-90.webp` | Leyenda | Brillo, chispas y borde propio en sus publicaciones |

- Cofres: `mapa/assets/cards/cofre-{7,30,60,90}-{cerrado,abierto}.webp`. Marcos: `mapa/assets/cards/`, subidos en `8de1db8`.
- Los marcos miden 512 × 512 y comparten centro. La foto o el personaje va **detrás**, circular, con el 63 % del ancho. El marco no recibe toques.
- Al abrir el cofre se muestran las piezas ganadas y dos botones: «Usar ahora» y «Después». **No poner nada en el perfil público sin que la persona lo elija**: el marco deja ver cuántos días de racha alcanzó.
- Lo ganado no se pierde si se corta la racha. En «Editar perfil» se combinan libremente las piezas ganadas y se puede elegir «Sin marco». Las que faltan se ven apagadas, con candado y «Se gana a los 30 días de racha».
- Tarea 4: ganar, guardar y ver el premio en el perfil propio. Tarea 6: que lo vean los demás en perfil, publicaciones y comentarios.
- **Servidor (Tarea 6):** hoy no recibe los premios ni comprueba la racha. Hacen falta campos nuevos para marco, fondo y título, con lista cerrada de valores, y comprobar que la persona los ganó con los datos sincronizados de su cuenta. Si no se puede comprobar, no mostrarlo a los demás. Proponer la forma y esperar el OK antes de programarla.
- En tamaños chicos (menos de 40 px) mostrar solo un aro del color del marco. Los efectos van solo en el perfil abierto, no en listas, y se apagan con movimiento reducido.
- No dan puntos ni cambian el ranking.

Cofres subidos en `6b05666`. Los ocho comparten encuadre: [cofres](../referencias/2026-12-31/cofres.png).

No prometer descuentos, dinero ni productos. Cada par comparte tamaño y encuadre: superponer las dos imágenes y cambiar la opacidad, sin mover la caja. Los `premio-*.webp` anteriores dejan de usarse. No borrarlos sin comprobar que nadie más los carga.

**Otros avisos que faltan**
- Cierre de semana y cierre de fase: ver Tarea 8.
- El aviso chico de insignia del plan no debe repetir la ventana grande que ya existe. Primera insignia del día: ventana. Las demás del mismo momento: aviso chico.

## Tarea 5: Comunidad. Cambia «amigos» por «seguir»

> **En espera.** La forma y el texto legal están en [la propuesta](2026-12-31-propuesta-seguir-podio-perfil.md). No empezar sin el OK de Leandro.

Leandro prefiere **seguir** en lugar de pedir amistad.

**Cómo funciona**
- «Seguir» es inmediato, sin aprobación. El botón pasa a «Siguiendo».
- Si la otra persona ya te sigue, el botón dice «Seguir también».
- Si se siguen los dos, son **amigos**. Solo ahí se ven las publicaciones «Solo amigos» y el Instagram con esa opción. **Seguir a alguien nunca da acceso a lo privado.**
- Pestaña «Amigos» del muro: pasa a **«Siguiendo»** y muestra lo de quienes seguís, respetando esos permisos.
- Panel de personas: «Buscar», «Siguiendo» y «Seguidores». Punto rojo cuando hay seguidores nuevos sin ver.
- El perfil muestra seguidores y siguiendo. Cada persona puede quitar un seguidor. Bloquear corta las dos direcciones, como hoy.

**Se puede apoyar en lo que ya existe.** Los estados guardados sirven así:

| Guardado hoy | Significa |
|---|---|
| `enviada` | Lo sigo |
| `recibida` | Me sigue |
| `amigo` | Nos seguimos |

Cuidados del servidor, con pruebas nuevas:
- `quitar` hoy borra las dos direcciones. Dejar de seguir a un amigo tiene que conservar que esa persona **me sigue**.
- «Quitar seguidor» es una acción distinta de «dejar de seguir».
- `friendsCount` y la insignia Conexión siguen contando solo a quienes se siguen mutuamente.
- `canSee()` no cambia: «Solo amigos» exige `amigo`.

**Buscar personas:** no existe una ruta para listar participantes. Hay que crearla, solo con quienes se sumaron a la comunidad y tienen la cuenta activa, de a páginas, sin bloqueados y sin `uid`. No mostrar racha ni última actividad ajena: hoy no se comparten. Proponer la ruta y esperar el OK antes de hacerla.

**Textos legales:** `mapa/legal.html` habla de amigos, amistades y pedidos. **No cambiarlos por cuenta propia.** Claude prepara el texto y Leandro lo aprueba. Lo nuevo no va a staging sin ese texto.

El estado vacío usa `amigos-empty.webp` y dice: «Todavía no seguís a nadie» y «Buscar personas».

## Tarea 6: Perfil

> **En espera.** La forma y el texto legal están en [la propuesta](2026-12-31-propuesta-seguir-podio-perfil.md). No empezar sin el OK de Leandro.

- Botón de perfil ajeno: «Seguir», «Seguir también», «Siguiendo» o «Amigos», no «Agregar amigo».
- Portada oscura con los fondos `fase-1.webp` a `fase-4.webp`. Reemplaza la portada pastel.
- Los fondos, marcos y títulos se ganan con los cofres (ver Tarea 4). Sin ninguno ganado, degradado bordó y negro.
- «Marcas» hoy solo muestra entrenos publicados con «Mostrar mis pesos». El ajuste nuevo puede ocultar más, nunca mostrar algo que esa opción ocultaba.
- El puesto del ranking aparece en el perfil solo si la persona aceptó el ranking.

---

## Tarea 7 (nueva): Sacar los pasteles

> **Hecha por Claude el 31/12** en `25a0041`. No repetirla.

Conviene hacerla **antes de la Tarea 5**, porque Comunidad es donde más hay.

Hoy salen de `mapa/ui/social.css:3`: `--c-hueso #F3E9DD`, `--c-rosa #FF9C9C`, `--c-palo #FFD6CF`. También hay valores sueltos en `entreno.css`, `camino.css`, `vidrio.css:70`, `rafi.js`, `rafaga/` y `mapa/index.html`.

| Clave guardada | Nombre nuevo | Fondo | Texto |
|---|---|---|---|
| `hueso` | Negro | `#121212` con luz roja suave | blanco |
| `rosa` | Rojo | `#A13036` | blanco |
| `palo` | Grafito | `#2a2626` | blanco |
| `bordo` | Bordó | `#7d1a23` | blanco |

- **No cambiar las claves guardadas** (`hueso`, `rosa`, `palo`, `bordo`): el servidor las valida y hay publicaciones con ellas. Cambia el color y el nombre visible.
- Lugares: tarjetas del muro, selector de color, bienvenida y estado vacío de Comunidad, portada del perfil, fondo de los avatares, pantalla «Todo», botones en estado «hecho», enlace de Instagram.
- Vista clara: fondo blanco o gris muy claro neutro, texto negro y acentos rojos. Sin crema ni rosa.
- Los personajes de reacción conservan sus colores, incluido el rosa de Abrazo. El cambio es de fondos y textos.
- Revisar el contraste: hay reglas que ponen texto oscuro sobre estos fondos (`social.css:182`, `.cm-dat`, `.cm-tar`).

## Tarea 8 (nueva): Publicaciones y cierres

> **Hecha por Claude el 31/12** en `238504f`. No repetirla.

Referencia visual: [publicaciones](../referencias/2026-12-31/publicaciones.png). Es la dirección aprobada por Leandro, ya sin fondos crema. Datos inventados.

**Historias, en `mapa/ui/compartir.js`** (1080 × 1920, dibujadas en el celular, como hoy)
- **Racha:** número gigante, Rafi por delante y el fondo de la fase.
- **Día del reto:** el paisaje de la fase dentro del número, sobre negro.
- **90 días:** un anillo con 90 marcas reales y Rafi en el centro.
- **Entreno:** foto elegida por la persona, kilos y ejercicios. Sin foto, el gimnasio de fase 2.
- **Insignia:** iluminada en el estadio de fase 4.

Se mantienen «Mostrar kilos», mover y acercar la foto, y la mención a @elesfit.ar. La foto no se sube. Nunca van peso corporal, medidas ni fotos de controles. Los textos no se pisan con números de 1, 2 y 3 cifras. Dejar libre la zona de arriba y de abajo que tapa Instagram.

**Tarjetas del muro, en `personajes.js`:** el mismo lenguaje. Funcionan también con las publicaciones anteriores.

**Cierre de semana:** al terminar la semana, una pantalla con entrenos, pasos, días completos y lo mejor de la semana. Botones «Compartir» y «Seguir». Una vez por semana, y sin tono de reproche si quedó parcial.

**Cierre de fase:** si ganó la fase según `phaseWon`, escena con el jefe vencido y el fondo de la fase. Si no la ganó, pasa a la siguiente con un mensaje neutro.

No anticipar el Monolito ni el resultado final: siguen siendo sorpresa hasta la revisión.

## Tarea 9 (nueva): Respaldo y Mi cuenta

> **Hecha por Claude el 31/12** en `31f89aa`. No repetirla.

- **Respaldo:** si no está activo, el avance queda solo en ese celular. Ofrecerlo el primer día, después del primer entreno guardado, explicando qué se guarda. **Activar siempre es decisión de la persona**: nunca venir marcado. Si dice que no, volver a ofrecerlo una sola vez a la semana.
- **Mi cuenta** en secciones cerradas: Perfil, Entrenamiento, Respaldo y privacidad, Apariencia y sonido, Ayuda. «Guardar objetivo» deja de ser el botón más fuerte de la pantalla. No quitar ninguna opción, sobre todo borrar la cuenta y los permisos.

## Tarea 10 (nueva): Guía de Rafi

> **Hecha por Claude el 31/12**: rediseñada sobre la app real en `4d1e8e0` (reemplaza a `e6c70b8`). No repetirla.

Seis pasos con «Paso n de 6», «Anterior», «Siguiente» y «Saltar». En cada paso se marca la pestaña de la que habla.

## Fuera de este pedido

Avisos al celular con la app cerrada: no existen hoy y necesitan permiso, servidor y texto legal. Quedan para después de abrir el reto.

## Orden propuesto

Hechas: 2, 4, 7, 8, 9 y 10. Faltan, con el OK de Leandro: 5 → 3 → 6. La 6 necesita los cofres de la 4 y el «seguir» de la 5.

## Qué comprobar en cada entrega

360 × 640 y 390 × 844, clara y oscura, con y sin movimiento reducido. Pruebas de `mapa` y `backend`, control de secretos y capturas en `capturas/`. Informar lo que no se pudo probar. Staging solo con el OK de Leandro.
