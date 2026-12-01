import test from "node:test";
import assert from "node:assert/strict";
import { setRankingConsent, updateRankingProgress, getRankingLeaderboard } from "../lib/ranking-service.js";

const profile = { updateTime: "2026-11-30T00:00:00Z", fields: {
  accountStatus: { stringValue: "active" },
  rankingConsent: { booleanValue: true },
  rankingDisplayName: { stringValue: "Atleta Uno" },
} };
const doc = (fields) => ({ updateTime: "2026-11-30T00:00:00Z", fields: Object.fromEntries(Object.entries(fields).map(([k,v]) => [k,
  typeof v === "string" ? { stringValue: v } :
  typeof v === "boolean" ? { booleanValue: v } :
  Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }])) });
const base = {
  authorize: async () => ({ ok: true, uid: "uid-1", groupId: "ene27" }),
  getPrivateDocument: async (_env, path) => {
    if (path === "participants/uid-1") return profile;
    if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
    if (path === "editions/ELESFIT_90") return doc({ status: "active" });
    return null;
  },
  commitPrivateWrites: async () => ({ committed: true }),
  listPrivateDocuments: async () => ({ documents: [] }),
  firestoreFields: (v) => v,
  progressWindow: () => ({ plannedWorkouts: 10, plannedStepDays: 10 }),
};
const progress = {
  workouts: 8, plannedWorkouts: 10, completedControls: 4,
  stepDays: 8, plannedStepDays: 10, strengthScore: 80,
};

test("consent cannot be enabled for a pending or unauthorized enrollment", async () => {
  const result = await setRankingConsent({}, "token", true, "Atleta Uno", {
    dependencies: { ...base, authorize: async () => ({ ok: false, status: 403 }) },
  });
  assert.deepEqual(result, { ok: false, status: 403 });
});

test("consent stores a validated public name and revocation removes the ranking snapshot", async () => {
  const writes = [];
  const deleted = [];
  const deps = {
    ...base,
    commitPrivateWrites: async (_env, batch) => {
      for (const write of batch) {
        if (write.mode === "delete") deleted.push(write.path);
        else writes.push(write);
      }
      return { committed: true };
    },
  };
  assert.deepEqual(await setRankingConsent({}, "token", true, " Atleta   Uno ", { dependencies: deps }),
    { ok: true, consent: true, displayName: "Atleta Uno" });
  assert.equal(writes[0].fields.rankingConsent, true);
  assert.equal(writes[0].fields.rankingDisplayName, "Atleta Uno");
  assert.deepEqual(await setRankingConsent({}, "token", false, null, { dependencies: deps }),
    { ok: true, consent: false });
  assert.equal(writes[1].fields.rankingConsent, false);
  assert.equal(writes[1].fields.rankingDisplayName, "");
  assert.equal(writes[1].updateTime, profile.updateTime);
  assert.deepEqual(deleted, ["editions/ELESFIT_90/rankingProgress/uid-1"]);
});

test("consent revocation and deletion are a single conditional commit", async () => {
  let batch;
  const result = await setRankingConsent({}, "token", false, null, {
    dependencies: { ...base, commitPrivateWrites: async (_env, writes) => {
      batch = writes; return { committed: false };
    } },
  });
  assert.deepEqual(result, { ok: false, status: 409 });
  assert.equal(batch.length, 2);
  assert.equal(batch[0].updateTime, profile.updateTime);
  assert.equal(batch[0].fields.rankingConsent, false);
  assert.deepEqual(batch[1], { mode: "delete", path: "editions/ELESFIT_90/rankingProgress/uid-1" });
});

test("changing the public name resets the snapshot in the same commit", async () => {
  let batch;
  const result = await setRankingConsent({}, "token", true, "Nombre Nuevo", {
    dependencies: { ...base, commitPrivateWrites: async (_env, writes) => {
      batch = writes; return { committed: true };
    } },
  });
  assert.equal(result.ok, true);
  assert.equal(batch[0].fields.rankingDisplayName, "Nombre Nuevo");
  assert.equal(batch[1].mode, "delete");
});

test("progress reports a conflict if consent changed before its atomic commit", async () => {
  let batch;
  const result = await updateRankingProgress({}, "token", progress, {
    dependencies: { ...base, commitPrivateWrites: async (_env, writes) => {
      batch = writes; return { committed: false };
    } },
  });
  assert.deepEqual(result, { ok: false, status: 409 });
  assert.equal(batch[0].path, "participants/uid-1");
  assert.equal(batch[0].updateTime, profile.updateTime);
  assert.deepEqual(batch[0].fields, { rankingConsent: true });
  assert.equal(batch[1].mode, "create");
});

