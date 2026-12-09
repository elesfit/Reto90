import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";
import {
  getCommunityProfile, setCommunityProfile, readCommunityFeed, createCommunityPost, deleteCommunityPost,
  readCommunityComments, addCommunityComment, deleteCommunityComment, setCommunityFuerza,
  reportCommunityContent, readCommunityFriends, changeCommunityRelation,
} from "../lib/community-service.js";
import { cleanText, cleanPost, canSee, postId, commentId } from "../lib/community-policy.js";

// Firestore en memoria con las mismas condiciones que el commit real (create/updateTime).
function fakeStore() {
  const docs = new Map();
  let tick = 0;
  const stamp = () => `2026-12-09T00:00:${String(++tick).padStart(2, "0")}Z`;
  const put = (path, fields) => docs.set(path, { name: `x/${path}`, updateTime: stamp(), fields });
  return {
    docs, put,
    getPrivateDocument: async (_env, path) => docs.get(path) ? structuredClone(docs.get(path)) : null,
    commitPrivateWrites: async (_env, writes) => {
      for (const w of writes) {
        const cur = docs.get(w.path);
        if (w.mode === "create" && cur) return { committed: false };
        if (w.mode === "update" && (!cur || cur.updateTime !== w.updateTime)) return { committed: false };
      }
      for (const w of writes) {
        if (w.mode === "delete") docs.delete(w.path);
        else put(w.path, { ...(w.mode === "update" ? docs.get(w.path).fields : {}), ...w.fields });
      }
      return { committed: true };
    },
    listPrivateDocuments: async (_env, collection, size) => {
      const depth = collection.split("/").length + 1;
      const documents = [...docs.keys()].filter((p) => p.startsWith(collection + "/") && p.split("/").length === depth)
        .sort().slice(0, size).map((p) => docs.get(p));
      return { documents };
    },
  };
}

function world() {
  const db = fakeStore();
  for (const uid of ["ana", "beto", "caro", "dani"]) {
    db.put(`participants/${uid}`, firestoreFields({ accountStatus: "active" }));
  }
  let n = 0, clock = Date.parse("2027-02-03T12:00:00Z");
  const as = (uid, groupId = "ene27") => ({ dependencies: {
    ...db, firestoreFields,
    authorize: async (_env, token, { write } = {}) => token === "ok" ? { ok: true, uid, groupId, write } : { ok: false, status: 401 },
    now: () => (clock += 1000),
    random: (len) => (uid + "_" + String(++n)).padEnd(len, "x").slice(0, len),
  } });
  return { db, as };
}
const join = async (as, uid, name, audience = "edicion") => {
  const r = await setCommunityProfile({}, "ok", { consent: true, displayName: name, audience }, as(uid));
  assert.equal(r.ok, true); return r.handle;
};

test("política: textos sin enlaces, teléfonos ni correos; publicaciones acotadas", () => {
  assert.equal(cleanText("  ¡Vamos   equipo!  "), "¡Vamos equipo!");
  for (const bad of ["mirá www.algo.com", "https://x.io", "llamame 11 5555 4444", "yo@mail.com", "a".repeat(281), ""]) {
    assert.throws(() => cleanText(bad), undefined, bad);
  }
  assert.deepEqual(cleanPost({ kind: "entreno", week: 3, session: 2 }), { kind: "entreno", ref: "S3-E2", text: "" });
  assert.deepEqual(cleanPost({ kind: "racha", days: 12, text: "¡Doce!" }), { kind: "racha", ref: "R12", text: "¡Doce!" });
  assert.throws(() => cleanPost({ kind: "entreno", week: 14, session: 1 }));
  assert.throws(() => cleanPost({ kind: "mensaje" }));
  assert.throws(() => cleanPost({ kind: "semana", week: 2, uid: "x" }));
  assert.ok(postId(2000, "a") < postId(1000, "a"), "la más nueva primero");
  assert.ok(commentId(1000, "a") < commentId(2000, "a"), "comentarios en orden");
  assert.equal(canSee({ post: { uid: "a", audience: "amigos" }, viewerUid: "b", link: undefined, authorActive: true }), false);
  assert.equal(canSee({ post: { uid: "a", audience: "amigos" }, viewerUid: "b", link: "amigo", authorActive: true }), true);
  assert.equal(canSee({ post: { uid: "a", audience: "edicion", hidden: true }, viewerUid: "b", authorActive: true }), false);
});

