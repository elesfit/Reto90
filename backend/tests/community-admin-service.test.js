import { textQueries } from "./text-queries.js";
import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";
import { setCommunityProfile, createCommunityPost, readCommunityFeed, addCommunityComment, reportCommunityContent, readCommunityComments, readCommunityPerson, getCommunityProfile } from "../lib/community-service.js";
import { listCommunityReports, resolveCommunityReport, parseReviewKey } from "../lib/community-admin-service.js";

function fakeStore() {
  const docs = new Map(); let tick = 0;
  const put = (path, fields) => docs.set(path, { name: `x/${path}`, updateTime: `t${++tick}`, fields });
  return { docs, put,
    getPrivateDocument: async (_e, p) => docs.get(p) ? structuredClone(docs.get(p)) : null,
    batchGetPrivateDocuments: async (_e, paths) => new Map(paths.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
    commitPrivateWrites: async (_e, writes) => {
      for (const w of writes) { const cur = docs.get(w.path);
        if (w.mode === "create" && cur) return { committed: false };
        if (w.mode === "update" && (!cur || cur.updateTime !== w.updateTime)) return { committed: false }; }
      for (const w of writes) { if (w.mode === "delete") docs.delete(w.path); else put(w.path, { ...(w.mode === "update" ? docs.get(w.path).fields : {}), ...w.fields }); }
      return { committed: true };
    },
    ...textQueries(docs),
    queryPrivateDocuments: async (_e, col, { after = '', limit = 100, equal = null } = {}) => ({ documents: [...docs.keys()].filter((p) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1).sort().filter((p) => (!after || p > `${col}/${after}`) && (!equal || docs.get(p).fields[equal.field]?.stringValue === equal.value)).slice(0, limit).map((p) => docs.get(p)) }),
  listPrivateDocuments: async (_e, c, size) => { const depth = c.split("/").length + 1;
      return { documents: [...docs.keys()].filter((p) => p.startsWith(c + "/") && p.split("/").length === depth).sort().slice(0, size).map((p) => docs.get(p)) }; },
  };
}
function world() {
  const db = fakeStore();
  for (const uid of ["ana", "beto", "caro", "dani"]) db.put(`participants/${uid}`, firestoreFields({ accountStatus: "active", usernameLower: uid + ".user" }));
  let n = 0, clock = Date.parse("2027-02-03T12:00:00Z");
  const as = (uid) => ({ dependencies: { ...db, firestoreFields,
    authorize: async () => ({ ok: true, uid, groupId: "ene27" }), now: () => (clock += 1000),
    random: (len) => (uid + "_" + String(++n)).padEnd(len, "x").slice(0, len) } });
  let audits = 0;
  const admin = (ok = true) => ({ dependencies: { ...db, firestoreFields, authorizeAdmin: async () => ok ? "admin-uid" : null,
    now: () => new Date(clock), auditId: () => "audit-" + (++audits) } });
  return { db, as, admin };
}
const join = (as, uid) => setCommunityProfile({}, "ok", { consent: true, displayName: uid.toUpperCase(), audience: "comunidad" }, as(uid));
const audits = (db) => [...db.docs.entries()].filter(([p]) => p.startsWith("adminAudit/")).map(([, d]) => Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, Object.values(v)[0]])));

test("la clave de la cola no acepta rutas ni grupos inventados", () => {
  assert.ok(parseReviewKey("comunidad.abcdefgh"));
  assert.ok(parseReviewKey("comunidad.abcdefgh.ijklmnop").comment);
  for (const bad of ["ene27.abcdefgh", "otro.abcdefgh", "comunidad.../x", "comunidad.abcdefgh.ijklmnop.q", "comunidad", "comunidad.a/b/cdefgh"]) assert.equal(parseReviewKey(bad), null, bad);
});

