# ELESFIT 90 — plan de integración segura del mapa

Estado: implementación inicial en rama `auth-access-control`. No cambia el mapa publicado ni migra ni elimina datos.

## Estado actual auditado

El mapa heredado (`mapa/index.html`) ejecuta su aplicación desde un único script inline. Al cargar:
- Lee `localStorage["elesfit-mapa-v1"]` y crea un perfil local si no existe.
- Persiste progreso, hábitos, medidas, compras, cola de subidas y un identificador aleatorio en ese único objeto.
- Guarda fotografías en IndexedDB `elesfit-fotos`, object store `f`.
- Mantiene selección de grupo en el objeto local.
- Ofrece respaldos mediante URL fragment con el estado serializado.
- Muestra la bienvenida local y permite entrar sin autenticar identidad ni verificar inscripción.
- Programa `flushUploads` al iniciar; el destino heredado de Apps Script y su clave compartida están definidos en el JavaScript público.
- El service worker usa caché de shell y sirve `index.html` como fallback offline. Por eso, ocultar la pantalla de bienvenida o agregar un formulario de login sin reorganizar el arranque no es un control de acceso.

## Objetivo de integración

La aplicación solo puede inicializar datos de un participante después de:
1. Firebase Auth confirma una sesión.
2. El Worker autoriza la edición fija configurada en servidor.
3. El Worker confirma cuenta activa, inscripción aprobada y edición activa o histórica.
4. La aplicación obtiene el UID del usuario autenticado desde Firebase Auth; nunca del formulario, URL, localStorage o respaldo.
5. El espacio local queda particionado por UID y edición.

El Worker y las reglas de Firestore son los controles de seguridad. El estado de interfaz no es una frontera de confianza.

## Secuencia de implementación

### Fase A — separar el arranque de la aplicación heredada
- Mover el script inline a módulos versionados, sin cambiar inicialmente el comportamiento visual.
- Separar autenticación, autorización, repositorio de progreso, fotos y UI.
- No evaluar ni ejecutar el módulo legado antes de completar la autorización.
- El punto de entrada debe fallar cerrado ante error de Firebase, Worker, token vencido o estado desconocido.
- El cliente recién creado en `mapa/auth-client.js` cubre las llamadas de registro/login/recuperación/autorización; todavía no está conectado al HTML.

### Fase B — sesión y autorización
- Cargar Firebase Auth desde SDK oficial con versión fija y persistencia explícita.
- El login de usuario llama al Worker; el custom token se intercambia inmediatamente con Firebase Auth y no se almacena por separado.
- Después del login, obtener un ID token vigente y llamar a `/edition/authorize`.
- Escuchar cambios de sesión y refrescar autorización cuando Firebase renueve el token, cuando se reanude la app y antes de cada operación sensible.
- Si la edición está finalizada, habilitar solo lectura; si está próxima, pendiente, rechazada o suspendida, no montar el mapa.
- Cerrar sesión y limpiar el estado en memoria ante revocación, 401/403 o inconsistencia de identidad.

### Fase C — aislamiento local
- Usar claves con namespace derivado exclusivamente del UID autenticado y del ID de edición autorizado.
- Reemplazar la clave global `elesfit-mapa-v1` por un repositorio versionado y particionado.
- Particionar también IndexedDB: base de datos/object store y claves por UID + edición; no compartir blobs entre cuentas.
- Nunca importar el respaldo de URL directamente al espacio autenticado.
- No mantener un perfil activo si no hay sesión/autorización. La pantalla offline debe ser bloqueada si no se puede revalidar una autorización vigente.

### Fase D — migración no destructiva
- Antes de cualquier migración, exportar una copia local íntegra de localStorage y todas las claves de IndexedDB, incluyendo blobs de fotos.
- Mostrar un resumen de qué datos se encontraron y permitir elegir qué respaldo pertenece a la identidad ya autenticada; no inferir identidad desde nombre, grupo, ID aleatorio o correo.
- Importar a un espacio temporal; validar esquema, tamaño, tipos, fechas y referencias de foto.
- Asociar datos solo después de confirmar la identidad y la edición; mantener una marca de migración idempotente.
- No borrar ni sobrescribir los datos originales hasta verificar que la copia sincronizada puede leerse de vuelta.
- Los enlaces de backup antiguos contienen datos serializados en el fragmento y deben tratarse como entrada no confiable.

