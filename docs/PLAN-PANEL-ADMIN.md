# ELESFIT 90 · Panel de administración

**Propuesta para revisión** · Base `62f72dd` · Rama `codex/panel-admin` · Solo diseño y planificación

La prioridad para el **5 de enero de 2027** es poder responder desde el teléfono tres preguntas. ¿Qué requiere atención? ¿A quién corresponde? ¿Puedo aprobar la inscripción sin pasarme del cupo? La primera entrega propuesta concentra el trabajo en **Inicio → Alumnos → Ficha** y deja Pagos como control manual. La operación de venta debe poder continuar aunque Telegram falle o el alumno no comparta su avance.

[Etapas](#etapas) · [Inicio](#inicio) · [Alumnos](#alumnos) · [Ficha](#ficha) · [Avance](#avance) · [Mensajes](#mensajes) · [Comunidad](#comunidad) · [Pagos](#pagos) · [Telegram](#telegram) · [Privacidad](#privacidad)

## Etapas

| Orden y momento propuesto | Alcance | Condición para darlo por listo |
|---|---|---|
| 1 · Antes del 5/1 | Mantener el panel actual disponible. Ordenar navegación, Inicio, pendientes y búsqueda exacta. Ficha operativa con datos disponibles, inscripción, link, grupo, cuenta y decisiones. | Desde el teléfono se llega del pendiente a la ficha correcta y se vuelve al mismo lugar. Si la consulta es parcial se ve el límite. |
| 2 · Antes del 5/1 | Cupos y precio desde el servidor, reservas, vencidos, revisión manual del pago y aprobación aparte. Mostrar trámites y moderación donde ya estén habilitados. Probar confirmaciones y auditoría. | Dos operadores compiten por el último lugar y solo uno lo ocupa. Se verifica una reserva vencida, un retiro y una cuenta suspendida. Sin contador confiable se frena la asignación. |
| 3 · Después de la apertura, antes del inicio del reto | Directorio completo, historial por persona, verificación manual de importes dentro del panel y bandeja de retiros con seguimiento. Unificar fotos, reportes y canal. Pilotear Telegram con eventos ficticios. | Totales comprobables contra todas las páginas. El trámite queda separado de la devolución. Las alertas se pueden apagar sin perder pendientes. |
| 4 · Antes de habilitar seguimiento | Revisar textos y permisos. Incorporar el resumen autorizado de avance y probarlo con semanas incompletas, sin conexión, con otra cohorte y con permiso retirado. | El alumno puede entrenar y respaldar sin habilitar la ficha de avance. Revocar corta la siguiente lectura y limpia la pantalla abierta. |
| 5 · Después de validar la necesidad | Muro administrativo con alcance acotado, mensajes individuales y, si se justifica, tareas asignadas por el entrenador. | Dos cuentas ficticias demuestran aislamiento. Se aprueba quién accede, qué se guarda y cuándo se borra. |

**Recorte si falta tiempo.** Preservar la búsqueda por usuario, la planilla privada de conciliación y la aprobación actual con cupo. Posponer los totales exactos, el buscador por nombre y los avisos. Nunca inventar un pago, aprobar sin consultar el cupo ni abrir permisos para cumplir una fecha. Las etapas son prioridades propuestas, sin compromiso de despliegue.

## Cómo leer los bocetos

Son **propuestas del estado final**, con personas, cantidades y actividad ficticias. Simulan el 10 de febrero de 2027. Los importes de lista y topes provienen de las condiciones de E01. Cada par abre a tamaño real. El distintivo «Prueba» identifica staging. La revisión se hizo sobre el código de la base, sin consultar cuentas, configuración en vivo ni producción.

- **Teléfono de 390 × 844 px.** Cinco destinos fijos con nombre. En «Más» quedan Ranking, Edición, Auditoría, Pruebas cuando corresponda, preferencias de avisos y cierre de sesión. Volver conserva búsqueda, filtros y posición dentro de la sesión.
- **Computadora de 1200 × 844 px.** Menú lateral y detalle al lado de la lista. Mantener las mismas acciones y permisos. Los atajos abren el caso, nunca ejecutan una decisión.
- **Identidad.** Oswald en títulos, Poppins en lectura y Teko en indicadores. Negro, carbón, grises, blanco, hueso, rojo `#E6454D` y rojo profundo `#A13036`. Texto e icono acompañan los estados. Controles de al menos 44 px, foco visible, navegación por teclado y confirmación legible con el teclado del teléfono abierto.
- **Fechas.** Hora argentina. Mostrar siempre «Febrero 2027» y «Mayo 2027». Conservar internamente la correspondencia con `ene27` y `abr27`. Son cohortes, no precios. Una inscripción sin asignación dice «Sin cohorte».

## Inicio

**Hoy.** Se abre Inscripciones o la última pestaña elegida. El indicador cuenta los artículos que ya se cargaron. El servidor pagina inscripciones antes de filtrar pendientes. Puede haber una página vacía y registros pendientes más adelante. Fotos, reportes y trámites se consultan por separado.

**Propuesta.** Cuatro filas por atender. Cada una abre su bandeja filtrada. Debajo, el caso abierto más antiguo y acceso a búsqueda. En escritorio se suman los cupos y las últimas decisiones. Consultar los resúmenes por separado para que una falla no bloquee las demás filas. Traer imágenes, motivos y datos de contacto recién al abrir un caso.

| Fila | Qué cuenta | Al tocar |
|---|---|---|
| Registros | Inscripciones E01 pendientes, incluidas reincorporadas | Alumnos filtrados por pendiente |
| Fotos | Fotos de muro o chispas vigentes en revisión humana | Primera foto pendiente |
| Reportes | Casos abiertos por contenido o perfil, sin duplicar denuncias del mismo caso | Contexto y decisión |
| Retiros | Solicitudes recibidas que siguen sin resolverse | Trámite privado, con verificación de identidad antes de vincularlo |

**Falta** un resumen del servidor por estado, con fecha del más antiguo, alcance y hora de consulta. Mientras haya páginas pendientes, mostrar «4 o más» o «Ver solicitudes». Si todavía no existe cierre de trámites, mostrar «Recibidos». Reservar «Sin pendientes» para una lectura completa. Ante error, conservar la última lectura con su hora y «Reintentar». Si la función está apagada, indicar «No habilitado». La tarjeta de prioridad requiere fechas comparables y completas.

[Teléfono](panel-admin/inicio-390.png) · [Computadora](panel-admin/inicio-1200.png)

| 390 px | 1200 px |
|---|---|
| ![Inicio móvil con cuatro filas y el retiro más antiguo](panel-admin/inicio-390.png) | ![Inicio en computadora con cupos y auditoría](panel-admin/inicio-1200.png) |

## Alumnos

**Hoy.** Hay una lista paginada de pendientes, una consulta exacta por usuario para cualquier estado y herramientas separadas de cuenta, control inicial y ranking. El alta guarda usuario, correo privado, fecha y estado. No exige nombre civil. El nombre del control inicial, el del ranking y el de comunidad tienen usos distintos.

**Falta.** Directorio administrativo paginado de todas las inscripciones, búsqueda por usuario y, solo si fue facilitado para eso, nombre de trato. Ofrecer ese campo opcional y editable. Mientras falte, usar el usuario. Nunca leer controles privados en masa para completar la lista. Resolver la identidad por identificador interno estable, incluso con homónimos. No buscar por correo ni descargar todos los perfiles al teléfono.

Ordenar por cambios recientes o antigüedad del pendiente. Filtrar por inscripción, estado de cuenta, cohorte, tarifa y reserva. Mostrar cuántos filtros están activos y ofrecer «Limpiar». Distinguir cuenta suspendida de inscripción retirada. En escritorio la vista rápida es de consulta. En móvil se entra directo a la ficha.

[Teléfono](panel-admin/lista-390.png) · [Computadora](panel-admin/lista-1200.png)

| 390 px | 1200 px |
|---|---|
| ![Lista de alumnos con buscador, pendientes y filtros](panel-admin/lista-390.png) | ![Lista con la vista rápida de Luz Vega](panel-admin/lista-1200.png) |

## Ficha

**Hoy.** La consulta por usuario devuelve estado, grupo, precio si existe, revisión y datos de retiro. Hay auditoría paginada general. Falta una ficha unificada y un historial por persona que cruce inscripción, cuenta, reservas y verificaciones. Ordenarlo en el servidor por fecha e identificador, conservando quién decidió, qué cambió y el motivo permitido. Si falta un registro histórico, marcarlo como tal.

**Datos** reúne nombre de trato, usuario, alta, cuenta, inscripción, cohorte, tarifa, reserva y pago con fuente y fecha. Correo enmascarado por defecto, con acceso justificado si hiciera falta. **Avance** muestra únicamente lo autorizado. **Historial** reúne las decisiones y permite volver al caso. Los controles privados se abren aparte y cada lectura queda registrada.

| Situación | Acción desde la ficha | Protección |
|---|---|---|
| Pendiente | Reservar antes de enviar el link, revisar pago, elegir cohorte y precio, aprobar o rechazar | Sin valores preseleccionados. Mostrar el efecto en cupos, incluida la liberación al rechazar. |
| Reserva vencida | Liberar después de verificar que no hubo pago | Exigir confirmación. El paso del tiempo no libera el lugar. |
| Aprobada | Consultar acceso y, si se realizó una devolución, retirar de E01 | Confirmar devolución previa y pedir motivo. Conserva la cuenta, el historial y el cupo ocupado. |
| Retirada | Reincorporar únicamente en staging | Motivo de 3 a 120 caracteres. Exige cuenta activa. Vuelve a pendiente. La aprobación posterior vuelve a requerir grupo y cupo. |
| Cuenta | Suspender o reactivar | Afecta toda la cuenta. Separar de retirar. Reactivar no aprueba una inscripción ni restituye privilegios administrativos. |

**Acciones sensibles** queda al final, separada de «Acciones». Para retirar, rechazar, liberar, suspender o borrar, mostrar persona u objeto, consecuencia y registro que se modificará. Botones «Cancelar» y verbo preciso. Sin confirmación por omisión ni acciones por deslizamiento. Ejemplo para retirar a una persona ya reembolsada:

> **¿Retirar a @luz.demo de E01?**\
> Pierde el acceso al reto. Conserva su cuenta y su historial. El cupo sigue ocupado.\
> □ Confirmo que ya hice la devolución por el mismo medio.\
> Motivo obligatorio · **Cancelar** / **Retirar de E01**

Desactivar el envío mientras se guarda. Ante un cambio simultáneo, volver a leer y pedir otra confirmación. Mostrar éxito solo al confirmar operación y auditoría. Una reincorporación se distingue de un primer registro para advertir que el cupo previo sigue ocupado.

[Teléfono](panel-admin/ficha-390.png) · [Computadora](panel-admin/ficha-1200.png)

| 390 px | 1200 px |
|---|---|
| ![Ficha con avance autorizado y tareas del día](panel-admin/ficha-390.png) | ![Ficha con inscripción, historial y avance](panel-admin/ficha-1200.png) |

## Avance

**Lo que puede llegar al servidor hoy.** Depende de la configuración, de la autorización del alumno y de que la última sincronización se haya confirmado. El respaldo del alumno y la revisión del ranking ya tienen finalidades propias. Falta una consulta administrativa mínima para seguimiento.

| Dato | Fuente y límites | En la ficha propuesta |
|---|---|---|
| Entrenamientos | El respaldo semanal incluye sesiones, cargas, series, kilos, repeticiones y, cuando existe, modalidad casa o gimnasio. | Hechos sobre los previstos hasta hoy. Separar extras. Dejar cargas y detalle fuera del resumen. |
| Pasos | Hay totales diarios y, en datos recientes, origen manual o sensor. Un total sustituye al anterior. | Último total frente a la meta de fase. Nunca sumar fuentes. Si el registro antiguo es ambiguo, «Sin dato». |
| Hábitos y tareas | Se pueden guardar comida diaria, marca de registro y check-in semanal. La marca no acredita que se envió WhatsApp. | Tareas del plan de hoy con estado. Una tarea asignada libremente necesitaría autor, vencimiento y respuesta nuevos. |
| Días | La cohorte y el reloj del servidor permiten calcular el día del reto. La app considera completo un día con meta de pasos y comida. | Separar día del calendario, días registrados y completos. Antes de empezar mostrar la fecha. Terminar en el día 90. |
| Racha | La calcula la app. Un valor publicado en comunidad es una foto del momento. | Reconstruir con la misma regla sobre semanas suficientes. Si hay huecos que impiden saberlo, «Racha sin confirmar». |
| Objetivo y controles | Se pueden respaldar objetivo, peso, medidas y pruebas de los días 1, 30, 60 y 90. El control inicial compartido puede incluir nombre, modalidad y objetivo. Hay una consulta administrativa auditada del inicial. | Acceso separado y acotado a la finalidad autorizada. No exponer medidas en la lista, Inicio o avisos. |
| Fotos y notas | El respaldo automático excluye fotos, nombre y notas. La foto inicial tiene un flujo opcional separado y restringido. Las notas locales, el contenido del check-in enviado por WhatsApp y los datos sin sincronizar no forman parte del respaldo semanal. | Nunca importar conversaciones ni usar fotos de comunidad como controles físicos. No asumir que el servidor recibió lo que sigue en el celular. |

**Regla de racha.** En día obligatorio suma el entreno. En descanso suma la meta de pasos o una sesión extra. Descansar sin cumplirlos no suma ni corta. Una falta en día obligatorio ya cerrado corta la racha. La comida interviene en el día completo. Compartir el cálculo con la app y comparar casos en cambios de fase, fin de semana y cierre de la semana 13.

**Lectura.** Mostrar fecha por fuente y cobertura de semanas, con estados «Sin permiso», «Todavía sin respaldo», «Datos parciales» o «No se pudo actualizar». No calificar como ausente a quien no sincronizó. El servidor no conoce cambios locales que todavía no recibió. Diferenciar una tarea sin registro de una marcada como no realizada.

## Mensajes

**Hoy.** El canal permite listar, publicar y borrar anuncios de hasta 600 caracteres, para todos o para una cohorte. Se puede leer sin sumarse a la comunidad si se tiene acceso al canal. Reaccionar exige pertenecer a ella. Solo escribe ELESFIT. Las rutas administrativas de comunidad están restringidas a staging en esta base.

**Propuesta.** Separar «Canal» de «Individual». Para publicar, elegir audiencia explícita, escribir, previsualizar y confirmar «Publicar para Febrero 2027», «Publicar para Mayo 2027» o «Publicar para todos». Nunca dejar seleccionada por defecto la audiencia más amplia. Mostrar fecha y reacciones. No inferir lecturas a partir de reacciones.

**Para una persona puntual falta un envío privado.** Empezaría con avisos de una vía desde la ficha. Mostrar destinatario y usuario antes de confirmar. Guardar el mensaje en un buzón por alumno con identificador único, remitente, fecha y estado de lectura. El servidor valida administrador y destinatario y solo entrega el mensaje a la sesión de ese alumno. Si falla la entrega, queda pendiente. Jamás reenviar al canal como alternativa.

Definir baja, plazo de conservación, borrado, límites y auditoría sin copiar el cuerpo del mensaje. Separar comunicaciones de servicio de promociones. Para conversar también harían falta respuestas, bandeja de atención y reglas de moderación. Ni una chispa ni Telegram reemplazan este buzón.

## Comunidad

**Hoy.** El panel ya consulta las colas de fotos y reportes. Puede ver una foto pendiente y decidir con motivo. Revisa publicaciones, comentarios y perfiles reportados. Hay acciones de restaurar, ocultar o borrar con auditoría. Falta una vista del muro como administrador con contexto y permisos específicos.

**Propuesta.** Tres pestañas. «Muro» para contenido de audiencia general dentro del ámbito habilitado. «Fotos» para la cola humana de publicaciones y chispas. «Reportes» para casos abiertos. No suplantar alumnos ni abrir de forma general contenido de amigos, mensajes o controles. El contenido restringido se consulta solo si la moderación concreta lo exige y queda auditado.

- **Fotos.** Una imagen a la vez, con autor, antigüedad, destino, audiencia y texto. Mostrar el motivo antes de decidir. Aprobar respeta la audiencia original. Si es una chispa, sus 24 horas comienzan al aprobarla. Rechazar elimina el archivo, así que requiere confirmación. Si ya venció o alguien resolvió el caso, actualizar la cola.
- **Reportes.** Mostrar objeto, contexto mínimo, motivos agrupados y visibilidad actual. «Aceptar reporte» lleva a ocultar o mantener oculto. «Desestimar» permite restaurar si corresponde. «Borrar» queda aparte con segunda confirmación. Respetar el ocultamiento preventivo al tercer reporte y cualquier otra restricción vigente. No revelar quién denunció.
- **Casos difíciles.** Sin imagen disponible se bloquea la aprobación. Si dos administradores actúan a la vez, solo la primera decisión vigente se registra. Volver al siguiente caso sin publicar ni borrar por el mismo toque.

[Teléfono](panel-admin/fotos-390.png) · [Computadora](panel-admin/fotos-1200.png)

| 390 px | 1200 px |
|---|---|
| ![Revisión de una foto ficticia de material deportivo](panel-admin/fotos-390.png) | ![Cola de fotos y revisión individual en computadora](panel-admin/fotos-1200.png) |

## Pagos

**Hoy.** Hay precios de lista, reservas por link, aprobación manual, cupos ocupados y auditoría. El contador es de E01 y tarifa, sin desglose por cohorte. Existe una comprobación del entorno de pagos de prueba. La inscripción aprobada registra una tarifa, pero por sí sola no demuestra el importe recibido ni la fecha de pago.

| Tarifa de E01 | Precio de lista | Cupos | Ventana comercial propuesta en la base, hora argentina |
|---|---:|---:|---|
| Fundador | ARS 30.000 | 30 | 5 al 18 de enero de 2027, inclusive |
| General | ARS 39.000 | 70 | 19 al 31 de enero de 2027, inclusive |

**Antes de la venta.** Verificar cupo en el servidor, reservar antes de mandar el link por el canal acordado y conciliar el comprobante por fuera del panel. Las reservas duran 48 horas y vencidas siguen ocupando lugar hasta liberarlas a mano tras verificar que no hubo pago. Convertir una reserva en aprobación ocupa el mismo cupo una sola vez. Si falta el contador o hay un conflicto con una orden de prueba, detener la operación. El panel permite pruebas anticipadas, así que la ventana comercial también requiere control operativo.

**Falta para mostrar quién pagó y cuánto.** Un registro manual independiente con alumno, edición, tarifa, importe efectivamente verificado, moneda, fecha de pago, fecha y operador de verificación, referencia mínima para evitar duplicados y eventuales correcciones o devoluciones. Distinguir «Por verificar», «Verificado a mano» y «Devuelto» del estado de la inscripción. Los históricos sin evidencia muestran «Sin dato». No precargar el importe real desde la tarifa ni sumar importes sin verificar. La fila abre la ficha. Los bocetos ilustran el registro futuro.

**Retiros.** La bandeja de pruebas recibe solicitudes incluso sin cuenta y hoy solo permite consultarlas. El texto legal actual describe WhatsApp. Un pedido recibido por WhatsApp no genera automáticamente una fila ni un aviso. Antes de sustituir ese canal, revisar el circuito de recepción y constancia. Proponer estados «Recibido», «En revisión» y «Resuelto», con trazabilidad. Vincular manualmente el trámite tras verificar la identidad. Registrar por separado la devolución externa y la retirada de E01. El alumno puede solicitarla sin explicar el motivo. El motivo obligatorio es el de la decisión administrativa.

Quedan fuera los cobros reales, la ejecución de reembolsos, la activación de proveedores y el almacenamiento de tarjetas o comprobantes completos.

[Teléfono](panel-admin/pagos-390.png) · [Computadora](panel-admin/pagos-1200.png)

| 390 px | 1200 px |
|---|---|
| ![Pagos con cupos y movimientos verificados o sin dato](panel-admin/pagos-390.png) | ![Pagos por persona, precio, verificación, importe y fecha](panel-admin/pagos-1200.png) |

## Telegram

**Hoy.** Las operaciones ya tienen puntos de confirmación en el servidor. No encontré un bot conectado a estas bandejas. Un aviso debe salir aunque el panel esté cerrado.

| Hecho confirmado | Texto fijo para el teléfono |
|---|---|
| Alta nueva con inscripción pendiente | ELESFIT · Hay un registro nuevo. |
| Foto ingresada a revisión humana | ELESFIT · Hay una foto para revisar. |
| Nuevo caso de reporte | ELESFIT · Hay un reporte por revisar. |
| Recepción de una solicitud de retiro | ELESFIT · Hay una solicitud de retiro. |

**Diseño propuesto.** Tras confirmar la operación, dejar un evento interno duradero en la misma escritura cuando sea posible. Un proceso separado envía el texto al chat privado autorizado. Guardar la clave de deduplicación solo internamente. Reintentar con espera creciente, agrupar ráfagas, controlar fallos y mostrar el estado del envío en el panel. Una falla del bot nunca deshace un alta. Si el caso ya se resolvió antes del envío, descartar el aviso atrasado.

- Solo texto de la lista cerrada y, opcionalmente, un botón «Abrir panel» a una dirección fija que exige iniciar sesión. Sin nombre, usuario, correo, teléfono, identificadores de caso, enlaces individuales, contenido, importes, fotos, motivos ni datos de salud. Sin decisiones por chat.
- En pruebas, prefijo «PRUEBA» y destino separado. Habilitación voluntaria del administrador por tipo de aviso. Vincular y revocar el chat privado mediante sesión administrativa verificada. Credenciales y destino se gestionarían fuera del repositorio. Sin configurarlos en esta etapa.
- Avisar una vez por caso, no por cada reintento ni por cada denunciante. Reincorporar no equivale a registrar de nuevo. El aviso de retiro es el pedido recibido, no la posterior decisión. Sin integración de WhatsApp solo se puede avisar al ingresar el trámite al sistema.

## Privacidad

**Qué cubre hoy el texto.** [Términos y privacidad](../mapa/legal.html) ya menciona el respaldo para recuperación y seguimiento, el ranking voluntario, la comunidad, sus audiencias y la revisión de fotos. También distingue el check-in enviado por el alumno, los derechos sobre los datos y la autorización de un adulto para participantes de 16 o 17 años. El flujo de ranking puede encender el respaldo. Esa combinación no prueba que la persona haya aceptado una nueva ficha detallada de seguimiento.

**Permiso propuesto para el alumno.** Separar «Respaldar en mi cuenta», «Compartir mi avance con ELESFIT», «Participar en el ranking» y los permisos de fotos y controles. Seguimiento opcional, apagado hasta una decisión informada. Mostrar un ejemplo de lo visible antes de aceptar.

> **¿Querés compartir tu avance con ELESFIT?**\
> Para acompañarte durante el reto, el equipo autorizado podrá ver tus entrenos completados, pasos diarios, hábitos, check-ins, días completos y racha desde que aceptes. Tus notas, fotos y medidas quedan fuera de este permiso. Podés desactivarlo en Privacidad y seguir entrenando.\
> **Ahora no** / **Compartir mi avance**

- Registrar en servidor finalidad, alcance, edición, versión del texto, fecha y revocación. No abrir el historial anterior por defecto. Si faltan semanas autorizadas, mostrar el período cubierto y no reconstruir una racha completa. Los permisos de actividad del teléfono para contar pasos siguen separados.
- Validar cada lectura en servidor con sesión verificada, permiso administrativo vigente, cuenta, inscripción, cohorte y consentimiento aplicable. Entregar solo el resumen permitido. Auditar consultas privadas sin copiar valores sensibles. Sin datos personales en URL, analítica ni caché persistente. Limpiar al cerrar sesión, cambiar de persona o revocar. Acceso administrativo operativo a inscripción y cupos independiente del permiso deportivo.
- **Términos.** Explicar qué acompañamiento se ofrece, quién responde, qué comunicaciones son de servicio, cómo se revisan reportes y qué diferencia hay entre solicitud, devolución, retiro y reincorporación. Alinear el canal de arrepentimiento con el que efectivamente funcione. Revisar cómo se acredita la garantía sin exigir el nuevo seguimiento opcional.
- **Privacidad.** Detallar categorías, finalidad y destinatarios por función. Distinguir datos locales, respaldo, seguimiento, ranking y moderación. Informar sobre mensajes internos, verificación manual de pagos y Telegram, incluidos metadatos del chat del administrador, encargados y posibles transferencias internacionales. No usar Telegram para información de alumnos.
- **Plazos propuestos para validar.** Cerrar el acceso al avance al retirar el permiso o terminar la participación. Conservar el respaldo según su política independiente. Depurar los eventos técnicos de avisos a los 7 días y los mensajes individuales a los 30 días del cierre, salvo obligación de conservación. Definir plazos de auditoría y trámites con asesoría legal. Mantener los plazos fiscales y los derechos de acceso, corrección y borrado. No prometer borrar copias ya entregadas en Telegram.
- Antes de activar, revisar con asesoría local el tratamiento de datos potencialmente sensibles, la Ley 25.326, menores, proveedores y cambios de finalidad. Versionar los textos y renovar el permiso cuando cambie el alcance. Si no hay base adecuada para mostrar un dato, dejarlo fuera del panel.

## Cómo validar la futura implementación

1. A 390 px y en computadora, recorrer las cuatro bandejas sin perder la posición. Probar también 360 px, teclado, zoom, contraste, foco y movimiento reducido. Probar página vacía con más resultados, conexión cortada y servicio apagado.
2. Buscar dos personas con igual nombre. Comprobar destinatario, cuenta, cohorte y precio al confirmar. Repetir con dos operadores, doble toque, cupo agotado y reserva vencida.
3. Verificar que ni una retirada ni una reincorporación ejecuten un cobro, una devolución o una aprobación. Fuera de staging, la reincorporación permanece inaccesible.
4. Contrastar el avance con la app durante un descanso, un día en curso, una semana parcial y el día 90. Revocar y cambiar de alumno con una consulta en vuelo. Ningún dato anterior debe quedar visible.
5. Revisar una foto, una chispa vencida y un perfil reportado. Intentar leer un mensaje ajeno. Simular avisos duplicados y bot caído, e inspeccionar que solo salgan los textos permitidos.

## Referencias revisadas en la base

- [Panel](../mapa/admin/index.html), [pestañas](../mapa/admin/admin-tabs.js), [cliente administrativo](../mapa/admin-client.js), [operaciones y auditoría](../backend/lib/admin-service.js), [rutas](../backend/routes.js) y [estilos de marca](../mapa/ui/tokens.css).
- [Registro](../backend/lib/account-service.js), [respaldo](../mapa/data/account-backup.js), [semana](../mapa/data/weekly-progress-sync.js), [validación remota](../backend/lib/weekly-progress-service.js), [cálculos de la app](../mapa/legacy-app.js) y [control inicial](../backend/lib/initial-control-service.js).
- [Moderación](../backend/lib/community-admin-service.js), [canal](../backend/lib/community-channel-service.js), [reglas comerciales](../backend/lib/commercial-capacity.js), [links](e01-control-link-fundador.md), [arrepentimiento](withdrawal-form-dec03.md) y [configuración de pruebas](../scripts/build-worker-staging.mjs).

**Punto de aprobación.** Validar primero la navegación, el alcance de venta y el permiso de seguimiento. Este documento y las diez imágenes son estáticos. No hay cambios funcionales ni activaciones.
