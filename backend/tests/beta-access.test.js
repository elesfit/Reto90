import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  getPlatformAccess,
  authorizeParticipantEdition,
  authorizeWeeklyProgress,
  authorizeCurrentGoal,
  authorizeInitialControl,
} from "../lib/account-service.js";
import { betaWindowStatus, resolveBetaCutoff } from "../lib/beta-policy.js";
import { getBetaSocialConsent, setBetaSocialConsent, listAdminBetaSocialConsents } from "../lib/beta-consent-service.js";
import { setCommunityProfile, readCommunityFeed, createCommunityPost } from "../lib/community-service.js";
import { deploymentOf } from "../lib/deployment.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import worker from "../cloudflare-worker.js";
import { resolveStagingBetaEnd, assertProductionEnvSafe } from "../../scripts/staging-calendar.mjs";

const STAGE_ENV = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: "elesfit-90-staging",
  FIREBASE_WEB_API_KEY: "synthetic-staging-key",
  ELESFIT_STAGING_BETA_END: "2027-01-31",
};
const PROD_ENV = {
  ELESFIT_ENVIRONMENT: "production",
  FIREBASE_PROJECT_ID: "elesfit-90",
  FIREBASE_WEB_API_KEY: "synthetic-prod-key",
};

function makeDeps(nowMs, extraDocs = {}) {
  const docs = new Map([
    ["participants/u1", { name: "x/participants/u1", updateTime: "t1", fields: firestoreFields({ accountStatus: "active", usernameLower: "sofi.beta" }) }],
    ["enrollments/ELESFIT_90_u1", { name: "x/enrollments/ELESFIT_90_u1", updateTime: "t2", fields: firestoreFields({ uid: "u1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" }) }],
    ["editions/ELESFIT_90", { name: "x/editions/ELESFIT_90", updateTime: "t3", fields: firestoreFields({ status: "active", startAt: "2027-01-11T03:00:00.000Z", endAt: "2027-07-11T03:00:00.000Z" }) }],
  ]);
  for (const [k, v] of Object.entries(extraDocs)) docs.set(k, v);
  let tick = 10, seq = 0;
  return {
    docs,
    verifyFirebaseIdToken: async () => ({ ok: true, uid: "u1", emailVerified: true }),
    authorizeAdmin: async () => "admin-1",
    now: () => nowMs,
    random: (l) => `r${++seq}`.padEnd(l, "x"),
    firestoreFields,
    getPrivateDocument: async (_e, p) => (docs.get(p) ? structuredClone(docs.get(p)) : null),
    batchGetPrivateDocuments: async (_e, ps) => new Map(ps.map((p) => [p, docs.get(p) ? structuredClone(docs.get(p)) : null])),
    listPrivateDocuments: async (_e, col) => ({
      documents: [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1).map((p) => structuredClone(docs.get(p))),
    }),
    queryPrivateDocuments: async (_e, col) => ({
      documents: [...docs.keys()].filter((p) => p.startsWith(col + "/") && p.split("/").length === col.split("/").length + 1).map((p) => structuredClone(docs.get(p))),
    }),
    commitPrivateWrites: async (_e, writes) => {
      for (const w of writes) {
        const cur = docs.get(w.path);
        if (w.mode === "update" && cur?.updateTime !== w.updateTime) return { committed: false };
      }
      for (const w of writes) {
        if (w.mode === "delete") docs.delete(w.path);
        else docs.set(w.path, { name: `x/${w.path}`, updateTime: `t${++tick}`, fields: { ...(w.mode === "update" ? docs.get(w.path).fields : {}), ...w.fields } });
      }
      return { committed: true };
    },
  };
}

