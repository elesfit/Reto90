# W2 — MONOLITO: contrato privado de lectura de concesiones (4/12/2026)

Base `7197aa5` (integra #26/#31/#32/#30). Complementa #33 (vista QA sin concesiones) y no duplica las reglas candidatas W3 de #34. No incluye emisión, escritura de concesiones, endpoint ni activación.

`readMonolitoCheckpointGrants` es un bloque interno, exclusivamente staging exacto, flag `EPS_MONOLITO_GRANTS_ENABLED=true` (apagado por defecto). Requiere contexto `eps:self` ya autenticado y snapshot canónico revalidado por el llamador. Solo cuatro controles de E01: días 1, 30, 60, 90. Fases, semana, Compañerismo y premios finales quedan fuera hasta resolver reglas, release y consentimientos.

Documentos privados Worker-only, schemaVersion 1 y revisión real de Firestore:

- `editions/ELESFIT_90/participants/{uid}/privateAwards/{assetId}`: uid, editionId, cohortId, assetId, state approved/revoked, snapshotRef (updateTime del snapshot), criteriaConfirmed, approvalRef, approvalRevision, ruleRef y ruleRevision.
- `.../privateAwards/{assetId}/approvals/{approvalRef}`: mismo alcance, estado, snapshotRef y regla/revisión, reviewerUid distinto del sujeto. Debe provenir de una operación de aprobación autorizada y auditada, no del cliente.
- `editions/ELESFIT_90/privateAwardRules/{ruleRef}`: editionId, cohortId, assetId, ruleRef, state approved y approvedBy. Debe provenir de decisión autorizada del titular y regla versionada.

La lectura exige coincidencia exacta de alcance y revisiones y relee las tres referencias. No confunde candidato, documento ausente, revocado o desactualizado con aprobación. El renderer recibe solo `monolitoProjection` de W3 (no estas referencias). W3 vuelve a verificar control y misión EPS antes de mostrar ganado. Validaciones con fixtures exclusivamente sintéticos.

Pendientes: escritor de concesiones con autorización independiente, auditoría e invalidación atómica; aprobación de reglas, revisión de evidencias, revalidación del snapshot al incorporar esta lectura a #33, transacciones/frescura de fuente y CI/emulador. No crear documentos manualmente ni activar flags. Para fases/semana esperar decisión #34; para reconocimiento final registrar release/consentimiento vigente. Nada de staging remoto ni producción.
