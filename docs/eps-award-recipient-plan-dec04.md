# W3 — plan privado de adjudicación E01

Base candidata `d0872a4`. Ramas #34 (reglas MONOLITO), #37 (lectura concesiones W2) y #38 (calendario/entrega) quedan independientes. Esta rama reutiliza la clasificación EPS; no modifica rutas, almacenamiento, aprobaciones, catálogo ni producción.

`prepareAwardRecipientPlan` es un cálculo privado para W2. Conserva UID de cada candidato dentro del cálculo, no intenta identificar ganadores por alias (dos personas pueden tener el mismo alias). La proyección de ranking existente sigue sin UID ni referencias internas.

Se exige roster completo y revisión consistente, 90 días, cierre de revisión y cero reclamos pendientes por cada inscrito activo aprobado. El manifiesto privado debe corresponder a edición/cohorte, revisión de roster y conjunto exacto de snapshots/revisiones activas. El empate mantiene puesto compartido; exige aprobación presupuestaria explícita de mérito compartido, no elegir a alguien por UID. No se calcula plan antes del 16/5 a las 00:00 Argentina. La fecha del 24/5 para entrega final sigue su contrato #38 separado; no se publica por fecha.

FINISHER puede formar parte del plan privado sin consentimiento competitivo. Los demás reconocimientos de clasificación requieren consentimiento vigente, aplican el mismo orden EPS y criterios de revisión existentes. Compañerismo mantiene su flujo #34 distinto. El plan no devuelve nombres públicos, puntuación, datos personales ni referencias al cliente; solo proceso de backend autorizado recibe UID, snapshotRef, reviewRef y lista de reconocimientos. Si hay un bloqueo no devuelve ningún destinatario, evitando adjudicación parcial.

W2 debe validar actor, manifiesto auténtico y vigencia de revisiones/consentimiento dentro de la transacción, persistir concesión y auditoría idempotente, y aplicar aprobación y catálogo antes de emisión. W0 revisa integración; ningún booleano del navegador autoriza concesión. `official:false` y `publication:blocked` permanecen incluso en plan listo. No hay certificado, publicación ni envío real.

Pruebas locales: 71/71 EPS y 218/218 backend, incluido empate, alias duplicado, FINISHER sin ranking, reclamo pendiente, revisión y manifiesto obsoletos. Sin producción.
