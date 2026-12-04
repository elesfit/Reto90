# Auditoría de continuidad — 1 de diciembre de 2026

Base auditada: `a55f6aff8cd5600cabd183400de25093de0759e2`, rama `auth-access-control`, PR #8 en borrador. `main` está incorporada (623 commits delante, 0 detrás antes de esta corrección). Se revisaron las 14 ramas y los PR #1–12: #7 y #8 están abiertos como borradores; los demás están fusionados. No se desplegó ni fusionó nada.

## Arquitectura y estado

- Firebase Auth es la autoridad de identidad, Firestore la fuente única de datos. El Worker HTTP verifica el token Firebase y la autorización de la edición antes de servir ranking o administración. El frontend y Android utilizan la misma identidad. Los nombres de documentos y reglas ya están especificados en los archivos de esta rama.
- El PR #7 incluye un Worker alternativo `elesfit90-ranking`, una migración D1 y un `database_id` de ejemplo, con identidad/token independientes. No activar ni fusionar por separado. El PR #8 contiene la integración unificada y no requiere D1.
- El titular confirmó el estado del proyecto productivo `elesfit-90`: Auth por correo/contraseña, dominio autorizado, Firestore y colección `editions` existentes, reglas cerradas y sin usuarios registrados. Estos datos no equivalen a una validación de staging. No se cambiaron reglas, colecciones ni configuración de Firebase.
- La configuración del Worker staging requiere seis bindings: `REGISTER_LIMITER`, `LOGIN_LIMITER`, `RECOVERY_LIMITER`, `EDITION_LIMITER`, `RANKING_LIMITER`, `ADMIN_LIMITER`; consultar `runbook-staging-seguro.md`. El estado real de Cloudflare, IAM y secretos no pudo comprobarse desde el repositorio.

## Corrección de consentimiento

La retirada del consentimiento, el borrado del nombre visible y el borrado del snapshot se realizan en un único commit Firestore con precondición de versión del perfil. Al cambiar el nombre público o volver a aceptar tras una retirada, se invalida el snapshot anterior en ese mismo commit. La escritura de progreso también condiciona el commit al perfil leído, evitando que una sincronización en curso vuelva a publicar el snapshot después de revocar el consentimiento. Un conflicto se devuelve como HTTP 409, sin anunciar éxito. No se agregaron colecciones ni campos al esquema.

Los tests unitarios comprueban el contrato de los batches y el tratamiento de conflictos; la validación de concurrencia con el servicio real de staging sigue pendiente.

## Evidencias y pendientes

- CI de la base auditada: backend/Firestore Emulator (#46580106474) y Android debug (#46580106366), ambos correctos.
- Validación local tras el cambio: 136 tests backend y 71 tests web/contratos Android correctos (207 en total), `git diff --check` limpio. No equivale a ejecutar el emulador de reglas ni compilar un APK nuevo.
- Pendientes: CI del nuevo commit, infraestructura staging aislada, E2E real de autenticación/aprobación/ranking/admin, prueba física Android, validación antifraude y fotos privadas, revisión final de publicación.

## Medida de avance

Contabilizar hitos comprobables completos (no líneas de código ni número de commits). A fecha de auditoría, seis de doce: auditoría Git, decisión de arquitectura, pruebas backend locales, pruebas web locales, contratos nativos locales y corrección/pruebas de consentimiento. Los otros seis son CI del cambio, staging aislado, E2E real, Android físico, antifraude/fotos privadas y autorización de publicación. Esto da 50% de los hitos de esta lista; no es una estimación del esfuerzo restante.

## Continuidad posterior

- CI del commit `855bec2c01ea069798a58de5ba7ac8a81f6d2e2f`: backend y emulador Firestore correctos (#46587432586), APK Android debug correcto (#46587432646). Siete de doce hitos comprobados (58%); todavía falta CI para las nuevas correcciones descritas debajo.
- Ranking: bloqueo explícito de elegibilidad oficial y premios en API y frontend, manteniendo el cálculo provisional. Las capturas locales no se anuncian como evidencia ya verificada. Esto es un control preventivo, no una solución antifraude completa.
- Login/alta: índice de nombre, cuenta privada, perfil e inscripción pendiente se crean en un único commit Firestore con cuatro precondiciones de inexistencia. Fallos confirmados permiten compensar Auth; resultados ambiguos quedan sujetos a reconciliación, sin borrar documentos ajenos ni conceder acceso. Se cubre además el fallo de envío de verificación por excepción.
- Validación local posterior: 137 pruebas backend y 72 web/contratos Android, 209/209. Staging, Android físico, antifraude completo y fotos privadas siguen pendientes. No hay deploy ni cambios de Firebase efectivos.