test("sin permiso de admin no se lista ni se resuelve nada", async () => {
  const { admin } = world();
  assert.deepEqual(await listCommunityReports({}, "t", admin(false)), { ok: false, status: 403 });
  assert.deepEqual(await resolveCommunityReport({}, "t", { key: "comunidad.abcdefgh", decision: "ocultar", reason: "Revisado" }, admin(false)), { ok: false, status: 403 });
  await assert.rejects(() => resolveCommunityReport({}, "t", { key: "comunidad.abcdefgh", decision: "ocultar", reason: "" }, admin()));
});

test("los reportes llegan a la cola con autor, motivos y estado; restaurar la vuelve visible", async () => {
  const { db, as, admin } = world();
  for (const u of ["ana", "beto", "caro", "dani"]) await join(as, u);
  const { post } = await createCommunityPost({}, "ok", { kind: "mensaje", text: "Hola equipo" }, as("ana"));
  await reportCommunityContent({}, "ok", { post: post.id, reason: "spam" }, as("beto"));
  await reportCommunityContent({}, "ok", { post: post.id, reason: "ofensivo" }, as("caro"));
  await reportCommunityContent({}, "ok", { post: post.id, reason: "spam" }, as("dani"));
  const { items } = await listCommunityReports({}, "t", admin());
  assert.equal(items.length, 1);
  const it = items[0];
  assert.equal(it.key, `comunidad.${post.id}`); assert.equal(it.type, "publicacion");
  assert.deepEqual(it.author, { username: "ana.user", name: "ANA" });
  assert.equal(it.text, "Hola equipo"); assert.equal(it.reports, 3); assert.equal(it.hidden, true);
  assert.deepEqual(it.reasons, { ofensivo: 1, spam: 2, privacidad: 0, otro: 0 });
  assert.ok(!JSON.stringify(items).includes('"uid"'));
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 0);
  assert.deepEqual(await resolveCommunityReport({}, "t", { key: it.key, decision: "restaurar", reason: "No infringe las reglas" }, admin()), { ok: true, key: it.key, status: "visible" });
  assert.equal((await readCommunityFeed({}, "ok", as("beto"))).posts.length, 1, "vuelve a verse");
  assert.equal((await listCommunityReports({}, "t", admin())).items.length, 0, "sale de la cola");
  const [a] = audits(db);
  assert.equal(a.action, "community.report.restaurar"); assert.equal(a.targetUsername, "ana.user");
  assert.equal(a.fromStatus, "oculta"); assert.equal(a.toStatus, "visible"); assert.equal(a.reason, "No infringe las reglas");
  assert.deepEqual(await resolveCommunityReport({}, "t", { key: it.key, decision: "ocultar", reason: "Otra vez" }, admin()), { ok: false, status: 404 }, "ya resuelto");
});

test("ocultar es definitivo: nuevos reportes no lo reabren; borrar un comentario descuenta el contador", async () => {
  const { db, as, admin } = world();
  for (const u of ["ana", "beto", "caro"]) await join(as, u);
  const { post } = await createCommunityPost({}, "ok", { kind: "semana", week: 2 }, as("ana"));
  await reportCommunityContent({}, "ok", { post: post.id, reason: "privacidad" }, as("beto"));
  assert.equal((await listCommunityReports({}, "t", admin())).items[0].hidden, false, "1 reporte: visible pero en la cola");
  await resolveCommunityReport({}, "t", { key: `comunidad.${post.id}`, decision: "ocultar", reason: "Datos personales" }, admin());
  assert.equal((await readCommunityFeed({}, "ok", as("caro"))).posts.length, 0);
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts[0].hidden, true, "la autora la ve marcada");
  await reportCommunityContent({}, "ok", { post: post.id }, as("caro"));
  assert.equal((await listCommunityReports({}, "t", admin())).items.length, 0);

  const p2 = (await createCommunityPost({}, "ok", { kind: "racha", days: 4 }, as("ana"))).post;
  const { comment } = await addCommunityComment({}, "ok", p2.id, { text: "comentario feo" }, as("beto"));
  await reportCommunityContent({}, "ok", { post: p2.id, comment: comment.id, reason: "ofensivo" }, as("ana"));
  const it = (await listCommunityReports({}, "t", admin())).items[0];
  assert.equal(it.type, "comentario"); assert.equal(it.text, "comentario feo"); assert.equal(it.author.username, "beto.user");
  assert.equal((await resolveCommunityReport({}, "t", { key: it.key, decision: "borrar", reason: "Ofensivo" }, admin())).status, "borrada");
  assert.equal((await readCommunityComments({}, "ok", p2.id, as("ana"))).comments.length, 0);
  assert.equal((await readCommunityFeed({}, "ok", as("ana"))).posts.find((x) => x.id === p2.id).comments, 0);
  assert.deepEqual(audits(db).map((a) => a.action), ["community.report.ocultar", "community.report.borrar"]);
});