test("beta cutoff: last allowed second (31/1 23:59:59 AR) allows reads and writes, including community", async () => {
  // En la base real de staging, COHORT_STARTS.ene27 está parcheado a 2027-01-11.
  // Para probar el borde exacto del 31/1 sin mutar el archivo fuente, usamos un betaEnd el 15/2
  // sobre la cohorte canónica del 1/2 y además verificamos la matemática exacta del 31/1 -> 1/2.
  const jan31LastSec = Date.parse("2027-01-31T23:59:59-03:00");
  const feb01FirstSec = Date.parse("2027-02-01T00:00:00-03:00");
  assert.equal(jan31LastSec, Date.parse("2027-02-01T02:59:59.000Z"));
  assert.equal(feb01FirstSec, Date.parse("2027-02-01T03:00:00.000Z"));
  assert.deepEqual(betaWindowStatus(STAGE_ENV, jan31LastSec), {
    active: true, ended: false, endsAt: "2027-02-01T03:00:00.000Z", daysLeft: 0,
  });
  assert.deepEqual(betaWindowStatus(STAGE_ENV, feb01FirstSec), {
    active: false, ended: true, endsAt: "2027-02-01T03:00:00.000Z", daysLeft: 0,
  });
  // Días calendario AR exactos para hitos 7, 3, 1 y último día.
  assert.equal(betaWindowStatus(STAGE_ENV, Date.parse("2027-01-24T12:00:00-03:00")).daysLeft, 7);
  assert.equal(betaWindowStatus(STAGE_ENV, Date.parse("2027-01-28T12:00:00-03:00")).daysLeft, 3);
  assert.equal(betaWindowStatus(STAGE_ENV, Date.parse("2027-01-30T12:00:00-03:00")).daysLeft, 1);
  assert.equal(betaWindowStatus(STAGE_ENV, Date.parse("2027-01-31T00:00:00-03:00")).daysLeft, 0);

  // Prueba de extremo a extremo sobre las autorizaciones del servidor + comunidad.
  const betaEnv = { ...STAGE_ENV, ELESFIT_STAGING_BETA_END: "2027-02-20" };
  const lastSec = Date.parse("2027-02-20T23:59:59-03:00");
  const deps = makeDeps(lastSec);
  const access = await getPlatformAccess(betaEnv, "tok", { dependencies: deps });
  assert.equal(access.ok, true);
  assert.equal(access.modules.reto90.state, "read-write");
  assert.equal(access.modules.reto90.beta.active, true);
  assert.equal(access.modules.reto90.beta.daysLeft, 0);
  assert.equal((await authorizeParticipantEdition(betaEnv, "tok", "ELESFIT_90", { write: false, dependencies: deps })).ok, true);
  assert.equal((await authorizeParticipantEdition(betaEnv, "tok", "ELESFIT_90", { write: true, dependencies: deps })).ok, true);
  assert.equal((await authorizeWeeklyProgress(betaEnv, "tok", { write: false, dependencies: deps })).ok, true);
  assert.equal((await authorizeWeeklyProgress(betaEnv, "tok", { write: true, dependencies: deps })).ok, true);
  assert.equal((await authorizeCurrentGoal(betaEnv, "tok", { write: false, dependencies: deps })).ok, true);
  assert.equal((await authorizeCurrentGoal(betaEnv, "tok", { write: true, dependencies: deps })).ok, true);

  const commDeps = { ...deps, authorize: (e, t, o) => authorizeCurrentGoal(e, t, { ...o, dependencies: deps }) };
  const profOk = await setCommunityProfile(betaEnv, "tok", { consent: true, displayName: "Sofi" }, { dependencies: commDeps });
  assert.equal(profOk.ok, true);
  const feedOk = await readCommunityFeed(betaEnv, "tok", { dependencies: commDeps });
  assert.equal(feedOk.ok, true);
  const postOk = await createCommunityPost(betaEnv, "tok", { kind: "racha", days: 5, text: "Último segundo permitido" }, { dependencies: commDeps });
  assert.equal(postOk.ok, true);
});

test("beta cutoff: first blocked second (00:00:00 AR) blocks reads and writes across app and community", async () => {
  const betaEnv = { ...STAGE_ENV, ELESFIT_STAGING_BETA_END: "2027-02-20" };
  const firstBlocked = Date.parse("2027-02-21T00:00:00-03:00");
  const deps = makeDeps(firstBlocked, {
    "editions/ELESFIT_90/communityMembers/u1": {
      name: "x/editions/ELESFIT_90/communityMembers/u1", updateTime: "t4",
      fields: firestoreFields({ consent: true, handle: "h12345678", displayName: "Sofi", audience: "comunidad", groupId: "ene27" }),
    },
  });
  const access = await getPlatformAccess(betaEnv, "tok", { dependencies: deps });
  assert.equal(access.ok, true);
  assert.equal(access.modules.reto90.state, "beta-ended");
  assert.equal(access.modules.reto90.beta.ended, true);
  assert.equal(access.modules.reto90.beta.active, false);

  for (const fn of [
    () => authorizeParticipantEdition(betaEnv, "tok", "ELESFIT_90", { write: false, dependencies: deps }),
    () => authorizeParticipantEdition(betaEnv, "tok", "ELESFIT_90", { write: true, dependencies: deps }),
    () => authorizeWeeklyProgress(betaEnv, "tok", { write: false, dependencies: deps }),
    () => authorizeWeeklyProgress(betaEnv, "tok", { write: true, dependencies: deps }),
    () => authorizeCurrentGoal(betaEnv, "tok", { write: false, dependencies: deps }),
    () => authorizeCurrentGoal(betaEnv, "tok", { write: true, dependencies: deps }),
    () => authorizeInitialControl(betaEnv, "tok", { write: false, dependencies: deps }),
    () => authorizeInitialControl(betaEnv, "tok", { write: true, dependencies: deps }),
  ]) {
    const res = await fn();
    assert.equal(res.ok, false);
    assert.equal(res.status, 403);
  }

  const commDeps = { ...deps, authorize: (e, t, o) => authorizeCurrentGoal(e, t, { ...o, dependencies: deps }) };
  assert.deepEqual(await readCommunityFeed(betaEnv, "tok", { dependencies: commDeps }), { ok: false, status: 403 });
  assert.deepEqual(await createCommunityPost(betaEnv, "tok", { kind: "racha", days: 5, text: "Bloqueado" }, { dependencies: commDeps }), { ok: false, status: 403 });
  assert.equal((await getBetaSocialConsent(betaEnv, "tok", { dependencies: commDeps })).status, 403);
  assert.equal((await setBetaSocialConsent(betaEnv, "tok", { allow: true }, { dependencies: commDeps })).status, 403);
});

