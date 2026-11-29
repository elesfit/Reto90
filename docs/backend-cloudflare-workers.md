# Backend con Cloudflare Workers — ELESFIT 90

Estado: Worker scaffold creado y publicado en Cloudflare; dominio `api.elesfit.com.ar` asociado y endpoint `/health` verificado. El scaffold solo responde salud/CORS: no autentica, no accede a Firestore y no autoriza el mapa. La arquitectura de autenticación está documentada en `docs/decision-auth-worker.md`. No hay backend funcional todavía.

## Estado real de infraestructura

- Frontend: GitHub Pages bajo `elesfit.com.ar`.
- Backend: Cloudflare Worker `elesfit-90-api`, asociado a `api.elesfit.com.ar`.
- Identidad y contraseñas: Firebase Authentication Email/Password habilitado.
- Base de datos: Cloud Firestore Standard, base `(default)`, región `southamerica-west1`.
- Proyecto Firebase: `elesfit-90`.
- Firestore Security Rules siguen denegando todo acceso cliente; no desplegar cambios todavía.
- No se ha configurado ningún secreto de servicio en Cloudflare.
- No se ha conectado GitHub al Worker para despliegue automático.

## Arquitectura objetivo

- Frontend: GitHub Pages bajo `elesfit.com.ar`.
- Backend HTTPS: Cloudflare Worker bajo `api.elesfit.com.ar`.
- Identidad y contraseñas: Firebase Authentication Email/Password.
- Datos de negocio y progreso: Cloud Firestore como única base de datos.
- Almacenamiento de fotos: integración posterior, con autorización del Worker y sin usar el endpoint público antiguo como autoridad.
- No incorporar Cloudflare D1 ni Firebase Cloud Functions.

## Flujo username/password

El Worker resuelve username mediante índice privado, obtiene email privado, valida credenciales con Identity Toolkit REST, comprueba UID/estado y emite un Firebase custom token. El navegador usa Firebase JS SDK `signInWithCustomToken()`; las operaciones ordinarias de progreso se hacen con Firebase SDK y quedan sujetas a Firestore Security Rules. El email privado nunca se devuelve al cliente.

La cuenta de servicio del Worker se utilizará únicamente en operaciones backend cerradas, como índice privado, alta y administración. Las llamadas Firestore REST con credenciales de servicio omiten Security Rules y dependen de IAM; por eso la clave debe permanecer como secreto del Worker, con privilegios mínimos, y las rutas deben estar estrictamente controladas. Ver decisión completa en `docs/decision-auth-worker.md`.

## Reglas de Firestore

Las reglas actuales permanecen en modo denegar por defecto. No desplegar el borrador de `firestore.rules` hasta:
- completar esquema definitivo;
- revisar reglas de acceso, suspensión, inscripción y edición;
- probar acceso permitido y denegado con Firebase Emulator Suite;
- revisar lecturas, límites y comportamiento ante sesiones revocadas.

## Costos y límites

No asumir que el servicio será gratuito ni habilitar planes pagos automáticamente. Revisar límites y precios vigentes de Cloudflare Workers, Firebase Authentication y Firestore antes de producción. Obtener aprobación explícita antes de activar facturación o contratar un plan.

## Próximos pasos

1. Implementar utilidades seguras de Firestore REST y firma de custom token en el Worker, sin secretos en GitHub.
2. Implementar registro, login por username y recuperación.
3. Implementar alta/administración y autorización de inscripción.
4. Completar y probar Firestore Security Rules en emulador.
5. Integrar frontend en la rama de desarrollo.
6. Probar aislamiento entre participantes, inscripciones y ediciones.
7. Desplegar en entorno de prueba antes de cualquier cambio de producción.

## Restricciones vigentes

- No modificar `main` ni el mapa de producción.
- No publicar reglas de Firestore.
- No habilitar Firebase Blaze ni facturación de Cloudflare sin autorización explícita.
- No tocar ni retirar todavía el Apps Script público de fotos.
- No permitir acceso offline antes de obtener autorización válida del servidor.
