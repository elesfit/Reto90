import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, cp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { makeWorkerProductionConfig as config, buildWorkerProduction, SWITCHES } from "../../scripts/build-worker-production.mjs";
const env = { ELESFIT_ENVIRONMENT: "production" }, all = Object.keys(SWITCHES).join(",");

test("producción sale con todo apagado, sin tareas y sin secretos", () => {
  const c = config({ ...env, FIREBASE_SERVICE_ACCOUNT_JSON: "nunca-copiar" });
  assert.equal(c.name, "elesfit-90-api");
  const flags = Object.entries(c.vars).filter(([k]) => k.endsWith("_ENABLED"));
  assert.ok(flags.length >= 12); assert.ok(flags.every(([, v]) => v === "false"));
  assert.deepEqual(c.triggers.crons, []); assert.equal(c.routes, undefined); assert.equal(c.workers_dev, false);
  assert.equal(new Set(c.ratelimits.map((r) => r.namespace_id)).size, 6);
  assert.ok(c.ratelimits.every((r) => !r.namespace_id.startsWith("20261201")));
  assert.doesNotMatch(JSON.stringify(c), /nunca-copiar/);
});
test("cada interruptor prende solo su grupo y la comunidad trae su limpieza", () => {
  const c = config({ ...env, ELESFIT_PRODUCTION_SWITCHES: "comunidad" });
  assert.equal(c.vars.COMMUNITY_PURGE_ENABLED, "true"); assert.equal(c.vars.EPS_DAILY_ENABLED, "false"); assert.deepEqual(c.triggers.crons, ["30 7 * * *"]);
  const full = config({ ...env, ELESFIT_PRODUCTION_SWITCHES: all });
  for (const flag of ["BASELINE_PHOTOS_ENABLED", "MP_SANDBOX_ENABLED", "ELESFIT_E02_ENABLED", "WITHDRAWAL_FORM_ENABLED", "PHOTO_AUTO_REVIEW_ENABLED"]) assert.equal(full.vars[flag], "false");
  assert.deepEqual(full.triggers.crons, ["0 9 * * *", "30 7 * * *"]);
});
test("rechaza mezclas con la prueba, nombres desconocidos y ranking diario incompleto", () => {
  assert.throws(() => config({})); assert.throws(() => config({ ELESFIT_ENVIRONMENT: "staging" }));
  assert.throws(() => config({ ...env, ELESFIT_STAGING_TEST_START_1: "2027-01-11" }));
  assert.throws(() => config({ ...env, ELESFIT_PRODUCTION_SWITCHES: "cobros" }));
  assert.throws(() => config({ ...env, ELESFIT_PRODUCTION_SWITCHES: "ranking-diario" }));
});
test("el paquete solo responde en su dirección y con sus datos", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "ef-worker-prod-"));
  try {
    await mkdir(path.join(root, "backend")); await mkdir(path.join(root, "mapa/data"), { recursive: true });
    for (const f of ["backend/lib", "backend/routes.js", "backend/cloudflare-worker.js", "mapa/data/weekly-progress-sync.js", "mapa/data/progress-repository.js", "mapa/data/racha.js", "firestore.rules", "storage.rules"]) await cp(new URL(`../../${f}`, import.meta.url), path.join(root, f), { recursive: true });
    const { output, vars } = await buildWorkerProduction({ env, rootDir: root });
    const worker = (await import(pathToFileURL(path.join(output, "backend/cloudflare-worker.js")))).default;
    const health = (host, extra = {}) => worker.fetch(new Request(`https://${host}/health`), { ...vars, ...extra }).then((r) => r.status);
    assert.equal(await health("api.elesfit.com.ar"), 200);
    assert.equal(await health("api-staging.elesfit.com.ar"), 503);
    assert.equal(await health("api.elesfit.com.ar", { FIREBASE_PROJECT_ID: "elesfit-90-staging" }), 503);
    assert.equal(await health("api.elesfit.com.ar", { ELESFIT_ENVIRONMENT: "staging" }), 503);
    // Sin claves cargadas, una ruta real no puede funcionar a medias.
    const login = await worker.fetch(new Request("https://api.elesfit.com.ar/auth/login", { method: "POST", headers: { Origin: "https://elesfit.com.ar", "content-type": "application/json" }, body: "{}" }), vars);
    assert.ok(login.status >= 400);
    assert.match(await readFile(path.join(output, "firestore.rules"), "utf8"), /timestamp.date\(2027, 2, 1\)/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
