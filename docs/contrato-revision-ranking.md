# Contrato de revisión del ranking ELESFIT 90

Estado: endurecimiento de servidor implementado en `auth-access-control`. La carga administrativa de revisiones todavía no está implementada; mientras tanto, los componentes de revisión permanecen en cero y la clasificación no puede otorgar elegibilidad por autodeclaración.

## Fuente de verdad

El participante puede sincronizar únicamente actividad declarada:
- `workouts` y `plannedWorkouts`
- `stepDays` y `plannedStepDays`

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

Los entrenamientos y pasos aún proceden de la sincronización del cliente. La puntuación de fuerza y los controles ya no pueden autoadjudicarse, pero los eventos de actividad todavía necesitan verificación adicional y auditoría. No usar el ranking para premios ni decisiones oficiales.

## Próximo trabajo requerido

1. Crear endpoints administrativos autenticados para registrar y corregir las revisiones.
2. Exigir claim administrativo, allowlist, correo verificado, rate limiting y auditoría atómica.
3. Añadir historial inmutable de revisión con actor, fecha, valores anteriores/nuevos y motivo no sensible.
4. Definir evidencia de controles (fotos/medidas) y política de retención con almacenamiento privado; hoy las fotos permanecen locales.
5. Añadir pruebas de autorización, concurrencia, revocación y aislamiento por cohorte.
6. Diseñar eventos de entrenamientos/pasos verificables desde backend antes de activar premios.

No escribir estos campos desde el frontend ni exponer documentos privados en el leaderboard.
