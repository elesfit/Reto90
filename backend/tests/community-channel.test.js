import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";
import { setCommunityProfile, readCommunityFeed, createCommunityPost, readCommunityComments, addCommunityComment, deleteCommunityComment,
  editCommunityComment, setCommunityFuerza, setChannelReaction, changeCommunityRelation, getCommunityProfile, SPACE_PATH, CLEANUP_PATH, memberPath, fieldsOf } from "../lib/community-service.js";
import { latestChannelMessage, readCommunityChannel, listChannelMessages, publishChannelMessage, deleteChannelMessage } from "../lib/community-channel-service.js";
import { drainCommunityCleanup, purgeExpiredCommunityMembers } from "../lib/community-purge.js";
import { handleApiRequest } from "../routes.js";

// Firestore en memoria con las mismas condiciones que el commit real.
function world() {
  const docs = new Map(); let tick = 0, n = 0, clock = Date.parse("2027-02-03T12:00:00Z");
  const put = (path, fields) => docs.set(path, { name: `x/${path}`, updateTime: `t${++tick}`, fields });
  const db = {
    getPrivateDocument: async (_e, path) => (docs.get(path) ? structuredClone(docs.get(path)) : null),
    batchGetPrivateDocuments: async (_e, paths) => new Map(paths.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
    commitPrivateWrites: async (_e, writes) => {
      assert.equal(new Set(writes.map((w) => w.path)).size, writes.length, "Firestore no admite dos escrituras al mismo documento");
      for (const w of writes) { const cur = docs.get(w.path); if ((w.mode === "create" && cur) || (w.mode === "update" && cur?.updateTime !== w.updateTime)) return { committed: false }; }
      for (const w of writes) { if (w.mode === "delete") docs.delete(w.path); else put(w.path, { ...(w.mode === "update" ? docs.get(w.path).fields : {}), ...w.fields }); }
      return { committed: true };
    },
    listPrivateDocuments: async (_e, col, size) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1).sort().slice(0, size).map((p) => docs.get(p)) }),
  };
  for (const uid of ["ana", "beto", "caro"]) put(`participants/${uid}`, firestoreFields({ accountStatus: "active" }));
  const base = { ...db, firestoreFields, now: () => (clock += 1000), random: (len) => `r${++n}`.padEnd(len, "x") };
  const as = (uid, groupId = "ene27") => ({ dependencies: { ...base, authorize: async () => ({ ok: true, uid, groupId }) } });
  const admin = (actor = "jefe") => ({ dependencies: { ...base, authorizeAdmin: async () => actor, auditId: () => "audit" + (++n) } });
  return { docs, db, as, admin, base, advance: (d) => { clock += d; } };
}
const E = {};
async function group() {
  const w = world(), who = {};
  for (const [uid, name] of [["ana", "Ana"], ["beto", "Beto"], ["caro", "Caro"]]) who[uid] = (await setCommunityProfile(E, "ok", { consent: true, displayName: name }, w.as(uid))).handle;
  const post = (await createCommunityPost(E, "ok", { kind: "mensaje", text: "Hola" }, w.as("ana"))).post.id;
  return { ...w, who, post };
}

test("reacciones: una por persona, cambiar no duplica y el total sigue siendo «fuerza»", async () => {
  const w = await group(), go = (uid, body) => setCommunityFuerza(E, "ok", w.post, body, w.as(uid));
  assert.deepEqual(await go("beto", { on: true, kind: "fuego" }), { ok: true, on: true, fuerza: 1, reaction: "fuego", reactions: { fuerza: 0, fuego: 1, aplauso: 0, crack: 0, abrazo: 0, risa: 0 } });
  assert.deepEqual((await go("beto", { on: true, kind: "aplauso" })).reactions, { fuerza: 0, fuego: 0, aplauso: 1, crack: 0, abrazo: 0, risa: 0 });
  assert.equal((await go("beto", { on: true })).reaction, "aplauso", "una app vieja que no manda el tipo no pisa la reacción");
  assert.deepEqual((await go("caro", { on: true })).reactions, { fuerza: 1, fuego: 0, aplauso: 1, crack: 0, abrazo: 0, risa: 0 });
  const seen = (await readCommunityFeed(E, "ok", w.as("beto"))).posts[0];
  assert.equal(seen.fuerza, 2); assert.equal(seen.myFuerza, true); assert.equal(seen.myReaction, "aplauso");
  const alentador = (await getCommunityProfile(E, "ok", w.as("beto"))).badges.find((b) => b.id === "alentador");
  assert.equal(alentador.progress, 1, "cambiar de reacción no suma otra vez");
  assert.deepEqual(await go("beto", { on: false }), { ok: true, on: false, fuerza: 1, reaction: null, reactions: { fuerza: 1, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 } });
  assert.equal((await go("ana", { on: true, kind: "fuego" })).status, 400, "no vale a lo propio");
  await assert.rejects(go("beto", { on: true, kind: "odio" }), /inválida/);
  await assert.rejects(go("beto", { on: true, kind: "fuego", comment: "abcdefgh" }), /inválida/);
});