test("beta social consent persists acceptance + date, allows withdrawal, and lists in admin panel", async () => {
  const betaEnv = { ...STAGE_ENV, ELESFIT_STAGING_BETA_END: "2027-02-20" };
  const nowMs = Date.parse("2027-02-10T15:00:00Z");
  const deps = makeDeps(nowMs);
  const serviceDeps = { ...deps, authorize: (e, t, o) => authorizeCurrentGoal(e, t, { ...o, dependencies: deps }) };

  assert.deepEqual(await getBetaSocialConsent(betaEnv, "tok", { dependencies: serviceDeps }), { ok: true, allowed: false, acceptedAt: null });
  const granted = await setBetaSocialConsent(betaEnv, "tok", { allow: true }, { dependencies: serviceDeps });
  assert.equal(granted.ok, true);
  assert.equal(granted.allowed, true);
  assert.equal(granted.acceptedAt, "2027-02-10T15:00:00.000Z");

  const listed = await listAdminBetaSocialConsents(betaEnv, "admin-tok", { dependencies: serviceDeps });
  assert.equal(listed.ok, true);
  assert.deepEqual(listed.items, [{ username: "sofi.beta", acceptedAt: "2027-02-10T15:00:00.000Z" }]);

  const revoked = await setBetaSocialConsent(betaEnv, "tok", { allow: false }, { dependencies: serviceDeps });
  assert.deepEqual(revoked, { ok: true, allowed: false, acceptedAt: null });
  const listedAfter = await listAdminBetaSocialConsents(betaEnv, "admin-tok", { dependencies: serviceDeps });
  assert.deepEqual(listedAfter.items, []);
});

test("production stays unchanged without ELESFIT_STAGING_BETA_END and fails closed if present", async () => {
  const nowMs = Date.parse("2027-02-10T15:00:00Z");
  const deps = makeDeps(nowMs);
  // Producción sin variable: comportamiento idéntico a hoy, sin metadata beta.
  const prodAccess = await getPlatformAccess(PROD_ENV, "tok", { dependencies: deps });
  assert.equal(prodAccess.ok, true);
  assert.equal(prodAccess.modules.reto90.state, "read-write");
  assert.equal(prodAccess.modules.reto90.beta, undefined);
  assert.equal(prodAccess.modules.reto90.betaSocialConsent, undefined);
  assert.equal(deploymentOf(PROD_ENV), "production");

  // Staging sin variable: tampoco activa beta.
  const stageNoBeta = { ...STAGE_ENV, ELESFIT_STAGING_BETA_END: "" };
  const stageAccess = await getPlatformAccess(stageNoBeta, "tok", { dependencies: deps });
  assert.equal(stageAccess.modules.reto90.beta, undefined);

  // Producción CON ELESFIT_STAGING_BETA_END: falla cerrado en armado, deploymentOf, worker y check-secret-boundary.
  const badProd = { ...PROD_ENV, ELESFIT_STAGING_BETA_END: "2027-01-31" };
  assert.throws(() => resolveStagingBetaEnd(badProd), /only allowed in staging/);
  assert.throws(() => assertProductionEnvSafe(badProd), /forbidden outside staging/);
  assert.throws(() => resolveBetaCutoff(badProd), /only allowed in staging/);
  assert.equal(deploymentOf(badProd), null);
  const workerRes = await worker.fetch(new Request("https://api.elesfit.com.ar/health"), badProd, {});
  assert.equal(workerRes.status, 503);

  const checkScript = fileURLToPath(new URL("../../scripts/check-secret-boundary.mjs", import.meta.url));
  const cli = spawnSync(process.execPath, [checkScript], {
    env: { ...process.env, ELESFIT_ENVIRONMENT: "production", ELESFIT_STAGING_BETA_END: "2027-01-31" },
    encoding: "utf8",
  });
  assert.notEqual(cli.status, 0);
  assert.match(cli.stderr, /ELESFIT_STAGING_BETA_END/);
});
