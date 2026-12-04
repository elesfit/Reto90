# ELESFIT 90 — administración segura

Este documento describe el estado real de la rama `auth-access-control`. Los cambios no se han desplegado ni activan producción.

## Flujo de inscripción

1. El registro crea cuenta activa e inscripción `pending`.
2. La inscripción pendiente no permite entrar al mapa.
3. Un administrador autenticado consulta las solicitudes pendientes.
4. Al aprobar, el administrador asigna obligatoriamente `ene27` o `abr27`.
5. El servidor escribe estado, cohorte, actor y fecha de revisión; la mutación de inscripción y el evento de auditoría se confirman en un único commit atómico.
6. El mapa solo se monta si el Worker devuelve una inscripción aprobada con cohorte válida.
7. El selector local queda bloqueado y el valor del servidor sobrescribe cualquier grupo almacenado previamente en el navegador.

## Identidad y autorización administrativa

La autorización requiere simultáneamente:
- ID token validado por Firebase Identity Toolkit.
- Email verificado.
- Custom claim `admin: true` leído desde Firebase Auth mediante una consulta Identity Toolkit autenticada con OAuth de la cuenta de servicio.
- UID exacto incluido en `ADMIN_UID_ALLOWLIST`.
- Binding `ADMIN_LIMITER` operativo.

El Worker no decodifica un JWT sin verificarlo, no acepta roles del navegador y no usa campos de perfil Firestore como fuente de privilegios. La cuenta de servicio necesita `firebaseauth.users.get` además de sus permisos mínimos de Firestore.

**No hay administrador inicial configurado.** No se debe asignar claim ni allowlist hasta verificar fuera de banda la cuenta titular y documentar el proceso privilegiado de asignación. No almacenar claves privadas en Git ni compartirlas por chat.

## Endpoints implementados en la rama

- `GET /admin/enrollments?pageSize=50&pageToken=...`: lista paginada de solicitudes pendientes de `ELESFIT_90`. Devuelve username, estado, fecha e identificador interno de inscripción; no devuelve email ni UID.
- `POST /admin/enrollments/approve`: recibe `enrollmentId` y `groupId`; el servidor obtiene UID/edición del documento, valida estado `pending` y asigna solo `ene27` o `abr27`.
- `POST /admin/enrollments/reject`: recibe `enrollmentId` y motivo obligatorio; solo rechaza inscripciones pendientes.
- `POST /admin/accounts/suspend` y `POST /admin/accounts/activate`: resuelven usuario desde el índice privado, cambian estado con precondición `updateTime` y registran motivo + auditoría atómicamente.
- `GET /admin/audit?pageSize=50&pageToken=...`: consulta paginada y sanitizada de eventos administrativos.
- `POST /admin/ranking/review`: recibe username, puntuación de medidas/fotos (0–100), fuerza (0–100), controles completados (0–4) y motivo no sensible. El servidor resuelve UID, exige cuenta activa, consentimiento de ranking e inscripción aprobada en una cohorte válida, y guarda revisión + auditoría; si hay snapshot válido, actualiza su puntuación en el mismo commit.

Todas las rutas administrativas exigen token, email verificado, claim, allowlist y `ADMIN_LIMITER`. El endpoint de listado aplica paginación acotada. Las mutaciones usan `documents:commit` con precondición `updateTime` para evitar decisiones concurrentes y crean el evento `adminAudit` en el mismo commit. La actualización usa máscara de campos para preservar UID, edición y fecha de creación.

El panel visual de administración está creado en `mapa/admin/`: permite resolver inscripciones, asignar cohortes, suspender/reactivar cuentas, cargar/corregir revisiones del ranking y consultar auditoría. No tiene acceso hasta que se configure un administrador verificado.

## Cohortes y ranking

- La lista permitida está cerrada en servidor: `ene27`, `abr27`.
- `authorizeParticipantEdition` devuelve el `groupId` de la inscripción aprobada; una inscripción sin grupo válido queda denegada.
- El arranque protegido del mapa exige un grupo válido y lo pasa a la aplicación.
- El progreso de ranking se guarda con el grupo del servidor.
- El leaderboard requiere sesión y solo devuelve participantes de la cohorte del usuario autenticado, comprobando de nuevo inscripción, estado de cuenta y consentimiento.
- El ranking aún no es oficial: parte de sus contadores de progreso llega desde el cliente y necesita antifraude, revisión del entrenador y validación del esquema real.

## Auditoría y concurrencia

Cada aprobación/rechazo y cambio de estado de cuenta registra actor UID, acción, usuario objetivo, edición cuando aplique, estado anterior/nuevo, grupo o motivo y timestamp del servidor. No registra email, contraseñas, tokens, claves ni cuerpos completos. Las rutas disponibles no exponen escritura ni borrado de auditoría al cliente.

La aprobación/rechazo utiliza una única operación atómica que incluye:
- Actualización de inscripción condicionada por el `updateTime` leído.
- Creación del evento de auditoría con precondición de inexistencia.

Si otro operador modifica la inscripción entre la lectura y el commit, la operación no se aplica y devuelve conflicto. No reemplazar este mecanismo por una secuencia de lectura y PATCH.

## Dependencias antes de activar en producción

1. Verificar fuera de banda la cuenta que será administradora.
2. Asignar el custom claim mediante un procedimiento privilegiado y auditado.
3. Configurar `ADMIN_UID_ALLOWLIST`, `ADMIN_LIMITER` y el permiso IAM `firebaseauth.users.get`.
4. Configurar los seis rate limit bindings y secretos del Worker en un entorno aislado.
5. Probar el panel administrativo autenticado, sin exponer datos privados innecesarios.
6. Verificar suspensión/reactivación y consulta paginada de auditoría.
7. Probar aprobación, rechazo, permisos, concurrencia, auditoría y cohortes con cuentas ficticias.
8. Probar acceso real del mapa y leaderboard con inscripciones de ambas cohortes.
9. Completar las pruebas de Android, antifraude, fotos y aislamiento offline.
10. Solicitar autorización expresa antes de cualquier despliegue o cambio en producción.

Hasta completar estos puntos, mantener las rutas solo en la rama de trabajo. No configurar claims, secretos, bindings ni publicar Worker/Pages en producción.
