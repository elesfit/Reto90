# Modelo de datos y permisos — ELESFIT 90

Estado: propuesta técnica para revisión. No está desplegada y no requiere todavía un proyecto Firebase.

## Principios obligatorios

- Una cuenta permanente por participante, reutilizable en distintas ediciones.
- El nombre de usuario es único y se utiliza para iniciar sesión.
- El correo es obligatorio y se utiliza para recuperación de acceso; no se publica en el catálogo.
- Cuenta, inscripción y edición son entidades independientes.
- Cada edición requiere inscripción y aprobación de pago por separado.
- Sin inscripción aprobada no se entrega el mapa, ni siquiera en modo local/offline.
- El servidor determina UID, edición y permisos. Nunca confía en identidad, grupo o estado enviados por el navegador.
- El cliente no puede aprobar pagos, cambiar roles, activar cuentas ni modificar el índice de usuarios.
- El progreso se particiona por edición y UID.
- Las fotografías se almacenan en Drive mediante backend autenticado; Firestore guarda únicamente metadatos si se necesitan.

## Colecciones propuestas

### `participants/{uid}`
Registro privado de cuenta:
- `usernameLower`: nombre de usuario normalizado, único.
- `email`: correo de recuperación.
- `accountStatus`: `active` o `suspended`.
- `createdAt`, `updatedAt`.
- Datos mínimos de perfil necesarios para operar el servicio.

El UID lo asigna el sistema de autenticación. El participante puede consultar su propio registro, pero no editar estado, correo verificado, rol ni UID. Los cambios administrativos pasan por backend confiable.

### `usernames/{usernameLower}`
Índice privado para resolver el nombre de usuario:
- `uid`: UID de Firebase Authentication.
- `createdAt`.

Solo backend con Admin SDK puede leer o escribir este índice. Nunca se habilita lectura directa desde el navegador.

### `editions/{editionId}`
Catálogo de ediciones:
- `title`, `startAt`, `endAt`.
- `status`: `upcoming`, `active` o `finished`.
- `description` y datos públicos estrictamente necesarios.

El catálogo puede consultarse sin inscripción para que el usuario vea las ediciones. Solo administrador/backend puede crear o modificar ediciones.

### `enrollments/{editionId_uid}`
Inscripción de una persona a una edición:
- `uid`, `editionId`.
- `status`: `pending`, `approved` o `rejected`.
- `paymentReference` o referencia administrativa mínima.
- `createdAt`, `reviewedAt`, `reviewedBy`.

Una cuenta puede tener varias inscripciones, una por edición. La aprobación o rechazo solo se realiza desde el panel/backend administrativo. El participante puede consultar su propia inscripción.

### `editions/{editionId}/participants/{uid}/progress/{progressId}`
Progreso del participante dentro de una edición:
- Datos del mapa y avances estrictamente necesarios.
- Fechas de creación y actualización.
- Cualquier dato adicional debe documentarse antes de incorporarlo.

El participante solo puede leer su progreso si su cuenta está activa y la inscripción de esa edición está aprobada. Puede escribir mientras la edición está activa. En ediciones finalizadas conserva lectura histórica, pero no escritura ordinaria. El administrador puede consultar para soporte según permisos.

## Estados independientes

- Cuenta: `active` / `suspended`.
- Inscripción: `pending` / `approved` / `rejected`.
- Edición: `upcoming` / `active` / `finished`.

Tener una cuenta activa no significa tener acceso a una edición. Una inscripción aprobada no debe habilitar otras ediciones.

## Reglas de acceso

1. Visitantes: pueden ver el catálogo público y las pantallas de acceso/registro; no reciben datos del mapa.
2. Cuenta sin inscripción: puede iniciar sesión y ver su estado, pero no leer ni escribir progreso.
3. Inscripción pendiente/rechazada: sin acceso al mapa ni modo offline.
4. Cuenta suspendida: sin acceso al mapa aunque tenga una inscripción aprobada.
5. Cuenta activa + inscripción aprobada: acceso solo a esa edición.
6. Edición finalizada: lectura histórica autorizada; sin nuevas escrituras de progreso.
7. Administración: operaciones sensibles mediante backend y rol administrativo confiable (custom claim), nunca mediante un campo editable por el cliente.

## Autenticación con nombre de usuario

Firebase Authentication utiliza identificadores de autenticación propios; no ofrece directamente un flujo nativo genérico de usuario/contraseña. Por eso el login con username debe resolverse mediante un backend seguro que valide credenciales y emita/gestione una sesión de Firebase. No se debe devolver el correo privado al cliente como atajo ni almacenar contraseñas en Firestore.

El mecanismo definitivo de registro, login y recuperación debe seleccionarse y probarse antes de escribir funciones de producción. La recuperación se enviará al correo verificado del participante.

## Fotos y Google Drive

- El navegador enviará la foto junto con un token de sesión válido.
- El backend verificará token, UID, estado de cuenta e inscripción aprobada para la edición.
- El backend elegirá la carpeta a partir de UID y editionId; ignorará nombre/grupo/ID como autoridad.
- Validará tamaño, tipo y contenido real de imagen, y aplicará límites de frecuencia.
- El reemplazo requerirá autorización del mismo UID y edición.
- No se publicarán carpetas ni enlaces de Drive por defecto.
- La clave estática antigua se retirará al completar la migración.

## Límites de esta entrega

- Estas reglas son una primera barrera de seguridad de Firestore, no implementan todavía el login ni el panel administrativo.
- Los administradores requieren custom claims asignados desde entorno confiable.
- El acceso al mapa, a IndexedDB, a Service Worker y a la sincronización offline deberá condicionarse a una autorización de servidor vigente. Ocultar botones no es control de acceso.
- La carga de fotos debe pasar por backend autenticado; estas reglas no protegen por sí solas el endpoint Apps Script actual.
- No desplegar reglas ni crear proyecto Firebase hasta revisar el plan de autenticación, costos y pruebas.
