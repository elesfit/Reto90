# ELESFIT 90 — administración segura de cuentas e inscripciones

Este documento define el diseño de seguridad y el orden de implementación. No habilita endpoints ni modifica Firebase/Cloudflare.

## Principios

- La aprobación de pago/inscripción es una decisión administrativa; nunca se acepta desde el navegador del participante.
- No existe un administrador inicial implícito ni una cuenta maestra con contraseña fija.
- No se asigna `admin: true` por un campo editable en Firestore ni por parámetros de registro.
- Las operaciones administrativas se ejecutan exclusivamente en el Worker, después de autenticar y autorizar al operador.
- El panel no recibe ni almacena claves privadas, secretos de servicio, contraseñas de participantes ni tokens de larga duración.
- Toda mutación debe ser auditable, idempotente cuando sea posible y limitada a una edición y UID concretos.

## Modelo de estados

### Cuenta
- `active`: puede iniciar sesión y acceder a las ediciones autorizadas.
- `suspended`: el acceso a progreso queda bloqueado por reglas y autorización de servidor.

### Inscripción
- `pending`: creada al registrarse; no habilita el mapa.
- `approved`: habilita acceso solo si la cuenta está activa y la edición está activa dentro de su ventana.
- `rejected`: no habilita el mapa.

### Edición
- `upcoming`: no permite acceso ni escritura.
- `active`: permite acceso a inscriptos aprobados dentro de startAt/endAt.
- `finished`: permite consulta histórica de solo lectura.

### Cohorte / grupo
- La inscripción aprobada debe contener un `groupId` asignado por el administrador desde la lista cerrada del servidor: `ene27` o `abr27`.
- El participante no puede elegir ni cambiar el grupo como dato autoritativo desde el mapa.
- La autorización de edición debe devolver el `groupId` verificado desde la inscripción; el mapa debe usarlo para calcular fechas y el leaderboard debe consultar exclusivamente ese grupo.
- Un cambio de cohorte posterior requiere una operación administrativa auditada y recalcular el progreso relativo a la fecha de inicio correspondiente.

## Identidad administrativa — endurecimiento implementado parcialmente

La verificación de ID token continúa delegándose a Firebase Identity Toolkit `accounts:lookup`; el Worker no decodifica el JWT ni confía en su payload sin verificar. El helper ahora extrae `admin === true` desde `customAttributes` del registro de Auth devuelto por Firebase. Ese atributo es administrado por Firebase Auth, no por el perfil Firestore del participante.

La política también incorpora una allowlist exacta de UID desde el secreto de Worker `ADMIN_UID_ALLOWLIST` (UID separados por coma). Para autorizar a un administrador se deben cumplir simultáneamente:
1. ID token válido según Firebase.
2. Email verificado.
3. Custom claim `admin: true` presente en el registro Auth verificado.
4. UID incluido exactamente en `ADMIN_UID_ALLOWLIST`.

La política pura y las pruebas de extracción del claim/allowlist están implementadas. **Todavía no existe middleware administrativo ni endpoint que use esta verificación.** No agregar el UID ni asignar el custom claim hasta que el titular de la cuenta haya sido verificado fuera de banda y se haya definido un procedimiento privilegiado y auditado para asignar claims. Nunca almacenar claves privadas en el repositorio ni compartirlas por chat.

## Endpoints propuestos (no implementados)

- `GET /admin/editions/:editionId/enrollments?status=pending`: lista paginada y mínima de solicitudes; nunca incluye email privado ni credenciales.
- `POST /admin/enrollments/approve`: recibe el identificador de inscripción, el `groupId` elegido de la lista permitida y un código de motivo; el servidor obtiene UID/edición del documento y valida el estado actual.
- `POST /admin/enrollments/reject`: misma validación, con código de motivo interno.
- `POST /admin/accounts/suspend` y `/admin/accounts/activate`: cambian únicamente el estado de cuenta; requieren motivo y auditoría.
- `GET /admin/audit`: consulta paginada, solo para administradores.

Ninguna ruta acepta del navegador UID, rol, estado anterior, fecha de aprobación, estado de cuenta ni edición como fuente de autoridad. Los identificadores se validan y el servidor vuelve a leer los documentos antes de mutar.

## Auditoría, atomicidad y concurrencia

Cada operación registra actor UID, acción, objetivo UID, edición cuando aplique, estado anterior/nuevo, timestamp del servidor y código de motivo. No registrar email, contraseñas, tokens, claves ni cuerpos completos de solicitudes. Los registros de auditoría son append-only desde el punto de vista de las rutas administrativas; el cliente no tiene acceso de escritura.

La aprobación/rechazo debe ejecutarse en una única transacción Firestore que incluya la mutación de inscripción y la creación del evento de auditoría, con lectura previa del estado. Repetir una aprobación ya aplicada debe devolver un resultado idempotente sin duplicar auditoría como si fuera una nueva decisión. Rechazar una inscripción ya aprobada requiere una acción explícita de revocación distinta. No sustituir transacciones por un patrón read-then-PATCH.

## Pruebas obligatorias

- Un participante autenticado no puede invocar ninguna operación administrativa.
- Un usuario sin custom claim administrativo no puede listar inscripciones ni cambiar estados.
- El claim administrativo no se obtiene por registro ni por edición de documentos propios.
- Un administrador solo modifica el UID/inscripción objetivo obtenido desde Firestore y solo puede asignar un `groupId` incluido en la lista cerrada del servidor.
- No se puede aprobar una inscripción inexistente, de otra edición o ya rechazada mediante una mutación genérica.
- La suspensión bloquea progreso aunque el usuario conserve un ID token válido.
- Las operaciones concurrentes no permiten aprobar y rechazar silenciosamente la misma inscripción.
- Los datos privados y secretos no aparecen en respuestas ni auditoría.
- La lista de inscripciones y auditoría aplica paginación con cursor validado y límites estrictos.

## Dependencias pendientes

1. Verificar fuera de banda la titularidad del primer administrador y definir asignación de custom claim segura.
2. Configurar `ADMIN_UID_ALLOWLIST` como secreto del Worker, solo después de verificar el UID.
3. Implementar middleware de autorización y rate limiter administrativo fail-closed.
4. Implementar transacciones Firestore y endpoints de inscripción/cuenta/auditoría.
5. Devolver `groupId` desde autorización y filtrar ranking por cohorte desde servidor.
6. Construir panel autenticado con controles de privacidad.
7. Probar con cuentas ficticias en un proyecto/entorno aislado.

Hasta completar estas dependencias, las rutas administrativas deben permanecer ausentes y no se deben desplegar reglas administrativas ni endpoints de aprobación.
