# Arranque protegido del mapa

Módulo: `app-boot.js`

Este coordinador es un punto de entrada separado para integrar la aplicación heredada después de la autenticación. No importa ni ejecuta el mapa por sí mismo.

## Orden obligatorio

1. Firebase Auth informa el usuario y las renovaciones del ID token mediante `onIdTokenChanged`.
2. El coordinador muestra estado de comprobación y no monta el mapa.
3. El cliente consulta la autorización de la edición al Worker usando la sesión Firebase vigente.
4. Se exige una respuesta válida: `authorized: true`, edición identificada y acceso `read-write` o `read-only`.
5. Solo entonces se invoca `mountApp({uid, authorization})`.
6. Si cambia la cuenta, se desmonta primero la instancia anterior; la nueva sesión debe volver a autorizarse. El desmontaje espera la detención del servicio nativo de pasos antes de recargar o cerrar sesión.
7. Si falla la red, la autorización o el estado de sesión, el mapa permanece desmontado.
8. `stop()` cancela la suscripción, invalida respuestas pendientes y desmonta la instancia.

## Estado de integración (rama `auth-access-control`)

- `index.html` ya no ejecuta el JavaScript del mapa de forma inline. Muestra una pantalla de acceso y carga `auth-entry.js` como módulo.
- `auth-entry.js` inicializa Firebase Auth con persistencia explícita, ofrece inicio de sesión, solicitud de alta y recuperación, y solicita autorización al Worker.
- `legacy-app.js` solo se importa dinámicamente después de una autorización válida. Sus datos locales y fotos se separan por UID + edición.
- Se retiró del cliente el envío automático de fotos al Apps Script heredado y la importación automática de respaldos antiguos. Los datos previos permanecen intactos; la migración todavía no está implementada.
- Las renovaciones de token del mismo UID revalidan sin volver a montar la aplicación; un cambio de cuenta fuerza una recarga para evitar reutilizar memoria de otra sesión. Antes del logout/cambio de UID, `legacyCleanup` espera `StepCounter.stop()` para que el servicio foreground no continúe vinculado a la sesión anterior.
- En acceso `read-only`, el guardado local queda desactivado.

Esta integración es un primer corte funcional en la rama de trabajo, todavía no es una versión lista para producción.

## Pendiente antes de producción

- La autorización se revalida al renovar el token, pero falta revalidar también al volver a primer plano y antes de operaciones sensibles.
- El progreso se envía al ranking Firestore cuando el participante otorga consentimiento, pero el mapa todavía conserva su repositorio local como fuente principal; la migración completa del progreso a Firestore está pendiente.
- La migración no destructiva de `elesfit-mapa-v1` y `elesfit-fotos` aún no está implementada. Los datos originales se conservan y no se importan automáticamente.
- El envío remoto de fotos quedó desactivado hasta contar con un endpoint privado autenticado.
- El ranking usa la API Firebase nueva y un snapshot de entrenamientos, días de pasos, controles y fuerza. Los valores derivados en el cliente aún no son antifraude y el ranking global de edición todavía no segmenta grupos.
- Falta probar login, recuperación, autorización y logout contra el Worker real y cuentas ficticias; no está desplegado ni publicado.

No fusionar ni desplegar esta integración parcial.

Las reglas Firestore y el Worker continúan siendo las autoridades de acceso. La UI no reemplaza validación en backend.