test("reacciones: abrazo y risa se suman, se cambian y se sacan como las demás", async () => {
  const w = await group(), go = (uid, body) => setCommunityFuerza(E, "ok", w.post, body, w.as(uid));
  const none = { fuerza: 0, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 };
  assert.deepEqual(await go("beto", { on: true, kind: "abrazo" }), { ok: true, on: true, fuerza: 1, reaction: "abrazo", reactions: { ...none, abrazo: 1 } });
  assert.deepEqual((await go("caro", { on: true, kind: "risa" })).reactions, { ...none, abrazo: 1, risa: 1 });
  assert.equal((await readCommunityFeed(E, "ok", w.as("caro"))).posts[0].myReaction, "risa");
  const changed = await go("beto", { on: true, kind: "risa" });
  assert.equal(changed.fuerza, 2); assert.deepEqual(changed.reactions, { ...none, risa: 2 });
  assert.deepEqual((await go("caro", { on: false })).reactions, { ...none, risa: 1 });
  assert.deepEqual((await go("beto", { on: false })).reactions, none);
});

test("reacciones: los «fuerza» guardados antes, sin tipo, siguen contando", async () => {
  const w = await group(), path = `${SPACE_PATH}/posts/${w.post}/fuerza/beto`;
  await setCommunityFuerza(E, "ok", w.post, { on: true }, w.as("beto"));
  delete w.docs.get(path).fields.kind;
  assert.equal((await readCommunityFeed(E, "ok", w.as("beto"))).posts[0].myReaction, "fuerza");
  assert.deepEqual((await setCommunityFuerza(E, "ok", w.post, { on: true, kind: "crack" }, w.as("beto"))).reactions, { fuerza: 0, fuego: 0, aplauso: 0, crack: 1, abrazo: 0, risa: 0 });
});

test("reacciones: si otra persona reacciona en el medio, reintenta y no pierde ninguna", async () => {
  const w = await group(), dep = w.as("beto").dependencies; let once = true;
  const real = dep.commitPrivateWrites;
  dep.commitPrivateWrites = async (e, writes) => { if (once) { once = false; await setCommunityFuerza(E, "ok", w.post, { on: true, kind: "fuego" }, w.as("caro")); } return real(e, writes); };
  const r = await setCommunityFuerza(E, "ok", w.post, { on: true, kind: "fuego" }, { dependencies: dep });
  assert.equal(r.fuerza, 2); assert.equal(r.reactions.fuego, 2);
});

