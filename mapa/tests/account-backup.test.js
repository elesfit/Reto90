import test from "node:test";
import assert from "node:assert/strict";
import { createAccountBackup, assessmentSnapshot } from "../data/account-backup.js";

const week = (over = {}) => ({ s: [1, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], p: [8000, 0, 0, 0, 0, 0, 0], ci: 0, ...over });
const copy = (x) => (x === undefined ? null : structuredClone(x));
function account() {
  const docs = new Map(); let n = 0; const calls = [];
  const api = { offline: false, enabled: true, docs, calls };
  const read = (key) => { calls.push(`GET ${key}`); if (api.offline) throw Error("offline"); const d = docs.get(key); return { data: copy(d?.data), revision: d?.revision ?? null }; };
  const save = (key, data, revision) => { calls.push(`POST ${key}`); if (api.offline) throw Error("offline"); if ((docs.get(key)?.revision ?? null) !== revision) throw Object.assign(Error("conflict"), { status: 409 }); docs.set(key, { data: copy(data), revision: `r${++n}` }); return read(key); };
  api.client = {
    getWeeklyProgress: async (w) => (api.enabled ? { enabled: true, ...read(`w${w}`) } : { enabled: false, data: null, revision: null }), saveWeeklyProgress: async (w, _u, { data, revision }) => ({ enabled: true, ...save(`w${w}`, data, revision) }),
    getAssessment: async (d) => read(`c${d}`), saveAssessment: async (d, _u, { data, revision, shareConsent }) => { assert.equal(shareConsent, true); if (data.metrics.peso === "999") throw Object.assign(Error("bad"), { status: 400 }); return save(`c${d}`, data, revision); },
    getCurrentGoal: async () => { const r = read("goal"); return { goal: r.data, revision: r.revision }; }, saveCurrentGoal: async (_u, { goal, revision }) => { const r = save("goal", goal, revision); return { goal: r.data, revision: r.revision }; },
  };
  return api;
}
function phone(api, state, currentWeek = 1) {
  const store = new Map(), p = { state: { w: {}, L: {}, sets: {}, c: {}, lugar: "gym", ...state }, store, current: true, week: currentWeek, timers: [] };
  p.make = () => createAccountBackup({ client: api.client, uid: "u", storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, storageKey: "b", getState: () => p.state, setState: (s) => { p.state = s; }, getWeek: () => p.week, isCurrent: () => p.current, setTimer: (f) => { p.timers.push(f); return p.timers.length; }, clearTimer: (i) => { if (i) p.timers[i - 1] = null; } });
  p.backup = p.make(); return p;
}
const posts = (api) => api.calls.filter((c) => c.startsWith("POST"));

