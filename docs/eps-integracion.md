# Contrato de integración EPS — staging

## Recuperación y responsables

Base visual fijada en `71da684` de `design/elesfit-visual-system-dec02`, contiene laboratorio de 12 vistas, recursos existentes, CSS opt-in, QA y entrega. Rama nueva `feature/eps-experience-staging`. El historial no debe fusionarse íntegro sobre las ramas funcional/comercial: seleccionar archivos EPS y visuales revisados. El ranking existente tiene resultado 0–100 y bloqueo official:false; no sustituir fórmula ni colección sin migración acordada. El sitio raíz se conserva. No modificar auth, payments, rutas, reglas Firestore, worker, service worker, ni despliegues ajenos.

Referencias auditadas al 2/12: funcional `39a491f` (feature/elesfit90-complete-experience), auth `5990e3d`, comercial `2fa7138`, producción `c0da839`. Prototipo nuevo independiente `mapa/design-lab/eps-preview.html`: usa logo y foto originales, tokens compartidos y valores ficticios; no conectado a la app, no publica premio alguno. Requiere QA de navegador antes de integrar.

| Work | Responsable |
|---|---|
| Funcional | Identidad y acceso por cohorte, eventos de entrenamientos, pasos, permisos, datos privados, sincronización, endpoints y transacciones |
| Comercial | Inscripción pagada, estado comercial y disponibilidad por edición; sin acceso a datos de rendimiento |
| Experience/EPS | Reglamento, motor puro, rúbricas, proyección de seguimiento, ranking candidato, experiencia visual y configuración de reconocimientos |

## Contratos propuestos, no endpoints desplegados

- `EPSPlan`: editionId, cohortId, uid, version, slots[{category,day}], goalRefs, validFrom, approvedBy; cambios versionados. El constructor del motor recibe solo calendario autorizado. Proyección de misión diaria: categoría, día y estado; texto contextual según objetivo.
- `EPSEvidence`: eventId, slot, uid/cohorte derivados de sesión, occurredDay, receivedAt, source, privateRef; entrenamiento conserva exerciseId/variantId, sets[{load,unit,reps,rir}], sesión y revisión; actividad conserva fecha local, fuente y saldo conciliado; no enviar fotos a EPS.
- `EPSDecision`: category, day, status verified/pending/rejected, credit, revision, evidenceRef. Registro privado con actor, motivo, versión y auditoría. Motor recibe únicamente vista canónica de última revisión por slot, después de autorización.
- `EPSSnapshot`: version, throughDay, total, breakdown, criteriaMet, official:false; lectura participante por identidad, ranking candidato mínimo (alias autorizado y total), revisión admin aislada. No aceptar una puntuación transmitida por navegador como fuente de verdad.
- `AwardsConfig`: editionId, version, status draft/approved/published, catalog, ruleVersion, approvalRef. El motor v1 no publica premios y ningún cliente cambia estado. Informe final presenta tendencia, cumplimiento y metas; certificado depende de revisión de Finisher.

El Work funcional debe implementar almacenamiento privado, transacción con revisión esperada, idempotencia, corte argentino por cohorte, autorización de administrador y de lectura propia, consentimiento, retención de evidencia/fotos y proyección pública minimizada. Los eventos de cliente requieren validación humana/fuente confiable antes de convertirse en decisiones. El Work comercial entrega solo identificación de edición/cohorte y autorización de inscripción por contrato funcional; no consultar directamente pagos desde EPS. No reutilizar `rankingReviews` ni snapshots previos como si fueran evidencia EPS. Migración por versión, doble cálculo privado, conciliación y plan de reversión.

## Puertas de lanzamiento

| Entregable verificable | Estado |
|---|---|
| Recuperar base visual y contratos previos | hecho |
| Ejecutar gate visual estático previamente pendiente | hecho: 5/5 |
| Reglamento EPS candidato y fórmulas | hecho |
| Motor puro, límites y desempate | hecho |
| Simulación sintética de equidad aritmética | hecho: 6 pruebas del motor |
| Contratos y separación de responsabilidades | hecho |
| Misiones/calendario local a partir del plan | parcial: función de misiones |
| Registro de sets/cargas/RIR y récords con fuentes reales | pendiente |
| Objetivos revisados y evaluaciones | pendiente |
| Evidencia validada y persistencia privada | pendiente |
| Ranking EPS conectado y consentimiento | pendiente |
| Niveles, logros y clasificaciones especiales | pendiente |
| Panel administrativo de revisión | pendiente |
| Informe final y certificado | pendiente |
| Awards editable y publicación controlada | pendiente |
| Salón de la fama voluntario | pendiente |
| Notificaciones configurables | pendiente |
| Integración visual con datos reales y accesibilidad | pendiente |
| E2E staging con cuentas y dispositivos | pendiente |
| Entrega final revisada y lista para integración | pendiente |

Avance de este alcance ampliado: **6/20 (30%)** entregables cerrados; parcial no suma. No es porcentaje de desarrollo global de la plataforma. Pruebas nuevas ejecutadas con Node 24; conservar evidencia. El frontend staging separado depende del repositorio/Pages todavía no confirmado; continuar componentes puros independientemente. No desplegar en producción.