test("respuestas: citan el original y nunca muestran lo borrado, oculto o bloqueado", async () => {
  const w = await group(), say = (uid, text, reply) => addCommunityComment(E, "ok", w.post, { text, ...(reply ? { reply } : {}) }, w.as(uid));
  const read = async (uid) => (await readCommunityComments(E, "ok", w.post, w.as(uid))).comments;
  const first = (await say("beto", "¿Qué rutina hiciste?")).comment;
  const answer = (await say("ana", "La A", first.id)).comment;
  assert.deepEqual(answer.reply, { id: first.id, name: "Beto", text: "¿Qué rutina hiciste?" });
  await editCommunityComment(E, "ok", w.post, first.id, { text: "¿Hiciste la A o la B?" }, w.as("beto"));
  assert.equal((await read("caro"))[1].reply.text, "¿Hiciste la A o la B?", "la cita sigue al original editado");
  assert.doesNotMatch(JSON.stringify(await read("caro")), /"(ana|beto|caro)"|replyTo/, "sin uids");
  await changeCommunityRelation(E, "ok", { who: w.who.beto, action: "bloquear" }, w.as("caro"));
  assert.deepEqual((await read("caro")).map((k) => k.reply), [{ gone: true }], "quien bloqueó no lo ve ni citado");
  assert.equal((await say("caro", "Yo también", first.id)).status, 404, "tampoco puede responderle");
  await deleteCommunityComment(E, "ok", w.post, first.id, w.as("beto"));
  assert.deepEqual((await read("ana"))[0].reply, { gone: true });
  assert.ok(![...w.docs.entries()].some(([p, d]) => p.includes("/comments/") && JSON.stringify(d.fields).includes("¿Hiciste")), "no queda copia del texto borrado");
  assert.equal((await say("ana", "Hola", first.id)).status, 404);
  await assert.rejects(say("ana", "Hola", "../x"), /inválida/);
  const long = (await say("beto", "a".repeat(200))).comment, q = (await say("ana", "ok", long.id)).comment.reply.text;
  assert.equal([...q].length, 91);
});

test("canal: solo publica el admin, cada edición ve lo suyo y sin sumarse se lee pero no se reacciona", async () => {
  const w = await group();
  assert.equal((await publishChannelMessage(E, "ok", { text: "Hola" }, w.admin(null))).status, 403);
  const all = (await publishChannelMessage(E, "ok", { text: "El vivo es hoy: https://meet.example/abc" }, w.admin())).item;
  const feb = (await publishChannelMessage(E, "ok", { text: "Arranca la semana 5", groupId: "ene27" }, w.admin())).item;
  await assert.rejects(publishChannelMessage(E, "ok", { text: "x", groupId: "otra" }, w.admin()), /inválida/);
  await assert.rejects(publishChannelMessage(E, "ok", { text: " " }, w.admin()), /inválido/);
  await assert.rejects(publishChannelMessage(E, "ok", { text: "a".repeat(601) }, w.admin()), /inválido/);
  const ids = async (uid, g) => (await readCommunityChannel(E, "ok", w.as(uid, g))).messages.map((m) => m.id);
  assert.deepEqual(await ids("ana"), [feb.id, all.id], "el más nuevo primero"); assert.deepEqual(await ids("ana", "abr27"), [all.id]);
  assert.equal((await setChannelReaction(E, "ok", feb.id, { on: true, kind: "fuego" }, w.as("ana", "abr27"))).status, 404);
  const r = await setChannelReaction(E, "ok", feb.id, { on: true, kind: "fuego" }, w.as("ana"));
  assert.equal(r.reactions.fuego, 1); assert.equal((await readCommunityChannel(E, "ok", w.as("ana"))).messages[0].myReaction, "fuego");
  assert.doesNotMatch(JSON.stringify(await readCommunityChannel(E, "ok", w.as("ana"))), /jefe|"ana"/);
  await setCommunityProfile(E, "ok", { consent: false }, w.as("ana"));
  assert.equal((await ids("ana")).length, 2);
  assert.equal((await setChannelReaction(E, "ok", all.id, { on: true }, w.as("ana"))).status, 403);
  assert.equal((await listChannelMessages(E, "ok", w.admin(null))).status, 403);
  assert.equal((await listChannelMessages(E, "ok", w.admin())).items[0].groupId, "ene27");
  const audits = [...w.docs.entries()].filter(([p]) => p.startsWith("adminAudit/")).map(([, d]) => fieldsOf(d).action);
  assert.deepEqual(audits, ["community.channel.publicar", "community.channel.publicar"]);
});

test("canal: borrar un mensaje limpia sus reacciones", async () => {
  const w = await group(), m = (await publishChannelMessage(E, "ok", { text: "Hola" }, w.admin())).item;
  await setChannelReaction(E, "ok", m.id, { on: true }, w.as("beto"));
  assert.equal((await deleteChannelMessage(E, "ok", { id: m.id }, w.admin(null))).status, 403);
  assert.equal((await deleteChannelMessage(E, "ok", { id: m.id }, w.admin())).ok, true);
  assert.equal((await deleteChannelMessage(E, "ok", { id: m.id }, w.admin())).status, 404);
  assert.deepEqual(await drainCommunityCleanup(E, w.admin()), { cleaned: 1 });
  assert.equal([...w.docs.keys()].filter((p) => p.includes(m.id) || p.startsWith(CLEANUP_PATH)).length, 0);
});

