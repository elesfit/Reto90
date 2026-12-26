# Respaldo en la cuenta y cierre del ranking

Estado: preparado en `claude/w1-respaldo-ranking`. **No está desplegado en producción.**

## Interruptores del Worker de producción

Apagados por defecto. Exigen `ELESFIT_ENVIRONMENT=production` y `FIREBASE_PROJECT_ID=elesfit-90`.

| Variable | Qué abre | Cuándo |
| --- | --- | --- |
| `WEEKLY_SYNC_ENABLED=true` | Respaldo de semanas, controles y objetivo | Antes del 1/2/2027 |
| `BASELINE_SYNC_ENABLED=true` | Control inicial previo al día 1 | Con el anterior |
| `EPS_RANKING_ENABLED=true` | Cálculo privado, revisión y tabla | Antes del cierre (mayo) |

Las fotos remotas, la comunidad y los pagos de prueba siguen solo en staging, aunque se enciendan estas variables.
Con los interruptores apagados la app no muestra nada nuevo.

## Respaldo

- La persona lo activa (o lo activa al aceptar participar del ranking). Se guardan entrenamientos, pasos, hábitos, objetivo, peso, medidas y pruebas. No se guardan fotos, notas ni nombre.
- Sube solo lo que cambió, unos segundos después de cada cambio, al salir de la app y al volver la conexión.
- Nunca pisa datos: si el celular y la cuenta difieren, la persona elige. En un celular nuevo ofrece recuperar.
- El servidor acepta registros hasta el 2/5/2027 a las 23:59 (hora argentina). Ese día la app deja cargar lo que siga abierto (día 90, semana 13 y controles); objetivo, ranking y comunidad ya están cerrados. A las 23:59 pasa a solo lectura.

## Cierre del ranking

Los criterios están en `backend/lib/eps-closing.mjs` y fueron **aprobados por Leandro el 26/12/2026** para la edición de febrero.

1. Panel → Ranking → Cierre del ranking → **Calcular**. Es privado.
2. En cada persona, decidir las metas deportivas y funcionales de los días 30, 60 y 90.
3. Volver a calcular. Desde el día 98 (10/5/2027) se habilita **Publicar tabla provisional**.
4. Reclamos hasta el 15/5. Resultado final hasta el 24/5: **esa publicación definitiva y los certificados no están construidos.**

Solo entran quienes aceptaron participar. Si alguien retira el permiso, su fila y su cálculo se borran.

Colecciones (cerradas a clientes por las reglas actuales): `editions/ELESFIT_90/epsClosings/{grupo}`, `.../entries/{uid}` y `editions/ELESFIT_90/epsReviews/{uid}`.

Prueba de punta a punta con servicios simulados: `node scripts/test-backup-browser.mjs`.
