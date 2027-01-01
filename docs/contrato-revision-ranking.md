# Contrato de revisión del ranking ELESFIT 90

Estado: endurecimiento de servidor y primer flujo de carga administrativa implementados en `auth-access-control`. El panel `/mapa/admin/` permite al administrador registrar y corregir revisiones. El servidor solo permite revisar cuentas activas con consentimiento de ranking vigente e inscripción aprobada en una cohorte válida. Si ya existe un snapshot de progreso válido, la misma transacción actualiza la puntuación del leaderboard; si todavía no existe, se recalcula en la siguiente sincronización válida. Sigue pendiente validación automatizada integral y activación en staging.

## Fuente de verdad

El participante puede sincronizar actividad declarada:
- `workouts`: entrenamientos completados declarados por el cliente.
- `stepDays`: días en los que el cliente declara haber alcanzado la meta de pasos.

Los denominadores `plannedWorkouts` y `plannedStepDays` que envía el navegador se validan por formato, pero se ignoran para el cálculo. El servidor los deriva de la cohorte asignada y de la fecha actual en `America/Argentina/Buenos_Aires`: inicio `ene27` el 1 de febrero de 2027, inicio `abr27` el 10 de mayo de 2027, calendario de 38 entrenamientos y máximo de 90 días de pasos. Los IDs de cohortes no cambian. El cliente no puede adelantar la fecha ni aumentar el calendario previsto.

Los valores enviados por el navegador `strengthScore` y `completedControls` se validan por formato, pero NO se usan para otorgar puntos ni elegibilidad. El servidor los reemplaza por valores del documento privado:

`editions/ELESFIT_90/rankingReviews/{uid}`

Campos de revisión admitidos:
- `score`: puntuación de fotos/medidas revisada por entrenador, número de 0 a 100.
- `strengthScore`: puntuación de fuerza revisada, número de 0 a 100.
- `completedControls`: controles revisados, entero de 0 a 4.

Si un campo falta o está fuera de rango, el servidor usa cero. Nunca recorta un valor administrativo inválido hacia un valor que otorgue elegibilidad.

## Efecto

- Ponderación de resultado: 40% revisión de medidas/fotos + 30% fuerza revisada + 30% cumplimiento.
- Cumplimiento mantiene el reparto de 80% entrenamientos y 20% días con objetivo de pasos alcanzado.
- Elegibilidad requiere al menos 80% de entrenamientos y cuatro controles revisados.
- El grupo sigue derivándose de la autorización del servidor, nunca del cliente.
- El leaderboard sigue limitado a la cohorte autorizada y revalida cuenta, consentimiento e inscripción.

## Limitación que bloquea la clasificación oficial

Los entrenamientos completados y los días con meta de pasos alcanzada aún proceden de la sincronización del cliente: un participante podría declarar eventos que no ocurrieron. El servidor ahora limita esos valores al calendario ya transcurrido de su cohorte y calcula los denominadores, pero esto no demuestra que la actividad haya ocurrido. La puntuación de fuerza y los controles ya no pueden autoadjudicarse. No usar el ranking para premios ni decisiones oficiales hasta incorporar verificación adicional y auditoría de eventos.

### Bloqueo explícito de premios

Las respuestas de progreso y leaderboard incluyen `official: false` (sin interruptor de cliente ni de configuración para habilitarlo). La elegibilidad matemática se devuelve en `criteriaMet`, mientras `eligible` permanece `false` en las respuestas públicas, incluso si los criterios aritméticos se cumplen. La interfaz etiqueta el ranking como provisional, oculta las insignias de premios y no anuncia clasificación oficial si la respuesta no incluye explícitamente `official: true`. Las capturas semanales se guardan localmente para revisión; no acreditan automáticamente la actividad. La fórmula interna se conserva. Antes de retirar el bloqueo se requiere evidencia revisada de entrenamientos y pasos, un procedimiento de revisión y auditoría final, y pruebas de staging.

## Próximo trabajo requerido

1. Probar el endpoint y panel de revisión en staging con una cuenta administrativa real; la ruta requiere `ADMIN_LIMITER`.
2. Definir evidencia de controles (fotos/medidas) y política de retención con almacenamiento privado; hoy las fotos permanecen locales.
3. Añadir pruebas end-to-end de concurrencia, revocación y aislamiento por cohorte.
4. Diseñar eventos de entrenamientos/pasos verificables desde backend antes de activar premios.

No escribir estos campos desde el frontend ni exponer documentos privados en el leaderboard.


## Lectura del leaderboard

La lectura de Firestore pagina la colección completa antes de ordenar (hasta 1.000 documentos por consulta); si hay más, el endpoint falla con 503 en lugar de presentar un ranking parcial. Las verificaciones de perfil/inscripción se ejecutan en lotes acotados para limitar concurrencia. El leaderboard vuelve a comprobar consentimiento, estado de cuenta e inscripción aprobada antes de exponer cada entrada y no publica UID, correo ni datos privados.

La recalculación que ejecuta el panel administrativo al guardar una revisión usa el mismo calendario autoritativo por cohorte y fecha de Argentina. No reutiliza los denominadores almacenados en snapshots anteriores; si los eventos declarados no caben en la ventana actual, conserva la revisión/auditoría y no publica una recalculación inválida.

## Verificación de cumplimiento por el entrenador (ampliación)

El mismo documento privado `rankingReviews/{uid}` incorpora una revisión separada y opcional de los entrenamientos y días de pasos. El panel consulta la revisión vigente y el calendario autorizado antes de guardar. El administrador puede mantener, confirmar o retirar la revisión de cumplimiento. La confirmación significa que el entrenador revisó evidencia; no se infiere de la cifra declarada por el alumno ni se certifica automáticamente un sensor.

- `adherenceReviewed`, `verifiedWorkouts`, `verifiedStepDays`, `reviewedThroughDay`, `adherenceGroupId` y `adherenceReviewedAt` se registran exclusivamente por Worker. Los límites se calculan usando los días completos de la cohorte a partir de la hora del servidor. No se acepta revisión antes del primer día completo ni cantidades que excedan el calendario. El servidor fija el día de corte; el cliente no puede elegirlo.
- Un cambio de revisión exige la revisión vigente (`expectedRevision`) y un commit condicional con precondiciones del perfil/consentimiento, inscripción/cohorte, documento de revisión y snapshot existente. La auditoría registra operación, actor, motivo, cantidades verificadas y corte, nunca fotografías ni datos de salud. Una revisión retirada deja de producir candidato.
- El cálculo interno usa los denominadores de su corte. Si transcurren días nuevos, se marca como desactualizado. Solo puede satisfacer el criterio matemático de premio con revisión hasta día 90, al menos 31 de 38 entrenamientos y cuatro controles. Incluso entonces devuelve `official: false`. El resultado interno se muestra únicamente al administrador; no modifica la lista provisional ni habilita premios. Una revisión de otra cohorte no otorga candidato.
- Pendiente: definir procedimiento de evidencia y conservación, verificación operativa de entrenamiento/pasos, pruebas con casos reales de staging y decisión final de publicación. Esta ampliación no demuestra que la actividad ocurrió y no cierra todavía el hito antifraude.

## Pasos escritos a mano (1/1/2027)

Aprobado por Leandro. Solo `android-sensor` y `web-motion` suman solos. Los pasos `manual` o sin origen no dan Actividad ni Disciplina hasta que el entrenador aprueba esa semana, comparándola con la captura (`steps:<primer día>` en la revisión). La racha personal no cambia. Los entrenamientos siguen siendo declarados por la persona: falta definir cómo verificarlos.
