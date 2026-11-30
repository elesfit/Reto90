# Browser auth client — contrato de integración

Archivo: `mapa/auth-client.js`

## Responsabilidad

Este módulo es un adaptador pequeño entre la interfaz del mapa, el Worker y Firebase Auth. No renderiza UI, no lee datos locales y no decide quién está autorizado.

La interfaz debe crear una instancia con:
- `firebaseAuth`: instancia de Firebase Auth inicializada para el proyecto `elesfit-90`.
- `signInWithCustomToken`: función oficial del SDK Firebase Auth.
- `signOut`: función oficial del SDK para cerrar sesión, pasada al método correspondiente.
- Opcionalmente `fetchImpl` para pruebas.

El origen API está fijado a `https://api.elesfit.com.ar`. Se rechazan orígenes alternativos, HTTP, rutas, query strings y fragmentos.

## Métodos

- `register({ username, email, password })`: crea la solicitud de inscripción. No inicia sesión ni concede acceso.
- `login({ username, password })`: solicita el custom token al Worker y lo intercambia inmediatamente por una sesión Firebase Auth. El custom token no se devuelve ni se persiste en este módulo.
- `recover(username)`: solicita recuperación sin revelar si la cuenta existe.
- `authorizeEdition({ write })`: obtiene un ID token desde Firebase Auth y solicita autorización de edición. Para `write: true`, un acceso de solo lectura devuelve `ok: false`.
- `signOut(signOutFunction)`: delega el cierre de sesión al SDK oficial.

## Contrato de seguridad

- Las solicitudes usan HTTPS, CORS, `credentials: omit`, `cache: no-store` y `redirect: error`.
- El ID token solo se envía en el header Bearer de autorización de edición.
- Nunca se envía UID, rol, estado de cuenta, aprobación o edición desde el cliente.
- El Worker conserva la autoridad de la edición configurada en servidor.
- Los errores del proveedor se reemplazan por mensajes genéricos.
- La sesión queda bajo Firebase Auth; este módulo no escribe tokens en localStorage/sessionStorage.

## Estado de integración

La interfaz `mapa/auth-entry.js` ya consume este cliente desde la rama `auth-access-control`. El formulario permite login, registro pendiente y recuperación. El mapa solo se importa dinámicamente después de que `authorizeEdition` confirme la edición. La integración aún no está desplegada ni probada contra el Worker real.

El módulo está aislado y cubierto por pruebas Node. Todavía no está importado por `mapa/index.html`, no inicializa Firebase SDK y no protege el arranque del mapa. No debe interpretarse como una pantalla de login lista ni como una barrera de acceso hasta completar el plan `docs/plan-integracion-segura-mapa.md`.
