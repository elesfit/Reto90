# Backend con Cloudflare Workers — ELESFIT 90

Estado: propuesta de arquitectura. No hay Workers creados ni desplegados. No se modificó Firebase, el mapa ni la rama de producción.

## Objetivo

Evaluar Cloudflare Workers como backend HTTPS para ELESFIT 90, aprovechando que el dominio elesfit.com.ar está administrado en Cloudflare y evitando habilitar Firebase Blaze de entrada.

## Arquitectura objetivo

- Frontend: GitHub Pages bajo elesfit.com.ar.
- Backend HTTPS: Cloudflare Worker bajo un subdominio propio (por ejemplo, api.elesfit.com.ar).
- Identidad y contraseñas: Firebase Authentication Email/Password.
- Datos de negocio y progreso: Cloud Firestore.
- Almacenamiento de fotos: integración posterior, con autorización del Worker y sin usar el endpoint público antiguo como autoridad.

## Flujo de inicio de sesión por username

Firebase Authentication no admite username/password genérico de forma nativa. El Worker debe:

1. Recibir username y password por HTTPS.
2. Normalizar username y resolver el email privado desde un índice que solo el backend pueda consultar.
3. Llamar a Firebase Identity Toolkit REST `accounts:signInWithPassword` con email y password.
4. Validar la respuesta y el estado de cuenta mediante datos privados confiables.
5. Devolver al cliente únicamente los tokens de sesión necesarios y datos mínimos de estado; nunca devolver el email privado.
6. Aplicar límites por IP y username, respuestas genéricas y CORS limitado al dominio oficial.

La sesión de Firebase resultante permite que Firestore Security Rules aplique las comprobaciones de UID, cuenta e inscripción. La implementación debe probar revocación y expiración de sesiones, no solo el login inicial.

## Alta, índice privado y operaciones administrativas

El punto más delicado no es el login: es crear y mantener de forma atómica el índice username → email/UID y los documentos privados de Firestore sin exponer credenciales privilegiadas.

Antes de implementar se debe elegir y probar un mecanismo de backend confiable para Firestore:
- Acceso REST a Firestore autenticado con credenciales de servicio guardadas exclusivamente como secretos del Worker, con rotación y privilegios mínimos; o
- Un servicio backend gestionado alternativo que no requiera guardar una clave privada de cuenta de servicio de larga duración.

Nunca guardar credenciales de servicio, claves privadas, contraseñas ni tokens en GitHub, HTML, JavaScript público o Firestore. Nunca dar permisos administrativos al cliente.

Las operaciones de alta, recuperación, aprobación de pago, suspensión y actualización de username/email deben pasar por el backend. No se habilitan hasta tener validación de autorización y pruebas.

## Reglas de Firestore

Las reglas actuales del proyecto Firebase permanecen en modo denegar por defecto. No desplegar el borrador de `firestore.rules` hasta:
- definir el esquema definitivo de identidad e índice privado;
- validar que las reglas consulten correctamente el estado de cuenta e inscripción;
- probar acceso permitido y denegado con Firebase Emulator Suite;
- revisar límites de lecturas, costos y comportamiento ante sesiones revocadas.

Cloudflare Worker no reemplaza Firestore Security Rules. Los datos privados no deben exponerse a través de endpoints alternativos sin autenticar y autorizar cada solicitud.

## Dominio y despliegue

El Worker podrá asociarse a un subdominio como `api.elesfit.com.ar` desde Cloudflare. Esto requiere acceso del propietario a la cuenta de Cloudflare y una acción explícita de configuración DNS/ruta. No se ha creado ningún registro DNS ni Worker.

## Costos y límites

No asumir que el servicio será gratuito ni habilitar planes pagos automáticamente. Antes de desplegar:
- revisar los límites y precios vigentes de Cloudflare Workers y cualquier producto adicional utilizado;
- revisar los límites gratuitos de Firebase Authentication y Firestore;
- estimar uso esperado y establecer alertas/límites donde estén disponibles;
- obtener aprobación explícita antes de activar facturación o contratar un plan.

## Plan de implementación

1. Confirmar acceso al panel Cloudflare y posibilidad de crear un Worker.
2. Diseñar y probar la capa privada de identidad e índice username.
3. Implementar login por username y recuperación por email con respuestas genéricas.
4. Implementar alta y operaciones administrativas seguras.
5. Completar y probar Firestore Security Rules en emulador.
6. Integrar el frontend en una rama de desarrollo.
7. Probar aislamiento entre participantes, inscripciones y ediciones.
8. Desplegar en subdominio de prueba antes de cualquier cambio de producción.

## Restricciones vigentes

- No modificar `main` ni el mapa de producción.
- No publicar reglas de Firestore.
- No habilitar Firebase Blaze ni facturación de Cloudflare sin autorización explícita.
- No tocar ni retirar todavía el Apps Script público de fotos.
- No permitir acceso offline antes de obtener autorización válida del servidor.