test("progress rejects missing consent and does not trust participant identity", async () => {
  const result = await updateRankingProgress({}, "token", progress, {
    dependencies: { ...base, getPrivateDocument: async () => doc({ accountStatus: "active", rankingConsent: false }) },
  });
  assert.deepEqual(result, { ok: false, status: 403 });
});

test("progress stores server-computed score and derives UID from verified session", async () => {
  let stored;
  const result = await updateRankingProgress({}, "token", progress, {
    dependencies: {
      ...base,
      getPrivateDocument: async (_env, path) => path === "participants/uid-1" ? profile : doc({ score: 90 }),
      commitPrivateWrites: async (_env, writes) => { stored = writes[1]; return { committed: true }; },
    },
  });
  assert.equal(result.ok, true);
  assert.equal(stored.path, "editions/ELESFIT_90/rankingProgress/uid-1");
  assert.equal(stored.fields.total, 60);
  assert.equal(stored.fields.strengthScore, 0);
  assert.equal(stored.fields.completedControls, 0);
  assert.equal(stored.fields.eligible, false);
  assert.equal(stored.fields.groupId, "ene27");
  assert.equal("participantId" in stored.fields, false);
});


test("participant cannot self-award trainer-reviewed strength or control completion", async () => {
  let stored;
  const forged = { ...progress, strengthScore: 100, completedControls: 4 };
  const result = await updateRankingProgress({}, "token", forged, {
    dependencies: {
      ...base,
      getPrivateDocument: async (_env, path) => {
        if (path === "participants/uid-1") return profile;
        if (path === "editions/ELESFIT_90") return doc({ status: "active" });
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({
          uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27",
        });
        if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({ score: 90 });
        return null;
      },
      commitPrivateWrites: async (_env, writes) => { stored = writes[1]; return { committed: true }; },
    },
  });
  assert.equal(result.ok, true);
  assert.equal(stored.fields.strengthScore, 0);
  assert.equal(stored.fields.completedControls, 0);
  assert.equal(stored.fields.eligible, false);
});

test("ranking uses only bounded trainer-reviewed strength and controls", async () => {
  let stored;
  const result = await updateRankingProgress({}, "token", progress, {
    dependencies: {
      ...base,
      getPrivateDocument: async (_env, path) => {
        if (path === "participants/uid-1") return profile;
        if (path === "editions/ELESFIT_90") return doc({ status: "active" });
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({
          uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27",
        });
        if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({
          score: 90, strengthScore: 80, completedControls: 4,
        });
        return null;
      },
      commitPrivateWrites: async (_env, writes) => { stored = writes[1]; return { committed: true }; },
    },
  });
  assert.equal(stored.fields.strengthScore, 80);
  assert.equal(stored.fields.completedControls, 4);
  assert.equal(stored.fields.eligible, true);
  assert.equal(result.official, false);
  assert.equal(result.eligible, false);
  assert.equal(result.criteriaMet, true);
});


test("malformed trainer review values fail closed instead of granting eligibility", async () => {
  let stored;
  await updateRankingProgress({}, "token", progress, {
    dependencies: {
      ...base,
      getPrivateDocument: async (_env, path) => {
        if (path === "participants/uid-1") return profile;
        if (path === "editions/ELESFIT_90") return doc({ status: "active" });
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({
          uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27",
        });
        if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({
          score: 140, strengthScore: 150, completedControls: 99,
        });
        return null;
      },
      commitPrivateWrites: async (_env, writes) => { stored = writes[1]; return { committed: true }; },
    },
  });
  assert.equal(stored.fields.measures, 0);
  assert.equal(stored.fields.strengthScore, 0);
  assert.equal(stored.fields.completedControls, 0);
  assert.equal(stored.fields.eligible, false);
});

test("leaderboard rechecks consent and omits UID and private fields", async () => {
  const result = await getRankingLeaderboard({}, "token", {
    dependencies: {
      ...base,
      listPrivateDocuments: async () => ({ documents: [doc({
        uid: "uid-1", groupId: "ene27", displayName: "Atleta Uno", total: 88, eligible: true,
        compliance: 90, updatedAt: "2026-11-30T00:00:00.000Z", email: "private@example.com",
      })] }),
    },
  });
  assert.equal(result.entries[0].displayName, "Atleta Uno");
  assert.equal(result.entries[0].score, 88);
  assert.equal(result.official, false);
  assert.equal(result.entries[0].eligible, false);
  assert.equal(result.entries[0].criteriaMet, true);
  assert.equal(result.entries[0].status, "Pendiente de verificación");
  assert.equal("uid" in result.entries[0], false);
  assert.equal("email" in result.entries[0], false);
});


