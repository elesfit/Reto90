import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleApiRequest } from "../routes.js";

const origin = "https://elesfit.com.ar";
const staging = { ELESFIT_ENVIRONMENT: "staging", EDITION_LIMITER: { limit: async () => ({ success: true }) } };
const auth = { Authorization: `Bearer ${"a".repeat(100)}` };
const req = (path, { host = "api-staging.elesfit.com.ar", method = "GET", headers = auth, body } = {}) =>
  new Request(`https://${host}${path}`, { method,
    headers: { Origin: origin, ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });

test("comunidad: solo en staging, con sesión y limitador compartido", async () => {
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { host: "api.elesfit.com.ar" }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed"), { ELESFIT_ENVIRONMENT: "production" })).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { headers: {} }), staging)).status, 401);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed"), { ELESFIT_ENVIRONMENT: "staging" })).status, 503, "sin limitador falla cerrado");
});

test("comunidad: rutas, métodos y parámetros acotados", async () => {
  assert.equal((await handleApiRequest(req("/v1/reto90/community/otra"), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { method: "POST", body: {} }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed?x=12345678"), staging)).status, 400);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/comments"), staging)).status, 400, "falta post");
  assert.equal((await handleApiRequest(req("/v1/reto90/community/comments?post=../../x"), staging)).status, 400);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/comments?post=abcdefgh&post=abcdefgh"), staging)).status, 400);
  const big = await handleApiRequest(req("/v1/reto90/community/post", { method: "POST", body: { kind: "mensaje", text: "x".repeat(3000) } }), staging);
  assert.equal(big.status, 400);
});

test("las reglas de Firestore niegan el acceso directo a la comunidad", () => {
  const rules = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
  assert.match(rules, /match \/communityGroups\/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rules, /match \/communityMembers\/\{uid\} \{\s*allow read, write: if false;/);
  assert.match(rules, /match \/communityReview\/\{key\} \{\s*allow read, write: if false;/);
  // El perfil de comunidad no va en participants: su lectura propia tiene una lista cerrada de campos.
  assert.doesNotMatch(rules, /'community[A-Za-z]*'/);
});

test("revisión de reportes: solo staging, con sesión, limitador de admin y sin parámetros", async () => {
  const admin = { ELESFIT_ENVIRONMENT: "staging", ADMIN_LIMITER: { limit: async () => ({ success: true }) } };
  assert.equal((await handleApiRequest(req("/admin/community/reports", { host: "api.elesfit.com.ar" }), admin)).status, 404);
  assert.equal((await handleApiRequest(req("/admin/community/reports", { headers: {} }), admin)).status, 401);
  assert.equal((await handleApiRequest(req("/admin/community/reports"), { ELESFIT_ENVIRONMENT: "staging" })).status, 503);
  assert.equal((await handleApiRequest(req("/admin/community/reports?x=1"), admin)).status, 400);
  assert.equal((await handleApiRequest(req("/admin/community/resolve", { method: "POST", body: { key: "ene27.abcdefgh", decision: "volar", reason: "x" } }), admin)).status, 400);
});
