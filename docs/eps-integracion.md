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
| Misiones/calendario local a partir del plan | hecho: proyección diaria y 13 semanas |
| Registro de sets/cargas/RIR y récords con fuentes reales | parcial: modelo y series probados, ingestión pendiente |
| Objetivos revisados y evaluaciones | parcial: calendario, adaptación y tendencias; aprobación persistida pendiente |
| Evidencia validada y persistencia privada | parcial: reductor de revisión y revocación; transacciones pendientes |
| Ranking EPS conectado y consentimiento | parcial: proyección provisional aislada; API pendiente |
| Niveles, logros y clasificaciones especiales | parcial: insignias y candidatos calculados; publicación pendiente |
| Panel administrativo de revisión | parcial: proyección y renderer probados, acciones autorizadas y staging pendientes |
| Informe final y certificado | parcial: informe privado y candidato Finisher probados, emisión pendiente |
| Awards editable y publicación controlada | parcial: catálogo versionado borrador y candidatos; edición persistida pendiente |
| Salón de la fama voluntario | pendiente |
| Notificaciones configurables | pendiente |
| Integración visual con datos reales y accesibilidad | parcial: dashboard consume proyección, datos ficticios; QA navegador pendiente |
| E2E staging con cuentas y dispositivos | pendiente |
| Entrega final revisada y lista para integración | pendiente |

Avance de este alcance ampliado: **7/20 (35%)** entregables cerrados; parcial no suma. No es porcentaje de desarrollo global de la plataforma. Pruebas nuevas ejecutadas con Node 24; conservar evidencia. El frontend staging separado depende del repositorio/Pages todavía no confirmado; continuar componentes puros independientemente. No desplegar en producción.

## Fase 2 — seguimiento y revisión

Base `8bd12f9`. Archivos nuevos aislados: `backend/lib/eps-tracking.mjs`, `eps-review.mjs`, pruebas en `backend/tests/eps-tracking.test.mjs`, y laboratorio `mapa/design-lab/eps-dashboard*`. El dashboard usa logo, foto y CSS previos. Renderiza por datos, sin escribir ni realizar llamadas API. `eps-dashboard-demo.mjs` importa motores únicamente para fixture local; no incluir en build público o autenticado. Integración real: enviar proyección autorizada al renderer, sin exponer eventos privados ni importar cálculo backend.

### Contratos adicionales

- Calendario: fecha local argentina y corte de días completos, día 0 antes del inicio. Plan v2 conserva categorías/días, añade `mode` normal/deload/rest/adapted/paused, `goalRef`, `approvalRef` para ajustes. Modificar solo futuro: mover oportunidad a fecha libre o sustituir por acción segura. No borrar oportunidades ni reducir denominador; no acreditar automáticamente. Si la frecuencia baja por enfermedad/lesión, las oportunidades retiradas representan un check-in de pausa o alternativa autorizada, no una sesión física. La disciplina registra descanso también. Si participante no puede ni realizar check-in, revisión humana individual; no exigir actividad ni notificación intrusiva. No guardar diagnósticos en EPS.
- `TrackingDashboard`: snapshot, today{day,missions[],restDay}, calendar[90], weeks[13], discipline{streak,longest}, nextEvaluation. Cada misión muestra estado validado, pendiente, no validado, faltante, por hacer o futuro. El día en curso se puede mostrar y registrar por la infraestructura funcional; EPS consolidado usa días completos. Las series de entrenamiento aprobadas y las comparaciones de unidades/variantes/RIR idénticos no otorgan puntos extra. Deload excluido de PR. No enviar objetivos clínicos ni peso a ranking.
- `WorkoutRecord`: eventId, day, mode, status, sets[{exerciseId,variantId,unit,load,reps,rir,kind}]. Registro canónico de sesiones revisadas, una verificada por día; rechazar duplicados y fechas futuras. `SportHistory`: sessions, personalRecords, verifiedSessions, series de carga/repeticiones comparables. `CheckpointTrends`: metricId, unit, values, change; sin convertir cambio en puntos ni comparar participantes. `ActivityHistory`: reconciliación por día ya efectuada por infraestructura, target aprobado, unidad steps/minutes/checkin, status; reporta total y promedio de pasos verificados, días con meta, sin sumar unidades distintas.
- `EPSReviewEvent`: scope completo (editionId/cohortId/uid), eventId, type submit/review, slot, actorRole, actorRef, reason, evidenceRef, status, credit, revision, expectedRevision. Reducir en orden de commit transaccional. `submit` siempre pendiente/0, revisión independiente requerida; revocar con nueva revisión. La aserción de rol debe proceder de autorización real, jamás del request del participante. La función pura no valida firmas ni determina verdad de evidencia. El Work funcional debe controlar idempotencia persistida, revisiones concurrentes, unicidad y conciliación de evidencia; registrar auditoría y apelaciones. `pointHistory` atribuye saldo vigente por día con diferencias acumuladas de redondeo; no es auditoría histórica de cambios de saldo. La bitácora append-only conserva cambios originales.
- `ProvisionalRanking`: revalidación de consentimiento, cuenta e inscripción, scope y mismo día de corte, empate compartido, sin UID ni referencias privadas. `AwardsCandidates`: día 90, revisión final y sin controversias, criterio Finisher; candidatos CHAMPION/ELITE/TOP_5, especiales TRANSFORMATION basada en rúbrica funcional, DISCIPLINE y RESILIENCE por nominación revisada. Empates necesitan resolución de presupuesto/aprobación humana sin desempate arbitrario. Finisher individual no exige consentimiento de ranking (badge privado); lista competitiva requiere consentimiento. `draftAwardsConfig` nunca publica. Official permanece bloqueado hasta validación de integración y aprobación expresa de edición; no exponer finalReview o flags de revisión como escrituras cliente.