test("reportar un perfil: con tres se oculta la presentación; el panel decide y se puede volver a reportar", async () => {
  const { db, as, admin } = world();
  let who; for (const u of ["ana", "beto", "caro", "dani"]) { const r = await join(as, u); if (u === "ana") who = r.handle; }
  const write = (bio) => setCommunityProfile({}, "ok", { consent: true, displayName: "ANA", audience: "comunidad", bio, instagram: "ana.fit", instagramViewers: "comunidad" }, as("ana"));
  const report = (u, reason = "ofensivo") => reportCommunityContent({}, "ok", { who, reason }, as(u)), see = async (u) => (({ bio, instagram }) => [bio, instagram])(await readCommunityPerson({}, "ok", who, as(u)));
  await write("Algo feo");
  assert.equal((await report("ana")).status, 400); assert.equal((await reportCommunityContent({}, "ok", { who: "noexiste1234" }, as("beto"))).status, 404);
  await assert.rejects(reportCommunityContent({}, "ok", { who, post: "abcdefgh" }, as("beto")));
  assert.deepEqual(await report("beto"), { ok: true, hidden: false }); await report("beto"); await report("caro", "spam");
  assert.deepEqual(await see("dani"), ["Algo feo", "ana.fit"], "dos personas no alcanzan, aunque una insista");
  assert.deepEqual(await report("dani"), { ok: true, hidden: true });
  assert.deepEqual(await see("beto"), ["", ""]); assert.deepEqual(await see("ana"), ["Algo feo", "ana.fit"]); assert.equal((await getCommunityProfile({}, "ok", as("ana"))).introHidden, true);
  // Editarla no la destapa: la revisa el panel.
  await write("Otra cosa"); assert.deepEqual(await see("beto"), ["", ""]);
  const [it] = (await listCommunityReports({}, "t", admin())).items;
  assert.deepEqual([it.key, it.type, it.text, it.instagram, it.reports, it.hidden, it.author.username, it.reasons.ofensivo, it.reasons.spam], [`comunidad.perfil.${who}`, "perfil", "Otra cosa", "ana.fit", 3, true, "ana.user", 2, 1]);
  assert.ok(!JSON.stringify(it).includes('"uid"'));
  assert.equal((await resolveCommunityReport({}, "t", { key: it.key, decision: "borrar", reason: "Ofensivo" }, admin())).ok, true);
  assert.deepEqual(await see("ana"), ["", ""]); assert.equal((await listCommunityReports({}, "t", admin())).items.length, 0); assert.equal(audits(db)[0].action, "community.report.borrar");
  // Escribe otra y la misma persona puede volver a reportar. «Ocultar» es definitivo hasta que el panel lo cambie.
  await write("Nueva"); assert.deepEqual(await see("beto"), ["Nueva", "ana.fit"]); await report("beto");
  assert.equal((await resolveCommunityReport({}, "t", { key: it.key, decision: "ocultar", reason: "Reincide" }, admin())).status, "oculta");
  await write("Y otra"); assert.deepEqual(await see("beto"), ["", ""]); assert.deepEqual(await report("caro"), { ok: true, hidden: true });
  assert.equal(parseReviewKey(`comunidad.perfil.${who}.x`), null); assert.equal(parseReviewKey("comunidad.perfil.../x"), null); assert.equal(parseReviewKey("comunidad.perfil"), null);
});
