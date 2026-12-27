import test from "node:test";
import assert from "node:assert/strict";
import { mountLegacyApp } from "../legacy-app.js";

test("legacy map module can be imported without executing the app", () => {
  assert.equal(typeof mountLegacyApp, "function");
});

test("legacy map refuses to mount without a Worker authorization", () => {
  assert.throws(() => mountLegacyApp({ uid: "participant-a", authorization: null }), /autorización válida/);
  assert.throws(() => mountLegacyApp({ uid: "participant-a", authorization: { authorized: true, editionId: "OTHER" } }), /autorización válida/);
});

test("legacy storage is namespaced by authenticated UID and edition", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(source, /elesfit-mapa-v1:\$\{firebaseProjectId\}:\$\{uid\}:\$\{editionId\}/);
  assert.match(source, /elesfit-fotos:\$\{firebaseProjectId\}:\$\{uid\}:\$\{editionId\}/);
  assert.doesNotMatch(source, /script\.google\.com\/macros/);
  assert.doesNotMatch(source, /flushUploads|askShare\(/);
});

test("production service worker never deletes the staging cache namespace", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(source, /key\.startsWith\("reto90-"\) && !key\.startsWith\("reto90-staging-"\)/);
});

test("native step counter confirms Android service readiness before showing success", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(source, /for\(let attempt=0;attempt<\(required\?16:1\)&&currentDay\(\);attempt\+\+\)/);
  assert.match(source, /value\.running===true/);
  assert.match(source, /if\(!ready\|\|!currentDay\(\)\)\{if\(required\)throw new Error\("Android no pudo confirmar/);
  assert.match(source, /await attachNativeReader\(i,true\);\s*toast\("Contador nativo activo/);
});

test("native Android plugin isolates reads and logout from other participant namespaces", async () => {
  const { readFile } = await import("node:fs/promises");
  const plugin = await readFile(new URL("../../native/plugin/android/com/elesfit/reto90/steps/StepCounterPlugin.java", import.meta.url), "utf8");
  const service = await readFile(new URL("../../native/plugin/android/com/elesfit/reto90/steps/StepCounterService.java", import.meta.url), "utf8");
  assert.match(plugin, /if \(!StepCounterService\.isActiveNamespace\(getContext\(\), name\)\)/);
  assert.match(plugin, /StepCounterService\.clearActiveNamespace\(getContext\(\), requestedNamespace\)/);
  assert.match(service, /registered = sensorManager\.registerListener\(this, sensor, SensorManager\.SENSOR_DELAY_NORMAL\)/);
  assert.match(service, /if \(!registered\)/);
  assert.match(service, /stopSelf\(startId\)/);
  assert.doesNotMatch(service, /stopSelf\(\);/);
  assert.match(service, /getSharedPreferences\(namespace, Context\.MODE_PRIVATE\)[\s\S]*?putBoolean\("running", false\)\.commit\(\)/);
});

test("native step counter resets its daily baseline without crediting an ambiguous midnight delta", async () => {
  const { readFile } = await import("node:fs/promises");
  const service = await readFile(new URL("../../native/plugin/android/com/elesfit/reto90/steps/StepCounterService.java", import.meta.url), "utf8");
  assert.match(service, /if \(!today\.equals\(saved\)\) \{[\s\S]*?total = 0;[\s\S]*?last = raw;/);
  assert.match(service, /ambiguous[\s\S]*?cross-midnight delta/);
  assert.doesNotMatch(service, /clearStoredSession/);
  assert.match(service, /invalid\/stale start request[\s\S]*?never[\s\S]*?clear the active marker/);
  assert.match(service, /if \(namespace != null\) clearActiveNamespace\(this, namespace\)/);
});

test("photo UI never promises automatic upload while remote storage is unavailable", async () => {
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(app, /Las fotos quedan guardadas en este dispositivo/);
  assert.match(app, /No hay sincronización automática activa/);
  assert.doesNotMatch(app + html, /Enviar mis fotos a Leandro automáticamente|le llegan solas a Leandro|carpeta privada de Leandro/);
});

test("local photo processing enforces bounded input and releases resources on unmount", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(source, /MAX_PHOTO_INPUT_BYTES = 20 \* 1024 \* 1024/);
  assert.match(source, /MAX_PHOTO_OUTPUT_BYTES = 8 \* 1024 \* 1024/);
  assert.match(source, /MAX_PHOTO_PIXELS = 40_000_000/);
  assert.match(source, /\["image\/jpeg", "image\/png", "image\/webp"\]\.includes\(file\.type\)/);
  assert.match(source, /bmp\.close\?\.\(\)/);
  assert.match(source, /URL\.revokeObjectURL\(url\)/);
  assert.match(source, /if \(dbp\) \(await dbp\)\.close\(\)/);
});

test("ranking cutover cannot display or submit legacy scores", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(source, /getRankingLeaderboard\(|syncRankingProgress\(/);
  assert.doesNotMatch(source, /RANKING EPS EN PREPARACIÓN|EPS · EN PREPARACIÓN/, "sin jerga interna para el participante");
  assert.match(source, /function rankStage\(\)/);
  for (const t of ["El ranking arranca el", "Tu puntaje ya va sumando", "El podio se descubre el", "Estamos revisando los registros", "Tabla provisional", "Resultado final"]) assert.ok(source.includes(t), t);
  assert.match(source, /if\(d<=90\)[^\n]*on\(98\)/, "la tabla del grupo se anuncia para el día 98 (10/5 en E01)");
  assert.match(source, /podio\(\[\],stage\)/, "sin resultados publicados el podio muestra siluetas");
  assert.match(source, /10\.000 puntos/);
  assert.doesNotMatch(html, /sistema EPS/);
  assert.doesNotMatch(html, /40%<\/b> fotos y medidas/);
  assert.doesNotMatch(source, /Sin captura, la semana no suma/);
});
