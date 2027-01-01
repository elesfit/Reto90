import test from "node:test";
import assert from "node:assert/strict";
import { computeClosing, rankClosing, lastClosedDay, elapsedDays, CLOSING_PLAN, PUBLISH_FROM_DAY, STEP_GOALS } from "../lib/eps-closing.mjs";
import { MAX } from "../lib/eps-policy.mjs";
import { prepareClosing, readClosing, saveClosingReview, publishClosing, readClosingTable, closingWithdrawalWrites, closingPath, closingEntryPath } from "../lib/eps-closing-service.js";
import { weeklyProgressPath } from "../lib/weekly-progress-service.js";
import { assessmentPath } from "../lib/assessment-service.js";
import { setRankingConsent } from "../lib/ranking-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { PASOS_META } from "../../mapa/data/racha.js";
import { projectTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
import { readFileSync } from "node:fs";

const revision = "2027-02-01T15:00:00Z", START = Date.parse("2027-02-01T03:00:00Z"), day = (n) => START + n * 86400000 + 12 * 3600000;
const perfectWeek = (week, over = {}) => projectTrainingWeek({ w: { [week]: { s: week === 13 ? [1, 1, 0, 0] : [1, 1, 1, 0], h: Array.from({ length: 7 }, (_, i) => (week === 13 && i === 6 ? 0 : 1)), p: Array.from({ length: 7 }, (_, i) => (week === 13 && i === 6 ? 0 : 9500)), ci: 1, stepSources: Array.from({ length: 7 }, (_, i) => (week === 13 && i === 6 ? null : "android-sensor")), ...over } }, L: {}, sets: {} }, week);
const control = (over = {}) => ({ modality: "casa", metrics: { flex: "10", sent: "20", pla: "40", ...over } });
const weeks = (data) => Array.from({ length: 13 }, (_, i) => ({ week: i + 1, response: { ok: true, enabled: true, data: data(i + 1), revision: data(i + 1) ? revision : null } }));
const assessments = (data) => [1, 30, 60, 90].map((milestone) => ({ milestone, response: { ok: true, data: data(milestone), revision: data(milestone) ? revision : null } }));
const goals = (outcome) => Object.fromEntries(["sport", "functional"].flatMap((c) => [30, 60, 90].map((d) => [`${c}:${d}`, { outcome }])));

test("a person who completes the whole plan reaches exactly 10.000 points and never more", () => {
  const r = computeClosing({ weeks: weeks(perfectWeek), assessments: assessments(() => control()), reviews: goals("full"), throughDay: 90 });
  assert.equal(r.total, 10000); assert.deepEqual(r.points, { ...MAX }); assert.equal(r.official, false); assert.deepEqual(r.awaiting, []);
  const extra = computeClosing({ weeks: weeks((w) => perfectWeek(w, { p: Array.from({ length: 7 }, (_, i) => (w === 13 && i === 6 ? 0 : 60000)) })), assessments: assessments(() => control({ peso: "70", cin: "80" })), reviews: goals("full"), throughDay: 90 });
  assert.equal(extra.total, 10000);
});
test("nothing backed up scores zero and says which weeks are missing", () => {
  const r = computeClosing({ weeks: weeks(() => null), assessments: assessments(() => null), throughDay: 90 });
  assert.equal(r.total, 0); assert.equal(r.missingWeeks.length, 13); assert.deepEqual(r.awaiting, []);
});
test("goals wait for the trainer: pending gives no points, partial gives half, and weight never counts", () => {
  const base = { weeks: weeks(() => null), throughDay: 90 };
  const pending = computeClosing({ ...base, assessments: assessments((m) => control({ flex: String(m) })) });
  assert.equal(pending.awaiting.length, 6); assert.equal(pending.points.sport, 0); assert.deepEqual(pending.awaiting.find((a) => a.category === "sport" && a.day === 60).hint, [{ metric: "flex", before: 30, after: 60 }]);
  assert.equal(computeClosing({ ...base, assessments: assessments(() => control()), reviews: goals("partial") }).points.sport, 750);
  const onlyWeight = computeClosing({ ...base, assessments: assessments(() => ({ modality: "casa", metrics: { peso: "70" } })) });
  assert.equal(onlyWeight.points.evaluation, 0);
});
test("steps below the phase goal keep discipline but not activity, and logging 'no' to food counts as discipline", () => {
  const low = projectTrainingWeek({ w: { 1: { s: [0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], p: [6999, 7000, 0, 0, 0, 0, 0], ci: 0, stepSources: ["android-sensor", "web-motion", null, null, null, null, null], habitRecorded: [false, false, true, false, false, false, false] } }, L: {}, sets: {} }, 1);
  const r = computeClosing({ weeks: weeks((w) => (w === 1 ? low : null)), assessments: assessments(() => null), throughDay: 7 });
  assert.equal(r.points.discipline, Math.floor(2000 * 3 / 90)); assert.equal(r.points.activity, Math.floor(1000 / 90));
});
test("steps typed by hand give no ranking points until the trainer approves that week", () => {
  const typed = (sources, over = {}) => projectTrainingWeek({ w: { 1: { s: [0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], p: [7000, 6000, 0, 0, 0, 0, 0], ci: 0, ...(sources ? { stepSources: sources } : {}), habitRecorded: [false, false, false, false, false, false, false], ...over } }, L: {}, sets: {} }, 1);
  const run = (data, reviews = {}) => computeClosing({ weeks: weeks((w) => (w === 1 ? data : null)), assessments: assessments(() => null), reviews, throughDay: 7 });
  const hand = ["manual", "manual", null, null, null, null, null];
  for (const data of [typed(hand), typed(null)]) { const r = run(data); assert.equal(r.total, 0); assert.deepEqual(r.awaiting, [{ category: "steps", day: 1, steps: [{ day: 1, steps: 7000 }, { day: 2, steps: 6000 }] }]); }
  const ok = run(typed(hand), { "steps:1": { outcome: "full" } }); assert.equal(ok.points.activity, Math.floor(1000 / 90)); assert.equal(ok.points.discipline, Math.floor(2000 * 2 / 90)); assert.deepEqual(ok.awaiting, []);
  const no = run(typed(hand), { "steps:1": { outcome: "none" } }); assert.equal(no.total, 0); assert.deepEqual(no.awaiting, []);
  // Lo que contó el celular suma solo; un día de comida ya da Disciplina y no espera nada si los pasos no llegan a la meta.
  const mixed = run(typed(["android-sensor", "manual", null, null, null, null, null], { habitRecorded: [false, true, false, false, false, false, false] })); assert.equal(mixed.points.activity, Math.floor(1000 / 90)); assert.equal(mixed.points.discipline, Math.floor(2000 * 2 / 90)); assert.deepEqual(mixed.awaiting, []);
  for (const bad of ["steps:2", "steps:01", "steps:92", "steps:x"]) assert.throws(() => run(typed(hand), { [bad]: { outcome: "full" } }), /Invalid review/);
  assert.throws(() => run(typed(hand), { "steps:1": { outcome: "partial" } }), /Invalid review/);
});
test("trainer corrections override a record; invalid ones are rejected", () => {
  const run = (reviews) => computeClosing({ weeks: weeks(perfectWeek), assessments: assessments(() => null), reviews, throughDay: 90 });
  assert.ok(run({ "training:1": { outcome: "none" } }).points.training < 3000);
  for (const bad of [{ "training:2": { outcome: "full" } }, { "training:1": { outcome: "partial" } }, { "sport:30": { outcome: "constructor" } }]) assert.throws(() => run(bad), /Invalid review/);
});
test("calendar: weeks close on Wednesday, the last day on 3 May, and publishing opens on 10 May", () => {
  assert.equal(lastClosedDay(8), 0); assert.equal(lastClosedDay(9), 7); assert.equal(lastClosedDay(90), 84); assert.equal(lastClosedDay(91), 90); assert.equal(lastClosedDay(-5), 0);
  assert.equal(new Date(START + PUBLISH_FROM_DAY * 86400000).toISOString(), "2027-05-10T03:00:00.000Z"); assert.equal(elapsedDays("2027-02-01T03:00:00Z", START - 1), -1);
  assert.equal(CLOSING_PLAN.filter((s) => s.category === "training").length, 38);
  const app = [...PASOS_META];
  assert.deepEqual(app.slice(0, 3), [...STEP_GOALS]);
});
test("ties share the position and the next one is skipped", () => {
  const row = (name, total, training = 1, discipline = 1) => ({ name, total, training, discipline });
  assert.deepEqual(rankClosing([row("C", 5), row("B", 9), row("A", 9), row("D", 9, 2)]).map((r) => [r.name, r.rank]), [["D", 1], ["A", 2], ["B", 2], ["C", 4]]);
});

const env = { ELESFIT_ENVIRONMENT: "production", FIREBASE_PROJECT_ID: "elesfit-90", EPS_RANKING_ENABLED: "true" };
function world() {
  const docs = new Map(); let clock = day(98), version = 0, actor = "coach";
  const put = (path, values) => docs.set(path, { name: `x/${path}`, fields: { ...docs.get(path)?.fields, ...firestoreFields(values) }, updateTime: `2027-05-10T15:00:00.${String(++version).padStart(6, "0")}Z` });
  const deps = {
    authorizeAdmin: async () => actor, authorize: async (_e, token) => ({ ok: true, uid: token, groupId: "ene27", now: clock }), firestoreFields, now: () => clock,
    getPrivateDocument: async (_e, path) => docs.get(path) || null,
    batchGetPrivateDocuments: async (_e, paths) => { assert.equal(new Set(paths).size, paths.length); return new Map(paths.map((p) => [p, docs.get(p) || null])); },
    listPrivateDocuments: async (_e, path, size, pageToken = "") => { const all = [...docs].filter(([p]) => p.startsWith(path + "/") && !p.slice(path.length + 1).includes("/")).map(([, d]) => d), from = Number(pageToken || 0); return { documents: all.slice(from, from + size), ...(from + size < all.length ? { nextPageToken: String(from + size) } : {}) }; },
    commitPrivateWrites: async (_e, writes) => {
      assert.ok(writes.length >= 1 && writes.length <= 10);
      for (const w of writes) if (w.mode === "create" ? docs.has(w.path) : w.mode === "update" && docs.get(w.path)?.updateTime !== w.updateTime) return { committed: false };
      for (const w of writes) { if (w.mode === "delete") docs.delete(w.path); else { docs.set(w.path, { fields: { ...docs.get(w.path)?.fields, ...w.fields }, updateTime: `2027-05-10T15:00:00.${String(++version).padStart(6, "0")}Z` }); } }
      return { committed: true };
    },
  };
  const person = (uid, { consent = true, trained = 13, controls = true } = {}) => {
    put(`usernames/${uid}`, { uid }); put(`participants/${uid}`, { accountStatus: "active", rankingConsent: consent, rankingDisplayName: `Nombre ${uid}`, usernameLower: uid });
    put(`enrollments/ELESFIT_90_${uid}`, { uid, editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
    for (let w = 1; w <= trained; w++) put(weeklyProgressPath(uid, w), { schemaVersion: 1, groupId: "ene27", payload: JSON.stringify(perfectWeek(w)) });
    if (controls) for (const d of [1, 30, 60, 90]) put(assessmentPath(uid, d), { schemaVersion: 1, day: d, groupId: "ene27", shareConsent: true, payload: JSON.stringify(control()) });
  };
  return { docs, deps, put, person, setClock: (n) => { clock = day(n); }, setActor: (a) => { actor = a; } };
}
const opts = (w) => ({ dependencies: w.deps });
async function prepareAll(w) { let pageToken = "", prepared = 0; do { const r = await prepareClosing(env, "t", { groupId: "ene27", pageToken }, opts(w)); assert.equal(r.ok, true, JSON.stringify(r)); assert.deepEqual(r.failed, []); prepared += r.prepared; pageToken = r.nextPageToken; } while (pageToken); return prepared; }
const decide = (w, username, outcome) => Promise.all([]).then(async () => { for (const category of ["sport", "functional"]) for (const d of [30, 60, 90]) assert.equal((await saveClosingReview(env, "t", { username, category, day: d, outcome, reason: "Revisión final" }, opts(w))).ok, true); });

test("full cycle: calculate in pages, decide goals, recalculate, publish and read by consent", async () => {
  const w = world(); w.person("ana01"); w.person("beto02", { trained: 6 }); w.person("sinranking", { consent: false }); for (let i = 0; i < 12; i++) w.person(`extra${i}`, { trained: 1, controls: false });
  assert.equal(await prepareAll(w), 14); assert.equal(w.docs.has(closingEntryPath("ene27", "sinranking")), false);
  assert.equal((await publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w))).reason, "reviews-pending");
  assert.deepEqual(await readClosingTable(env, "ana01", opts(w)), { ok: true, enabled: true, published: false, rows: [] });
  await decide(w, "ana01", "full"); await decide(w, "beto02", "partial");
  assert.equal((await publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w))).reason, "closing-incomplete", "a correction needs a new calculation");
  await prepareAll(w);
  const view = await readClosing(env, "t", "ene27", opts(w)); assert.equal(view.rows[0].username, "ana01"); assert.equal(view.rows[0].total, 10000); assert.equal(JSON.stringify(view).includes('"uid"'), false); assert.equal(view.canPublish, true);
  assert.deepEqual(await publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w)), { ok: true, groupId: "ene27", stage: "provisional", official: false, participants: 14 });
  const table = await readClosingTable(env, "beto02", opts(w)); assert.equal(table.rows.length, 14); assert.deepEqual(table.rows[0], { rank: 1, name: "Nombre ana01", total: 10000, me: false }); assert.equal(table.rows[1].me, true);
  // Quien retira su consentimiento desaparece en el acto y se borran su cálculo y su fila.
  const out = await setRankingConsent(env, "ana01", false, undefined, { dependencies: w.deps }); assert.equal(out.ok, true);
  assert.equal(w.docs.has(closingEntryPath("ene27", "ana01")), false); assert.equal(JSON.stringify(w.docs.get(closingPath("ene27"))).includes("ana01"), false);
  const after = await readClosingTable(env, "beto02", opts(w)); assert.equal(after.rows.length, 13); assert.equal(after.rows[0].rank, 1);
});
test("publishing waits for 10 May and for everyone who joined", async () => {
  const w = world(); w.person("ana01", { controls: false }); w.setClock(97); await prepareAll(w);
  assert.equal((await publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w))).reason, "publish-too-early");
  w.setClock(98); w.person("nuevo", { controls: false }); assert.deepEqual((await readClosing(env, "t", "ene27", opts(w))).missing, ["Nombre nuevo"]);
  assert.equal((await publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w))).reason, "closing-incomplete");
  w.setClock(8); assert.equal((await prepareClosing(env, "t", { groupId: "ene27" }, opts(w))).reason, "closing-too-early");
});
test("only an administrator works on the closing, nobody reviews their own score and the switch closes everything", async () => {
  const w = world(); w.person("ana01"); await prepareAll(w); const review = { username: "ana01", category: "sport", day: 30, outcome: "full", reason: "Motivo" };
  w.setActor("ana01"); assert.equal((await saveClosingReview(env, "t", review, opts(w))).status, 403); w.setActor(null);
  for (const call of [prepareClosing(env, "t", { groupId: "ene27" }, opts(w)), readClosing(env, "t", "ene27", opts(w)), saveClosingReview(env, "t", review, opts(w)), publishClosing(env, "t", { groupId: "ene27", reason: "Cierre" }, opts(w))]) assert.equal((await call).status, 403);
  w.setActor("coach"); const off = { ...env, EPS_RANKING_ENABLED: "false" };
  for (const call of [prepareClosing(off, "t", { groupId: "ene27" }, opts(w)), readClosing(off, "t", "ene27", opts(w)), saveClosingReview(off, "t", review, opts(w)), publishClosing(off, "t", {}, opts(w))]) assert.equal((await call).status, 503);
  assert.deepEqual(await readClosingTable(off, "ana01", opts(w)), { ok: true, enabled: false, published: false, rows: [] }); assert.deepEqual(await closingWithdrawalWrites(off, { uid: "ana01", groupId: "ene27" }, opts(w)), []);
  for (const bad of [{ ...review, day: 31 }, { ...review, outcome: "partial", category: "training", day: 1 }, { ...review, points: 5 }, { ...review, reason: "" }, { ...review, username: "../x" }]) assert.equal((await saveClosingReview(env, "t", bad, opts(w))).status, 400);
});