test("sin activar la comunidad no se ve ni se publica nada", async () => {
  const { as } = world();
  assert.deepEqual(await getCommunityProfile({}, "ok", as("ana")), { ok: true, consent: false });
  assert.deepEqual(await readCommunityFeed({}, "ok", as("ana")), { ok: false, status: 403 });
  assert.deepEqual(await createCommunityPost({}, "ok", { kind: "semana", week: 1 }, as("ana")), { ok: false, status: 403 });
  assert.deepEqual(await readCommunityFeed({}, "mal", as("ana")), { ok: false, status: 401 });
});

test("el muro muestra la edición, respeta «solo amigos» y nunca expone uids", async () => {
  const { as } = world();
  const ana = await join(as, "ana", "Ana");
  const beto = await join(as, "beto", "Beto", "amigos");
  await join(as, "caro", "Caro");
  await createCommunityPost({}, "ok", { kind: "entreno", week: 1, session: 1, text: "¡Primera!" }, as("ana"));
  await createCommunityPost({}, "ok", { kind: "racha", days: 3 }, as("beto"));
  let feed = await readCommunityFeed({}, "ok", as("caro"));
  assert.deepEqual(feed.posts.map((p) => p.name), ["Ana"], "lo de Beto es solo para amigos");
  assert.ok(!JSON.stringify(feed).includes('"uid"') && !JSON.stringify(feed).includes("ana\""), "sin uid");
  assert.equal(feed.posts[0].who, ana);
  // Beto ve lo suyo aunque sea solo para amigos; Ana todavía no.
  assert.deepEqual((await readCommunityFeed({}, "ok", as("beto"))).posts.map((p) => p.name), ["Beto", "Ana"]);
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts.length, 1);
  // Amistad: Ana pide, Beto acepta, y ahora Ana lo ve.
  assert.equal((await changeCommunityRelation({}, "ok", { who: beto, action: "pedir" }, as("ana"))).state, "enviada");
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [{ who: ana, name: "Ana", state: "recibida" }]);
  assert.equal((await changeCommunityRelation({}, "ok", { who: ana, action: "aceptar" }, as("beto"))).state, "amigo");
  assert.deepEqual((await readCommunityFeed({}, "ok", as("ana"))).posts.map((p) => p.name), ["Beto", "Ana"]);
  // Otro grupo (abr27) no ve nada de ene27.
  const abr = (uid) => as(uid, "abr27");
  assert.equal((await setCommunityProfile({}, "ok", { consent: true, displayName: "Dani", audience: "edicion" }, abr("dani"))).ok, true);
  assert.equal((await readCommunityFeed({}, "ok", abr("dani"))).posts.length, 0);
  // Y no puede hacerse amigo de alguien de otro grupo.
  assert.equal((await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, abr("dani"))).status, 404);
});

