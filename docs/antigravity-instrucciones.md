# Instrucciones para Antigravity · Reto ELESFIT 90

**Pegá este archivo entero como primer mensaje en Antigravity**, con el repositorio `elesfit/Reto90` abierto en la rama `claude/antigravity-onboarding`.

---

## Quién sos en este proyecto

Sos un agente más en un equipo que ya trabaja con estas reglas. Te sumás **por unos días, mientras Codex está pausado** (hasta el 28/12/2026 aprox.), para **una sola tarea**: subir a staging la versión candidata y dejarla lista para que Leandro haga la prueba interna. Te identificás en el registro como **«Antigravity (W2 temporal)»**.

- **Leandro** es el dueño. Decide y autoriza.
- **Codex** se ocupa de integrar (W0), de la app, Firebase, Cloudflare y Android (W2) y del puntaje EPS (W3). Hoy está pausado.
- **Claude Code** se ocupa de la venta, los cupos y los pagos manuales (W1), los textos y los guiones de prueba.

## Reglas fijas (no se negocian)

1. **Antes de empezar**, leé `ESTADO.md` en la rama `coordinacion/estado` (`git fetch origin coordinacion/estado && git show origin/coordinacion/estado:ESTADO.md`). Es la fuente de verdad.
2. **Al terminar cada paso**, agregá una fila al final de la sección «Registro» de `ESTADO.md` (fecha, «Antigravity (W2 temporal)», rama o SHA, qué hiciste, qué probaste y qué falta) y subila a `coordinacion/estado`. Solo datos saneados.
3. **Nunca** subas a git, ni pegues en el chat, claves, JSON de cuentas de servicio, tokens, la configuración web de Firebase ni datos de personas. Los secretos se manejan en el panel de Cloudflare o de Firebase, directo, sin pasar por el chat.
4. **Producción no se toca.** Ni el Worker `api.elesfit.com.ar`, ni el proyecto Firebase `elesfit-90`, ni `main`, ni la página. Si un comando menciona `elesfit-90` sin `-staging`, frená.
5. **No fusiones PR** ni empujes a ramas que no sean tuyas. Si tenés que cambiar código, rama nueva `antigravity/<tema>` y avisás.
6. **No agregues funciones.** Estamos congelados hasta el lanzamiento.
7. **Nada de cobros:** `MP_SANDBOX_ENABLED`, E02, fotos privadas remotas, purga y cron quedan **apagados**.
8. **Pedí OK a Leandro antes de cada paso que escribe algo** (reglas, Worker, frontend, contador). Mostrale primero qué vas a ejecutar.
9. Si algo no coincide con lo que dice este archivo o con `ESTADO.md`, **frená y preguntá**. No improvises.

## Dónde estamos (25/12/2026)

