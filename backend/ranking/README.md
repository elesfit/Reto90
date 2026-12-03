# Ranking compartido ELESFIT 90

Servicio Cloudflare Worker + D1. La clasificación se ordena diariamente (cron 03:07 UTC) y se recalcula al recibir progreso. No usa datos ficticios.

## Puesta en marcha
1. Crear una base D1 `elesfit90-ranking` en la cuenta Cloudflare de ELESFIT.
2. Copiar el ID real de D1 en `wrangler.toml`.
3. Desde esta carpeta ejecutar `npx wrangler d1 migrations apply elesfit90-ranking --remote`.
4. Configurar secretos: `npx wrangler secret put RANKING_INVITE_CODE` y `npx wrangler secret put RANKING_ADMIN_KEY`.
5. Ejecutar `npx wrangler deploy` y asignar un subdominio/route bajo `elesfit.com.ar`.
6. Copiar la URL final a `CONFIG.rankingAPI` en `mapa/index.html` y publicar esa versión de la app.

El código de invitación se comparte solo con participantes pagos. La clave admin se conserva únicamente en manos de ELESFIT. Las fotos no se almacenan en D1: la revisión del 40% se carga manualmente con `/v1/admin/review` después de revisar fotos y medidas por el canal privado existente.

## Puntuación
40% revisión de fotos y medidas (manual del entrenador), 30% mejora de fuerza (comparación de pruebas inicial/final enviada por la app) y 30% cumplimiento (entrenamientos y días con pasos registrados). La elegibilidad exige al menos 80% de entrenamientos y los cuatro controles. El ranking diario muestra puestos provisionales y oficiales; 4.º FINALISTA y 5.º DESTACADO.

Los datos enviados desde el cliente se autentican con token individual, pero las mediciones declaradas por el participante no son una prueba antifraude. La revisión del entrenador es la validación humana del componente de fotos/medidas.


## Revisión del entrenador

Primero, ELESFIT puede consultar los participantes y sus métricas (sin fotos ni medidas privadas) usando la clave administrativa:

```bash
curl "https://TU-WORKER/v1/admin/participants?group=GRUPO" \
  -H 'X-Admin-Key: TU_CLAVE_ADMIN'
```

La respuesta incluye `participantId`, nombre, grupo, entrenamientos, controles, días que alcanzaron la meta de pasos y puntuaciones. Ese identificador se usa para registrar la revisión manual.
Después de revisar los controles privados, ELESFIT asigna el puntaje de fotos/medidas (0 a 100) con la clave administrativa:

```bash
curl -X POST https://TU-WORKER/v1/admin/review \
  -H 'Content-Type: application/json' \
  -H 'X-Admin-Key: TU_CLAVE_ADMIN' \
  -d '{"participantId":"ID_DEL_PARTICIPANTE","measureReviewScore":85}'
```

Ese 40% queda preservado cuando el participante sincroniza nuevos entrenamientos. La participación es voluntaria: la persona acepta aparecer con su nombre y puntaje, y puede salir del ranking desde su perfil; al salir se elimina su registro de clasificación. El ranking no publica fotos ni medidas corporales.
