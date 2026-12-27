# Integración unificada de autenticación y ranking — ELESFIT 90

Estado: decisión de integración para desarrollo. No desplegada y no modifica producción.

## Decisión

Usar una sola identidad por participante y un solo backend HTTP:

- Firebase Authentication es la autoridad de identidad y credenciales.
- Cloud Firestore es la base de datos de participantes, inscripciones, progreso y ranking.
- El Worker existente `elesfit-90-api`, publicado bajo `api.elesfit.com.ar`, concentra las rutas de autenticación, autorización, ranking y administración.
- El cliente del mapa usa Firebase Auth SDK y envía Firebase ID tokens al Worker cuando necesita una operación protegida.
- El plugin Android de pasos en segundo plano permanece en el proyecto Capacitor y sincroniza sus resultados a través de la misma sesión autenticada.

No se debe activar un segundo sistema de participantes con tokens propios ni usar D1 como una segunda fuente de verdad. La propuesta D1 del PR #7 queda como prototipo de ranking y su lógica de puntuación/UI/nativo puede reutilizarse, pero su alta mediante código de invitación y su token independiente no se deben publicar.

## Por qué

El login ya crea una identidad Firebase UID, un índice privado de username, un perfil de participante y una inscripción por edición. Si el ranking vuelve a registrar al usuario en D1 con un ID y token separados, aparecen dos identidades que pueden divergir: un participante podría cambiar de cuenta, quedar suspendido o perder la aprobación del reto y seguir enviando datos al ranking con el token antiguo.

El UID autenticado debe ser la clave estable del participante. El servidor nunca debe confiar en `participantId`, `groupId`, nombre, consentimiento, score de medidas o estado de aprobación enviados como autoridad por el navegador.

## Contrato de las rutas de ranking

Las rutas nuevas se implementarán dentro del Worker existente y deberán:

1. Validar el Firebase ID token enviado como Bearer.
2. Obtener el UID canónico del proveedor; nunca tomarlo del body.
3. Verificar en servidor que la cuenta esté activa y la inscripción de `ELESFIT_90` esté aprobada.
4. Exigir consentimiento explícito de ranking guardado en Firestore antes de publicar nombre/puntaje.
5. Derivar grupo/edición desde documentos autorizados del servidor; no aceptar que el participante elija otro grupo enviando un valor manipulado.
6. Validar y limitar los campos de progreso, cantidades, fechas y tamaño del body.
7. Preservar el puntaje de revisión de medidas/fotos, que solo puede modificar el entrenador mediante una operación administrativa autenticada.
8. Permitir retirar el consentimiento y excluir/ocultar el perfil del ranking sin borrar la cuenta Firebase ni el progreso privado.
9. Responder con datos mínimos para el ranking público: nombre visible consentido, posición, score, elegibilidad y fecha de actualización. Nunca publicar fotos, medidas, email, username privado ni UID.
10. Usar respuestas sin caché para información personalizada y CORS limitado al origen oficial.

Rutas propuestas:
- `POST /v1/ranking/consent`: guardar o retirar consentimiento.
- `POST /v1/ranking/progress`: actualizar snapshot derivado del progreso autenticado.
- `GET /v1/ranking/leaderboard?group=...`: leer clasificación de un grupo permitido; el servidor debe validar que el grupo corresponda a la edición.
- `GET /v1/admin/participants?group=...`: consulta administrativa con claim admin y UID allowlisted.
- `POST /v1/admin/ranking-review`: guardar el componente manual de fotos/medidas con auditoría.

La ruta pública de leaderboard no debe aceptar ni devolver datos de grupos arbitrarios sin validar que pertenezcan a la edición configurada.

## Modelo Firestore propuesto

Mantener las colecciones privadas ya definidas por la rama de autenticación:
- `participants/{uid}`: perfil mínimo y estado de cuenta.
- `privateAccounts/{uid}`: email y metadatos privados; solo backend.
- `usernames/{usernameLower}`: índice privado; solo backend.
- `enrollments/{editionId}_{uid}`: estado de inscripción.

Agregar campos/documentos específicos de ranking, sujetos a revisión del esquema antes de migrar:
- `participants/{uid}`: consentimiento de ranking y nombre público elegido, separados del username privado.
- `editions/{editionId}/rankingProgress/{uid}`: métricas agregadas, puntuaciones y elegibilidad.
- `editions/{editionId}/rankingReviews/{uid}`: puntuación manual del entrenador y metadatos de auditoría, sin fotos ni medidas originales.
- `editions/{editionId}/leaderboardSnapshots/{date_group}` o cálculo de lectura desde métricas: elegir una sola estrategia después de medir volumen. No duplicar snapshots diarios si no se necesitan para historial.