test("the trainer approves a closed week of typed steps, and not the one still open", async () => {
  const w = world(); w.person("ana01", { trained: 0, controls: false }); const sources = Array(7).fill("manual");
  for (const n of [1, 2]) w.put(weeklyProgressPath("ana01", n), { schemaVersion: 1, groupId: "ene27", payload: JSON.stringify(perfectWeek(n, { s: [0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], ci: 0, stepSources: sources })) });
  w.setClock(10); await prepareAll(w); let view = await readClosing(env, "t", "ene27", opts(w)); assert.equal(view.rows[0].total, 0); assert.deepEqual(view.rows[0].awaiting.map((a) => [a.category, a.day, a.steps.length]), [["steps", 1, 7]]);
  const review = { username: "ana01", category: "steps", day: 1, outcome: "full", reason: "Revisión de la captura de pasos" };
  assert.equal((await saveClosingReview(env, "t", { ...review, day: 8 }, opts(w))).reason, "closing-too-early"); assert.equal((await saveClosingReview(env, "t", { ...review, day: 3 }, opts(w))).status, 400); assert.equal((await saveClosingReview(env, "t", { ...review, outcome: "partial" }, opts(w))).status, 400);
  assert.equal((await saveClosingReview(env, "t", review, opts(w))).ok, true); await prepareAll(w); view = await readClosing(env, "t", "ene27", opts(w)); assert.ok(view.rows[0].points.activity > 0); assert.deepEqual(view.rows[0].awaiting, []);
});

test("choosing other training days, or training on another day, neither adds nor removes points", () => {
  const run = (over) => computeClosing({ weeks: weeks((w) => perfectWeek(w, over)), assessments: assessments(() => control()), reviews: goals("full"), throughDay: 90 });
  const base = run({}), otros = run({ plan: [1, 3, 4], sd: [1, 3, 4, null] }), corridos = run({ sd: [1, 2, 4, null] });
  assert.equal(otros.total, base.total); assert.deepEqual(otros.points, base.points); assert.deepEqual(corridos.points, base.points);
});
