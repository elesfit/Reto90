import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTrainingWeek, projectTrainingWeek, restoreTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
import { readReviews } from "../lib/eps-closing-service.js";
import { computeClosing } from "../lib/eps-closing.mjs";
import { readFollowup } from "../lib/coach-followup.js";
import { weeklyProgressPath } from "../lib/weekly-progress-service.js";
import { epsPrivatePaths } from "../lib/eps-private-service.js";
import { env as staging, store } from "./privacy-store.js";

const estado = (n, extra = {}) => ({ w: { [n]: { s: [1, 0, 0, 0], h: Array(7).fill(0), p: Array(7).fill(0), ci: 0, ...extra } }, L: {}, sets: {} });
const el = (i) => Array.from({ length: 7 }, (_, x) => +(x === i));

test("Día Difícil: viaja en el respaldo, uno por semana y solo en días con rutina", () => {
  const data = projectTrainingWeek(estado(2, { dificil: el(2) }), 2); assert.deepEqual(data.habits.hard, el(2)); assert.deepEqual(normalizeTrainingWeek(data, 2).habits.hard, el(2));
  assert.deepEqual(restoreTrainingWeek({ w: {} }, 2, data).w[2].dificil, el(2)); assert.equal(restoreTrainingWeek({ w: { 2: { dificil: el(2) } } }, 2, projectTrainingWeek(estado(2), 2)).w[2].dificil, undefined);
  assert.equal("hard" in projectTrainingWeek(estado(2), 2).habits, false, "los datos anteriores no cambian");
  for (const [n, d] of [[2, el(1)], [2, el(5)], [13, el(4)], [2, [1, 0, 1, 0, 0, 0, 0]], [2, [1]], [2, Array(7).fill("1")]]) assert.throws(() => projectTrainingWeek(estado(n, { dificil: d }), n));
});
test("Día Difícil: no suma puntos", () => {
  const puntos = (extra) => computeClosing({ reviews: readReviews(null, "ene27"), assessments: [{ milestone: 1, response: { ok: true, data: null, revision: null } }], throughDay: 7, weeks: [{ week: 1, response: { ok: true, enabled: true, revision: "2027-02-05T12:00:00Z", data: projectTrainingWeek(estado(1, extra), 1) } }] });
  assert.deepEqual(puntos({ dificil: el(2) }), puntos({})); assert.ok(puntos({}).total > 0);
});

test("Desafío de fin de semana: viaja en el respaldo, solo en sus semanas, y no suma puntos", () => {
  const data = projectTrainingWeek(estado(2, { finde: 1 }), 2); assert.equal(data.habits.weekend, 1); assert.equal(normalizeTrainingWeek(data, 2).habits.weekend, 1); assert.equal(restoreTrainingWeek({ w: {} }, 2, data).w[2].finde, 1);
  assert.equal("weekend" in projectTrainingWeek(estado(2), 2).habits, false, "los datos anteriores no cambian"); assert.equal(restoreTrainingWeek({ w: { 2: { finde: 1 } } }, 2, projectTrainingWeek(estado(2), 2)).w[2].finde, undefined);
  for (const [n, v] of [[3, 1], [2, 2], [2, "1"]]) assert.throws(() => projectTrainingWeek(estado(n, { finde: v }), n));
  const puntos = (extra) => computeClosing({ reviews: readReviews(null, "ene27"), assessments: [{ milestone: 1, response: { ok: true, data: null, revision: null } }], throughDay: 14, weeks: [1, 2].map((week) => ({ week, response: { ok: true, enabled: true, revision: "2027-02-05T12:00:00Z", data: projectTrainingWeek(estado(week, week === 2 ? extra : {}), week) } })) });
  assert.deepEqual(puntos({ finde: 1 }), puntos({}));
});

const env = { ...staging, EPS_RANKING_ENABLED: "true", WEEKLY_SYNC_ENABLED: "true", EPS_REVIEWER_UID: "reviewer" };
function mundo(day) {
  const { put, docs, dependencies } = store(), now = () => Date.parse("2027-02-01T03:00:00Z") + (day - 1) * 86400000;
  const d = { ...dependencies, now, authorizeAdmin: async (_, token) => token, batchGetPrivateDocuments: async (_, paths) => new Map(paths.map((p) => [p, docs.get(p)])) };
  return { docs, put, ver: (token = "reviewer", grupo = "ene27", e = env) => readFollowup(e, token, grupo, d),
    persona(id, semanas = {}, { activa = true, groupId = "ene27" } = {}) {
      put("enrollments/" + id, { editionId: "ELESFIT_90", uid: id, status: "approved", groupId }); put("participants/" + id, { accountStatus: activa ? "active" : "suspended", usernameLower: id });
      for (const [n, extra] of Object.entries(semanas)) { const p = weeklyProgressPath(id, +n); put(p, { schemaVersion: 1, groupId, payload: JSON.stringify(projectTrainingWeek(estado(+n, extra), +n)) }); docs.get(p).updateTime = new Date(now()).toISOString(); }
    } };
}
test("seguimiento: ordena por entrenos faltados y no cuenta el de hoy", async () => {
  const m = mundo(10); // miércoles de la semana 2: el de hoy está abierto
  m.persona("al-dia", { 1: { s: [1, 1, 1, 0] }, 2: { s: [1, 0, 0, 0] } }); m.persona("dificil", { 1: { s: [1, 1, 1, 0] }, 2: { s: [0, 0, 0, 0], dificil: el(0) } });
  m.persona("una", { 1: { s: [1, 1, 1, 0] }, 2: { s: [0, 0, 0, 0] } }); m.persona("tres", { 1: { s: [1, 0, 0, 0] } }); m.persona("sin-respaldo"); m.persona("suspendida", {}, { activa: false }); m.persona("otra", {}, { groupId: "abr27" });
  const r = await m.ver(); assert.deepEqual([r.day, r.onTrack], [10, 2]); assert.deepEqual(r.people.map((p) => [p.name, p.missed, p.lastDay]), [["tres", 3, 1], ["una", 1, 5]]);
  assert.deepEqual(r.withoutBackup, [{ name: "sin-respaldo", damaged: false }]); assert.doesNotMatch(JSON.stringify(r), /uid|steps|kg|peso/i);
});
test("seguimiento: hace tres semanas o más, datos dañados y antes de empezar", async () => {
  const m = mundo(40); m.persona("lejos", { 1: { s: [1, 1, 1, 0] } }); m.put(epsPrivatePaths("lejos").head, { x: 1 }); m.persona("rota", { 6: {} }); m.docs.get(weeklyProgressPath("rota", 6)).fields = {};
  const r = await m.ver(); assert.deepEqual(r.people.map((p) => [p.name, p.more, p.lastDay]), [["lejos", true, null]]); assert.deepEqual(r.withoutBackup, [{ name: "rota", damaged: true }]);
  const antes = mundo(1); antes.persona("ana"); assert.deepEqual((await antes.ver()).people, []);
});
test("seguimiento: solo el entrenador", async () => {
  const m = mundo(10); assert.equal((await m.ver("otra")).status, 403); assert.equal((await m.ver("")).status, 403); assert.equal((await m.ver("reviewer", "nada")).status, 400); assert.equal((await m.ver("reviewer", "ene27", { ...env, EPS_REVIEWER_UID: "" })).status, 404);
});
