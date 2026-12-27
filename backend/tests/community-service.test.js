import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";
import {
  getCommunityProfile, setCommunityProfile, readCommunityFeed, createCommunityPost, deleteCommunityPost,
  readCommunityComments, addCommunityComment, editCommunityComment, deleteCommunityComment, setCommunityFuerza, readCommunityPhoto,
  reportCommunityContent, readCommunityFriends, changeCommunityRelation,
} from "../lib/community-service.js";
import { cleanText, cleanPost, canSee, postId, commentId, encodeBase64 } from "../lib/community-policy.js";
import { listCommunityPhotos, decideCommunityPhoto, readCommunityPhotoForReview } from "../lib/community-admin-service.js";
import { purgeExpiredCommunityMembers, drainCommunityCleanup } from "../lib/community-purge.js";

const JPEG = new Uint8Array(Buffer.from("/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCCAGqA/9k=", "base64"));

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
  assert.deepEqual((await readCommunityFriends({}, "ok", as("beto"))).people, [{ who: ana, name: "Ana", state: "recibida" }]);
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
  await assert.rejects(() => decideCommunityPhoto({}, "tok", { post: post.id, decision: "aprobar", reason: "" }, admin()));
  assert.equal((await decideCommunityPhoto({}, "tok", { post: post.id, decision: "aprobar", reason: "Foto de entreno" }, admin())).status, "aprobada");
  const seen = (await readCommunityFeed({}, "ok", as("beto"))).posts;
  assert.equal(seen.length, 1); assert.equal(seen[0].photo, true); assert.equal(seen[0].photoStatus, undefined);
  assert.ok((await readCommunityPhoto({}, "ok", post.id, as("beto"))).image);
  const audits = [...db.docs.entries()].filter(([k]) => k.startsWith("adminAudit/")).map(([, d]) => d.fields.action.stringValue);
  assert.deepEqual(audits, ["community.photo.aprobar"]);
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
  assert.deepEqual(feed.posts[0].top, { id: c.id, who: feed.posts[0].top.who, name: "Caro", text: "Qué semana", fuerza: 2 });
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
