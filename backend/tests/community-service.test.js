import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";
import {
  getCommunityProfile, setCommunityProfile, readCommunityFeed, createCommunityPost, deleteCommunityPost,
  readCommunityComments, addCommunityComment, editCommunityComment, deleteCommunityComment, setCommunityFuerza, readCommunityPhoto,
  reportCommunityContent, readCommunityFriends, readCommunityPerson, listCommunityPeople, changeCommunityRelation, readCommunityChispas, setCommunityFace, readCommunityFace,
} from "../lib/community-service.js";
import { textQueries } from "./text-queries.js";
import { cleanText, cleanPost, canSee, postId, commentId, encodeBase64 } from "../lib/community-policy.js";
import { listCommunityPhotos, decideCommunityPhoto, readCommunityPhotoForReview, listCommunityReports, resolveCommunityReport } from "../lib/community-admin-service.js";
import { purgeExpiredCommunityMembers, drainCommunityCleanup, purgeExpiredChispas } from "../lib/community-purge.js";

const JPEG = new Uint8Array(Buffer.from("/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCCAGqA/9k=", "base64"));

// Firestore en memoria con las mismas condiciones que el commit real (create/updateTime).
function fakeStore() {
  const docs = new Map();
  let tick = 0;
  const stamp = () => `2026-12-09T00:00:${String(++tick).padStart(2, "0")}Z`;
  const put = (path, fields) => docs.set(path, { name: `x/${path}`, updateTime: stamp(), fields });
  return {
    docs, put, ...textQueries(docs),
    getPrivateDocument: async (_env, path) => docs.get(path) ? structuredClone(docs.get(path)) : null,
    batchGetPrivateDocuments: async (_env, paths) => { assert.equal(new Set(paths).size, paths.length); return new Map(paths.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])); },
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
    queryPrivateDocuments: async (_env, collection, { after = "", limit = 100, equal = null } = {}) => {
      const depth = collection.split("/").length + 1;
      return { documents: [...docs.keys()].filter((p) => p.startsWith(collection + "/") && p.split("/").length === depth).sort()
        .filter((p) => (!after || p > `${collection}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value)).slice(0, limit).map((p) => docs.get(p)) };
    },
  };
}

function world() {
  const db = fakeStore();
  for (const uid of ["ana", "beto", "caro", "dani", "eva"]) {
    db.put(`participants/${uid}`, firestoreFields({ accountStatus: "active" }));
  }
  let n = 0, clock = Date.parse("2027-02-03T12:00:00Z");
  const as = (uid, groupId = "ene27") => ({ dependencies: {
    ...db, firestoreFields,
    authorize: async (_env, token, { write } = {}) => token === "ok" ? { ok: true, uid, groupId, write } : { ok: false, status: 401 },
    now: () => (clock += 1000),
    random: (len) => (uid + "_" + String(++n)).padEnd(len, "x").slice(0, len),
  } });
  const admin = (actor = "admin1") => ({ dependencies: { ...db, firestoreFields, authorizeAdmin: async () => actor,
    now: () => new Date(clock), auditId: () => "audit" + (++n) } });
  return { db, as, admin, advance: (msec) => { clock += msec; } };
}
const join = async (as, uid, name, audience = "comunidad") => {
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
  assert.equal(canSee({ post: { uid: "a", audience: "comunidad", hidden: true }, viewerUid: "b", authorActive: true }), false);
  assert.equal(canSee({ post: { uid: "a", audience: "comunidad", photo: true, photoStatus: "pendiente" }, viewerUid: "b", authorActive: true }), false);
  assert.equal(canSee({ post: { uid: "a", audience: "comunidad", photo: true, photoStatus: "aprobada" }, viewerUid: "b", authorActive: true }), true);
});

test("sin activar la comunidad no se ve ni se publica nada", async () => {
  const { as } = world();
  assert.deepEqual(await getCommunityProfile({}, "ok", as("ana")), { ok: true, consent: false });
  assert.deepEqual(await readCommunityFeed({}, "ok", as("ana")), { ok: false, status: 403 });
  assert.deepEqual(await createCommunityPost({}, "ok", { kind: "semana", week: 1 }, as("ana")), { ok: false, status: 403 });
  assert.deepEqual(await readCommunityFeed({}, "mal", as("ana")), { ok: false, status: 401 });
});

test("el muro es de toda la comunidad, respeta «solo amigos» y nunca expone uids", async () => {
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
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [{ who: ana, name: "Ana", state: "recibida", look: null, edition: "ene27" }]);
  assert.equal((await changeCommunityRelation({}, "ok", { who: ana, action: "aceptar" }, as("beto"))).state, "amigo");
  assert.deepEqual((await readCommunityFeed({}, "ok", as("ana"))).posts.map((p) => p.name), ["Beto", "Ana"]);
  // La amistad suma a la insignia Conexión de los dos.
  for (const u of ["ana", "beto"]) assert.equal((await getCommunityProfile({}, "ok", as(u))).badges.find((x) => x.id === "conexion").level, 1);
  // Quien llega en una edición posterior ve lo de antes (no lo «solo amigos») y puede hacerse amigo.
  const abr = (uid) => as(uid, "abr27");
  assert.equal((await setCommunityProfile({}, "ok", { consent: true, displayName: "Dani", audience: "comunidad" }, abr("dani"))).ok, true);
  feed = await readCommunityFeed({}, "ok", abr("dani"));
  assert.deepEqual(feed.posts.map((p) => [p.name, p.edition]), [["Ana", "ene27"]]);
  assert.equal((await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, abr("dani"))).state, "enviada");
});

test("comentarios y fuerza actualizan los contadores; el autor puede borrar", async () => {
  const { as } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  const { post } = await createCommunityPost({}, "ok", { kind: "semana", week: 2 }, as("ana"));
  assert.deepEqual(await setCommunityFuerza({}, "ok", post.id, { on: true }, as("beto")), { ok: true, on: true, fuerza: 1, reaction: "fuerza", reactions: { fuerza: 1, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 } });
  assert.deepEqual(await setCommunityFuerza({}, "ok", post.id, { on: true }, as("beto")), { ok: true, on: true, fuerza: 1, reaction: "fuerza", reactions: { fuerza: 1, fuego: 0, aplauso: 0, crack: 0, abrazo: 0, risa: 0 } }, "no suma dos veces");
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
  const again = await setCommunityProfile({}, "ok", { consent: true, displayName: "Ana", audience: "comunidad" }, as("ana"));
  assert.equal(again.ok, true);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1);
});

test("fotos: solo se ven cuando ELESFIT las aprueba; la rechazada se borra", async () => {
  const { db, as, admin } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  // Una foto con metadatos (EXIF falso) se guarda limpia.
  const withExif = Uint8Array.from([...JPEG.slice(0, 2), 255, 225, 0, 8, 69, 120, 105, 102, 0, 0, ...JPEG.slice(2)]);
  await assert.rejects(() => createCommunityPost({}, "ok", { kind: "mensaje", photo: "no-es-jpeg" }, as("ana")));
  const { post } = await createCommunityPost({}, "ok", { kind: "mensaje", text: "Barra cargada", photo: encodeBase64(withExif) }, as("ana"));
  assert.equal(post.photo, true); assert.equal(post.photoStatus, "pendiente");
  assert.deepEqual(Buffer.from((await readCommunityPhoto({}, "ok", post.id, as("ana"))).image, "base64"), Buffer.from(JPEG), "sin EXIF");
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0, "pendiente: no se ve");
  assert.equal((await readCommunityPhoto({}, "ok", post.id, as("beto"))).status, 404);
  const queue = await listCommunityPhotos({}, "tok", admin());
  assert.deepEqual(queue.items.map((i) => [i.post, i.author.name, i.groupId]), [[post.id, "Ana", "ene27"]]);
  assert.ok((await readCommunityPhotoForReview({}, "tok", post.id, admin())).image);
  await assert.rejects(() => decideCommunityPhoto({}, "tok", { post: post.id, decision: "rechazar", reason: "" }, admin()), /Motivo/);
  assert.equal((await decideCommunityPhoto({}, "tok", { post: post.id, decision: "aprobar" }, admin())).status, "aprobada");
  const seen = (await readCommunityFeed({}, "ok", as("beto"))).posts;
  assert.equal(seen.length, 1); assert.equal(seen[0].photo, true); assert.equal(seen[0].photoStatus, undefined);
  assert.ok((await readCommunityPhoto({}, "ok", post.id, as("beto"))).image);
  const audits = [...db.docs.entries()].filter(([k]) => k.startsWith("adminAudit/")).map(([, d]) => d.fields.action.stringValue);
  assert.deepEqual(audits, ["community.photo.aprobar"]);
  assert.equal([...db.docs.entries()].find(([k]) => k.startsWith("adminAudit/"))[1].fields.reason.stringValue, "Foto aprobada");
  // La foto aprobada suma a la insignia Foto aprobada; una rechazada no.
  const fotoBadge = async () => (await getCommunityProfile({}, "ok", as("ana"))).badges.find((x) => x.id === "foto");
  assert.deepEqual([(await fotoBadge()).level, (await fotoBadge()).progress], [1, 1]);
  // Rechazo: la foto se borra y quien publicó ve el motivo.
  const second = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "Otra", photo: encodeBase64(JPEG) }, as("ana"))).post;
  await decideCommunityPhoto({}, "tok", { post: second.id, decision: "rechazar", reason: "Se ve un documento" }, admin());
  assert.equal(db.docs.has(`editions/ELESFIT_90/communityGroups/comunidad/photos/${second.id}`), false);
  const mine = (await readCommunityFeed({}, "ok", as("ana"))).posts.find((p) => p.id === second.id);
  assert.equal(mine.photoStatus, "rechazada"); assert.equal(mine.photoNote, "Se ve un documento");
  assert.equal((await fotoBadge()).progress, 1);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1);
});

test("comentarios: se editan, reciben fuerza y el más fuerte queda destacado", async () => {
  const { as } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto"); await join(as, "caro", "Caro"); await join(as, "dani", "Dani");
  const { post } = await createCommunityPost({}, "ok", { kind: "semana", week: 3 }, as("ana"));
  const b = (await addCommunityComment({}, "ok", post.id, { text: "¡Vamos!" }, as("beto"))).comment;
  const c = (await addCommunityComment({}, "ok", post.id, { text: "Qué semana" }, as("caro"))).comment;
  assert.equal((await editCommunityComment({}, "ok", post.id, b.id, { text: "¡Vamos Ana!" }, as("caro"))).status, 404, "solo quien lo escribió");
  assert.deepEqual(await editCommunityComment({}, "ok", post.id, b.id, { text: "¡Vamos Ana!" }, as("beto")), { ok: true, comment: { id: b.id, text: "¡Vamos Ana!", edited: true } });
  await assert.rejects(() => editCommunityComment({}, "ok", post.id, b.id, { text: "www.spam.com" }, as("beto")));
  assert.equal((await setCommunityFuerza({}, "ok", post.id, { on: true, comment: b.id }, as("beto"))).status, 400, "no a uno mismo");
  for (const u of ["ana", "beto"]) assert.equal((await setCommunityFuerza({}, "ok", post.id, { on: true, comment: c.id }, as(u))).ok, true);
  let list = (await readCommunityComments({}, "ok", post.id, as("dani"))).comments;
  assert.deepEqual(list.map((k) => [k.text, k.fuerza, Boolean(k.featured), k.edited]), [["Qué semana", 2, true, false], ["¡Vamos Ana!", 0, false, true]]);
  let feed = await readCommunityFeed({}, "ok", as("dani"));
  assert.deepEqual(feed.posts[0].top, { id: c.id, who: feed.posts[0].top.who, name: "Caro", text: "Qué semana", fuerza: 2, mine: false, myFuerza: false });
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts[0].top.myFuerza, true); assert.equal((await readCommunityFeed({}, "ok", as("caro"))).posts[0].top.mine, true);
  // Con 3 de fuerza Caro gana la insignia de comentario destacado (una sola vez).
  await setCommunityFuerza({}, "ok", post.id, { on: true, comment: c.id }, as("dani"));
  await setCommunityFuerza({}, "ok", post.id, { on: false, comment: c.id }, as("dani"));
  await setCommunityFuerza({}, "ok", post.id, { on: true, comment: c.id }, as("dani"));
  const caro = (await getCommunityProfile({}, "ok", as("caro"))).badges;
  assert.deepEqual(caro.find((x) => x.id === "comentario"), { id: "comentario", art: "comentario", name: "Comentario destacado", detail: caro[3].detail, goal: 3, level: 1, tiers: [1, 3, 10, 25], progress: 1, earned: true });
  // Borrarlo saca el destacado de la publicación.
  assert.deepEqual(await deleteCommunityComment({}, "ok", post.id, c.id, as("caro")), { ok: true });
  feed = await readCommunityFeed({}, "ok", as("dani"));
  assert.equal(feed.posts[0].top, null); assert.equal(feed.posts[0].comments, 1);
});

test("publicación destacada de la semana e insignias de participación (sin puntos EPS)", async () => {
  const { db, as, advance } = world();
  for (const [u, n] of [["ana", "Ana"], ["beto", "Beto"], ["caro", "Caro"], ["dani", "Dani"]]) await join(as, u, n);
  const a = (await createCommunityPost({}, "ok", { kind: "racha", days: 7 }, as("ana"))).post;
  await createCommunityPost({}, "ok", { kind: "semana", week: 1 }, as("beto"));
  for (const u of ["beto", "caro", "dani"]) await setCommunityFuerza({}, "ok", a.id, { on: true }, as(u));
  let feed = await readCommunityFeed({}, "ok", as("caro"));
  assert.equal(feed.featured, a.id);
  let ana = (await getCommunityProfile({}, "ok", as("ana"))).badges;
  assert.deepEqual(ana.map((x) => [x.id, x.earned]), [["primera", true], ["voz", false], ["alentador", false], ["comentario", false], ["semana", false], ["conexion", false], ["foto", false]]);
  // Pasa la semana: el primer muro que se abre cierra la anterior y da la insignia una sola vez.
  advance(7 * 86_400_000);
  feed = await readCommunityFeed({}, "ok", as("beto"));
  assert.equal(feed.featured, null, "la nueva semana arranca sin destacada");
  await readCommunityFeed({}, "ok", as("caro"));
  ana = (await getCommunityProfile({}, "ok", as("ana"))).badges;
  assert.deepEqual(ana.find((x) => x.id === "semana").earned, true);
  const week = db.docs.get("editions/ELESFIT_90/communityGroups/comunidad/weeks/2027-02-01");
  assert.equal(week.fields.post.stringValue, a.id);
  assert.equal(db.docs.get(`editions/ELESFIT_90/communityMembers/ana`).fields.weeklyWins.integerValue, "1");
  // Nada de esto toca participantes ni puntos.
  assert.ok(![...db.docs.keys()].some((k) => /eps|ranking|score/i.test(k)));
  // Voz del grupo: 10 comentarios en publicaciones ajenas.
  for (let i = 0; i < 10; i++) await addCommunityComment({}, "ok", a.id, { text: `Bien ${i}` }, as("caro"));
  assert.equal((await getCommunityProfile({}, "ok", as("caro"))).badges.find((x) => x.id === "voz").earned, true);
  // Con 10 publicaciones Ana pasa al nivel 2 de Publicar y el próximo objetivo es 25.
  for (let i = 0; i < 9; i++) await createCommunityPost({}, "ok", { kind: "mensaje", text: `Entreno ${i}` }, as("ana"));
  const pub = (await getCommunityProfile({}, "ok", as("ana"))).badges.find((x) => x.id === "primera");
  assert.deepEqual([pub.level, pub.progress, pub.goal], [2, 10, 25]);
});

test("manual deletion drains orphan descendants and reverse trail indexes",async()=>{
  const {db,as}=world();
  await join(as,"ana","Ana");await join(as,"beto","Beto");await join(as,"caro","Caro");
  const p=(await createCommunityPost({},"ok",{kind:"mensaje",text:"Entreno"},as("ana"))).post;
  const c=(await addCommunityComment({},"ok",p.id,{text:"Vamos"},as("beto"))).comment;
  await setCommunityFuerza({},"ok",p.id,{on:true,comment:c.id},as("caro"));
  assert.equal((await deleteCommunityPost({},"ok",p.id,as("ana"))).ok,true);
  assert.ok([...db.docs.keys()].some(k=>k.includes("communityCleanup")));
  assert.deepEqual(await drainCommunityCleanup({}, {dependencies:{...db,firestoreFields}}),{cleaned:1});
  assert.deepEqual([...db.docs.keys()].filter(k=>k.includes(p.id)),[]);
  assert.deepEqual(await drainCommunityCleanup({}, {dependencies:{...db,firestoreFields}}),{cleaned:0});
});

test("a los 30 días de salir se borra todo lo suyo; volver antes lo cancela", async () => {
  const { db, as, advance } = world();
  const purge = () => purgeExpiredCommunityMembers({}, { dependencies: { ...db, firestoreFields, now: () => Date.parse("2027-02-03T12:00:00Z") + elapsed } });
  let elapsed = 0;
  const step = (ms) => { advance(ms); elapsed += ms; };
  const ana = await join(as, "ana", "Ana"); const beto = await join(as, "beto", "Beto"); await join(as, "caro", "Caro");
  // Ana publica con foto, comenta lo de Beto, le da fuerza a Beto y a un comentario, reporta y se hace amiga de Caro.
  const a = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "Mi barra", photo: encodeBase64(JPEG) }, as("ana"))).post;
  const b = (await createCommunityPost({}, "ok", { kind: "racha", days: 4 }, as("beto"))).post;
  await addCommunityComment({}, "ok", a.id, { text: "Gracias por pasar" }, as("beto"));
  const ac = (await addCommunityComment({}, "ok", b.id, { text: "¡Vamos Beto!" }, as("ana"))).comment;
  const bc = (await addCommunityComment({}, "ok", b.id, { text: "Gracias" }, as("caro"))).comment;
  await setCommunityFuerza({}, "ok", b.id, { on: true }, as("ana"));
  await setCommunityFuerza({}, "ok", b.id, { on: true, comment: bc.id }, as("ana"));
  await setCommunityFuerza({}, "ok", b.id, { on: true, comment: bc.id }, as("beto"));
  await setCommunityFuerza({}, "ok", b.id, { on: true }, as("caro"));
  await setCommunityFuerza({}, "ok", b.id, { on: true, comment: ac.id }, as("caro"));
  await reportCommunityContent({}, "ok", { post: b.id, comment: bc.id, reason: "spam" }, as("ana"));
  const caroWho = (await getCommunityProfile({}, "ok", as("caro"))).handle;
  await changeCommunityRelation({}, "ok", { who: caroWho, action: "pedir" }, as("ana"));
  // Beto se va y vuelve a los 10 días: no se borra nada.
  await setCommunityProfile({}, "ok", { consent: false }, as("beto"));
  step(10 * 86_400_000);
  await setCommunityProfile({}, "ok", { consent: true, displayName: "Beto", audience: "comunidad" }, as("beto"));
  // Ana se va. A los 29 días todavía no se borra.
  await setCommunityProfile({}, "ok", { consent: false }, as("ana"));
  step(29 * 86_400_000);
  assert.deepEqual(await purge(), { purged: 0 });
  assert.ok(db.docs.has(`editions/ELESFIT_90/communityGroups/comunidad/posts/${a.id}`));
  step(2 * 86_400_000);
  assert.deepEqual(await purge(), { purged: 1 });
  const left = [...db.docs.keys()].filter((k) => k.startsWith("editions/ELESFIT_90/community"));
  assert.deepEqual(left.filter((k) => k.includes("/ana") || k.includes(a.id) || k.includes(ana)), [], "no queda nada de Ana");
  assert.ok(!left.some((k) => k.includes("communityLeaving")), "Beto volvió: su salida se canceló");
  // Los contadores de lo ajeno quedan bien.
  const post = (await readCommunityFeed({}, "ok", as("caro"))).posts.find((p) => p.id === b.id);
  assert.equal(post.comments, 1); assert.equal(post.fuerza, 1);
  const list = (await readCommunityComments({}, "ok", b.id, as("caro"))).comments;
  assert.deepEqual(list.map((k) => [k.text, k.fuerza]), [["Gracias", 1]]);
  assert.equal((await readCommunityFriends({}, "ok", as("caro"))).people.length, 0);
  // Beto sigue intacto.
  assert.equal((await getCommunityProfile({}, "ok", as("beto"))).consent, true);
  assert.equal(beto.length, 12);
  // Otra corrida no hace nada.
  assert.deepEqual(await purge(), { purged: 0 });
});

test("personaje y color: listas cerradas, se ven en el muro, los comentarios y los amigos", async () => {
  const { as } = world();
  const ana = await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  assert.equal((await getCommunityProfile({}, "ok", as("ana"))).look, null);
  const base = { consent: true, displayName: "Ana", audience: "comunidad" };
  for (const look of [{ avatar: "https://x", color: "rosa" }, { avatar: "crack", color: "#fff" }, { avatar: "crack" }, { avatar: "crack", color: "rosa", x: 1 }, null, "crack"]) {
    await assert.rejects(setCommunityProfile({}, "ok", { ...base, look }, as("ana")));
  }
  const look = { avatar: "crack", color: "rosa" };
  assert.deepEqual((await setCommunityProfile({}, "ok", { ...base, look }, as("ana"))).look, look);
  // Guardar el nombre sin mandar el personaje no lo borra.
  assert.deepEqual((await setCommunityProfile({}, "ok", base, as("ana"))).look, look);
  const { post } = await createCommunityPost({}, "ok", { kind: "racha", days: 3, color: "palo" }, as("ana"));
  assert.equal(post.color, "palo"); assert.deepEqual(post.look, look);
  await assert.rejects(createCommunityPost({}, "ok", { kind: "racha", days: 3, color: "azul" }, as("ana")));
  assert.deepEqual((await addCommunityComment({}, "ok", post.id, { text: "Gracias" }, as("ana"))).comment.look, look);
  const seen = (await readCommunityFeed({}, "ok", as("beto"))).posts[0];
  assert.deepEqual([seen.look, seen.color], [look, "palo"]);
  assert.deepEqual((await readCommunityComments({}, "ok", post.id, as("beto"))).comments[0].look, look);
  await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, as("beto"));
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [{ who: ana, name: "Ana", state: "enviada", look, edition: "ene27" }]);
});

test("presentación e Instagram: filtro, quién los ve y borrado", async () => {
  const { db, as, advance } = world();
  const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto"); await join(as, "caro", "Caro");
  const base = { consent: true, displayName: "Ana", audience: "comunidad" }, save = (x) => setCommunityProfile({}, "ok", { ...base, ...x }, as("ana"));
  const see = async (uid) => { const r = await readCommunityPerson({}, "ok", ana, as(uid)); return [r.bio, r.instagram]; };
  assert.deepEqual((({ bio, instagram, instagramViewers, introHidden }) => [bio, instagram, instagramViewers, introHidden])(await getCommunityProfile({}, "ok", as("ana"))), ["", "", "amigos", false]);
  for (const bad of [{ bio: "x".repeat(121) }, { bio: "mirá www.algo.com" }, { bio: "llamame al 11 5555 4444" }, { bio: null }, { bio: 3 }, { instagram: "https://instagram.com/ana" }, { instagram: "a b" }, { instagram: "ana..fit" }, { instagram: ".ana" }, { instagram: "x".repeat(31) }, { instagram: null }, { instagramViewers: "todos" }]) await assert.rejects(save(bad), /./, JSON.stringify(bad));
  assert.equal((await save({ bio: "  Entreno a la\nmañana  ", instagram: "@Ana.Fit" })).bio, "Entreno a la mañana");
  // Sin elegir otra cosa, el Instagram lo ven solo los amigos. Una app anterior que no los manda no los borra.
  await save({}); assert.deepEqual(await see("ana"), ["Entreno a la mañana", "ana.fit"]); assert.deepEqual(await see("beto"), ["Entreno a la mañana", ""]);
  await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, as("beto")); assert.equal((await see("beto"))[1], "");
  await changeCommunityRelation({}, "ok", { who: beto, action: "aceptar" }, as("ana")); assert.equal((await see("beto"))[1], "ana.fit"); assert.equal((await see("caro"))[1], "");
  await save({ instagramViewers: "comunidad" }); assert.equal((await see("caro"))[1], "ana.fit");
  await save({ instagramViewers: "nadie" }); assert.equal((await see("beto"))[1], ""); assert.equal((await see("ana"))[1], "ana.fit");
  await save({ bio: "", instagram: "" }); assert.deepEqual(await see("ana"), ["", ""]);
  // Al salir y pasar los 30 días no queda nada, tampoco los reportes al perfil.
  await save({ bio: "Hola", instagram: "ana.fit" }); await reportCommunityContent({}, "ok", { who: ana }, as("caro"));
  await setCommunityProfile({}, "ok", { consent: false }, as("ana")); advance(31 * 86_400_000);
  assert.deepEqual(await purgeExpiredCommunityMembers({}, as("ana")), { purged: 1 });
  assert.doesNotMatch(JSON.stringify([...db.docs]), /ana\.fit|comunidad\.perfil/); assert.equal([...db.docs.keys()].some((p) => p.includes(`handles/${ana}`) || p.includes(`handles~${ana}`)), false);
});

test("perfil ajeno: solo lo que quien mira puede ver, sin uid ni datos privados", async () => {
  const { db, as } = world();
  const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto"); await join(as, "caro", "Caro");
  await createCommunityPost({}, "ok", { kind: "semana", week: 1 }, as("ana"));
  await createCommunityPost({}, "ok", { kind: "mensaje", text: "Solo para amigos", audience: "amigos" }, as("ana"));
  await createCommunityPost({}, "ok", { kind: "racha", days: 2 }, as("caro"));
  const see = (uid, who = ana) => readCommunityPerson({}, "ok", who, as(uid));
  let r = await see("beto");
  assert.deepEqual(Object.keys(r).sort(), ["badges", "bio", "edition", "followers", "following", "friends", "instagram", "look", "mine", "name", "next", "ok", "posts", "premios", "relation", "who"]);
  assert.deepEqual([r.name, r.edition, r.mine, r.relation, r.friends, r.posts.map((p) => p.kind)], ["Ana", "ene27", false, null, 0, ["semana"]]);
  assert.deepEqual(r.badges, [{ id: "primera", art: "publicar", name: "Publicar", detail: "Publicaciones en la comunidad", level: 1 }]);
  assert.doesNotMatch(JSON.stringify(r), /"uid"|"ana"|participants/);
  assert.equal((await see("ana")).posts.length, 2); assert.equal((await see("ana")).mine, true);
  await changeCommunityRelation({}, "ok", { who: ana, action: "pedir" }, as("beto"));
  assert.equal((await see("beto")).relation, "enviada"); assert.equal((await see("beto")).posts.length, 1);
  await changeCommunityRelation({}, "ok", { who: beto, action: "aceptar" }, as("ana"));
  r = await see("beto"); assert.deepEqual([r.relation, r.friends, r.posts.length], ["amigo", 1, 2]);
  // Bloqueo, salida de la comunidad, cuenta inactiva e identificadores falsos: no existe.
  await changeCommunityRelation({}, "ok", { who: beto, action: "bloquear" }, as("ana"));
  assert.equal((await see("beto")).status, 404); assert.equal((await see("ana", beto)).status, 404);
  await setCommunityProfile({}, "ok", { consent: false }, as("ana"));
  assert.equal((await see("caro")).status, 404); assert.equal((await see("ana", beto)).status, 403);
  db.put("participants/beto", firestoreFields({ accountStatus: "suspended" }));
  assert.equal((await see("caro", beto)).status, 404);
  assert.equal((await see("caro", "noexiste1234")).status, 404); assert.equal((await see("caro", "../x")).status, 400);
});

test("una insignia de comunidad se comparte solo si está ganada", async () => {
  const { as } = world(); await join(as, "ana", "Ana");
  const share = (badge) => createCommunityPost({}, "ok", { kind: "insignia", badge }, as("ana"));
  assert.equal((await share("com-primera-1")).status, 400);
  await createCommunityPost({}, "ok", { kind: "mensaje", text: "Hola" }, as("ana"));
  assert.equal((await share("com-primera-1")).ok, true); assert.equal((await share("com-primera-2")).status, 400);
});

test("un muro lleno no gasta una consulta por publicación ni por autor", async () => {
  const { db, as } = world(); let calls = 0;
  const people = Array.from({ length: 45 }, (_, i) => `p${i}`);
  for (const uid of ["mira", ...people]) { db.put(`participants/${uid}`, firestoreFields({ accountStatus: "active" })); await join(as, uid, `Nombre ${uid}`); }
  let id = ""; for (const uid of people) id = (await createCommunityPost({}, "ok", { kind: "racha", days: 3 }, as(uid))).post.id;
  for (const uid of people) await addCommunityComment({}, "ok", id, { text: "Vamos" }, as(uid));
  const counted = as("mira");
  for (const k of ["getPrivateDocument", "batchGetPrivateDocuments", "listPrivateDocuments", "queryPrivateDocuments", "commitPrivateWrites"]) { const f = counted.dependencies[k]; counted.dependencies[k] = (...a) => { calls++; return f(...a); }; }
  const feed = await readCommunityFeed({}, "ok", counted); assert.equal(feed.posts.length, 15); assert.ok(calls <= 12, `muro: ${calls}`);
  calls = 0; assert.equal((await readCommunityComments({}, "ok", id, counted)).comments.length, 45); assert.ok(calls <= 12, `comentarios: ${calls}`);
  calls = 0; assert.equal((await readCommunityPerson({}, "ok", feed.posts[0].who, counted)).ok, true); assert.ok(calls <= 12, `perfil: ${calls}`);
});

test("lo publicado se puede ver un año después, de a tandas y sin repetir", async () => {
  const { db, as, advance } = world(); const people = Array.from({ length: 26 }, (_, i) => `h${i}`);
  for (const uid of ["mira", ...people]) { db.put(`participants/${uid}`, firestoreFields({ accountStatus: "active" })); await join(as, uid, `Nombre ${uid}`); }
  const vieja = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "La primera" }, as("h0"))).post.id, ids = [vieja];
  const privada = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "Solo amigos", audience: "amigos" }, as("h0"))).post.id;
  for (let i = 0; i < 129; i++) { advance(3 * 86_400_000); ids.push((await createCommunityPost({}, "ok", { kind: "racha", days: 3 }, as(people[1 + (i % 25)]))).post.id); }
  const seen = []; let after = "", vueltas = 0;
  do { const r = await readCommunityFeed({}, "ok", { ...as("mira"), after }); assert.equal(r.ok, true); assert.ok(r.posts.length <= 15); if (after) assert.equal(r.featured, null); seen.push(...r.posts.map((p) => p.id)); after = r.next; } while (after && ++vueltas < 20);
  assert.deepEqual(seen, [...ids].reverse(), "todas, de la más nueva a la más vieja"); assert.ok(!seen.includes(privada), "lo de amigos sigue privado");
  const h0 = (await readCommunityFeed({}, "ok", { ...as("mira"), after: ids[1] })).posts[0]; assert.equal(h0.id, vieja);
  const perfil = await readCommunityPerson({}, "ok", h0.who, as("mira")); assert.deepEqual(perfil.posts.map((p) => p.id), [vieja], "el perfil no se vacía con el tiempo"); assert.equal(perfil.next, "");
  await deleteCommunityPost({}, "ok", vieja, as("h0")); assert.deepEqual((await readCommunityFeed({}, "ok", { ...as("mira"), after: ids[1] })).posts, [], "si su autor la borra, deja de verse");
  assert.deepEqual(await readCommunityFeed({}, "ok", { ...as("mira"), after: "../x" }), { ok: false, status: 400 });
});

test("entreno con ejercicios: se guarda y se ve tal cual; nada de texto libre ni en otros tipos", async () => {
  const { as } = world();
  await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  const detail = "f2a.gym.0x3@42.5!,1x3", base = { kind: "entreno", week: 6, session: 1 };
  const { post } = await createCommunityPost({}, "ok", { ...base, detail }, as("ana"));
  assert.equal(post.detail, detail);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.find((p) => p.id === post.id).detail, detail);
  assert.equal("detail" in (await createCommunityPost({}, "ok", base, as("ana"))).post, false);
  for (const malo of ["", "hola", "f2a.gym.0x3 <b>", "f2a.parque.0x3", "f2a.gym.0x3@1000", "f2a.gym.0x0", `f2a.gym.${Array(13).fill("0x3").join(",")}`, 3, ["f2a.gym.0x3"]])
    await assert.rejects(createCommunityPost({}, "ok", { ...base, detail: malo }, as("ana")), undefined, String(malo));
  await assert.rejects(createCommunityPost({}, "ok", { kind: "racha", days: 3, detail }, as("ana")));
});

const HORA = 3600_000;
const chispa = async (as, uid, body) => (await createCommunityPost({}, "ok", { chispa: true, ...body }, as(uid))).post;
const chispasDe = async (as, uid) => (await readCommunityChispas({}, "ok", as(uid))).people;

test("chispas: datos acotados, y la duración y los kilos solo en un entreno", () => {
  const ok = { kind: "entreno", week: 2, session: 1, detail: "f2a.gym.0x3@42.5!", minutes: 52, volume: 4380 };
  assert.deepEqual((({ minutes, volume, chispa }) => [minutes, volume, chispa])(cleanPost({ ...ok, chispa: true })), [52, 4380, true]);
  for (const bad of [{ ...ok, minutes: 0 }, { ...ok, minutes: 301 }, { ...ok, minutes: 5.5 }, { ...ok, volume: "9" }, { ...ok, volume: 200_001 }, { ...ok, chispa: "sí" }, { ...ok, chispa: false },
    { kind: "racha", days: 3, minutes: 20 }, { kind: "semana", week: 2, volume: 9 }, { kind: "mensaje", text: "Solo texto", chispa: true }, { kind: "racha", days: 3, chispa: true, text: "a".repeat(121) }]) assert.throws(() => cleanPost(bad), undefined, JSON.stringify(bad));
});

test("fotos con control automático: normal, dudosa, rechazada y sin respuesta", async () => {
  const { db, as, admin } = world(); await join(as, "ana", "Ana"); await join(as, "beto", "Beto"); const photo = encodeBase64(JPEG);
  const sube = (veredicto, extra = {}) => createCommunityPost({}, "ok", { kind: "mensaje", photo, ...extra }, { dependencies: { ...as("ana").dependencies, reviewPhoto: async () => veredicto } });
  const ve = async (id) => (await readCommunityFeed({}, "ok", as("beto"))).posts.find((p) => p.id === id);
  const normal = (await sube("aprobar")).post; assert.equal(normal.photoStatus, "aprobada"); assert.equal((await ve(normal.id)).tapada, undefined); assert.ok((await readCommunityPhoto({}, "ok", normal.id, as("beto"))).image);
  const dudosa = (await sube("tapar")).post; assert.equal((await ve(dudosa.id)).tapada, true); assert.equal((await ve(dudosa.id)).photo, true);
  const antes = db.docs.size; assert.equal((await sube("rechazar")).status, 422); assert.equal(db.docs.size, antes, "no se guarda nada");
  const espera = (await sube(null)).post; assert.equal(espera.photoStatus, "pendiente"); assert.equal(await ve(espera.id), undefined);
  assert.deepEqual((await listCommunityPhotos({}, "tok", admin())).items.map((x) => x.post), [espera.id], "a Leandro le llega solo la que quedó sin veredicto");
  const badges = (await getCommunityProfile({}, "ok", as("ana"))).badges; assert.deepEqual(["foto", "primera"].map((id) => badges.find((b) => b.id === id).progress), [1, 3]);
  const ch = (await sube("aprobar", { chispa: true })).post; assert.equal(Date.parse(ch.until) - Date.parse(ch.createdAt), 24 * 3600_000); assert.equal((await chispasDe(as, "beto")).length, 1);
});

test("foto de perfil: solo la aprobada se guarda, la ve la comunidad y se va con el personaje, el reporte o la baja", async () => {
  const { db, as, admin, advance } = world(), ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto"), photo = encodeBase64(JPEG);
  const con = (uid, verdict) => { const o = as(uid); o.dependencies.reviewPhoto = async () => verdict; return o; };
  const look = { avatar: "fuego", color: "rosa" };
  await setCommunityProfile({}, "ok", { consent: true, displayName: "Ana", look }, as("ana"));
  for (const [v, status] of [["tapar", 422], ["rechazar", 422], [null, 503]]) assert.equal((await setCommunityFace({}, "ok", { photo }, con("ana", v))).status, status);
  assert.equal([...db.docs.keys()].some((p) => p.includes("/faces/")), false, "nada guardado");
  assert.equal((await readCommunityFace({}, "ok", ana, as("beto"))).status, 404);
  const uno = await setCommunityFace({}, "ok", { photo }, con("ana", "aprobar")); assert.equal(uno.look.avatar, "fuego"); assert.ok(uno.look.foto);
  assert.equal((await readCommunityPerson({}, "ok", ana, as("beto"))).look.foto, uno.look.foto);
  assert.equal(typeof (await readCommunityFace({}, "ok", ana, as("beto"))).image, "string");
  const dos = await setCommunityFace({}, "ok", { photo }, con("ana", "aprobar")); assert.notEqual(dos.look.foto, uno.look.foto);
  await assert.rejects(setCommunityFace({}, "ok", { photo: "x" }, con("ana", "aprobar"))); await assert.rejects(setCommunityFace({}, "ok", { photo, who: beto }, con("ana", "aprobar")));
  // Quien no es parte, o está bloqueado, no la ve.
  assert.equal((await readCommunityFace({}, "ok", ana, as("eva"))).ok, false);
  await changeCommunityRelation({}, "ok", { who: beto, action: "bloquear" }, as("ana")); assert.equal((await readCommunityFace({}, "ok", ana, as("beto"))).status, 404);
  // Elegir un personaje la saca.
  const pj = await setCommunityProfile({}, "ok", { consent: true, displayName: "Ana", look }, as("ana")); assert.deepEqual(pj.look, look);
  assert.equal([...db.docs.keys()].some((p) => p.includes("/faces/")), false);
  // Con tres reportes deja de verse; si ELESFIT la oculta, se borra y no se puede subir otra.
  await setCommunityFace({}, "ok", { photo }, con("ana", "aprobar"));
  for (const uid of ["caro", "dani", "eva"]) { await join(as, uid, uid + "x"); await reportCommunityContent({}, "ok", { who: ana, reason: "ofensivo" }, as(uid)); }
  assert.equal((await readCommunityFace({}, "ok", ana, as("caro"))).status, 404);
  const [caso] = (await listCommunityReports({}, "ok", admin())).items; assert.match(caso.text, /Con foto de perfil/);
  assert.equal((await resolveCommunityReport({}, "ok", { key: caso.key, decision: "ocultar", reason: "foto indebida" }, admin())).ok, true);
  assert.equal([...db.docs.keys()].some((p) => p.includes("/faces/")), false); assert.equal((await setCommunityFace({}, "ok", { photo }, con("ana", "aprobar"))).status, 403);
  // La baja definitiva también la borra.
  await setCommunityFace({}, "ok", { photo }, con("caro", "aprobar")); await setCommunityProfile({}, "ok", { consent: false }, as("caro"));
  advance(31 * 86400000); await purgeExpiredCommunityMembers({}, as("caro"));
  assert.equal([...db.docs.keys()].some((p) => p.includes("/faces/")), false);
});
test("chispas: se ven 24 horas, no tocan el muro ni la insignia y después no las ve nadie", async () => {
  const { db, as, advance } = world(); await join(as, "ana", "Ana"); await join(as, "beto", "Beto"); await join(as, "caro", "Caro", "amigos");
  const uno = await chispa(as, "ana", { kind: "racha", days: 12, text: "Doce" }); await chispa(as, "ana", { kind: "semana", week: 1 }); await chispa(as, "caro", { kind: "racha", days: 2 });
  assert.match(uno.id, /^ch\d{13}-/); assert.equal(Date.parse(uno.until) - Date.parse(uno.createdAt), 24 * HORA);
  const ve = await chispasDe(as, "beto"); assert.deepEqual(ve.map((g) => [g.name, g.items.map((x) => x.kind)]), [["Ana", ["racha", "semana"]]], "de la más vieja a la más nueva; la de amigos no");
  assert.ok(!JSON.stringify(ve).includes('"uid"')); assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0);
  assert.equal((await getCommunityProfile({}, "ok", as("ana"))).badges.find((b) => b.id === "primera").progress, 0);
  assert.equal((await getCommunityProfile({}, "ok", as("ana"))).chispas, true);
  // Reacciones y respuestas: la respuesta la ve solo quien la subió.
  const r = await setCommunityFuerza({}, "ok", uno.id, { on: true, kind: "fuego" }, as("beto")); assert.deepEqual([r.reaction, r.reactions.fuego], ["fuego", 1]); assert.equal((await chispasDe(as, "beto"))[0].items[0].myReaction, "fuego");
  await setCommunityProfile({}, "ok", { consent: true, displayName: "Caro", audience: "comunidad" }, as("caro"));
  const res = (await addCommunityComment({}, "ok", uno.id, { text: "Hola" }, as("beto"))).comment, lee = async (uid) => (await readCommunityComments({}, "ok", uno.id, as(uid))).comments.map((k) => k.text);
  assert.deepEqual([await lee("ana"), await lee("beto"), await lee("caro")], [["Hola"], ["Hola"], []]);
  const cuenta = async (uid) => (await chispasDe(as, uid)).find((g) => g.name === "Ana").items[0].comments; assert.deepEqual([await cuenta("ana"), await cuenta("beto"), await cuenta("caro")], [1, 0, 0]);
  assert.equal((await addCommunityComment({}, "ok", uno.id, { text: "Yo" }, as("ana"))).status, 400); assert.equal((await addCommunityComment({}, "ok", uno.id, { text: "Yo", reply: res.id }, as("caro"))).status, 400);
  const dos = (await addCommunityComment({}, "ok", uno.id, { text: "Otra" }, as("beto"))).comment; assert.equal((await editCommunityComment({}, "ok", uno.id, dos.id, { text: "Otra más" }, as("beto"))).ok, true);
  assert.equal((await deleteCommunityComment({}, "ok", uno.id, dos.id, as("caro"))).status, 404); assert.equal((await deleteCommunityComment({}, "ok", uno.id, dos.id, as("ana"))).ok, true); assert.equal(await cuenta("ana"), 1);
  assert.equal((await setCommunityFuerza({}, "ok", uno.id, { on: true }, as("ana"))).status, 400, "no a la propia");
  assert.equal((await deleteCommunityPost({}, "ok", uno.id, as("beto"))).status, 404);
  // Bloqueo en las dos direcciones.
  await changeCommunityRelation({}, "ok", { who: ve[0].who, action: "bloquear" }, as("beto")); assert.deepEqual(await chispasDe(as, "beto"), []); await changeCommunityRelation({}, "ok", { who: ve[0].who, action: "desbloquear" }, as("beto"));
  advance(24 * HORA); assert.deepEqual(await chispasDe(as, "ana"), [], "vencida no la ve ni quien la subió"); assert.equal((await setCommunityFuerza({}, "ok", uno.id, { on: false }, as("beto"))).status, 404);
  // La limpieza borra la chispa con todo lo que colgaba, incluidos los índices.
  assert.deepEqual(await purgeExpiredChispas({}, as("ana")), { expired: 3, deleted: 3 }); assert.deepEqual([...db.docs.keys()].filter((k) => k.includes("ch9") || k.includes("chispas")), []);
});

test("chispas: con foto, las 24 horas empiezan al aprobarla; sin revisar vence a las 48", async () => {
  const { db, as, admin, advance } = world(); await join(as, "ana", "Ana"); await join(as, "beto", "Beto"); const photo = encodeBase64(JPEG);
  const p = await chispa(as, "ana", { kind: "mensaje", photo }), otra = await chispa(as, "ana", { kind: "mensaje", photo });
  assert.equal(p.photoStatus, "pendiente"); assert.deepEqual(await chispasDe(as, "beto"), []); assert.equal((await chispasDe(as, "ana"))[0].items.length, 2);
  advance(30 * HORA); const cola = (await listCommunityPhotos({}, "ok", admin())).items; assert.deepEqual(cola.map((x) => x.chispa), [true, true]);
  assert.equal((await decideCommunityPhoto({}, "ok", { post: p.id, decision: "aprobar", reason: "Entreno" }, admin())).ok, true);
  advance(23 * HORA); assert.equal((await chispasDe(as, "beto"))[0].items.length, 1); assert.equal((await readCommunityPhoto({}, "ok", p.id, as("beto"))).ok, true);
  assert.deepEqual((await listCommunityPhotos({}, "ok", admin())).items, [], "la que nadie revisó en 48 horas ya no se ofrece"); assert.equal((await readCommunityPhoto({}, "ok", otra.id, as("ana"))).status, 404);
  advance(HORA + 5000); assert.deepEqual(await chispasDe(as, "beto"), []); await purgeExpiredChispas({}, as("ana")); assert.deepEqual([...db.docs.keys()].filter((k) => k.includes(p.id) || k.includes(otra.id)), []);
});

test("chispas: tope por persona, reporte que espera la revisión y borrado propio", async () => {
  const { db, as, admin, advance } = world(); for (const [u, n] of [["ana", "Ana"], ["beto", "Beto"], ["caro", "Caro"], ["dani", "Dani"]]) await join(as, u, n);
  const mala = await chispa(as, "ana", { kind: "racha", days: 1, text: "Algo feo" }); for (const u of ["beto", "caro", "dani"]) await reportCommunityContent({}, "ok", { post: mala.id, reason: "ofensivo" }, as(u));
  assert.deepEqual(await chispasDe(as, "beto"), []); advance(25 * HORA); assert.equal((await purgeExpiredChispas({}, as("ana"))).expired, 0, "reportada: espera la revisión");
  const [item] = (await listCommunityReports({}, "ok", admin())).items; assert.deepEqual([item.chispa, item.text, item.hidden], [true, "Algo feo", true]);
  assert.equal((await resolveCommunityReport({}, "ok", { key: item.key, decision: "borrar", reason: "Ofensivo" }, admin())).ok, true); await drainCommunityCleanup({}, as("ana")); assert.deepEqual([...db.docs.keys()].filter((k) => k.includes(mala.id)), []);
  let ultima; for (let i = 0; i < 10; i++) ultima = await chispa(as, "ana", { kind: "racha", days: 1 }); assert.equal((await createCommunityPost({}, "ok", { kind: "racha", days: 1, chispa: true }, as("ana"))).status, 429);
  assert.equal((await deleteCommunityPost({}, "ok", ultima.id, as("ana"))).ok, true); assert.equal((await chispasDe(as, "ana"))[0].items.length, 9);
  // Salir de la comunidad también las borra a los 30 días.
  await setCommunityProfile({}, "ok", { consent: false }, as("ana")); assert.deepEqual(await chispasDe(as, "beto"), []); advance(31 * 24 * HORA); await purgeExpiredCommunityMembers({}, as("ana")); await drainCommunityCleanup({}, as("ana"));
  assert.deepEqual([...db.docs.keys()].filter((k) => k.includes("/chispas/")), []);
});

test("con la edición terminada se mira, se borra lo propio y se puede salir; no se publica", async () => {
  const { as } = world(); const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto");
  const mio = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "Hola" }, as("ana"))).post.id, suyo = (await createCommunityPost({}, "ok", { kind: "mensaje", text: "Buenas" }, as("beto"))).post.id;
  const k = (await addCommunityComment({}, "ok", suyo, { text: "Vamos" }, as("ana"))).comment.id;
  const fin = (uid) => { const o = as(uid); o.dependencies.authorize = async (_e, _t, { write } = {}) => write ? { ok: false, status: 403 } : { ok: true, uid, groupId: "ene27" }; return o; };
  const no = { ok: false, status: 403 };
  assert.equal((await readCommunityFeed({}, "ok", fin("ana"))).posts.length, 2); assert.equal((await readCommunityPerson({}, "ok", beto, fin("ana"))).ok, true);
  assert.deepEqual(await createCommunityPost({}, "ok", { kind: "mensaje", text: "Otra" }, fin("ana")), no); assert.deepEqual(await addCommunityComment({}, "ok", suyo, { text: "Otro" }, fin("ana")), no);
  assert.deepEqual(await setCommunityFuerza({}, "ok", suyo, { on: true }, fin("ana")), no); assert.deepEqual(await setCommunityProfile({}, "ok", { consent: true, displayName: "Otra", audience: "comunidad" }, fin("ana")), no);
  assert.deepEqual(await changeCommunityRelation({}, "ok", { who: beto, action: "pedir" }, fin("ana")), no);
  assert.equal((await deleteCommunityPost({}, "ok", suyo, fin("ana"))).ok, false, "solo lo propio");
  assert.equal((await reportCommunityContent({}, "ok", { post: suyo }, fin("ana"))).ok, true);
  assert.equal((await deleteCommunityComment({}, "ok", suyo, k, fin("ana"))).ok, true); assert.equal((await deleteCommunityPost({}, "ok", mio, fin("ana"))).ok, true);
  assert.equal((await changeCommunityRelation({}, "ok", { who: beto, action: "bloquear" }, fin("ana"))).state, "bloqueaste");
  assert.equal((await setCommunityProfile({}, "ok", { consent: false }, fin("ana"))).ok, true); assert.equal((await readCommunityPerson({}, "ok", ana, fin("beto"))).ok, false);
});

test("quien fue bloqueado no puede sacarse el bloqueo bloqueando y desbloqueando", async () => {
  const { as } = world(); const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto");
  await createCommunityPost({}, "ok", { kind: "mensaje", text: "Hola" }, as("ana"));
  const rel = (uid, who, action) => changeCommunityRelation({}, "ok", { who, action }, as(uid)), ve = async (uid) => (await readCommunityFeed({}, "ok", as(uid))).posts.length;
  assert.equal(await ve("beto"), 1); await rel("ana", beto, "bloquear"); assert.equal(await ve("beto"), 0);
  await rel("beto", ana, "bloquear"); await rel("beto", ana, "desbloquear");
  assert.equal(await ve("beto"), 0, "el bloqueo de Ana sigue"); assert.equal((await rel("beto", ana, "pedir")).ok, false); assert.equal((await readCommunityPerson({}, "ok", ana, as("beto"))).ok, false);
  assert.equal((await rel("ana", beto, "desbloquear")).ok, true); assert.equal(await ve("beto"), 1, "solo Ana lo levanta");
  await rel("ana", beto, "bloquear"); await rel("beto", ana, "bloquear"); await rel("ana", beto, "desbloquear"); assert.equal(await ve("beto"), 0, "si se bloquearon los dos, queda el otro bloqueo");
});

const rel = (as, uid, who, action) => changeCommunityRelation({}, "ok", { who, action }, as(uid));
const cuantos = async (as, uid, who) => { const r = await readCommunityPerson({}, "ok", who, as(uid)); return [r.followers, r.following, r.friends, r.relation]; };

test("seguir: al instante, sin pedir permiso; si los dos se siguen son amigos y al dejar queda un solo lado", async () => {
  const { as, db } = world();
  const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto");
  await createCommunityPost({}, "ok", { kind: "racha", days: 3, audience: "amigos" }, as("ana"));
  assert.equal((await rel(as, "beto", ana, "seguir")).state, "enviada");
  assert.equal((await rel(as, "beto", ana, "seguir")).state, "enviada", "repetir no cambia nada");
  assert.deepEqual(await cuantos(as, "beto", ana), [1, 0, 0, "enviada"]);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0, "seguir no abre «Solo amigos»");
  assert.equal((await rel(as, "ana", beto, "seguir")).state, "amigo");
  assert.deepEqual(await cuantos(as, "beto", ana), [1, 1, 1, "amigo"]);
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1);
  // Beto deja de seguir a Ana: Ana lo sigue siguiendo a él.
  assert.equal((await rel(as, "beto", ana, "dejar")).state, "recibida");
  assert.deepEqual(await cuantos(as, "beto", ana), [0, 1, 0, "recibida"]); assert.deepEqual(await cuantos(as, "ana", beto), [1, 0, 0, "enviada"]);
  assert.equal((await rel(as, "beto", ana, "dejar")).state, "recibida", "no lo seguía: nada que dejar");
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0);
  // Beto quita a Ana de sus seguidores: no queda nada entre los dos.
  assert.equal((await rel(as, "beto", ana, "quitar-seguidor")).state, null);
  assert.deepEqual(await cuantos(as, "ana", beto), [0, 0, 0, null]); assert.ok(![...db.docs.keys()].some((p) => p.includes("/links/")));
  // Quitar un seguidor entre amigos deja lo mío como estaba.
  await rel(as, "ana", beto, "seguir"); await rel(as, "beto", ana, "seguir");
  assert.equal((await rel(as, "ana", beto, "quitar-seguidor")).state, "enviada"); assert.deepEqual(await cuantos(as, "beto", ana), [0, 1, 0, "recibida"]);
  assert.equal((await rel(as, "beto", ana, "quitar-seguidor")).state, null);
  await assert.rejects(rel(as, "ana", beto, "espiar"), /inválida/);
});

test("bloquear corta los dos lados y descuenta la amistad; sin permiso de escritura se puede dejar pero no seguir", async () => {
  const { as } = world();
  const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto");
  await rel(as, "ana", beto, "seguir"); await rel(as, "beto", ana, "seguir");
  await rel(as, "ana", beto, "bloquear");
  assert.equal((await rel(as, "beto", ana, "seguir")).status, 404);
  await rel(as, "ana", beto, "desbloquear");
  assert.deepEqual(await cuantos(as, "beto", ana), [0, 0, 0, null]);
  assert.equal((await getCommunityProfile({}, "ok", as("beto"))).badges.find((x) => x.id === "conexion").level, 1, "lo ganado no se pierde");
  await rel(as, "ana", beto, "seguir");
  const cerrada = (uid) => { const o = as(uid), a = o.dependencies.authorize; o.dependencies.authorize = async (e, t, x) => x?.write ? { ok: false, status: 403 } : a(e, t, x); return o; };
  assert.equal((await rel(cerrada, "beto", ana, "seguir")).status, 403); assert.equal((await rel(cerrada, "ana", beto, "dejar")).state, null);
});

test("borrar a quien salió hace 30 días descuenta la amistad a la otra persona una sola vez", async () => {
  const { as, db, advance } = world();
  const ana = await join(as, "ana", "Ana"), beto = await join(as, "beto", "Beto"); await join(as, "caro", "Caro");
  await rel(as, "ana", beto, "seguir"); await rel(as, "beto", ana, "seguir");
  await setCommunityProfile({}, "ok", { consent: false }, as("ana"));
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [], "quien salió no figura");
  advance(31 * 86_400_000);
  await purgeExpiredCommunityMembers({}, as("beto"));
  assert.deepEqual(await cuantos(as, "caro", beto), [0, 0, 0, null]); assert.ok(![...db.docs.keys()].some((p) => p.includes("/links/")));
});

test("buscador: comunidad activa por comienzo del nombre, sin bloqueos, sin uid y de a 30", async () => {
  const { as, db } = world();
  const ana = await join(as, "ana", "Ángela Ruiz"), beto = await join(as, "beto", "Beto"); await join(as, "caro", "Caro"); await join(as, "dani", "Dani");
  const busca = async (uid, name = "", after) => listCommunityPeople({}, "ok", { name, ...(after ? { after } : {}) }, as(uid));
  let r = await busca("beto", "ANG");
  assert.deepEqual(r, { ok: true, people: [{ who: ana, name: "Ángela Ruiz", look: null, edition: "ene27", state: null }], next: "" });
  assert.deepEqual((await busca("beto", "ruiz")).people, [], "solo el comienzo");
  assert.deepEqual((await busca("beto")).people.map((x) => x.name), ["Ángela Ruiz", "Caro", "Dani"], "sin uno mismo y por orden alfabético");
  await rel(as, "beto", ana, "seguir"); assert.equal((await busca("beto", "ang")).people[0].state, "enviada");
  await rel(as, "ana", beto, "bloquear");
  assert.deepEqual((await busca("beto", "ang")).people, []); assert.deepEqual((await busca("ana", "beto")).people, []);
  await setCommunityProfile({}, "ok", { consent: false }, as("caro")); assert.deepEqual((await busca("beto")).people.map((x) => x.name), ["Dani"]);
  db.put("participants/dani", firestoreFields({ accountStatus: "suspended" })); assert.deepEqual((await busca("beto")).people, []);
  assert.equal((await busca("caro")).status, 403, "hay que estar en la comunidad");
  await assert.rejects(busca("beto", "a".repeat(41)), /inválida/); await assert.rejects(listCommunityPeople({}, "ok", { uid: "ana" }, as("beto")), /inválida/);
  // 75 personas más: tres tandas, sin repetir ni saltear, y ningún uid en la respuesta.
  for (let i = 0; i < 75; i++) { db.put(`participants/oculto${i}`, firestoreFields({ accountStatus: "active" })); await join(as, `oculto${i}`, `Persona ${i % 7}`); }
  const vistos = []; let next = "", tandas = 0;
  do { r = await busca("beto", "persona", next); assert.ok(!JSON.stringify(r).includes("oculto") || JSON.stringify(r).includes('"who":"oculto')); vistos.push(...r.people); next = r.next; tandas++; } while (next && tandas < 9);
  assert.deepEqual([vistos.length, new Set(vistos.map((x) => x.who)).size, tandas], [75, 75, 3]);
  for (const x of vistos) assert.deepEqual(Object.keys(x).sort(), ["edition", "look", "name", "state", "who"]);
});

test("quien se sumó antes del buscador aparece la próxima vez que abre la comunidad", async () => {
  const { as, db } = world(); await join(as, "ana", "Ana"); await join(as, "beto", "Beto");
  const path = [...db.docs.keys()].find((p) => p.endsWith("communityMembers/ana")), f = { ...db.docs.get(path).fields }; delete f.communitySearch; db.put(path, f);
  const hay = async () => (await listCommunityPeople({}, "ok", { name: "an" }, as("beto"))).people.length;
  assert.equal(await hay(), 0); await getCommunityProfile({}, "ok", as("ana")); assert.equal(await hay(), 1);
});

const templatePost = (extra={}) => ({
  kind:"mensaje", photo:encodeBase64(JPEG), audience:"amigos", templateId:"S01",
  templateVersion:1, templateEdition:"ene27", requestId:"a".repeat(32), ...extra
});

test("plantillas: contrato cerrado, sin HTML, insignias, rankings ni campos de sesión", () => {
  for (const templateId of ["S01","C01","R01"]) assert.equal(cleanPost(templatePost({templateId})).templateId,templateId);
  for (const bad of [{templateId:"X01"},{templateId:["S01"]},{templateVersion:2},{templateVersion:"1"},
    {requestId:"otro"},{audience:undefined},{photo:undefined},{text:"<b>marca</b>"},{text:"＜html＞"},
    {kind:"racha",days:7},{kind:"insignia",badge:"com-voz-1"},{week:1},{volume:200},{eps:10},{rank:1},
    {html:"<b>"},{templateEdition:"../otra"},{color:"rosa"},{detail:"aaa"}]) {
    assert.throws(()=>cleanPost(templatePost(bad)),JSON.stringify(bad));
  }
});

test("plantillas: dos envíos concurrentes y reintento tras perder la respuesta dan un post y un contador",async()=>{
  const { as,db }=world();
  await join(as,"ana","Ana");
  const profile=await getCommunityProfile({},"ok",as("ana"));
  assert.equal(profile.templateEdition,"ene27");
  assert.equal(profile.templateVersion,1);
  const send=(extra={},group="ene27")=>createCommunityPost({},"ok",templatePost(extra),as("ana",group));
  const [first,second]=await Promise.all([send(),send()]);
  assert.ok(first.ok && second.ok);
  assert.equal(first.post.id,second.post.id);
  assert.equal((await send()).post.id,first.post.id);
  for(const change of [{audience:"comunidad"},{chispa:true},{text:"otro"},{templateId:"C01"}]) {
    assert.equal((await send(change)).status,409);
  }
  assert.equal((await send({},"abr27")).status,403);
  assert.equal((await send({templateEdition:"abr27"},"abr27")).status,409);
  const mine=(await readCommunityFeed({},"ok",as("ana"))).posts;
  assert.equal(mine.length,1);
  assert.equal(mine[0].templateId,"S01");
  assert.equal(mine[0].templateVersion,1);
  for(const key of ["requestId","fingerprint","templateEdition","eps","rank","badge","volume"]) assert.ok(!(key in mine[0]));
  assert.equal([...db.docs].filter(([k])=>k.includes("/communityPhotoReview/")).length,1);
  assert.equal((await getCommunityProfile({},"ok",as("ana"))).badges.find(b=>b.id==="primera").progress,1);
  assert.equal((await deleteCommunityPost({},"ok",first.post.id,as("ana"))).ok,true);
  assert.equal((await send()).status,409);
  assert.deepEqual((await readCommunityFeed({},"ok",as("ana"))).posts,[]);
});

test("plantillas: moderación, amistad, bloqueo, expiración y reintentos de Chispa",async()=>{
  const {as,admin,advance}=world();
  const ana=await join(as,"ana","Ana"), beto=await join(as,"beto","Beto");
  const send=()=>createCommunityPost({},"ok",templatePost({templateId:"R01",chispa:true}),as("ana"));
  const {post}=await send();
  assert.equal(post.photoStatus,"pendiente");
  assert.deepEqual(await chispasDe(as,"beto"),[]);
  advance(25*HORA);
  await decideCommunityPhoto({},"ok",{post:post.id,decision:"aprobar",reason:"Revisada"},admin());
  assert.deepEqual(await chispasDe(as,"beto"),[]);
  await changeCommunityRelation({},"ok",{who:beto,action:"pedir"},as("ana"));
  await changeCommunityRelation({},"ok",{who:ana,action:"aceptar"},as("beto"));
  const visible=(await chispasDe(as,"beto"))[0].items[0];
  assert.equal(visible.templateId,"R01");
  assert.equal(visible.kind,"mensaje");
  assert.equal((await send()).post.until,visible.until);
  await changeCommunityRelation({},"ok",{who:beto,action:"bloquear"},as("ana"));
  assert.deepEqual(await chispasDe(as,"beto"),[]);
  assert.equal((await readCommunityPhoto({},"ok",post.id,as("beto"))).status,404);
  advance(25*HORA);
  assert.equal((await send()).status,409);
  assert.deepEqual(await chispasDe(as,"ana"),[]);
});

test("plantillas: una baja de la edición impide volver a publicar y recuperar el recibo",async()=>{
  const {as}=world();
  await join(as,"ana","Ana");
  const actor=as("ana");
  const {authorizeCurrentGoal}=await import("../lib/account-service.js");
  const uid="ana", editionId="ELESFIT_90";
  const enrollment=status=>actor.dependencies.put("enrollments/ELESFIT_90_ana",firestoreFields({uid,editionId,status,groupId:"ene27"}));
  actor.dependencies.put("editions/ELESFIT_90",firestoreFields({
    status:"active",startAt:"2027-02-01T03:00:00Z",endAt:"2027-05-02T03:00:00Z"
  }));
  enrollment("approved");
  actor.dependencies.authorize=(env,token,{write})=>authorizeCurrentGoal({...env,FIREBASE_WEB_API_KEY:"a".repeat(40)},token,
    {write,dependencies:{...actor.dependencies, verifyFirebaseIdToken:async()=>({ok:true,uid,emailVerified:true})}});
  assert.equal((await createCommunityPost({},"ok",templatePost(),actor)).ok,true);
  enrollment("withdrawn");
  for (const requestId of ["a".repeat(32),"b".repeat(32)]) {
    assert.equal((await createCommunityPost({},"ok",templatePost({requestId}),actor)).status,403);
  }
});

test("plantillas: sin versión conocida se lee la foto de siempre",async()=>{
  const {as,db}=world(); await join(as,"ana","Ana");
  const {post}=await createCommunityPost({},"ok",templatePost({templateId:"C01"}),as("ana"));
  const entry=[...db.docs].find(([p])=>p.endsWith("/posts/"+post.id))[1];
  entry.fields.templateVersion={integerValue:"55"};
  const fallback=(await readCommunityFeed({},"ok",as("ana"))).posts[0];
  assert.equal(fallback.photo,true);
  assert.ok(!("templateId" in fallback));
});

test("plantillas: reportes ocultan, la purga quita foto, recibo y publicación",async()=>{
  const {as,admin,db,advance}=world();
  for (const uid of ["ana","beto","caro","dani"]) await join(as,uid,uid);
  const creator=as("ana");
  creator.dependencies.reviewPhoto=async()=>"tapar";
  const {post}=await createCommunityPost({},"ok",templatePost({audience:"comunidad"}),creator);
  const feed=async()=> (await readCommunityFeed({},"ok",as("beto"))).posts;
  assert.equal((await feed())[0].tapada,true);
  for(const uid of ["beto","caro","dani"]) {
    await reportCommunityContent({},"ok",{post:post.id,reason:"ofensivo"},as(uid));
  }
  assert.deepEqual(await feed(),[]);
  assert.equal((await readCommunityPhoto({},"ok",post.id,as("beto"))).status,404);
  assert.ok((await listCommunityReports({},"ok",admin())).items.some(r=>r.hidden));
  await setCommunityProfile({},"ok",{consent:false},as("ana"));
  advance(31*24*HORA);
  await purgeExpiredCommunityMembers({},as("ana"));
  await drainCommunityCleanup({},as("ana"));
  assert.deepEqual([...db.docs.keys()].filter(k=>k.includes(post.id)||k.includes("template~")),[]);
});

test("plantillas: rechazo de moderación sin recibo, foto ni contador",async()=>{
  const {as,db}=world();
  await join(as,"ana","Ana");
  const actor=as("ana");
  actor.dependencies.reviewPhoto=async()=>"rechazar";
  const antes=structuredClone(db.docs);
  assert.equal((await createCommunityPost({},"ok",templatePost(),actor)).status,422);
  assert.deepEqual(db.docs,antes);
});
