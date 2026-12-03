# W3 — revisión de registros Work 2

Base `feature/eps-closure-dec03` (f823034, PR #19). Rama dependiente, no duplicar merge; integrar después de #19 o conjuntamente con él. Ningún cambio de rutas, Firebase, Worker remoto, landing ni producción.

El adaptador `eps-source-review.mjs` da a W2 una cola privada de candidatos de evidencia, no de decisiones. Solo admite semanas y evaluaciones abiertas completas (incluidos documentos explícitamente ausentes), revisión vigente y plan aprobado. Distingue día abierto frente a día consolidado, sesiones repetidas por slot, modalidad histórica explícita, actividad declarada incluida manual cero, controles guardados sin asumir completitud y sesiones opcionales que no pertenecen al plan. Los hábitos genéricos y objetivos declarados no se convierten en disciplina, recuperación o rúbricas. No hay puntos automáticos ni comparación de récords.

## Integración W2

1. Backend autorizado obtiene plan, revisión, corte de servidor y snapshots para el mismo participante/cohorte. No usar identidad o revisión enviada por navegador. Leer faltantes explícitos, no confundir fallo de lectura con documento ausente.
2. Llamar `sourceReviewQueue` con el inventario completo. Presentar a revisor las referencias privadas `sourceRevision`, `locator`, `planRevision` y motivo. El resultado no se expone al ranking ni se considera un evento autorizado.
3. Antes de vincular evidencia, volver a leer el registro exacto y la revisión del plan, crear evidencia independiente con identidad y auditoría del servidor, y persistir un evento pendiente mediante control transaccional; verificar después con el flujo de revisión autorizado. No dar crédito directamente desde la cola.
4. `reconcileSourceLinks` compara revisión, slot y localizador con enlaces previos de la misma identidad. `revision-changed` o `source-unavailable` requieren revisión humana, no sanción ni revocación automática. El resultado no sustituye el control de frescura transaccional. Para fuentes eliminadas, revocar o mantener crédito mediante revisión documentada conforme a las reglas, nunca por inferencia del cliente.
5. Las métricas/cargas y los datos de salud permanecen privados; la cola contiene solo localizadores y motivo. El ranking se construye únicamente desde eventos/decisiones canónicos por el módulo EPS de cierre.

Pruebas locales: 45/45 EPS y 216/216 backend, sin datos reales. No se implementó persistencia ni cutover (W2); no se certifica staging real.
