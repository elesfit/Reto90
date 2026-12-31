import test from "node:test";
import assert from "node:assert/strict";
import { setCommunityPrizes } from "../lib/community-prizes.js";
import * as com from "../lib/community-service.js";
import { weeklyProgressPath } from "../lib/weekly-progress-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { COHORT_STARTS } from "../lib/platform-policy.js";
import { projectTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
import { mejorRacha } from "../../mapa/data/racha.js";
import { store, env, uid } from "./privacy-store.js";
import { textQueries } from "./text-queries.js";

const NADA = { marco: null, fondo: null, titulo: null };
function mundo(dia, groupId = "ene27") {
  const { docs, put, dependencies } = store(), now = Date.parse(COHORT_STARTS[groupId]) + (dia - 1) * 86_400_000; let lecturas = 0;
  const quien = (id) => ({ dependencies: { ...dependencies, ...textQueries(docs), firestoreFields, now: () => now, authorize: async () => ({ ok: true, uid: id, groupId, now }),
    batchGetPrivateDocuments: async (_e, paths) => { lecturas += paths.filter((p) => p.includes("/progress/")).length; return new Map(paths.map((p) => [p, docs.get(p) || null])); } } });
  const miembro = (id, h) => { put(`participants/${id}`, { accountStatus: "active" }); put(com.memberPath(id), { communityConsent: true, communityHandle: h.repeat(12), communityDisplayName: h, communityAudience: "comunidad", groupId }); put(com.handlePath(h.repeat(12)), { uid: id }); };
  miembro(uid, "a"); miembro("beto", "b");
  const semana = (n, s, p, extra = {}) => { const data = projectTrainingWeek({ w: { [n]: { s, p, h: Array(7).fill(0), ci: 0 } }, L: {}, sets: {} }, n), path = weeklyProgressPath(uid, n);
    put(path, { groupId, schemaVersion: 1, payload: JSON.stringify(data), ...extra }); docs.get(path).updateTime = new Date(now).toISOString(); return { s, p }; };
  return { docs, semana, quien, pedir: (x) => setCommunityPrizes(env, "", x, quien(uid)), ver: () => com.readCommunityPerson({}, "", "a".repeat(12), quien("beto")), lecturas: () => lecturas };
}
const pasos = (n) => Array.from({ length: 7 }, (_, i) => (n === 13 && i === 6 ? 0 : 9000));

test("premios: sin semanas respaldadas nadie más los ve", async () => {
  const m = mundo(40), r = await m.pedir({ marco: 30, fondo: 7, titulo: 30 });
  assert.deepEqual([r.ok, r.premios, r.look], [true, NADA, null]);
  assert.deepEqual((await m.ver()).premios, NADA);
});

test("premios: se guarda solo lo comprobado y los demás lo ven en perfil, muro y comentarios", async () => {
  const m = mundo(10); m.semana(1, [1, 1, 1, 0], pasos(1)); m.semana(2, [1, 0, 0, 0], [9000, 9000, 0, 0, 0, 0, 0]);
  const r = await m.pedir({ marco: 7, fondo: 7, titulo: 30 });
  assert.deepEqual(r.premios, { marco: 7, fondo: 7, titulo: null }); assert.deepEqual(r.look, { marco: 7 });
  const x = await m.ver(); assert.deepEqual(x.premios, r.premios); assert.deepEqual(x.look, { marco: 7 }); assert.ok(!/streak|racha|uid|test-user/i.test(JSON.stringify(x)), "no sale la racha ni el uid");
  await m.pedir({ marco: 7, fondo: null, titulo: 7 });
  const post = (await com.createCommunityPost({}, "", { kind: "mensaje", text: "Hola" }, m.quien(uid))).post; await com.addCommunityComment({}, "", post.id, { text: "Sigo" }, m.quien(uid));
  assert.deepEqual((await com.readCommunityFeed({}, "", m.quien("beto"))).posts[0].look, { marco: 7, titulo: 7 }); assert.deepEqual((await com.readCommunityComments({}, "", post.id, m.quien("beto"))).comments[0].look, { marco: 7, titulo: 7 });
  const yo = await com.getCommunityProfile({}, "", m.quien(uid)); assert.deepEqual([yo.conPremios, yo.premios], [true, { marco: 7, fondo: null, titulo: 7 }]);
});

test("premios: lo ganado no se pierde aunque se corte la racha, y no se vuelve a leer", async () => {
  const m = mundo(20); m.semana(1, [1, 1, 1, 0], pasos(1)); await m.pedir({ ...NADA, marco: 7 });
  m.semana(1, [0, 0, 0, 0], Array(7).fill(0)); const antes = m.lecturas();
  assert.equal((await m.pedir({ ...NADA, titulo: 7 })).premios.titulo, 7); assert.equal(m.lecturas(), antes);
  assert.deepEqual((await m.pedir({ marco: 30, fondo: 90, titulo: 7 })).premios, { ...NADA, titulo: 7 });
  assert.deepEqual((await m.pedir(NADA)).premios, NADA); assert.equal((await com.getCommunityProfile({}, "", m.quien(uid))).look, null);
});

test("premios: semanas de otro grupo, de la beta o dañadas no comprueban nada", async () => {
  for (const extra of [{ groupId: "abr27" }, { stage: "beta" }, { schemaVersion: 2 }, { payload: "{" }]) { const m = mundo(10); m.semana(1, [1, 1, 1, 0], pasos(1), extra); assert.equal((await m.pedir({ ...NADA, marco: 7 })).premios.marco, null, JSON.stringify(extra)); }
});

test("premios: la app y el servidor dan lo mismo con los mismos datos", async () => {
  let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let v = 0; v < 40; v++) {
    const dia = 1 + Math.floor(azar() * 100), m = mundo(dia), w = {}, fallo = [.02, .08, .3][v % 3];
    for (let n = 1; n <= Math.min(13, Math.ceil(dia / 7)); n++) if (azar() > .03) w[n] = m.semana(n, [0, 0, 0].map(() => +(azar() > fallo)).concat(n >= 9 && n <= 12 && azar() > .5 ? 1 : 0), pasos(n).map((p) => (p ? Math.floor(6000 + azar() * 5000) : 0)));
    const mejor = mejorRacha((k) => w[k], Math.min(90, dia - 1));
    for (const d of [7, 30, 60, 90]) assert.equal((await m.pedir({ ...NADA, marco: d })).premios.marco, mejor >= d ? d : null, `día ${dia}, racha ${mejor}, cofre ${d}`);
  }
});

test("premios: lista cerrada, solo miembros y también con la edición terminada", async () => {
  const m = mundo(95); for (let n = 1; n <= 13; n++) m.semana(n, [1, 1, 1, 0], pasos(n));
  assert.deepEqual((await m.pedir({ marco: 90, fondo: 60, titulo: 30 })).premios, { marco: 90, fondo: 60, titulo: 30 });
  for (const bad of [null, {}, { ...NADA, marco: 8 }, { ...NADA, marco: "7" }, { ...NADA, extra: 1 }, { marco: 7, fondo: null }, { ...NADA, titulo: "Leyenda" }]) await assert.rejects(m.pedir(bad), /inválido/);
  m.docs.delete(com.memberPath(uid)); assert.equal((await m.pedir(NADA)).status, 403);
});
