# ELESFIT 90 — configuración de despliegue del Worker

Este documento describe la configuración requerida; **no autoriza ni realiza un despliegue**. El código de la rama contiene las rutas descritas abajo, pero no se ha verificado que estén publicadas en el Worker actualmente asociado al dominio. No asumir que el entorno desplegado coincide con esta rama. Antes de cualquier activación, comparar el Worker real con el commit revisado, completar staging y recibir autorización expresa.

> **Separación de entornos:** las referencias al proyecto `elesfit-90`, a `api.elesfit.com.ar` y a `mapa/firebase-config.js` en este documento describen el entorno productivo existente y no deben copiarse a staging. Para staging, seguir exclusivamente `docs/runbook-staging-seguro.md`, que exige un proyecto Firebase distinto, el host `api-staging.elesfit.com.ar` y el build aislado `dist-staging/`. No ejecutar esta configuración ni desplegarla como parte de las pruebas de staging.

## Estado del código

La entrada `backend/cloudflare-worker.js` enruta a `backend/routes.js`. Rutas implementadas:

| Método | Ruta | Función |
|---|---|---|
| POST | `/auth/register` | Crea cuenta y deja inscripción pendiente; envía verificación de email |
| POST | `/auth/login` | Resuelve username de forma privada y devuelve custom token Firebase |
| POST | `/auth/recovery` | Solicita recuperación sin revelar si existe la cuenta |
| POST | `/edition/authorize` | Verifica ID token, email, cuenta, inscripción y edición |
| GET | `/health` | Estado técnico, no acredita acceso |
| POST | `/v1/ranking/consent` | Guarda o retira consentimiento de ranking con sesión autenticada |
| GET | `/v1/ranking/consent` | Consulta el consentimiento de la sesión autenticada |
| POST | `/v1/ranking/progress` | Valida y calcula progreso del participante autenticado |
| GET | `/v1/ranking/leaderboard` | Devuelve solo el grupo asignado en servidor al participante autenticado, con consentimiento vigente |
| GET | `/admin/enrollments` | Lista paginada y mínima de inscripciones pendientes; requiere claim administrativo verificado + allowlist |
| POST | `/admin/enrollments/approve` | Aprueba una inscripción pendiente y asigna `ene27` o `abr27`; estado y auditoría en un commit atómico |
| POST | `/admin/enrollments/reject` | Rechaza una inscripción pendiente con motivo; estado y auditoría en un commit atómico |
| POST | `/admin/accounts/suspend` / `/admin/accounts/activate` | Suspende/reactiva una cuenta por username; estado y auditoría en un commit atómico |
| POST | `/admin/ranking/review` | Registra o corrige revisión de medidas/fotos, fuerza y controles por username; actualiza el snapshot de ranking cuando existe y audita en el mismo commit atómico |
| GET | `/admin/audit` | Lista eventos de auditoría paginados y sanitizados, solo para administradores |

El ID de edición está fijado en servidor como `ELESFIT_90`; no se acepta desde el navegador. Las rutas administrativas están implementadas en la rama, protegidas por claim Auth consultado con credencial de servicio + allowlist exacta de UID y rate limit dedicado. No están desplegadas ni operativas en producción.

## Configuración requerida en Cloudflare

Antes de activar las rutas, el Worker necesita seis Rate Limiting bindings independientes:

- `REGISTER_LIMITER`
- `LOGIN_LIMITER`
- `RECOVERY_LIMITER`
- `EDITION_LIMITER` (para autorización de acceso a la edición)
- `RANKING_LIMITER` (para lecturas del estado y leaderboard, y escrituras de consentimiento/progreso)
- `ADMIN_LIMITER` (para listar/resolver inscripciones, gestionar estado de cuentas, revisar el ranking y consultar auditoría desde el panel administrativo)

Cada binding debe tener un namespace ID numérico, único para su función y distinto de los demás. La API de Cloudflare permite ventanas de 10 o 60 segundos y sus contadores son aproximados por ubicación; por eso son una capa de mitigación de abuso, no un límite global estricto. La implementación consume un contador por IP en cada ruta limitada y agrega otro contador por identificador de cuenta en registro, login y recuperación.

Ejemplo de estructura Wrangler (reemplazar cada namespace ID por uno elegido en la cuenta Cloudflare; no copiar IDs de ejemplo):

```toml
[[ratelimits]]
name = "REGISTER_LIMITER"
namespace_id = "<NAMESPACE_ID_REGISTRO>"
[ratelimits.simple]
limit = 10
period = 60

[[ratelimits]]
name = "LOGIN_LIMITER"
namespace_id = "<NAMESPACE_ID_LOGIN>"
[ratelimits.simple]
limit = 8
period = 60

[[ratelimits]]
name = "RECOVERY_LIMITER"
namespace_id = "<NAMESPACE_ID_RECUPERACION>"
[ratelimits.simple]
limit = 4
period = 60

[[ratelimits]]
name = "EDITION_LIMITER"
namespace_id = "<NAMESPACE_ID_EDICION>"
[ratelimits.simple]
limit = 60
period = 60

[[ratelimits]]
name = "RANKING_LIMITER"
namespace_id = "<NAMESPACE_ID_RANKING>"
[ratelimits.simple]
limit = 60
period = 60

[[ratelimits]]
name = "ADMIN_LIMITER"
namespace_id = "<NAMESPACE_ID_ADMIN>"
[ratelimits.simple]
limit = 30
period = 60
```

