import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { pushKey, pushPath, savePush, sendDuePush, validEndpoint } from "../lib/push-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import worker from "../cloudflare-worker.js";

const T = Date.parse("2027-02-10T21:01:00Z"), H = 36e5, FIN = "https://web.push.apple.com/direccion-ficticia";
// Clave de un solo uso: se crea en cada corrida.
const par = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", PUSH_ENABLED: "true", PUSH_VAPID_JWK: JSON.stringify(await webcrypto.subtle.exportKey("jwk", par.privateKey)) };
function memoria({ ok = true, status = 201, ultimo = "" } = {}) {
  const docs = new Map(), mandados = []; let t = 0;
  return { docs, mandados, d: { dependencies: {
    authorize: async () => ok ? { ok: true, uid: "user-ficticio-1", groupId: "ene27" } : { ok: false, status: 403 },
    getPrivateDocument: async (_e, p) => docs.get(p) || null,
    listPrivateDocuments: async () => ({ documents: [...docs].map(([p, x]) => ({ name: `x/documents/${p}`, ...x })) }),
    commitPrivateWrites: async (_e, ws) => { for (const w of ws) { const c = docs.get(w.path); if (w.mode === "delete") { docs.delete(w.path); continue; } if ((w.mode === "create" && c) || (w.mode === "update" && c?.updateTime !== w.updateTime)) return { committed: false }; docs.set(w.path, { updateTime: `t${++t}`, fields: { ...c?.fields, ...w.fields } }); } return { committed: true }; },
    firestoreFields, latestChannelMessage: async () => ({ ok: true, id: ultimo }), now: () => T,
    fetchImpl: async (url, o) => { mandados.push({ url, o }); return { ok: status < 300, status }; } } } };
}
const base = { endpoint: FIN, horas: [T - 6e4, T + 24 * H], canal: false, visto: "" };

test("avisos de iPhone: apagados sin interruptor o sin clave", async () => {
  for (const e of [{ ...env, PUSH_ENABLED: "false" }, { ...env, PUSH_VAPID_JWK: undefined }, { ...env, PUSH_VAPID_JWK: "{}" }, { ...env, FIREBASE_PROJECT_ID: "otro" }]) {
    assert.equal(pushKey(e).ok, false); assert.equal((await savePush(e, "t", base, memoria().d)).status, 404);
    const c = []; await worker.scheduled({ cron: "1 * * * *" }, e, { waitUntil: () => c.push(1) }); assert.deepEqual(c, []);
  }
  assert.equal(Buffer.from(pushKey(env).clave, "base64url").length, 65);
});
test("avisos de iPhone: solo direcciones de los servicios de avisos y datos exactos", async () => {
  for (const u of ["http://web.push.apple.com/x", "https://web.push.apple.com.malo.test/x", "https://localhost/x", "https://a@web.push.apple.com/x", "https://web.push.apple.com:8443/x", "", null]) assert.equal(validEndpoint(u), false, String(u));
  assert.ok(validEndpoint(FIN));
  for (const x of [null, {}, { ...base, texto: "x" }, { ...base, horas: ["1"] }, { ...base, horas: Array(25).fill(T) }, { ...base, horas: [T + 30 * 24 * H] }, { ...base, visto: "a b" }]) assert.equal((await savePush(env, "t", x, memoria().d)).status, 400);
  assert.equal((await savePush(env, "t", base, memoria({ ok: false }).d)).status, 403);
});
test("avisos de iPhone: avisa una sola vez, sin texto y con firma válida", async () => {
  const { docs, mandados, d } = memoria(); await savePush(env, "t", base, d);
  assert.deepEqual(Object.keys(docs.get(pushPath("user-ficticio-1")).fields).sort(), ["canal", "endpoint", "groupId", "horas", "updatedAt", "visto"]);
  assert.deepEqual(await sendDuePush(env, d), { enviados: 1, borrados: 0 }); assert.deepEqual(await sendDuePush(env, d), { enviados: 0, borrados: 0 });
  const { url, o } = mandados[0]; assert.equal(url, FIN); assert.equal(o.body, undefined); assert.equal(mandados.length, 1);
  const [, jwt, k] = o.headers.Authorization.match(/^vapid t=(\S+), k=(\S+)$/), [h, c, f] = jwt.split("."); assert.equal(k, pushKey(env).clave);
  assert.ok(await webcrypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, par.publicKey, Buffer.from(f, "base64url"), Buffer.from(`${h}.${c}`)));
  const p = JSON.parse(Buffer.from(c, "base64url")); assert.equal(p.aud, "https://web.push.apple.com"); assert.ok(p.exp > T / 1000 && p.exp <= T / 1000 + 86400);
});
test("avisos de iPhone: mensaje nuevo del canal, dirección vencida y apagado", async () => {
  let m = memoria({ ultimo: "b2" }); await savePush(env, "t", { ...base, horas: [], canal: true, visto: "a1" }, m.d);
  assert.equal((await sendDuePush(env, m.d)).enviados, 1); assert.equal((await sendDuePush(env, m.d)).enviados, 0);
  m = memoria({ ultimo: "b2" }); await savePush(env, "t", { ...base, horas: [], canal: true, visto: "" }, m.d); assert.equal((await sendDuePush(env, m.d)).enviados, 0, "sin saber qué leyó, no molesta");
  m = memoria(); await savePush(env, "t", { ...base, horas: [T - 5 * H] }, m.d); assert.equal((await sendDuePush(env, m.d)).enviados, 0, "muy tarde no avisa");
  m = memoria({ status: 410 }); await savePush(env, "t", base, m.d); assert.deepEqual(await sendDuePush(env, m.d), { enviados: 0, borrados: 1 }); assert.equal(m.docs.size, 0);
  m = memoria(); await savePush(env, "t", base, m.d); assert.equal((await savePush(env, "t", { borrar: true }, m.d)).ok, true); assert.equal(m.docs.size, 0);
});
