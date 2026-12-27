# Modelo de datos y permisos — ELESFIT 90

Estado: propuesta técnica para implementación y pruebas. Firebase está configurado; el esquema de negocio aún no está desplegado.

## Principios obligatorios

- Una cuenta permanente por participante, reutilizable en distintas ediciones.
- El nombre de usuario es único y se utiliza para iniciar sesión.
- El correo es obligatorio para recuperación, pero se mantiene separado de los datos visibles al cliente.
- Cuenta, inscripción y edición son entidades independientes.
- Cada edición requiere inscripción y aprobación de pago por separado.
- Sin inscripción aprobada no se entrega el mapa, ni siquiera en modo local/offline.
- El servidor determina UID, edición y permisos. Nunca confía en identidad, grupo o estado enviados por el navegador.
- El cliente no puede aprobar pagos, cambiar roles, activar cuentas ni modificar el índice de usuarios.
- El progreso se particiona por edición y UID.
- Las fotografías se almacenan en Drive mediante backend autenticado; Firestore guarda únicamente metadatos si se necesitan.

## Colecciones propuestas

### `participants/{uid}`
Perfil mínimo consultable por el propio participante:
- `usernameLower`: nombre de usuario normalizado.
- `accountStatus`: `active` o `suspended`.
- `createdAt`, `updatedAt`.
- Datos de perfil estrictamente necesarios para mostrar la experiencia.

No incluir email, contraseña, tokens, claves de recuperación ni metadatos privados. El participante puede leer su documento, pero no modificar estado, identidad, rol ni UID. Los cambios administrativos pasan por backend confiable.

### `privateAccounts/{uid}`
Datos privados solo para backend:
- `email`: correo de Firebase Auth, usado para recuperación y verificación.
- Metadatos privados estrictamente necesarios para gestionar la cuenta.

Las reglas de Firestore deniegan toda lectura y escritura desde clientes. Solo el Worker accede con credenciales de servidor.

### `usernames/{usernameLower}`
Índice privado para resolver el nombre de usuario:
- `uid`: UID de Firebase Authentication.
- `createdAt`.

Solo backend confiable puede leer o escribir este índice. Nunca se habilita lectura directa desde el navegador.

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

El participante solo puede leer su progreso si su cuenta está activa, la inscripción de esa edición está aprobada y la edición está dentro de su ventana activa o finalizada (lectura histórica). En ediciones upcoming no recibe progreso. Puede escribir únicamente durante la ventana temporal de una edición active. En ediciones finalizadas conserva lectura histórica, pero no escritura ordinaria. El administrador puede consultar para soporte según permisos.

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

## Fotos y Google Drive

- El navegador enviará la foto junto con un token de sesión válido.
- El backend verificará token, UID, estado de cuenta e inscripción aprobada para la edición.
- El backend elegirá la carpeta a partir de UID y editionId; ignorará nombre/grupo/ID como autoridad.
- Validará tamaño, tipo y contenido real de imagen, y aplicará límites de frecuencia.
- El reemplazo requerirá autorización del mismo UID y edición.
- No se publicarán carpetas ni enlaces de Drive por defecto.
- La clave estática antigua se retirará al completar la migración.

## Límites de esta entrega

- El modelo no implementa todavía login, administración ni panel.
- Las reglas de Firestore no están desplegadas y deben probarse en Emulator Suite.
- El acceso al mapa, IndexedDB, Service Worker y sincronización offline debe condicionarse a autorización vigente del servidor.
- Las llamadas Firestore REST con credenciales de servicio omiten Security Rules; deben limitarse a rutas backend controladas y depender de IAM mínimo. El progreso ordinario del cliente debe pasar por Firebase SDK bajo Security Rules.
- La carga de fotos debe pasar por backend autenticado; estas reglas no protegen por sí solas el endpoint Apps Script actual.
