import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleApiRequest } from "../routes.js";

const origin = "https://elesfit.com.ar";
const staging = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", EDITION_LIMITER: { limit: async () => ({ success: true }) } };
const auth = { Authorization: `Bearer ${"a".repeat(100)}` };
const req = (path, { host = "api-staging.elesfit.com.ar", method = "GET", headers = auth, body } = {}) =>
  new Request(`https://${host}${path}`, { method,
    headers: { Origin: origin, ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });

test("comunidad: solo en staging, con sesión y limitador compartido", async () => {
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { host: "api.elesfit.com.ar" }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed"), { ELESFIT_ENVIRONMENT: "production" })).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { headers: {} }), staging)).status, 401);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed"), { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" })).status, 503, "sin limitador falla cerrado");
});

test("comunidad: rutas, métodos y parámetros acotados", async () => {
  assert.equal((await handleApiRequest(req("/v1/reto90/community/otra"), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed", { method: "POST", body: {} }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed?x=12345678"), staging)).status, 400);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/feed?after=..%2F..%2Fotra"), staging)).status, 400);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/person?after=12345678"), staging)).status, 400, "el opcional no reemplaza al obligatorio");
  assert.equal((await handleApiRequest(req("/v1/reto90/community/chispas", { method: "POST", body: {} }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/chispas?x=12345678"), staging)).status, 400);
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
  assert.match(rules, /match \/communityPhotoReview\/\{post\} \{\s*allow read, write: if false;/);
  // El perfil de comunidad no va en participants: su lectura propia tiene una lista cerrada de campos.
  assert.doesNotMatch(rules, /'community[A-Za-z]*'/);
});

test("revisión de reportes: solo staging, con sesión, limitador de admin y sin parámetros", async () => {
  const admin = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", ADMIN_LIMITER: { limit: async () => ({ success: true }) } };
  assert.equal((await handleApiRequest(req("/admin/community/reports", { host: "api.elesfit.com.ar" }), admin)).status, 404);
  assert.equal((await handleApiRequest(req("/admin/community/reports", { headers: {} }), admin)).status, 401);
  assert.equal((await handleApiRequest(req("/admin/community/reports"), { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" })).status, 503);
  assert.equal((await handleApiRequest(req("/admin/community/reports?x=1"), admin)).status, 400);
  assert.equal((await handleApiRequest(req("/admin/community/resolve", { method: "POST", body: { key: "ene27.abcdefgh", decision: "volar", reason: "x" } }), admin)).status, 400);
});

test("fotos y edición: tamaños y parámetros acotados", async () => {
  assert.equal((await handleApiRequest(req("/v1/reto90/community/photo"), staging)).status, 400, "falta post");
  assert.equal((await handleApiRequest(req("/v1/reto90/community/photo", { host: "api.elesfit.com.ar" }), staging)).status, 404);
  assert.equal((await handleApiRequest(req("/v1/reto90/community/comments/edit?post=abcdefgh", { method: "POST", body: { text: "hola" } }), staging)).status, 400, "falta comment");
  const huge = await handleApiRequest(req("/v1/reto90/community/post", { method: "POST", body: { kind: "mensaje", photo: "A".repeat(500 * 1024) } }), staging);
  assert.equal(huge.status, 400, "más de 480 KB se corta antes de procesar");
  const bad = await handleApiRequest(req("/v1/reto90/community/post", { method: "POST", body: { kind: "mensaje", photo: "AAAA" } }), staging);
  assert.equal(bad.status, 400, "una foto que no es JPEG se rechaza antes de autorizar");
});

test("aprobación de fotos: solo staging, con sesión, limitador de admin y parámetros fijos", async () => {
  const admin = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", ADMIN_LIMITER: { limit: async () => ({ success: true }) } };
  assert.equal((await handleApiRequest(req("/admin/community/photos", { host: "api.elesfit.com.ar" }), admin)).status, 404);
  assert.equal((await handleApiRequest(req("/admin/community/photos", { headers: {} }), admin)).status, 401);
  assert.equal((await handleApiRequest(req("/admin/community/photos"), { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" })).status, 503);
  assert.equal((await handleApiRequest(req("/admin/community/photos?x=1"), admin)).status, 400);
  assert.equal((await handleApiRequest(req("/admin/community/photo"), admin)).status, 400);
  assert.equal((await handleApiRequest(req("/admin/community/photo?post=../x"), admin)).status, 400);
  assert.equal((await handleApiRequest(req("/admin/community/photo-decision", { method: "POST", body: { post: "abcdefgh", decision: "volar", reason: "xx" } }), admin)).status, 400);
});

test("la tarea diaria de borrado solo corre en staging", async () => {
  const worker = (await import("../cloudflare-worker.js")).default;
  const calls = [];
  await worker.scheduled({}, { ELESFIT_ENVIRONMENT: "production" }, { waitUntil: (p) => calls.push(p) });
  assert.equal(calls.length, 0);
  const rules = readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8");
  assert.match(rules, /match \/communityLeaving\/\{uid\} \{\s*allow read, write: if false;/);
  assert.match(rules, /match \/communityMembers\/\{uid\}\/trail\/\{entry\} \{\s*allow read, write: if false;/);
});

test("post: plantillas no admiten versiones desconocidas ni etiquetas",async()=>{
  for(const extra of [{templateVersion:7},{text:"<i>gané</i>"},{rank:1}]) {
    const body={kind:"mensaje",templateId:"R01",templateVersion:1,templateEdition:"ene27",
      audience:"amigos",requestId:"5".repeat(32),photo:"AAAA",...extra};
    assert.equal((await handleApiRequest(req("/v1/reto90/community/post",{method:"POST",body}),staging)).status,400);
  }
});
