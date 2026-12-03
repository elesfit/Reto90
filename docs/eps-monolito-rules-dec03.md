# W3 — reglas de progreso y Compañerismo · MONOLITO 2027 / E01

Base `7197aa5` (W0 ya integró #26, #31, #32 y #30). #33 de W2 conecta el preview autorizado, no se modifica. Esta rama no cambia ni replica recursos, montaje, rutas, Firebase, scoring o premios físicos.

## Propuesta versionada para Semana 1 y Fases

`monolito-e01-period-adherence-v1`: Semana 1 = días 1–7; Fase 1 = días 1–28; Fase 2 = días 29–56. Para la candidatura, al cierre del período deben estar verificados al menos el 80 % de las oportunidades de entrenamiento asignadas y el 80 % de las misiones de disciplina. Es un criterio propuesto para aprobación de edición (inspirado en el 80 % de FINISHER), no una condición comercial nueva. No suma EPS ni modifica FINISHER. Se aplica a cada plan, no al número absoluto de sesiones; las adaptaciones/descargas/pausas aprobadas cuentan si se verifican sin exigir esfuerzo adicional. Si no hay oportunidades asignadas, se requiere revisión del plan y no se infiere mérito por fecha. El período de Fase 2 no arrastra el cumplimiento de Fase 1.

`progressMilestoneCandidates(dashboard)` calcula las oportunidades y devuelve candidatos; `monolitoProjection` muestra `pending` si cumple. `earned` exige aprobación vigente, regla exacta, coincidencia de snapshot y criterio confirmado. La aprobación real y los documentos de concesión siguen siendo de W2/W0; no hay desbloqueo automático. Si se corrige una decisión, recalcular y reconciliar concesión.

## Compañerismo

De acuerdo con el plan de Claude aprobado por Leandro en `docs/premios-y-comunidad-plan.md`: votación opcional del 18/4 al 25/4, una nominación por participante activo, no a uno mismo, con motivo sobre ayuda/actitud (no aspecto). El revisor descarta motivos inválidos, cuenta solo nominaciones aceptadas; empate compartido. No se publican votos, recuentos ni motivos sin permiso. No modifica ranking, EPS ni premios físicos.

`companionCandidates({editionId,cohortId,rosterRevision,roster,ballots,now})` aplica el corte desde 18/4 19:00 hasta 26/4 00:00 (Argentina), roster canónico de W2, una papeleta por votante, no autonóminación y consentimiento de nominación vigente. El resultado requiere ventana cerrada y revisión humana completa; devuelve solo UID de candidatos a proceso privado, nunca al cliente. La ausencia de registros no equivale a votos cero: W2 debe asegurar captura completa, resolver duplicados antes de cálculo, comprobar las revisiones de roster y de cada voto y autorizar al revisor. La función no lee Forms ni envía anuncios. La concesión final `companion` exige `monolito-e01-companionship-v1`, consentimiento específico y release autorizado vigente. El anuncio continúa siendo separado y opcional.

## Entrega

W0 revisa y coordina esta rama con la #33. W2 puede usar la política sin copiar los assets ni tocar la interfaz actual. Mantener flags apagados hasta validación integral; no publicar, emitir ni activar premios. Pruebas locales: 74/74 EPS, 218/218 backend general, 4/4 renderer/catálogo; no E2E real.