test("ranking consent status is read from the authenticated participant profile", async () => {
  const result = await (await import("../lib/ranking-service.js")).getRankingConsent({}, "token", {
    dependencies: { ...base, getPrivateDocument: async () => doc({
      accountStatus: "active", rankingConsent: true, rankingDisplayName: "Nombre Público",
      email: "private@example.com",
    }) },
  });
  assert.deepEqual(result, { ok: true, consent: true, displayName: "Nombre Público" });
  assert.equal("email" in result, false);
});


test("leaderboard excludes participants whose enrollment is no longer approved", async () => {
  const result = await getRankingLeaderboard({}, "token", {
    dependencies: {
      ...base,
      getPrivateDocument: async (_env, path) => {
        if (path === "editions/ELESFIT_90") return doc({ status: "active" });
        if (path === "participants/uid-1") return profile;
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({
          uid: "uid-1", editionId: "ELESFIT_90", status: "rejected",
        });
        return null;
      },
      listPrivateDocuments: async () => ({ documents: [doc({
        uid: "uid-1", displayName: "Atleta Uno", total: 88, eligible: true,
      })] }),
    },
  });
  assert.deepEqual(result.entries, []);
});

test("leaderboard remains available for a finished edition but not an upcoming one", async () => {
  let editionStatus = "finished", listCalls = 0;
  const dependencies = {
    ...base,
    getPrivateDocument: async (_env, path) => {
      if (path === "editions/ELESFIT_90") return doc({ status: editionStatus });
      if (path === "participants/uid-1") return profile;
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({
        uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27",
      });
      return null;
    },
    listPrivateDocuments: async () => {
      listCalls++;
      return { documents: [doc({ uid: "uid-1", groupId: "ene27", displayName: "Atleta Uno", total: 88, eligible: true })] };
    },
  };
  const finished = await getRankingLeaderboard({}, "token", { dependencies });
  assert.equal(finished.entries.length, 1);
  editionStatus = "upcoming";
  const upcoming = await getRankingLeaderboard({}, "token", { dependencies });
  assert.deepEqual(upcoming.entries, []);
  assert.equal(upcoming.official, false);
  assert.equal(listCalls, 1);
});

test("ranking progress replaces client plan denominators with the server calendar", async () => {
  let stored;
  const result = await updateRankingProgress({}, "token", {
    workouts: 1, plannedWorkouts: 90, completedControls: 4,
    stepDays: 1, plannedStepDays: 90, strengthScore: 99,
  }, {
    dependencies: {
      ...base,
      progressWindow: () => ({ plannedWorkouts: 1, plannedStepDays: 1 }),
      getPrivateDocument: async (_env, path) => {
        if (path === "participants/uid-1") return profile;
        if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({
          score: 50, strengthScore: 0, completedControls: 0,
        });
        return null;
      },
      commitPrivateWrites: async (_env, writes) => { stored = writes[1]; return { committed: true }; },
    },
  });
  assert.equal(result.ok, true);
  assert.equal(stored.fields.plannedWorkouts, 1);
  assert.equal(stored.fields.plannedStepDays, 1);
  assert.equal(stored.fields.workouts, 1);
  assert.equal(stored.fields.stepDays, 1);
});


test("leaderboard paginates before sorting so later Firestore pages are not hidden", async () => {
  const calls = [];
  const result = await getRankingLeaderboard({}, "token", {
    dependencies: {
      ...base,
      listPrivateDocuments: async (_env, path, pageSize, pageToken) => {
        calls.push({ path, pageSize, pageToken });
        if (!pageToken) return { documents: [doc({
          uid: "uid-first", groupId: "ene27", displayName: "Primero", total: 40, eligible: false,
        })], nextPageToken: "next-page" };
        return { documents: [doc({
          uid: "uid-1", groupId: "ene27", displayName: "Atleta Uno", total: 95, eligible: true,
        })] };
      },
      getPrivateDocument: async (_env, path) => {
        if (path === "editions/ELESFIT_90") return doc({ status: "active" });
        if (path === "participants/uid-1") return profile;
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({
          uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27",
        });
        return null;
      },
    },
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].pageSize, 100);
  assert.equal(calls[1].pageToken, "next-page");
  assert.equal(result.entries.length, 1);
  assert.equal(result.entries[0].score, 95);
});

test("leaderboard fails closed when pagination exceeds the bounded 1000-document scan", async () => {
  let calls = 0;
  const result = await getRankingLeaderboard({}, "token", {
    dependencies: {
      ...base,
      listPrivateDocuments: async () => {
        calls++;
        return { documents: [], nextPageToken: `page-${calls}` };
      },
    },
  });
  assert.deepEqual(result, { ok: false, status: 503 });
  assert.equal(calls, 10);
});
