import test from "node:test";
import assert from "node:assert/strict";
import { readWeeklyProgress, writeWeeklyProgress } from "../lib/weekly-progress-service.js";
import { readAssessment, saveAssessment } from "../lib/assessment-service.js";
import { readCurrentGoal, saveCurrentGoal } from "../lib/current-goal-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { projectTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";

const betaEnv = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: "elesfit-90-staging",
  ELESFIT_STAGING_BETA_END: "2027-01-31",
  WEEKLY_SYNC_ENABLED: "true",
  BASELINE_SYNC_ENABLED: "true",
};
const retoEnv = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: "elesfit-90-staging",
  WEEKLY_SYNC_ENABLED: "true",
  BASELINE_SYNC_ENABLED: "true",
};

function makeFixture(nowIso) {
  const store = new Map();
  let rev = 0;
  const grant = {
    ok: true,
    uid: "qa-stage-user",
    groupId: "ene27",
    now: Date.parse(nowIso),
    startAt: "2027-02-01T03:00:00Z",
    endAt: "2027-05-02T03:00:00Z",
  };
  const deps = {
    authorize: async () => grant,
    getPrivateDocument: async (_env, path) => store.get(path) || null,
    firestoreFields,
    commitPrivateWrites: async (_env, items) => {
      const item = items[0];
      const existing = store.get(item.path);
      if (item.mode === "create" && existing) return { committed: false };
      if (item.mode === "update" && item.updateTime !== existing?.updateTime) return { committed: false };
      store.set(item.path, {
        fields: item.fields,
        updateTime: `2027-02-02T12:00:0${++rev}.000000Z`,
      });
      return { committed: true };
    },
  };
  return { deps, store };
}

test("beta backup documents are never returned or overwritten in reto stage (and vice versa)", async () => {
  const { deps } = makeFixture("2027-02-02T15:00:00Z");
  const week1 = projectTrainingWeek({ w: { 1: { s: [1, 0, 0, 0], h: [1, 0, 0, 0, 0, 0, 0], p: [8100, 0, 0, 0, 0, 0, 0], ci: 0 } }, L: {}, sets: {} }, 1);

  // Guardado durante la beta
  const savedWeek = await writeWeeklyProgress(betaEnv, "tok", 1, { data: week1, revision: null }, { dependencies: deps });
  const savedCtl = await saveAssessment(betaEnv, "tok", 1, { data: { modality: "gym", metrics: { peso: "74.5", cin: "85" } }, revision: null, shareConsent: true }, { dependencies: deps });
  const savedGoal = await saveCurrentGoal(betaEnv, "tok", { goal: "muscle", revision: null, shareConsent: true }, { dependencies: deps });
  assert.equal(savedWeek.ok, true);
  assert.equal(savedCtl.ok, true);
  assert.equal(savedGoal.ok, true);

  // En etapa reto (sin beta), esos documentos de la beta NO se devuelven ni se pisan
  assert.deepEqual(await readWeeklyProgress(retoEnv, "tok", 1, { dependencies: deps }), { ok: true, enabled: true, data: null, revision: null });
  assert.deepEqual(await readAssessment(retoEnv, "tok", 1, { dependencies: deps }), { ok: true, data: null, revision: null });
  assert.deepEqual(await readCurrentGoal(retoEnv, "tok", { dependencies: deps }), { ok: true, goal: null, revision: null });

  assert.equal((await writeWeeklyProgress(retoEnv, "tok", 1, { data: week1, revision: null }, { dependencies: deps })).status, 409);
  assert.equal((await saveAssessment(retoEnv, "tok", 1, { data: { modality: "gym", metrics: { peso: "73" } }, revision: null, shareConsent: true }, { dependencies: deps })).status, 409);
  assert.equal((await saveCurrentGoal(retoEnv, "tok", { goal: "fitness", revision: null, shareConsent: true }, { dependencies: deps })).status, 409);

  // En beta siguen intactos
  assert.equal((await readWeeklyProgress(betaEnv, "tok", 1, { dependencies: deps })).data.habits.steps[0], 8100);
  assert.equal((await readAssessment(betaEnv, "tok", 1, { dependencies: deps })).data.metrics.peso, "74.5");
  assert.equal((await readCurrentGoal(betaEnv, "tok", { dependencies: deps })).goal, "muscle");
});