### Evidencia y limitaciones

Ejecutar `node --test backend/tests/eps-tracking.test.mjs mapa/design-lab/eps-dashboard.test.mjs`. Browser test preparado `node --test mapa/design-lab/eps-dashboard.browser.test.mjs`, requiere Playwright y Chromium disponible (`CHROMIUM_PATH`). Primer intento falló al iniciar navegador: enlace del sistema apunta a binario inexistente; no representa fallo visual ni prueba superada. Pendiente QA a 320/360/390/768/1280, accesibilidad real y regresión con datos autorizados. No se repitieron las 12 pruebas de fase 1 no modificadas.

## Fase 3 — evaluación, clasificación final candidata y experiencia

Base exacta `6f47877`; verificado que `71da684` es ancestro y que hay 31 commits desde `7fdc8b3` hasta esa entrega visual. Las 12 vistas existentes se conservan sin modificar sus archivos. Work 2 es único dueño de objetivos, entrenamientos, evaluaciones, pasos, almacenamiento, autenticación y autorización. Work 3 consume proyecciones canónicas, no crea colecciones, endpoints, usuarios ni credenciales. Work 1 conserva comercial.

- `ApprovedGoal`: goalRef único por slot deporte/función, category, day, kind (técnica, mantenimiento, función, adaptación, rendimiento submáximo), approvedThroughDay anterior al slot, approvalRef, fullCriterionRef, partialCriterionRef. Work 2 valida aprobación antes del período y guarda historial; Work 3 interpreta los criterios registrados. No usar valores antropométricos como umbral de crédito. `GoalObservation`: slot, goalRef, status, outcome full/partial/not-demonstrated, evidenceRef, reviewerRef y reason. Solo una observación canónica vigente; 1/0,5/0, pendiente no acredita. Conciliar referencia de evidencia y crédito con decisión EPS.
- `EvaluationRecord`: day 1/30/60/90, status, completed (checklist acordado), reviewerRef, evidenceRef; evaluación completada no obliga a lograr metas ni aportar fotos/medidas. Conciliación explícita con decisión EPS. El informe privado contiene categoría, evolución, tendencias y series deportivas comparables, controles, constancia y desglose; no exportar datos a ranking. `finisherCertificateCandidate` solo marca elegibilidad, no emite certificado.
- `EvidenceReconciliation`: ref, day, category y confirmación de alcance/fuente, conflictos o revisión pendiente, obtenidos por servicio autorizado. Cola administrativa detecta inconsistencias estructurales, referencias reutilizadas o faltantes y discrepancias de rúbrica, no declara fraude ni sanciona. El Work 2 debe realizar validación de eventos, conciliación de proveedores, revisión de integridad y transacciones, y entregar resultados; ninguna inferencia de salubridad basada en valores absolutos. La pantalla admin solo consume proyección privada y no permite mutar; las acciones serán adaptadores de endpoints autorizados de Work 2.
- `FinalClassification`: roster completo autorizado de una edición/cohorte, records canónicos, review/snapshot refs y manifiesto de aprobación. Todas las cuentas inscritas/activas con consentimiento requieren revisión cerrada y sin controversias; no proclamar con roster incompleto ni empates de premios sin resolver. Cálculo puro privado devuelve `reviewReady`, `blockers`, filas minimizadas y `official:false`. Work 2 valida manifiesto, snapshot, versión de roster, consentimiento actual, concurrencia y revocaciones en transacción. No hay publicación oficial todavía, ni emisión de premios. Reglamento candidato: `docs/eps-awards-reglamento.md`.
- `eps-review-panel.html` es laboratorio de informe y revisión, datos ficticios, logo y tokens originales. `eps-review-panel.mjs` renderiza proyecciones autorizadas; no autentica ni almacena. No distribuir `eps-review-demo.mjs` o HTML de demo en la app real. Test browser preparado incorpora ambos estados y cinco anchos; Chromium sigue sin binario. Las pruebas de regresión antiguas no fueron repetidas.

Evidencia: 7 pruebas nuevas (6 de dominio, 1 de presentación) con Node 24; 30 acumuladas. No se modifica cálculo anterior ni UI principal. El avance se mantiene en 7/20 (35%) según puertas originales: nuevos módulos verificados son progreso parcial de objetivos, revisión, informes, Awards e integración; dependen de datos reales y autorización de Work 2. No contabilizar un candidato o una proyección aislada como implementación integral.