test("a los 30 días de salir también se borran las reacciones y el contador de su tipo", async () => {
  const w = await group(), m = (await publishChannelMessage(E, "ok", { text: "Hola" }, w.admin())).item;
  await setChannelReaction(E, "ok", m.id, { on: true, kind: "crack" }, w.as("beto"));
  await setCommunityFuerza(E, "ok", w.post, { on: true, kind: "fuego" }, w.as("beto"));
  await setCommunityFuerza(E, "ok", w.post, { on: true }, w.as("caro"));
  await setCommunityProfile(E, "ok", { consent: false }, w.as("beto")); w.advance(31 * 86400000);
  assert.deepEqual(await purgeExpiredCommunityMembers(E, { dependencies: w.base }), { purged: 1 });
  const left = (await readCommunityFeed(E, "ok", w.as("ana"))).posts[0];
  assert.equal(left.fuerza, 1); assert.deepEqual(left.reactions, { fuerza: 1, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 });
  assert.deepEqual((await readCommunityChannel(E, "ok", w.as("ana"))).messages[0].reactions, { fuerza: 0, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 });
  assert.equal([...w.docs.keys()].filter((p) => p.includes("beto") && !p.startsWith("participants/")).length, 0);
  assert.equal(w.docs.has(memberPath("beto")), false);
});

test("rutas del canal: solo en pruebas, con sesión y parámetros fijos", async () => {
  const limiter = { limit: async () => ({ success: true }) };
  const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging", EDITION_LIMITER: limiter, ADMIN_LIMITER: limiter };
  const hit = async (path, { host = "api-staging.elesfit.com.ar", body, auth = true } = {}, e = env) => (await handleApiRequest(new Request(`https://${host}${path}`, { method: body ? "POST" : "GET",
    headers: { Origin: "https://elesfit.com.ar", ...(auth ? { Authorization: `Bearer ${"a".repeat(100)}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), e)).status;
  for (const p of ["/v1/reto90/community/channel", "/admin/community/channel"]) {
    assert.equal(await hit(p, { host: "api.elesfit.com.ar" }), 404); assert.equal(await hit(p, { auth: false }), 401); assert.equal(await hit(p + "?x=12345678"), 400);
    assert.equal(await hit(p, {}, { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging" }), 503);
  }
  assert.equal(await hit("/v1/reto90/community/channel", { body: { text: "hola" } }), 404, "quien participa no puede escribir");
  assert.equal(await hit("/v1/reto90/community/channel/react", { body: { on: true } }), 400);
  assert.equal(await hit("/v1/reto90/community/channel/react?message=abcdefgh", { body: { on: true, kind: "odio" } }), 400);
  assert.equal(await hit("/admin/community/channel", { body: { text: "" } }), 400);
  assert.equal(await hit("/admin/community/channel-delete", { body: { id: "../x" } }), 400);
});

test("canal: con la app cerrada el teléfono pregunta solo por el último mensaje, sin sesión y sin ver el texto", async () => {
  const w = await group(), deps = { dependencies: w.base };
  assert.deepEqual(await latestChannelMessage(E, "ene27", deps), { ok: true, id: "" });
  const todos = (await publishChannelMessage(E, "ok", { text: "Para todos" }, w.admin())).item, ene = (await publishChannelMessage(E, "ok", { text: "Solo enero", groupId: "ene27" }, w.admin())).item;
  assert.deepEqual(await latestChannelMessage(E, "ene27", deps), { ok: true, id: ene.id }); assert.deepEqual(await latestChannelMessage(E, "abr27", deps), { ok: true, id: todos.id });
  assert.equal((await latestChannelMessage(E, "otra", deps)).status, 400);
  // En producción, mientras la comunidad siga apagada, el aviso tampoco existe.
  const pide = (q, env) => handleApiRequest(new Request(`https://api.elesfit.com.ar/v1/reto90/avisos/ultimo${q}`), { ENVIRONMENT: "production", ...env });
  assert.equal((await pide("?grupo=ene27")).status, 404);
});
