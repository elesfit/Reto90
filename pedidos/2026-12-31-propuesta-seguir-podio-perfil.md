# Propuesta: seguir, podio y perfiles (Tareas 5, 3 y 6)

Preparada por Claude, 31/12/2026. **Aprobada por Leandro el 31/12 y programada** (`f1732ef`, `b1c5178`, `0c03e85`). Sin desplegar: falta que lea el [texto legal final](../docs/texto-legal-comunidad-2026-12-31.md): cambia el servidor y los textos legales.

## Qué decide Leandro

1. **Buscador de personas.** Quien se suma a la comunidad aparece en un buscador para los demás de la comunidad: nombre, foto o personaje y edición. Nada más.
2. **Podio con foto.** La foto y el acceso al perfil salen solo si la persona aceptó el ranking **y** se sumó a la comunidad. Si no, su inicial y la fila sin enlace.
3. **Premios a la vista de los demás.** Marco, fondo y título elegidos. Solo si el servidor comprueba que se ganaron.
4. **Texto legal** de abajo.

## Tarea 5: seguir

| Ruta | Cambio |
|---|---|
| Cambiar relación | Acciones `seguir`, `dejar` y `quitar-seguidor`. Se mantienen `bloquear` y `desbloquear`. Las viejas `pedir`, `aceptar` y `quitar` siguen un tiempo para apps sin actualizar. |
| Listar personas (nueva) | Páginas de 30, búsqueda por comienzo del nombre. Solo comunidad activa, sin bloqueados en ninguna dirección. Devuelve identificador público, nombre, foto o personaje, edición y relación. |
| Perfil | Suma cantidad de seguidores y seguidos. |

- Estados guardados: no cambian. `enviada` = lo sigo, `recibida` = me sigue, `amigo` = nos seguimos.
- `dejar` a un amigo: lo mío pasa a `recibida` y lo suyo a `enviada`. `quitar-seguidor` hace lo inverso.
- `friendsCount` sube al volverse mutuo y baja al dejar de serlo. La insignia Conexión no cambia.
- `canSee()` no cambia: seguir no abre «Solo amigos» ni el Instagram reservado a amigos.
- Límite de uso en seguir y en buscar, para evitar abusos.
- Nunca sale el `uid`, la racha ni la última actividad.

## Tarea 3: podio

Campos nuevos por fila, los dos opcionales: `who` (identificador público) y `look` (foto o personaje). Van solo con los dos permisos y sin bloqueo entre quienes se ven. Para el filtro «Siguiendo», `relation`.

No se agregan racha, total semanal ni puesto anterior: el servidor no los guarda por persona para mostrarlos. Sin ese dato no hay flechas de subida o bajada.

## Tarea 6: premios en el perfil

Campos nuevos: `marco` y `titulo` (7, 30, 60 o 90) y `fondo` (1 a 4). Lista cerrada, sin texto libre.

El servidor no tiene hoy un cálculo de esta racha. Se calcularía con las semanas que la persona sincroniza al activar el respaldo:

- Con respaldo activo y racha comprobada: el premio lo ven los demás.
- Sin respaldo: lo ve solo la persona, con el aviso «Activá el respaldo para que los demás lo vean».
- La regla tiene que ser la misma que en la app (`dayHit`). Probar las dos con los mismos casos.
- Esos datos los carga la propia persona: comprobar evita que alguien pida un marco sin datos, no que cargue datos falsos. Por eso los premios **no suman puntos**.

## Texto legal propuesto

Archivo `mapa/legal.html`. Reemplazos, sin tocar el resto.

**Términos, 11. Comunidad**

- **Quién lo ve**, agregar al final: «“Solo amigos” quiere decir personas que vos seguís y que también te siguen.»
- **Seguir personas** (punto nuevo, después de «Quién lo ve»): «Podés seguir a otras personas de la comunidad y ellas pueden seguirte, sin pedir aprobación. Seguirte no les da acceso a lo que publicás para “Solo amigos” ni al Instagram que reservaste para tus amigos: eso se ve solo si se siguen los dos. Quien te sigue lo ves en la app, y podés quitarlo de tus seguidores o bloquearlo cuando quieras.»
- **Buscador** (punto nuevo): «Al sumarte, las demás personas de la comunidad pueden encontrarte por tu nombre visible. En el buscador se ven tu nombre, tu foto de perfil o tu personaje y tu edición. Quienes bloqueaste no te encuentran.»
- **Tu perfil en la comunidad**: donde dice «cuántos amigos tenés», poner «cuántas personas te siguen y a cuántas seguís». Agregar: «Si los ganaste y los elegiste, también se ven el marco, el fondo y el título de tus cofres, que dejan ver hasta qué racha llegaste.»
- **Bloqueos**: donde dice «no puede pedirte amistad», poner «no pueden seguirse».
- **Editar, borrar y salir**: donde dice «amistades», poner «a quiénes seguís y quiénes te siguen».
- **Ranking** (punto nuevo): «Si aceptaste aparecer en el ranking y además te sumaste a la comunidad, en tu puesto se ve tu foto de perfil o tu personaje, y desde ahí se puede abrir tu perfil. Si aceptaste solo el ranking, se ven tu nombre y tus puntos.»

**Privacidad, 6. Comunidad**

- Donde dice «tus amigos, tus bloqueos», poner «a quiénes seguís, quiénes te siguen, tus bloqueos, el marco, el fondo y el título que elegís».
- Donde dice «cuántos amigos tenés», poner «cuántas personas te siguen y a cuántas seguís, y el marco, el fondo y el título si los ganaste y los elegiste».
- Agregar: «Para mostrar esos premios a los demás, el servidor calcula tu mejor racha con los entrenamientos y pasos que respaldaste en tu cuenta. No se publica ningún otro dato de ese cálculo.»

Conviene que lo lea también el abogado antes de abrir al público.

## Orden al aprobar

5 → 3 → 6, cada una con pruebas de servidor. A staging va todo junto con el texto legal.