test("nothing is uploaded until the person turns it on, and the switch on the server also decides", async () => {
  const api = account(), a = phone(api, { w: { 1: week() }, goal: "muscle", c: { 1: { peso: "75", flex: "10" } } });
  await a.backup.start(); assert.equal(a.backup.view().on, false); a.backup.touch(); assert.equal(a.timers.length, 0); assert.equal(posts(api).length, 0);
  const on = await a.backup.turnOn(); assert.equal(on.status, "saved"); assert.deepEqual([...api.docs.keys()].sort(), ["c1", "goal", "w1"]);
  const closed = account(); closed.enabled = false; const b = phone(closed, { w: { 1: week() } }); await b.backup.start(); assert.equal((await b.backup.turnOn()).enabled, false); assert.equal(posts(closed).length, 0);
});
test("later changes send only what changed, and an unchanged phone sends nothing", async () => {
  const api = account(), a = phone(api, { w: { 1: week(), 2: week() } }, 2); await a.backup.start(); await a.backup.turnOn(); api.calls.length = 0;
  await a.backup.sync(); assert.equal(posts(api).length, 0);
  a.state.w[2].p[1] = 5000; a.backup.touch(); a.backup.touch(); assert.equal(a.timers.filter(Boolean).length, 1); await a.backup.sync();
  assert.deepEqual(posts(api), ["POST w2"]); assert.equal(api.docs.get("w2").data.habits.steps[1], 5000);
  a.state.w[2] = week({ s: [0, 0, 0, 0], p: [0, 0, 0, 0, 0, 0, 0] }); await a.backup.sync(); assert.equal(api.docs.get("w2").data.sessions[0], 0, "clearing a saved week is also saved");
});
test("a new phone is offered the account copy and recovers it without losing name or photos", async () => {
  const api = account(), old = phone(api, { w: { 1: week(), 2: week() }, sets: { "f1a|0|1|0": [{ kg: "20", reps: "8", done: 1 }] }, c: { 1: { peso: "75", flex: "10" } }, goal: "muscle" }, 2); await old.backup.start(); await old.backup.turnOn();
  // La app crea semanas vacías al dibujar la pantalla: eso no cuenta como avance propio.
  const fresh = phone(api, { name: "Ana", f: { 1: { fr: 1 } }, w: { 1: week({ s: [0, 0, 0, 0], p: [0, 0, 0, 0, 0, 0, 0] }) } }, 2); await fresh.backup.start();
  assert.equal(fresh.backup.view().restore, 4); assert.equal(fresh.state.w[1].s[0], 0, "never applied by itself");
  const done = await fresh.backup.recover(); assert.equal(done.status, "saved"); assert.equal(done.on, true); assert.equal(fresh.state.w[1].s[0], 1); assert.equal(fresh.state.sets["f1a|0|1|0"][0].kg, "20"); assert.equal(fresh.state.c[1].peso, "75"); assert.equal(fresh.state.goal, "muscle"); assert.equal(fresh.state.name, "Ana"); assert.deepEqual(fresh.state.f, { 1: { fr: 1 } });
});
test("two phones with different data never overwrite each other: the person chooses", async () => {
  for (const choice of ["account", "phone"]) {
    const api = account(), a = phone(api, { w: { 1: week() } }), b = phone(api, { w: { 1: week({ p: [3000, 0, 0, 0, 0, 0, 0] }) } }); await a.backup.start(); await a.backup.turnOn(); await b.backup.start();
    const v = await b.backup.turnOn(); assert.equal(v.status, "review"); assert.equal(v.conflicts, 1); assert.equal(api.docs.get("w1").data.habits.steps[0], 8000);
    assert.equal((await b.backup.resolve(choice)).status, "saved"); assert.equal(api.docs.get("w1").data.habits.steps[0], choice === "account" ? 8000 : 3000); assert.equal(b.state.w[1].p[0], choice === "account" ? 8000 : 3000);
  }
});
test("a choice made after more local changes does not discard them", async () => {
  const api = account(), a = phone(api, { w: { 1: week() } }), b = phone(api, { w: { 1: week({ p: [3000, 0, 0, 0, 0, 0, 0] }) } }); await a.backup.start(); await a.backup.turnOn(); await b.backup.start(); await b.backup.turnOn();
  b.state.w[1].p[0] = 4000; const v = await b.backup.resolve("account"); assert.equal(b.state.w[1].p[0], 4000); assert.equal(v.conflicts, 1);
});
test("without connection it says so, keeps everything and finishes later", async () => {
  const api = account(), a = phone(api, { w: { 1: week() } }); await a.backup.start(); api.offline = true; assert.equal((await a.backup.turnOn()).status, "offline"); assert.equal(a.backup.view().savedAt, null);
  api.offline = false; await a.backup.sync(); assert.equal(a.backup.view().status, "saved"); assert.ok(a.backup.view().savedAt);
});
test("a closed edition is not reported as saved nor as a connection problem", async () => {
  const api = account(), a = phone(api, { w: { 1: week() } }); await a.backup.start(); api.client.saveWeeklyProgress = async () => { throw Object.assign(Error("closed"), { status: 403 }); };
  const v = await a.backup.turnOn(); assert.equal(v.status, "closed"); assert.equal(v.savedAt, null);
});
test("a closed goal does not stop the rest of the last day", async () => {
  const api = account(), a = phone(api, { w: { 1: week() }, goal: "muscle" }); await a.backup.start(); api.client.saveCurrentGoal = async () => { throw Object.assign(Error("closed"), { status: 403 }); };
  const v = await a.backup.turnOn(); assert.equal(v.status, "saved"); assert.ok(api.docs.has("w1"));
});
test("one value the server rejects does not block the rest and is not reported as saved", async () => {
  const api = account(), a = phone(api, { w: { 1: week() }, c: { 1: { peso: "999" } }, goal: "muscle" }); await a.backup.start(); const v = await a.backup.turnOn();
  assert.equal(v.status, "review"); assert.equal(v.rejected, 1); assert.equal(v.savedAt, null); assert.ok(api.docs.has("w1") && api.docs.has("goal"));
});
test("closing the session stops the backup and changes nothing on the phone", async () => {
  const api = account(), a = phone(api, { w: { 1: week() } }); await a.backup.start(); a.current = false; await a.backup.turnOn(); assert.equal(posts(api).length, 0); a.backup.touch(); assert.equal(a.timers.length, 0);
});
test("a control keeps its own modality when the person switches between gym and home", () => {
  assert.deepEqual(assessmentSnapshot({ peso: "75,5", gob: "12", fr: 1 }, "casa"), { modality: "gym", metrics: { gob: "12", peso: "75.5" } });
  assert.equal(assessmentSnapshot({ flex: "10" }, "casa", { modality: "gym" }).modality, "gym"); assert.equal(assessmentSnapshot({ peso: "" }, "gym"), null);
});
test("what the phone sends is exactly what the real server answers, for every test at once", async () => {
  const { normalizeAssessment } = await import("../../backend/lib/assessment-service.js");
  const api = account(), a = phone(api, { w: { 1: week() }, c: { 1: { sent: "30", pla: "45", peso: "75,50", gob: "12", gkg: "20", flex: "10", cin: "90", cad: "100" } } });
  const save = api.client.saveAssessment; api.client.saveAssessment = async (d, u, input) => save(d, u, { ...input, data: normalizeAssessment(input.data) });
  await a.backup.start(); assert.equal((await a.backup.turnOn()).status, "saved"); assert.equal(api.docs.get("c1").data.metrics.peso, "75.5");
});
test("a server failure is not blamed on the connection and is tried again by itself", async () => {
  const api = account(), a = phone(api, { w: { 1: week() } }), save = api.client.saveWeeklyProgress; await a.backup.start();
  api.client.saveWeeklyProgress = async () => { throw Object.assign(Error("down"), { status: 503 }); };
  assert.equal((await a.backup.turnOn()).status, "error"); assert.equal(a.timers.filter(Boolean).length, 1);
  api.client.saveWeeklyProgress = save; await a.timers.filter(Boolean)[0](); await new Promise((r) => setTimeout(r, 20)); assert.equal(a.backup.view().status, "saved");
});