### Fase E — progreso remoto
- Sincronizar progreso en documentos bajo `editions/{editionId}/participants/{uid}/progress/{progressId}`.
- Validar esquema, tamaño y campos permitidos antes de escribir.
- Aplicar reglas Firestore: participante solo puede leer/escribir su progreso mientras cuenta e inscripción estén autorizadas y edición activa; historial finalizado solo lectura.
- Resolver conflictos con versión/updatedAt y política explícita; no asumir que el último dispositivo gana sin detectar cambios concurrentes.
- Los datos de perfil, estado de cuenta, correo privado y aprobación no se escriben desde el cliente.

### Fase F — fotografías
- No reutilizar el endpoint Apps Script heredado: usa una clave compartida pública y no valida UID, edición ni inscripción.
- Diseñar un endpoint de subida autenticado que valide token, autorización de escritura, MIME real, dimensiones, tamaño máximo, cuota, nombre y frecuencia.
- Definir almacenamiento privado con reglas de lectura y borrado por UID/edición. No asumir que Firebase Storage o R2 están configurados ni activar servicios/costos automáticamente.
- Mantener la galería local en modo pendiente hasta confirmar carga remota y metadatos; nunca eliminar el blob local antes de confirmar integridad.
- Retirar el endpoint y la clave heredados del código cliente solo cuando el nuevo flujo esté probado y se haya definido la retención de las fotos existentes.

### Fase G — service worker y modo offline
- No cachear respuestas de autenticación, tokens, datos personales, progreso ni fotos privadas.
- El shell offline puede cargar una pantalla informativa, pero no el mapa ni datos del usuario si no existe una autorización offline firmada, limitada y vigente.
- No considerar un valor local como `authorized=true` una prueba de permiso.
- Definir expiración corta y revocación efectiva de la autorización offline; si no puede verificarse, bloquear acceso.
- Probar logout, cambio de cuenta, suspensión y expiración de sesión con el dispositivo offline y luego reconectado.

## Condiciones para considerar terminada la integración

- Usuario A no puede leer ni sobrescribir datos de B en localStorage, IndexedDB, Firestore ni fotos.
- Un participante pendiente/rechazado/suspendido no puede montar el mapa ni sincronizar.
- Una edición futura no abre antes de su hora de inicio; una edición finalizada es solo lectura.
- El logout bloquea inmediatamente la UI y no deja fotos/progreso accesibles a otra cuenta del mismo dispositivo.
- Un token vencido, un Worker inaccesible o una respuesta inválida bloquean el acceso.
- El modo offline no evade autorización ni expone datos tras cambiar de cuenta.
- La migración es idempotente, reversible y conserva una copia original verificada.
- El endpoint Apps Script no es usado por el cliente autenticado.
- Todo se prueba con usuarios ficticios y datos sintéticos antes de tocar producción.

## Implementado en la rama de trabajo

- Separación del script inline a `mapa/legacy-app.js`, ejecutado mediante import dinámico posterior a autorización.
- Pantalla de acceso `mapa/auth-entry.js` con login, solicitud de alta y recuperación mediante Firebase Auth + Worker.
- Gate visual que mantiene oculto el mapa hasta recibir autorización válida para `ELESFIT_90`.
- Namespace localStorage e IndexedDB por UID autenticado y edición.
- Retirado el envío automático de fotos al Apps Script público heredado.
- Desactivada la importación automática de respaldos antiguos para evitar asociar datos a una identidad por inferencia.
- Acceso de solo lectura desactiva persistencia local.

## Trabajo pendiente

Este plan no es una implementación. El HTML heredado aún permite acceso local sin autenticación, el mapa no está conectado al nuevo cliente, las fotos siguen en el flujo antiguo y las reglas de producción continúan cerradas. No publicar una integración parcial.