No escribir campos protegidos desde Firebase SDK del participante. El progreso que llega del cliente se valida y transforma en el Worker; los campos administrativos se actualizan únicamente en rutas admin.

## Puntuación y elegibilidad

Conservar la fórmula del prototipo:
- 40% revisión privada de fotos/medidas por el entrenador.
- 30% fuerza.
- 30% cumplimiento.
- Elegibilidad oficial: mínimo 80% de entrenamientos y los cuatro controles.
- 4.º puesto: FINALISTA.
- 5.º puesto: DESTACADO.

Antes de reutilizar el cálculo, corregir y probar el denominador de cumplimiento de pasos para que coincida con las metas reales por fase y días transcurridos. Los datos declarados por el cliente no son evidencia antifraude; la puntuación manual sigue siendo una revisión humana y el ranking debe etiquetar estados provisionales cuando corresponda.

## Integración del mapa

El módulo `mapa/ranking-background.js` debe dejar de:
- solicitar un código de invitación para crear otra cuenta de ranking;
- guardar `S.rankToken` y `S.rankId`;
- enviar identidad, grupo o nombre como autoridad;
- permitir ranking/sincronización cuando no hay sesión y autorización vigentes.

Debe pasar a:
- obtener el Firebase ID token desde la sesión activa;
- llamar a las rutas del Worker existente;
- usar UID únicamente como clave interna derivada de Firebase Auth;
- consultar consentimiento/estado desde backend;
- sincronizar únicamente después de `authorizeEdition`;
- borrar estado sensible en memoria al cerrar sesión, cambiar cuenta o recibir 401/403.

El ranking no debe inicializarse ni montarse antes de completar la autorización de edición descrita en `docs/plan-integracion-segura-mapa.md`.

## Infraestructura y publicación

El Worker y el dominio ya aparecen documentados como existentes. Antes de activar rutas se debe verificar desde Cloudflare el nombre, URL, configuración actual y despliegue real; el endpoint `/health` solo confirma conectividad, no autenticación.

No crear una segunda aplicación Worker ni cambiar DNS. No desplegar D1 para el ranking. No crear claves privadas, habilitar facturación, cambiar reglas Firestore ni publicar el mapa durante esta fase.

La autenticación existente necesita:
- bindings de rate limiting `REGISTER_LIMITER`, `LOGIN_LIMITER` y `RECOVERY_LIMITER`;
- secreto `FIREBASE_SERVICE_ACCOUNT_JSON` con IAM mínimo;
- variable `FIREBASE_WEB_API_KEY`;
- pruebas de reglas Firestore y flujos end-to-end en entorno aislado.

Los valores secretos se cargan directamente en Cloudflare, nunca en GitHub ni en el chat. No se debe solicitar ni compartir la clave privada de servicio en mensajes.

## Secuencia de implementación

1. Mantener esta rama como fuente de autenticación; no integrar todavía el PR de ranking basado en D1.
2. Extraer el cálculo de puntuación del prototipo a una función pura y cubrirlo con pruebas.
3. Diseñar el esquema Firestore y sus reglas para ranking/consentimiento.
4. Implementar rutas Worker con verificación de ID token, autorización de edición, consentimiento y política admin.
5. Añadir pruebas negativas: token ausente/vencido, UID manipulado, cuenta suspendida, inscripción pendiente, grupo ajeno, consentimiento retirado y escalada de score manual.
6. Integrar el cliente de ranking con Firebase Auth y el Worker.
7. Integrar y probar la sincronización del contador Android bajo la sesión del usuario.
8. Probar con cuentas ficticias y Firebase Emulator Suite.
9. Revisar configuración real de Cloudflare y secretos sin exponerlos.
10. Solicitar autorización explícita antes de desplegar rutas, publicar reglas o actualizar producción.

## Estado de artefactos

- Rama de autenticación: `auth-access-control`.
- Worker de autenticación: implementado en esta rama, pero las rutas no están desplegadas.
- Worker publicado: scaffold de conectividad documentado como `elesfit-90-api`; verificar estado actual en Cloudflare.
- PR #7 `feature/ranking-background-steps`: borrador con D1 y plugin Android. No integrar hasta adaptar autenticación/ranking.
- APK debug: GitHub Actions run `46383443713` completado correctamente; artefacto disponible hasta el 14 de diciembre de 2026. Es una build de depuración, no una app de producción verificada en dispositivos.
- Mapa: todavía no está protegido por el login ni sincroniza progreso a Firestore.
