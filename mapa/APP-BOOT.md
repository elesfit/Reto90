# Arranque protegido del mapa

Módulo: `app-boot.js`

Este coordinador es un punto de entrada separado para integrar la aplicación heredada después de la autenticación. No importa ni ejecuta el mapa por sí mismo.

## Orden obligatorio

1. Firebase Auth informa el usuario y las renovaciones del ID token mediante `onIdTokenChanged`.
2. El coordinador muestra estado de comprobación y no monta el mapa.
3. El cliente consulta la autorización de la edición al Worker usando la sesión Firebase vigente.
4. Se exige una respuesta válida: `authorized: true`, edición identificada y acceso `read-write` o `read-only`.
5. Solo entonces se invoca `mountApp({uid, authorization})`.
6. Si cambia la cuenta, se desmonta primero la instancia anterior; la nueva sesión debe volver a autorizarse.
7. Si falla la red, la autorización o el estado de sesión, el mapa permanece desmontado.
8. `stop()` cancela la suscripción, invalida respuestas pendientes y desmonta la instancia.

## Integración pendiente

El módulo es un coordinador, no una pantalla de login ni un control de servidor. Todavía no está conectado a `index.html`; el script inline legado sigue siendo ejecutado por la página actual. Por eso no debe publicarse como si ya protegiera el mapa.

La integración real requiere extraer el script legado a un módulo que solo pueda cargarse desde `mountApp`, incorporar Firebase SDK con versión fija, construir la UI de login/registro/recuperación y sustituir todos los accesos a la clave global de localStorage y a IndexedDB heredada por los repositorios aislados. No basta con ocultar el HTML o agregar una pantalla superpuesta.

Las reglas Firestore y el Worker continúan siendo las autoridades de acceso. La UI no reemplaza validación en backend.