Para `RANKING_LIMITER`, usar inicialmente 60 solicitudes por minuto por IP para lecturas y escrituras del ranking. Para `ADMIN_LIMITER`, comenzar con 30 solicitudes por minuto por IP. Ajustar según tráfico y auditoría. Los umbrales son una configuración inicial conservadora que debe observarse y ajustarse con tráfico real. Cloudflare documenta que los límites son aproximados y se aplican por ubicación.

## Secretos y variables del Worker

Variables/secretos esperados:

- `FIREBASE_WEB_API_KEY`: configuración pública de la aplicación Firebase; debe coincidir con `mapa/firebase-config.js`.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: secreto JSON de una cuenta de servicio dedicada del proyecto `elesfit-90`, con clave privada y permisos mínimos para Firestore y lectura de usuarios de Firebase Auth (`firebaseauth.users.get`). Solo se agrega como Worker Secret, nunca a Git, Pages, HTML, logs o chat.
- `ADMIN_UID_ALLOWLIST`: lista separada por comas de UID de Firebase autorizados como administradores. Mantener vacía hasta verificar al titular fuera de banda y asignar `admin: true` como custom claim por un proceso privilegiado y auditado.
- La lectura/escritura administrativa directa mediante Firebase SDK exige además un documento `adminAccess/{uid}` con `enabled: true`, creado exclusivamente por un proceso privilegiado. Firestore Rules también exige claim `admin: true`, email verificado y perfil activo. Este registro no sustituye `ADMIN_UID_ALLOWLIST`: ambas puertas deben mantenerse sincronizadas. Para revocar acceso, retirar el UID de la allowlist y deshabilitar/eliminar el documento `adminAccess/{uid}`, además de retirar el custom claim.


La cuenta de servicio debe tener el rol mínimo de acceso de datos requerido para Firestore (evaluar `roles/datastore.user`) y permiso `firebaseauth.users.get` para consultar claims desde Identity Toolkit, no Owner ni Editor de proyecto. La clave privada no se debe generar ni distribuir hasta que se haya revisado el método de creación, almacenamiento, rotación y revocación. No habilitar facturación ni planes pagos para resolver esta etapa.

El Worker consulta el claim administrativo con una llamada de Identity Toolkit autenticada con la cuenta de servicio; no confía en campos enviados por el cliente ni en datos del perfil Firestore. La allowlist `ADMIN_UID_ALLOWLIST` debe coincidir además con el UID del administrador. No asignar `admin: true` hasta verificar fuera de banda la cuenta titular y registrar el procedimiento.

## Configuración Firebase / Firestore

- Proyecto: `elesfit-90`.
- API key pública: coincide con `mapa/firebase-config.js`.
- Dominio autorizado: `elesfit.com.ar`.
- Colección de edición: `editions/ELESFIT_90`.
- Las reglas de `firestore.rules` siguen siendo borrador. No desplegarlas hasta completar el plan de pruebas y revisión de datos públicos.
- El correo debe estar verificado para autorizar el progreso.
- El cliente nunca escribe `participants`, `privateAccounts`, `usernames` ni `enrollments`.

## Secuencia de activación pendiente

1. Configurar los seis bindings de rate limit y revisar sus umbrales.
2. Crear una cuenta de servicio dedicada y asignarle permisos mínimos.
3. Agregar los secretos al Worker desde Cloudflare; nunca pegarlos en el chat.
4. Preparar un entorno de prueba separado y cuentas ficticias.
5. Validar registro, verificación, login, recuperación, inscripción pendiente y autorización denegada.
6. Verificar fuera de banda el UID administrador, asignar el custom claim mediante procedimiento privilegiado y configurar `ADMIN_UID_ALLOWLIST`.
7. Probar en staging el panel administrativo/API: listar pendientes, aprobar/rechazar, suspender/reactivar cuentas, guardar/corregir revisiones del ranking, consultar auditoría, concurrencia, auditoría atómica y asignación exclusiva de `ene27`/`abr27`. El selector local del mapa está bloqueado y la autorización devuelve el grupo del servidor.
8. No declarar oficial el ranking hasta segmentar por cohorte, completar la revisión del entrenador y reducir la posibilidad de manipular los contadores que hoy llegan del cliente.
9. Completar la integración Firebase del mapa y el aislamiento local/offline por UID; validar el comportamiento con pérdida de conexión.
10. Reemplazar el envío de fotos por un backend autenticado; no reutilizar la clave pública del Apps Script actual.
11. Revisar el esquema real de documentos de edición y desplegar las reglas solo después de las pruebas del Emulator Suite.
12. Probar el APK en teléfonos Android reales: permisos, pantalla apagada, app minimizada, cambio de día, logout y cambio de cuenta.
13. Recién entonces solicitar autorización para desplegar. No tocar `main` ni producción antes de esa autorización.

## Condición de seguridad actual

Si falta cualquiera de los bindings de rate limit, o el binding falla, registro/login/recuperación, autorización de edición, lecturas/escrituras del ranking y operaciones administrativas responden 503 y no continúan. Si un límite configurado rechaza la solicitud, la API responde 429. Si faltan los secretos o la cuenta de servicio, las operaciones internas fallan cerradas. El Worker desplegado no cambia por commits en esta rama mientras no se configure una integración de despliegue.
