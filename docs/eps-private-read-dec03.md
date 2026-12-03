# W2 — Lectura privada EPS, contrato de persistencia (3/12/2026)

Base `68c5932`; usa las proyecciones puras de W3. No despliega ni habilita la función.

- `GET /v1/reto90/eps/self`: staging exacto, flag `EPS_CANONICAL_READ_ENABLED=true` requerido (apagado por defecto), token Firebase y autorización de participante activo/aprobado, cohorte y reloj de servidor. No admite parámetros ni selección de identidad.
- Colección Worker-only `editions/ELESFIT_90/participants/{uid}/privateEps/`: `head-v1` con schemaVersion 1, uid, editionId, cohortId, state `ready`, snapshotRevision (updateTime exacto del snapshot), planRevision; `snapshot-v1` con schemaVersion 1, uid, editionId, cohortId y payload JSON con record W3. El servicio establece snapshotRef desde updateTime real. Las reglas existentes deniegan acceso directo incluso a admins.
- Cabeza y snapshot se releen y la autorización se comprueba nuevamente. Si falta plan/snapshot, revisión coincide mal, cambian documentos, cutoff no es vigente o el acceso se retira, no hay proyección. No sustituir con ranking antiguo, datos declarados ni puntos inventados.
- La ruta devuelve exclusivamente `participantProjection`, sin evidencia, identificadores internos ni resultados oficiales. No crea registros, no emite certificado y no devuelve ranking de terceros.

## Pendiente antes de activar

Implementar escritor canónico autorizado y auditado de planes/eventos/evidencia con control de concurrencia, invalidación de cabeza en cambios de fuente, revisiones y corte diario. Publicar cabeza lista únicamente después de validar el snapshot completo y su revisión actual. Añadir revisión administrativa, roster completo y ranking provisional desde W3; montar UI y validar staging con cuentas ficticias. La doble lectura no sustituye transacciones ni invalida por sí sola los datos de origen. Mantener flag apagado hasta comprobar el flujo completo.
