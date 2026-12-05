// E01 manual refund: what the operator can do TODAY, with synthetic accounts.
// Characterization only: these tests pin the current behaviour so W0/W2 can
// see the exact gap. No refund is executed and no provider is called.
import test from "node:test";
import assert from "node:assert/strict";
import { registerParticipant, getPlatformAccess } from "../lib/account-service.js";
import {
  approveAdminEnrollmentWithCapacity, rejectAdminEnrollment, holdAdminEnrollmentLink,
  changeAdminAccountStatus, getAdminCapacity, MANUAL_CAPACITY_PATH,
} from "../lib/admin-service.js";
import { planEnrollmentApproval, planEnrollmentRejection } from "../lib/admin-policy.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { COMMERCIAL_TERMS } from "../lib/commercial-capacity.js";

const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "demo-elesfit-90", FIREBASE_WEB_API_KEY: "synthetic-key", ADMIN_UID_ALLOWLIST: "admin-uid" };
const HISTORY = (uid) => `editions/ELESFIT_90/rankingProgress/${uid}`;

function setup() {
  const docs = new Map(); let rev = 0, users = 0, commits = 0;
  const stamp = () => `2027-01-10T03:00:00.${String(++rev).padStart(6, "0")}Z`;
  const seed = (path, values) => docs.set(path, { name: path, fields: firestoreFields(values), updateTime: stamp() });
  const tokens = new Map([["admin-token", { ok: true, uid: "admin-uid", emailVerified: true }]]);
  const deps = {
    firestoreFields,
    async getPrivateDocument(_e, path) { const d = docs.get(path); return d ? structuredClone(d) : null; },
    async listPrivateDocuments(_e, c) { return { documents: [...docs.entries()].filter(([p]) => p.startsWith(c + "/")).map(([, d]) => structuredClone(d)), nextPageToken: null }; },
    async commitPrivateWrites(_e, writes) {
      for (const w of writes) {
        const cur = docs.get(w.path);
        if (w.mode === "create" && cur) return { committed: false };
        if (w.mode === "update" && (!cur || cur.updateTime !== w.updateTime)) return { committed: false };
      }
      for (const w of writes) docs.set(w.path, { name: w.path, fields: w.mode === "update" ? { ...docs.get(w.path).fields, ...w.fields } : w.fields, updateTime: stamp() });
      commits++; return { committed: true };
    },
    createAuthUser: async () => { const uid = `ficticio-${++users}`; tokens.set(`token-${uid}`, { ok: true, uid, emailVerified: true }); return { ok: true, data: { localId: uid, idToken: `token-${uid}` } }; },
    sendEmailVerification: async () => ({ ok: true }),
    deleteAuthUser: async () => ({ ok: true }),
    verifyFirebaseIdToken: async (_k, t) => tokens.get(t) || { ok: false },
    getFirebaseAdminClaim: async (_e, uid) => uid === "admin-uid",
    now: () => Date.parse("2027-01-10T15:00:00Z"),
  };
  seed("participants/admin-uid", { accountStatus: "active", usernameLower: "admin.ficticio" });
  seed("adminAccess/admin-uid", { enabled: true });
  seed(`editions/${COMMERCIAL_TERMS.editionId}`, { status: "upcoming", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" });
  seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 });
  const enrollmentPath = (uid) => `enrollments/ELESFIT_90_${uid}`;
  return {
    docs, deps, seed, get commits() { return commits; },
    async approvedFounder(n) {
      await registerParticipant(env, { username: `devolucion${n}`, email: `devolucion${n}@example.invalid`, password: "Clave-ficticia-123" }, { editionId: "ELESFIT_90", dependencies: deps });
      const uid = `ficticio-${users}`;
      assert.equal((await approveAdminEnrollmentWithCapacity(env, "admin-token", `ELESFIT_90_${uid}`, "ene27", "founder", { dependencies: deps })).ok, true);
      seed(HISTORY(uid), { uid, groupId: "ene27", displayName: "Devolución Ficticia", total: 12 });
      return uid;
    },
    access(uid) { return getPlatformAccess(env, `token-${uid}`, { dependencies: deps }); },
    enrollment(uid) { return docs.get(enrollmentPath(uid)); },
    capacity() { return getAdminCapacity(env, "admin-token", { dependencies: deps }); },
  };
}

test("today: an approved E01 participant cannot be withdrawn from E01 by any enrollment action", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  assert.equal((await h.access(uid)).modules.reto90.state, "prelaunch");
  const before = { enrollment: h.enrollment(uid).updateTime, commits: h.commits };
  // Reject only works on pending enrollments.
  await assert.rejects(rejectAdminEnrollment(env, "admin-token", `ELESFIT_90_${uid}`, "Devolución por arrepentimiento", { dependencies: h.deps }), /not pending/);
  // Approval and link holds do not apply either.
  await assert.rejects(approveAdminEnrollmentWithCapacity(env, "admin-token", `ELESFIT_90_${uid}`, "ene27", "founder", { dependencies: h.deps }), /not pending/);
  assert.deepEqual(await holdAdminEnrollmentLink(env, "admin-token", `ELESFIT_90_${uid}`, "founder", { dependencies: h.deps }), { ok: false, status: 409, reason: "not-pending" });
  assert.equal(h.enrollment(uid).updateTime, before.enrollment);
  assert.equal(h.commits, before.commits);
  assert.equal((await h.access(uid)).modules.reto90.state, "prelaunch", "still has E01 access");
  // Default for E01: the refunded seat stays occupied.
  assert.equal((await h.capacity()).founder.sold, 1);
});

test("today: the only existing switch is account suspension, which is global (not acceptable for a refund)", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  assert.equal((await changeAdminAccountStatus(env, "admin-token", "devolucion1", "suspended", "Devolución por arrepentimiento", { dependencies: h.deps })).ok, true);
  const profile = h.docs.get(`participants/${uid}`).fields;
  assert.equal(profile.accountStatus.stringValue, "suspended", "the whole account is blocked, not only E01");
  // History is not deleted, but the person loses the account itself.
  assert.ok(h.docs.get(HISTORY(uid)));
  const access = await h.access(uid);
  // The whole platform answers 403: every module is closed, not only E01.
  assert.deepEqual(access, { ok: false, status: 403 });
});

test("target (missing transition, simulated): an E01-only withdrawn status blocks E01, keeps account, history and seat", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  const historyBefore = h.docs.get(HISTORY(uid)).updateTime;
  // SIMULATION of the transition W2 must provide; no such admin action exists today.
  h.seed(`enrollments/ELESFIT_90_${uid}`, { uid, editionId: "ELESFIT_90", status: "withdrawn", groupId: "ene27", capacityTier: "founder" });
  const access = await h.access(uid);
  assert.equal(access.ok, true, "the account still signs in");
  assert.equal(access.modules.reto90.state, "blocked", "only E01 is closed");
  assert.equal(h.docs.get(`participants/${uid}`).fields.accountStatus.stringValue, "active");
  assert.equal(h.docs.get(HISTORY(uid)).updateTime, historyBefore, "history untouched");
  assert.equal((await h.capacity()).founder.sold, 1, "seat stays occupied");
  // Today's policy rejects the unknown state on every later action (fails closed),
  // which is why the state has to be added to admin-policy, not written ad hoc.
  assert.throws(() => planEnrollmentApproval({ status: "withdrawn", uid, editionId: "ELESFIT_90" }, "ene27"), /Invalid current enrollment state/);
  assert.throws(() => planEnrollmentRejection({ status: "withdrawn", uid, editionId: "ELESFIT_90" }, "x y z"), /Invalid current enrollment state/);
});