test("comentarios y fuerza actualizan los contadores; el autor puede borrar", async () => {
  const { as } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  const { post } = await createCommunityPost({}, "ok", { kind: "semana", week: 2 }, as("ana"));
  assert.deepEqual(await setCommunityFuerza({}, "ok", post.id, { on: true }, as("beto")), { ok: true, on: true, fuerza: 1 });
  assert.deepEqual(await setCommunityFuerza({}, "ok", post.id, { on: true }, as("beto")), { ok: true, on: true, fuerza: 1 }, "no suma dos veces");
  const added = await addCommunityComment({}, "ok", post.id, { text: "¡Bien ahí!" }, as("beto"));
  assert.equal(added.ok, true);
  await assert.rejects(() => addCommunityComment({}, "ok", post.id, { text: "mi cel 1155554444" }, as("beto")));
  let feed = await readCommunityFeed({}, "ok", as("beto"));
  assert.equal(feed.posts[0].fuerza, 1); assert.equal(feed.posts[0].comments, 1); assert.equal(feed.posts[0].myFuerza, true);
  assert.deepEqual((await readCommunityComments({}, "ok", post.id, as("ana"))).comments.map((k) => k.text), ["¡Bien ahí!"]);
  // La dueña de la publicación puede borrar un comentario ajeno.
  assert.deepEqual(await deleteCommunityComment({}, "ok", post.id, added.comment.id, as("ana")), { ok: true });
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts[0].comments, 0);
  assert.deepEqual(await deleteCommunityPost({}, "ok", post.id, as("beto")), { ok: false, status: 404 }, "no borra lo ajeno");
  assert.deepEqual(await deleteCommunityPost({}, "ok", post.id, as("ana")), { ok: true });
});

test("tres reportes ocultan la publicación; el autor la sigue viendo marcada", async () => {
  const { as } = world();
  await join(as, "ana", "Ana");
  for (const u of ["beto", "caro", "dani"]) await join(as, u, u);
  const { post } = await createCommunityPost({}, "ok", { kind: "mensaje", text: "Hola" }, as("ana"));
  assert.deepEqual(await reportCommunityContent({}, "ok", { post: post.id }, as("ana")), { ok: false, status: 400 }, "no se autorreporta");
  assert.equal((await reportCommunityContent({}, "ok", { post: post.id, reason: "spam" }, as("beto"))).hidden, false);
  assert.equal((await reportCommunityContent({}, "ok", { post: post.id }, as("beto"))).hidden, false, "un reporte por persona");
  assert.equal((await reportCommunityContent({}, "ok", { post: post.id }, as("caro"))).hidden, false);
  assert.equal((await reportCommunityContent({}, "ok", { post: post.id }, as("dani"))).hidden, true);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0);
  const mine = (await readCommunityFeed({}, "ok", as("ana"))).posts;
  assert.equal(mine.length, 1); assert.equal(mine[0].hidden, true);
});

test("bloquear oculta en las dos direcciones y corta la amistad", async () => {
  const { as } = world();
  const ana = await join(as, "ana", "Ana"); const beto = await join(as, "beto", "Beto");
  await createCommunityPost({}, "ok", { kind: "racha", days: 5 }, as("ana"));
  await createCommunityPost({}, "ok", { kind: "racha", days: 6 }, as("beto"));
  await changeCommunityRelation({}, "ok", { who: beto, action: "pedir" }, as("ana"));
  await changeCommunityRelation({}, "ok", { who: ana, action: "aceptar" }, as("beto"));
  assert.equal((await changeCommunityRelation({}, "ok", { who: beto, action: "bloquear" }, as("ana"))).state, "bloqueaste");
  assert.deepEqual((await readCommunityFeed({}, "ok", as("ana"))).posts.map((p) => p.name), ["Ana"]);
  assert.deepEqual((await readCommunityFeed({}, "ok", as("beto"))).posts.map((p) => p.name), ["Beto"]);
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [], "no se entera de quién lo bloqueó");
  assert.equal((await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, as("beto"))).status, 404);
  assert.equal((await changeCommunityRelation({}, "ok", { who: beto, action: "desbloquear" }, as("ana"))).state, null);
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts.length, 2);
});

test("si alguien apaga la comunidad, sus publicaciones dejan de verse", async () => {
  const { as } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  await createCommunityPost({}, "ok", { kind: "semana", week: 1 }, as("ana"));
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1);
  assert.deepEqual(await setCommunityProfile({}, "ok", { consent: false }, as("ana")), { ok: true, consent: false });
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0);
  // Al volver conserva el mismo identificador.
  const again = await setCommunityProfile({}, "ok", { consent: true, displayName: "Ana", audience: "edicion" }, as("ana"));
  assert.equal(again.ok, true);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1);
});
