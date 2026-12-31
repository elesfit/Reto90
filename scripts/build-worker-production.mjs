// Arma el paquete del Worker de PRODUCCIÓN en una carpeta nueva. No publica nada ni lee secretos.
// Todas las funciones salen apagadas. Para prender una hay que nombrarla en
// ELESFIT_PRODUCTION_SWITCHES (separadas por coma), con el OK de Leandro.
import { mkdtemp, mkdir, cp, readFile, writeFile, realpath } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const defaultRoot = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
export const PRODUCTION = Object.freeze({ worker: "elesfit-90-api", project: "elesfit-90", host: "api.elesfit.com.ar" });
const LIMITS = { REGISTER_LIMITER: 10, LOGIN_LIMITER: 8, RECOVERY_LIMITER: 4, EDITION_LIMITER: 60, RANKING_LIMITER: 60, ADMIN_LIMITER: 30 };
// Contadores propios: los de la prueba son 2026120101 a 2026120106.
const NAMESPACES = Object.freeze({ REGISTER_LIMITER: "2027010101", LOGIN_LIMITER: "2027010102", RECOVERY_LIMITER: "2027010103", EDITION_LIMITER: "2027010104", RANKING_LIMITER: "2027010105", ADMIN_LIMITER: "2027010106" });
// Cada nombre prende un grupo completo: la comunidad nunca abre sin su limpieza diaria.
export const SWITCHES = Object.freeze({
  respaldo: ["WEEKLY_SYNC_ENABLED", "BASELINE_SYNC_ENABLED"],
  ranking: ["EPS_RANKING_ENABLED"],
  "ranking-diario": ["EPS_DAILY_ENABLED"],
  comunidad: ["COMMUNITY_ENABLED", "COMMUNITY_PURGE_ENABLED"],
  avisos: ["REGISTRATION_NOTICE_ENABLED"],
});
const SIEMPRE_APAGADAS = ["BASELINE_PHOTOS_ENABLED", "PHOTO_AUTO_REVIEW_ENABLED", "MP_SANDBOX_ENABLED", "ELESFIT_E02_ENABLED", "WITHDRAWAL_FORM_ENABLED"];
export const REQUIRED_SECRETS = Object.freeze(["FIREBASE_SERVICE_ACCOUNT_JSON", "FIREBASE_WEB_API_KEY", "ADMIN_UID_ALLOWLIST"]);

export function makeWorkerProductionConfig(env = {}) {
  if (env.ELESFIT_ENVIRONMENT !== "production") throw Error("El armado de producción requiere pedirlo de forma explícita");
  if (Object.keys(env).some((key) => key.startsWith("ELESFIT_STAGING_") && String(env[key]).trim())) throw Error("Hay configuración de prueba en el armado de producción");
  const on = String(env.ELESFIT_PRODUCTION_SWITCHES || "").split(",").map((name) => name.trim()).filter(Boolean);
  for (const name of on) if (!Object.hasOwn(SWITCHES, name)) throw Error(`Interruptor desconocido: ${name}`);
  if (on.includes("ranking-diario") && !["ranking", "respaldo"].every((name) => on.includes(name))) throw Error("El ranking diario necesita también ranking y respaldo");
  const vars = { ELESFIT_ENVIRONMENT: "production", FIREBASE_PROJECT_ID: PRODUCTION.project };
  for (const [name, flags] of Object.entries(SWITCHES)) for (const flag of flags) vars[flag] = String(on.includes(name));
  for (const flag of SIEMPRE_APAGADAS) vars[flag] = "false";
  const crons = [...(on.includes("ranking-diario") ? ["0 9 * * *"] : []), ...(on.includes("comunidad") ? ["30 7 * * *"] : [])];
  return { name: PRODUCTION.worker, main: "backend/cloudflare-worker.js", compatibility_date: "2026-12-01", workers_dev: false, preview_urls: false, vars,
    ratelimits: Object.keys(LIMITS).map((name) => ({ name, namespace_id: NAMESPACES[name], simple: { limit: LIMITS[name], period: 60 } })), triggers: { crons } };
}

export async function buildWorkerProduction({ env = process.env, rootDir = defaultRoot } = {}) {
  const config = makeWorkerProductionConfig(env), root = await realpath(rootDir);
  const policy = await readFile(path.join(root, "backend/lib/platform-policy.js"), "utf8"), rules = await readFile(path.join(root, "firestore.rules"), "utf8");
  if (!policy.includes('"2027-02-01T03:00:00.000Z"') || !rules.includes("timestamp.date(2027, 2, 1)")) throw Error("El calendario no es el del reto oficial (1/2/2027)");
  const output = await mkdtemp(path.join(root, ".worker-production-build-"));
  await mkdir(path.join(output, "backend")); await mkdir(path.join(output, "mapa", "data"), { recursive: true });
  await cp(path.join(root, "backend", "lib"), path.join(output, "backend", "lib"), { recursive: true });
  await cp(path.join(root, "backend", "routes.js"), path.join(output, "backend", "routes.js"));
  for (const name of ["weekly-progress-sync.js", "progress-repository.js", "racha.js"]) await cp(path.join(root, "mapa", "data", name), path.join(output, "mapa", "data", name));
  const entry = await readFile(path.join(root, "backend", "cloudflare-worker.js"), "utf8"), start = "async fetch(request, env, ctx) {";
  if (entry.split(start).length !== 2) throw Error("Cambió la entrada del Worker; revisar la protección");
  const guard = `\n    if (env?.ELESFIT_ENVIRONMENT !== "production" || env?.FIREBASE_PROJECT_ID !== "${PRODUCTION.project}" || new URL(request.url).hostname !== "${PRODUCTION.host}") return new Response("Production configuration mismatch", { status: 503 });\n`;
  await writeFile(path.join(output, "backend", "cloudflare-worker.js"), entry.replace(start, start + guard));
  for (const name of ["firestore.rules", "storage.rules"]) await cp(path.join(root, name), path.join(output, name));
  await writeFile(path.join(output, "wrangler.json"), JSON.stringify(config, null, 2) + "\n");
  await writeFile(path.join(output, "package.json"), '{"private":true,"type":"module"}\n');
  return { output, name: config.name, vars: config.vars, crons: config.triggers.crons };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { console.log(JSON.stringify(await buildWorkerProduction(), null, 2)); }
  catch (error) { console.error(`Armado de producción detenido: ${error.message}`); process.exitCode = 1; }
}