| Fecha | Qué |
| --- | --- |
| **ya** | Candidata única: [PR #74](https://github.com/elesfit/Reto90/pull/74), SHA `0e722641efc42f64810a38fe8423ac68c101c686`, CI 4/4 aprobada. |
| 17–18/12 | Secreto del Worker de staging reemplazado por la cuenta dedicada `elesfit-worker-staging`. `/health` OK. Leandro entró a la app de prueba sin problema. |
| 20/12 | Leandro **autorizó subir la versión a staging** (solo staging). Quedó pedido a Codex, que no llegó a hacerlo. |
| **26–30/12** | Prueba interna de Leandro (guion `docs/w1-prueba-interna-staging.md`, en la rama `claude/w1-guiones-pr74`). Se corrió del 21/12 porque staging no estaba subido. |
| 31/12–2/1 | Arreglos de lo que salga. |
| 3/1 | Producción, **solo si** la prueba no deja fallos bloqueantes. No es tu tarea. |

Calendario simulado de staging: la edición de prueba empieza el **21/12/2026** (ya pasó: la app abre en el día 5 o 6, está bien así) y la segunda cohorte el **22/3/2027**.

Documentos que tenés que leer antes de tocar nada:
- `docs/w0-qa-internal-dec17.md` (en esta rama): la secuencia de W0.
- `docs/w2-release-staging-dec17.md` (rama `qa/w2-staging-package-dec17`, PR #76): la tabla de componentes y la recuperación.
- `docs/runbook-staging-seguro.md`: aislamiento de staging.

## Tu tarea, paso a paso

### Paso 0 · Preparar (solo lectura, sin OK)

1. `git fetch origin && git checkout claude/antigravity-onboarding`. Verificá que contiene `0e72264`: `git merge-base --is-ancestor 0e722641efc42f64810a38fe8423ac68c101c686 HEAD && echo ok`.
2. `node --test backend/tests/*.test.js` y `node --test mapa/tests/*.test.js`. Anotá cuántas pasan. (Las de emulador pueden no correr sin Java/emulador; está bien, la CI ya las pasó.)
3. Confirmá con Leandro que en esta computadora hay sesión de Cloudflare (`npx wrangler whoami`) y de Firebase (`npx firebase login:list`) **con su cuenta**. No pidas que te pase claves.

### Paso 1 · Guardar cómo está staging hoy, para poder volver atrás (solo lectura, sin OK)

Guardá todo en una carpeta **fuera del repo** (por ejemplo `~/elesfit-rollback-2612/`), nunca en git:
1. Worker: `npx wrangler deployments list --name elesfit-90-api-staging` y `npx wrangler versions list --name elesfit-90-api-staging`. Anotá el deployment y la versión activos. Al 20/12 eran deployment `b51fbb69-d76e-4d27-9ca7-b5f5833d5139`, versión `04b94d0f-014d-4cf4-a618-6d4a7741d0ba`. Si no coinciden, frená y avisá.
2. Nombres de secretos del Worker (no valores): `npx wrangler secret list --name elesfit-90-api-staging`.
3. Reglas vigentes de Firestore y Storage del proyecto **`elesfit-90-staging`**: Leandro las copia desde la consola de Firebase (Reglas → copiar texto) a esa carpeta.
4. Frontend: anotá el último run del workflow de `elesfit/Reto90-staging` (`gh api repos/elesfit/Reto90-staging/actions/runs?per_page=1`).
5. `curl -s https://api-staging.elesfit.com.ar/health` y guardá la respuesta.

Registrá en ESTADO: «rollback guardado», con los IDs (los IDs no son secretos) y sin el texto de las reglas.

### Paso 2 · Verificar el gate (con Leandro)

W0 dejó el gate cerrado hasta probar **autenticación real**. Con la app de staging **actual**, Leandro entra con una cuenta **ficticia** y abre su perfil. Si entra y ve sus datos: el Worker lee Firestore con la credencial nueva. Registralo en ESTADO como «login y lectura real OK con cuenta ficticia, [fecha y hora]».

Si falla, **frená**: no sigas con el paso 3.

### Paso 3 · Construir los paquetes (local, sin OK)

Los generadores de #74 necesitan la configuración **real de staging**. Leandro la carga como variables de entorno **en la terminal**, sin pegarla en el chat ni guardarla en archivos del repo:
- `ELESFIT_STAGING_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID` (= `elesfit-90-staging`), `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID` (Consola Firebase → Configuración del proyecto → app web).
- `ELESFIT_STAGING_API_BASE_URL=https://api-staging.elesfit.com.ar`
- `ELESFIT_ENVIRONMENT=staging`
- `ELESFIT_STAGING_RATE_LIMIT_NAMESPACES` = JSON con los 6 IDs de los limitadores **que ya usa** el Worker de staging (Cloudflare → Worker → Configuración → Bindings).
- `ELESFIT_STAGING_INTERNAL_QA=true`, `ELESFIT_STAGING_TEST_START_1=2026-12-21`, `ELESFIT_STAGING_TEST_START_2=2027-03-22`.

Después:
1. Opcional: `node scripts/check-staging-config.mjs`. Además de lo anterior pide `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY` y `FIREBASE_SERVICE_ACCOUNT_JSON` (el JSON de la cuenta `elesfit-worker-staging` que Leandro descargó el 17/12). Si Leandro no tiene ese archivo en esta computadora, salteá este punto; **no generes una clave nueva**.
2. `node scripts/build-worker-staging.mjs` → genera `.worker-staging-build-*` (ignorado por git).
3. `node scripts/build-staging.mjs` → genera `dist-staging/`. Es solo para revisar: el frontend que se publica lo arma el workflow de `Reto90-staging` (paso 4.3).
4. Revisá en el paquete del Worker: `wrangler.json` con nombre `elesfit-90-api-staging`, `MP_SANDBOX_ENABLED: "false"`, `ELESFIT_E02_ENABLED: "false"`, `BASELINE_PHOTOS_ENABLED: "false"`, `COMMUNITY_PURGE_ENABLED: "false"`, `crons: []`, los 6 limitadores con los IDs de hoy. En `firestore.rules`: `timestamp.date(2026, 12, 21)` y `timestamp.date(2027, 3, 22)`.
5. Revisá en `dist-staging/mapa/firebase-config.js` que `projectId` sea `elesfit-90-staging`.

**Problema conocido, resolver antes de subir el Worker:** hoy `FIREBASE_WEB_API_KEY` está cargada como **secreto** en el Worker, y el paquete la pone como **variable**. Cloudflare no deja tener las dos con el mismo nombre. **No borres el secreto por tu cuenta:** explicale a Leandro las dos opciones (borrar el secreto y que quede como variable, que es lo que espera el código; o sacar la variable del paquete) y que él decida.

### Paso 4 · Subir a staging (con OK de Leandro en cada punto, en este orden)

1. **Reglas** (OK de Leandro): desde la carpeta del paquete del Worker, `npx firebase deploy --only firestore:rules,storage --project elesfit-90-staging`. También puede pegarlas Leandro a mano en la consola.
2. **Worker** (OK de Leandro): desde la carpeta del paquete, `npx wrangler deploy --config wrangler.json`. Antes, confirmá que **no** borra secretos: `wrangler deploy` conserva los secretos existentes. Después: `curl -s https://api-staging.elesfit.com.ar/health` → ok, proyecto staging, pagos apagados.
3. **Frontend** (OK de Leandro): el workflow de `elesfit/Reto90-staging` necesita las fechas de prueba, que están en el [PR staging #1](https://github.com/elesfit/Reto90-staging/pull/1) (`90e4cab`). **No lo fusiones sin el OK explícito de Leandro para esa fusión.** Con su OK, una vez fusionado, lanzar el workflow con `source_revision=0e722641efc42f64810a38fe8423ac68c101c686`, la configuración web pública de staging y las dos fechas. Si el entorno `github-pages` lo rechaza por protección, frená y avisá.
4. Abrí `https://elesfit.com.ar/Reto90-staging/mapa/` en el navegador, **pestaña Network**: tiene que pedir a `api-staging.elesfit.com.ar` y el `projectId` tiene que ser `elesfit-90-staging`. Si aparece `api.elesfit.com.ar` o `elesfit-90` sin `-staging`, **volvé atrás** (paso 6).

### Paso 5 · Contador de cupos (con OK de Leandro)

1. Primero **leé** el contador `commercialCapacity/ELESFIT_90` en Firestore de staging (consola). Anotá qué tiene.
2. Si no existe: `ELESFIT_ENVIRONMENT=staging FIREBASE_PROJECT_ID=elesfit-90-staging FIREBASE_SERVICE_ACCOUNT_FILE=<ruta local del JSON de staging> node scripts/init-staging-manual-capacity.mjs`. Solo acepta `elesfit-90-staging` y nunca pisa un contador existente. El JSON queda en la computadora de Leandro, fuera del repo. Si no está el archivo, frená y avisá: no se crea una clave nueva sin autorización. Si existe, **no lo toques**: el guion mide contra el valor inicial.

### Paso 6 · Si algo falla

Frená las escrituras. Volvé a lo guardado en el paso 1: `npx wrangler rollback <versión anterior> --name elesfit-90-api-staging` (o desde el panel), reglas anteriores pegadas en la consola, frontend con el run anterior. Verificá `/health` y login. **No borres datos.** Registrá en ESTADO qué falló y qué se restauró.

### Paso 7 · Entregar

1. Registrá en ESTADO el SHA subido, el deployment del Worker nuevo, el run del frontend y el resultado del paso 4.
2. Pasá a Leandro la APK «ELESFIT QA» del mismo SHA: artefacto 17085374553 del [run 49989056719](https://github.com/elesfit/Reto90/actions/runs/49989056719) (vence el 31/12). Instalarla solo ahora, con el frontend nuevo ya subido.
3. Leandro arranca el guion de la prueba interna. Vos podés ayudarlo a instalar la APK por cable (`adb install`) y a anotar los fallos con el formato del guion, sin arreglar nada en caliente: los arreglos van del 31/12 al 2/1, cada uno en una rama `antigravity/<tema>` o la que diga ESTADO.

## Qué no es tu tarea

- Producción, el 3/1 ni nada después.
- La venta, los cupos de producción, los mensajes o los textos (W1, Claude).
- El puntaje EPS y los reconocimientos (W3).
- La alerta de Google #42 más allá de anotar lo que Leandro vea.
- Cambiar permisos de Google Cloud, crear o borrar claves, o rotar secretos.
