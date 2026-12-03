# W3 — comandos revisionados de evidencia EPS

Rama `feature/eps-review-commands-dec03`, dependiente de PR #20 (`9f4bbc5`) y #19. No sustituye rutas, autorización ni persistencia W2.

`prepareReviewCommand({context,record,evidence,command,now})` prepara el siguiente evento del historial EPS. El backend W2 debe obtener contexto y evidencia desde sus lecturas autorizadas, nunca aceptar campos internos del navegador. La función no otorga acceso ni escribe datos.

- Contexto: edición/cohorte/UID canónicos, actorRef y actorRole obtenidos por el servidor. Participante solo puede presentar evidencia propia; confirmación por revisor independiente.
- Record: cuenta activa, inscripción aprobada, plan y revisión, referencia del snapshot, fecha inicial, corte de días completos y eventos canónicos transaccionales.
- Evidence: referencia de evidencia privada independiente y revisión del plan; alcance/slot, vigencia y fuente reconciliada. Para deporte/función, outcome de rúbrica aprobada; para evaluación, checklist completo. El origen semanal autodeclarado no prueba cumplimiento.
- Command: submit o review, slot, eventId generado/reservado por servidor, motivo, revisiones esperadas. La revisión usa confirm/partial/reject/reopen; crédito se deriva de la política, no se toma del request. La reasignación requiere reapertura previa si había evidencia confirmada. Un aporte duplicado pendiente de misma referencia no modifica saldo.
- W2 debe usar las precondiciones retornadas junto con la revisión de evidencia, revalidar permisos y hora en transacción y garantizar dedupe persistente. No confiar en el resultado si una lectura ha cambiado. No almacenar directamente un snapshot recibido del navegador.
- Ventanas de primera cohorte: día consolidado, carga hasta 2/5 inclusive, revisión hasta 24/5 inclusive. Final oficial, rectificaciones posteriores excepcionales y adjudicación se gobiernan aparte. No hay publicación automática.

Pruebas: 50/50 EPS (cinco nuevas: alta pendiente, confirmación/reapertura, versiones y alcance, cierre, rúbricas/checklist); regresión general backend 216/216. Próximo paso: W2 conectar el flujo a persistencia y panel; W0 revisar junto con #20. Producción intacta.
