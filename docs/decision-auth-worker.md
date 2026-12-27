# Decisión técnica: autenticación y acceso desde Cloudflare Workers

Estado: arquitectura elegida para implementación y pruebas. No desplegada. No contiene secretos.

## Decisión

Mantener Firebase Authentication como autoridad de credenciales, Firestore como única base de datos y Cloudflare Worker como backend HTTPS. No incorporar D1, Cloud Functions ni otro almacén de datos.

El Worker utilizará Firebase Identity Toolkit REST para registro e inicio de sesión y una cuenta de servicio de Google para operaciones privadas de Firestore y firma de Firebase custom tokens. La clave privada se guardará exclusivamente como secreto del Worker; nunca en GitHub, frontend, mensajes, HTML ni Firestore.

## Flujo de login por username

1. El navegador envía username y password por HTTPS al Worker.
2. El Worker normaliza username y lee `usernames/{usernameLower}` y `privateAccounts/{uid}` usando Firestore REST autenticado como backend.
3. El Worker obtiene el email privado desde `privateAccounts/{uid}`; no lo devuelve al navegador.
4. El Worker llama a Identity Toolkit `accounts:signInWithPassword` con email y password.
5. Compara el UID devuelto por Firebase Auth con el UID del índice y verifica `accountStatus`, `emailVerified` y demás condiciones de cuenta.
6. Si procede, el Worker firma un Firebase custom token para ese UID y lo devuelve al navegador.
7. El frontend usa Firebase JS SDK `signInWithCustomToken()`. A partir de ahí, las lecturas/escrituras del participante se realizan con el SDK y Firebase ID token, para que Firestore Security Rules se apliquen.
8. El frontend solo habilita el mapa cuando `getMyAccess` confirma cuenta activa, inscripción aprobada y edición correspondiente. La autorización se vuelve a comprobar en cada acceso a datos; el estado visual no es una barrera de seguridad.

## Separación de datos privados

- `participants/{uid}` contiene solo perfil mínimo visible para el propio participante y estado de cuenta necesario para reglas.
- `privateAccounts/{uid}` contiene email privado y metadatos de cuenta que nunca se exponen mediante Firestore SDK al navegador.
- `usernames/{usernameLower}` es índice privado username→UID, solo backend.
- Contraseñas nunca se guardan en Firestore.

## Acceso privilegiado a Firestore

Las llamadas REST de Firestore con credenciales OAuth de una cuenta de servicio actúan como backend y omiten Firestore Security Rules; la autorización se decide mediante IAM. Por eso:

- La cuenta de servicio se crea para este Worker y se le asigna el menor rol IAM disponible compatible con las operaciones necesarias.
- El Worker limita las rutas y campos que puede leer/escribir; nunca convierte una ruta arbitraria del cliente en una llamada privilegiada.
- Las operaciones privilegiadas se limitan a resolver username, crear/actualizar registros privados y operaciones administrativas.
- El progreso ordinario del participante se lee/escribe desde el cliente autenticado con Firebase SDK, bajo Security Rules.
- Nunca se devuelve un access token OAuth de Google ni se acepta del cliente una identidad/UID como autoridad.
- Se deben probar permisos IAM y el comportamiento de reglas en Firebase Emulator Suite antes de desplegar.

La clave privada de cuenta de servicio es un secreto de alto impacto. Debe guardarse en Cloudflare Worker Secrets, limitarse a un proyecto y rotarse si se expone. No pegarla en el chat ni subir el JSON a GitHub.

## JWT y runtime

Cloudflare Workers soporta Web Crypto y RSASSA-PKCS1-v1_5, por lo que puede firmar JWT RS256 sin depender de Node crypto. La implementación debe probar importación segura de la clave PEM, claims obligatorios de Firebase custom token, expiración breve y manejo de errores. No se implementa criptografía propia fuera de Web Crypto.

## Modelo de autorización

- Cuenta: `active` o `suspended`.
- Inscripción: `pending`, `approved` o `rejected`, separada por edición.
- Edición: `upcoming`, `active` o `finished`.
- El acceso al progreso requiere UID autenticado, cuenta activa e inscripción aprobada para esa edición.
- La edición finalizada permite lectura histórica y bloquea escrituras ordinarias.
- Admin se determina exclusivamente por custom claim confiable; nunca por campos enviados por el cliente.
- El índice `usernames` y los datos privados de cuenta no se leen directamente desde el navegador.

## Riesgos y mitigaciones obligatorias

1. **Cuenta de servicio:** privilegio elevado y bypass de Rules. Mitigar con IAM mínimo, código de rutas cerradas, secreto fuera de GitHub, revisión y pruebas.
2. **Sesiones existentes al suspender:** suspender la cuenta debe bloquear nuevas sesiones en Worker y lecturas/escrituras protegidas mediante Rules. Para cortar sesiones ya emitidas, revocar refresh tokens y comprobar el estado en operaciones sensibles. Las Rules no deben confiar únicamente en claims antiguos.
3. **Email Enumeration:** respuestas genéricas para login y recuperación; límites por IP/username. No devolver email ni distinguir usuario inexistente de contraseña incorrecta.
4. **Alta parcial:** Auth y Firestore no comparten transacción. Implementar compensación/reconciliación para cuentas creadas parcialmente y bloquear acceso hasta completar perfil/índice.
5. **Rate limiting:** definir mecanismo compatible con el plan Cloudflare disponible antes de producción; no asumir disponibilidad de Durable Objects ni contratar servicios sin autorización.
6. **CORS/App Check:** defensa adicional, no sustituyen autenticación, autorización ni protección contra abuso.
7. **Offline:** no descargar ni habilitar el mapa sin autorización vigente. El caché del Service Worker debe excluir datos privados y recursos protegidos.

## Pruebas previas a producción

- username único sin distinguir mayúsculas/minúsculas y concurrencia de registros;
- credenciales incorrectas y username inexistente con respuesta indistinguible;
- email no verificado y cuenta suspendida;
- UID de Auth distinto al del índice;
- cuenta activa sin inscripción, inscripción pendiente/rechazada y aprobación en otra edición;
- lectura/escritura de progreso propio y denegación de progreso ajeno;
- edición activa frente a finalizada;
- admin válido e intento de escalar rol desde cliente;
- revocación de sesión, refresh token y límites de frecuencia;
- fallos parciales durante registro y recuperación;
- ausencia de emails, contraseñas, tokens y secretos en logs.

## Límites de esta decisión

Esta decisión no autoriza despliegue ni publicación de reglas. Firestore permanece con reglas actuales de denegación por defecto. No se modifica producción, el Worker publicado, el Apps Script de fotos, DNS ni facturación hasta completar implementación y pruebas y recibir autorización para los pasos que lo requieran.
