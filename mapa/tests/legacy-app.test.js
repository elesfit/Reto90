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
  assert.match(source, /for\(let attempt=0;attempt<16;attempt\+\+\)/);
  assert.match(source, /value\.running===true/);
  assert.match(source, /if\(!ready\)throw new Error\("Android no pudo confirmar/);
  assert.match(source, /await attachNativeReader\(i\);\s*toast\("Contador nativo activo/);
});
