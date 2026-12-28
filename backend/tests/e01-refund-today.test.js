// E01 manual refund with synthetic accounts: why reject/suspend are not the
// tool, and the E01-only withdrawal (approved -> withdrawn) that replaces them.
// No refund is executed and no provider is called.
import test from "node:test";
import assert from "node:assert/strict";
import { registerParticipant, getPlatformAccess } from "../lib/account-service.js";
import {
  approveAdminEnrollmentWithCapacity, rejectAdminEnrollment, holdAdminEnrollmentLink,
  changeAdminAccountStatus, getAdminCapacity, MANUAL_CAPACITY_PATH,
  withdrawAdminEnrollment, reinstateAdminEnrollment, findAdminEnrollmentByUsername, releaseAdminEnrollmentLink, listAdminAudit,
} from "../lib/admin-service.js";
import { planEnrollmentApproval, planEnrollmentRejection, planEnrollmentWithdrawal, planEnrollmentReinstatement } from "../lib/admin-policy.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { COMMERCIAL_TERMS } from "../lib/commercial-capacity.js";

const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "demo-elesfit-90", FIREBASE_WEB_API_KEY: "synthetic-key", ADMIN_UID_ALLOWLIST: "admin-uid" };
const HISTORY = (uid) => `editions/ELESFIT_90/rankingProgress/${uid}`;

function setup() {
  const docs = new Map(); let rev = 0, users = 0, commits = 0, lastWrites = [];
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
      for (const w of writes) {
        const fields = w.mode === "update" ? { ...docs.get(w.path).fields, ...w.fields } : w.fields;
        for (const key of w.deleteFields ?? []) delete fields[key];
        docs.set(w.path, { name: w.path, fields, updateTime: stamp() });
      }
      commits++; lastWrites = writes.map((w) => `${w.mode} ${w.path.replace(/\/[0-9a-f-]{36}$/, "/<id>")}`); return { committed: true };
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
    docs, deps, seed, get commits() { return commits; }, get lastWrites() { return lastWrites; },
    async registerOnly(n) {
      await registerParticipant(env, { username: `devolucion${n}`, email: `devolucion${n}@example.invalid`, password: "Clave-ficticia-123", legalAccepted: true, legalVersion: "2026-12-e01-v1" }, { editionId: "ELESFIT_90", dependencies: deps });
      return `ficticio-${users}`;
    },
    async approvedFounder(n) {
      await registerParticipant(env, { username: `devolucion${n}`, email: `devolucion${n}@example.invalid`, password: "Clave-ficticia-123", legalAccepted: true, legalVersion: "2026-12-e01-v1" }, { editionId: "ELESFIT_90", dependencies: deps });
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

test("reject, approve and link holds never act on an approved E01 participant", async () => {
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
  assert.equal((await h.access(uid)).modules.reto90.state, "prelaunch", "still has E01 access: withdrawal is the only tool");
  // Default for E01: the refunded seat stays occupied.
  assert.equal((await h.capacity()).founder.sold, 1);
});

test("account suspension is global, so it is not the refund tool", async () => {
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

const W = (uid) => `ELESFIT_90_${uid}`;
const withdraw = (h, uid, reason = "Devolución aprobada por arrepentimiento", token = "admin-token") =>
  withdrawAdminEnrollment(env, token, W(uid), reason, { dependencies: h.deps });

test("withdrawal: E01 closes, the account stays active, history and seat are untouched, in one audited commit", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  const untouched = [HISTORY(uid), `participants/${uid}`, MANUAL_CAPACITY_PATH, `usernames/devolucion1`].map((p) => [p, h.docs.get(p).updateTime]);
  const commits = h.commits;
  assert.deepEqual(await withdraw(h, uid), { ok: true, status: "withdrawn" });
  assert.equal(h.commits, commits + 1, "one commit");
  assert.deepEqual(h.lastWrites, [`update enrollments/ELESFIT_90_${uid}`, "create adminAudit/<id>"], "only the enrollment and its audit");
  for (const [path, updateTime] of untouched) assert.equal(h.docs.get(path).updateTime, updateTime, path + " not written");
  const enrollment = h.enrollment(uid).fields;
  assert.equal(enrollment.status.stringValue, "withdrawn");
  assert.equal(enrollment.withdrawnBy.stringValue, "admin-uid");
  assert.equal(enrollment.withdrawalReason.stringValue, "Devolución aprobada por arrepentimiento");
  assert.ok(enrollment.withdrawnAt.timestampValue);
  assert.equal(enrollment.groupId.stringValue, "ene27", "approval data is kept as history");
  assert.equal(enrollment.capacityTier.stringValue, "founder");
  const access = await h.access(uid);
  assert.equal(access.ok, true, "the account still signs in (no global block, no read-only mode)");
  assert.equal(access.modules.reto90.state, "blocked", "only E01 is closed");
  const capacity = await h.capacity();
  assert.equal(capacity.founder.sold, 1, "the refunded seat is not returned to sale");
  assert.equal(capacity.founder.held, 0);
  const audit = (await listAdminAudit(env, "admin-token", { dependencies: h.deps })).events.find((e) => e.action === "enrollment.withdrawn");
  assert.deepEqual({ ...audit, createdAt: typeof audit.createdAt }, {
    ...audit, actorUid: "admin-uid", targetUsername: "devolucion1", fromStatus: "approved", toStatus: "withdrawn",
    groupId: "ene27", reason: "Devolución aprobada por arrepentimiento", createdAt: "string",
  });
  const auditDoc = [...h.docs.entries()].find(([p, d]) => p.startsWith("adminAudit/") && d.fields.action.stringValue === "enrollment.withdrawn")[1].fields;
  assert.equal(auditDoc.targetUid.stringValue, uid);
  assert.equal(auditDoc.capacityTier.stringValue, "founder");
});

test("ordinary approval, rejection and holds cannot reopen a withdrawal or free its seat", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  assert.equal((await withdraw(h, uid)).ok, true);
  const frozen = { commits: h.commits, enrollment: h.enrollment(uid).updateTime, counter: h.docs.get(MANUAL_CAPACITY_PATH).updateTime };
  assert.deepEqual(await withdraw(h, uid), { ok: false, status: 409, reason: "not-approved" }, "second withdrawal");
  await assert.rejects(approveAdminEnrollmentWithCapacity(env, "admin-token", W(uid), "ene27", "founder", { dependencies: h.deps }), /not pending/);
  await assert.rejects(rejectAdminEnrollment(env, "admin-token", W(uid), "Otro motivo", { dependencies: h.deps }), /not pending/);
  assert.deepEqual(await holdAdminEnrollmentLink(env, "admin-token", W(uid), "founder", { dependencies: h.deps }), { ok: false, status: 409, reason: "not-pending" });
  assert.deepEqual(await releaseAdminEnrollmentLink(env, "admin-token", W(uid), { dependencies: h.deps }), { ok: false, status: 409, reason: "not-pending" });
  assert.equal(h.commits, frozen.commits, "no write after the withdrawal");
  assert.equal(h.enrollment(uid).updateTime, frozen.enrollment);
  assert.equal(h.docs.get(MANUAL_CAPACITY_PATH).updateTime, frozen.counter);
  // Pure policy: only approved can be withdrawn, and a reason is mandatory.
  assert.throws(() => planEnrollmentApproval({ status: "withdrawn", uid, editionId: "ELESFIT_90" }, "ene27"), /not pending/);
  assert.throws(() => planEnrollmentRejection({ status: "withdrawn", uid, editionId: "ELESFIT_90" }, "x y z"), /not pending/);
  for (const status of ["pending", "rejected", "withdrawn"]) assert.throws(() => planEnrollmentWithdrawal({ status, uid, editionId: "ELESFIT_90" }, "Devolución"), /not approved/);
  assert.throws(() => planEnrollmentWithdrawal({ status: "refunded" }, "Devolución"), /Invalid current enrollment state/);
  assert.equal(planEnrollmentWithdrawal({ status: "approved", uid, editionId: "ELESFIT_90" }, "  Devolución  ").reason, "Devolución");
});

test("withdrawal refuses pending, rejected, bad reasons, participants and the admin themself without writing", async () => {
  const h = setup();
  const approved = await h.approvedFounder(1);
  const pending = await h.registerOnly(2);
  const rejected = await h.registerOnly(3);
  assert.equal((await rejectAdminEnrollment(env, "admin-token", W(rejected), "Solicitud incompleta", { dependencies: h.deps })).ok, true);
  const commits = h.commits;
  assert.deepEqual(await withdraw(h, pending), { ok: false, status: 409, reason: "not-approved" });
  assert.deepEqual(await withdraw(h, rejected), { ok: false, status: 409, reason: "not-approved" });
  for (const reason of ["", "no", "escribime a persona@example.invalid", "llamame al 11 5555 5555", "a".repeat(121)]) {
    await assert.rejects(withdraw(h, approved, reason), /reason/i, JSON.stringify(reason));
  }
  assert.deepEqual(await withdraw(h, approved, "Devolución", `token-${pending}`), { ok: false, status: 403 }, "a participant is not an admin");
  assert.deepEqual(await withdraw(h, approved, "Devolución", "token-desconocido"), { ok: false, status: 403 });
  h.seed("enrollments/ELESFIT_90_admin-uid", { uid: "admin-uid", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
  assert.deepEqual(await withdraw(h, "admin-uid"), { ok: false, status: 409 }, "no self-withdrawal");
  assert.deepEqual(await withdraw(h, "no-existe"), { ok: false, status: 404 });
  await assert.rejects(withdrawAdminEnrollment(env, "admin-token", "OTRA_EDICION_x", "Devolución", { dependencies: h.deps }), /Invalid enrollment/);
  assert.equal(h.commits, commits, "nothing was written");
  assert.equal((await h.access(approved)).modules.reto90.state, "prelaunch");
});

test("lookup by username shows the enrollment in any state, admin only", async () => {
  const h = setup();
  const uid = await h.approvedFounder(1);
  await h.registerOnly(2);
  const find = (username, token = "admin-token") => findAdminEnrollmentByUsername(env, token, username, { dependencies: h.deps });
  const before = await find("Devolucion1");
  assert.equal(before.ok, true);
  assert.equal(before.enrollmentId, W(uid));
  assert.equal(before.username, "devolucion1");
  assert.equal(before.status, "approved");
  assert.equal(before.accountStatus, "active");
  assert.equal(before.groupId, "ene27");
  assert.equal(before.capacityTier, "founder");
  assert.equal(before.withdrawnAt, null);
  assert.equal((await find("devolucion2")).status, "pending");
  const commits = h.commits;
  assert.equal((await withdraw(h, uid, "Devolución aprobada")).ok, true);
  const after = await find("devolucion1");
  assert.equal(after.status, "withdrawn");
  assert.equal(after.withdrawalReason, "Devolución aprobada");
  assert.ok(after.withdrawnAt);
  assert.equal(after.accountStatus, "active");
  assert.equal(h.commits, commits + 1, "lookups never write");
  assert.deepEqual(await find("nadie.aqui"), { ok: false, status: 404 });
  assert.deepEqual(await find("devolucion1", `token-${uid}`), { ok: false, status: 403 });
  // Only the fields the operator needs: no email, no internal reviewer ids.
  assert.deepEqual(Object.keys(after).sort(), ["accountStatus", "capacityTier", "enrollmentId", "groupId", "ok", "reviewedAt", "status", "username", "withdrawalReason", "withdrawnAt"]);
});

test("reinstatement plan accepts only withdrawn E01 and a trimmed 3–120 character reason", () => {
  const e = { uid: "fixture", editionId: "ELESFIT_90", status: "withdrawn" };
  assert.deepEqual(planEnrollmentReinstatement(e, "  QA1  "), {
    uid: e.uid, editionId: e.editionId, from: "withdrawn", to: "pending", reason: "QA1",
  });
  assert.equal(planEnrollmentReinstatement(e, "x".repeat(120)).reason.length, 120);
  for (const status of ["approved", "pending", "rejected", "other", null, undefined]) {
    assert.throws(() => planEnrollmentReinstatement({ ...e, status }, "Prueba"), /La inscripción no está retirada/);
  }
  assert.throws(() => planEnrollmentReinstatement({ ...e, editionId: "E02" }, "Prueba"), /edition/);
  for (const reason of ["", "   ", undefined, null, 123]) assert.throws(() => planEnrollmentReinstatement(e, reason), /Falta el motivo/);
  for (const reason of ["  ab ", "x".repeat(121), "a@example.invalid"]) assert.throws(() => planEnrollmentReinstatement(e, reason), /Invalid reason/);
});

const staging = { ...env, FIREBASE_PROJECT_ID: "elesfit-90-staging" };
const reinstate = (h, uid, reason = "Revisión de prueba", token = "admin-token") =>
  reinstateAdminEnrollment(staging, token, W(uid), reason, { dependencies: h.deps });

test("staging reinstates once with audit and history, requiring a new approval with a seat", async () => {
  const h = setup(), uid = await h.approvedFounder(1);
  await withdraw(h, uid);
  const prior = h.enrollment(uid).fields;
  const capacity = h.docs.get(MANUAL_CAPACITY_PATH), history = h.docs.get(HISTORY(uid));
  const profile = h.docs.get("participants/" + uid).fields;
  const before = h.commits;
  assert.deepEqual(await reinstate(h, uid), { ok: true, status: "pending" });
  assert.equal(h.commits, before + 1);
  const next = h.enrollment(uid).fields;
  assert.equal(next.status.stringValue, "pending");
  assert.deepEqual(next.previousWithdrawnAt, prior.withdrawnAt);
  assert.deepEqual(next.previousWithdrawalReason, prior.withdrawalReason);
  for (const key of ["withdrawnAt", "withdrawnBy", "withdrawalReason", "groupId", "capacityTier", "reviewedAt", "reviewedBy"]) {
    assert.ok(!Object.hasOwn(next, key), key);
  }
  assert.deepEqual(h.docs.get("participants/" + uid).fields, profile);
  assert.deepEqual(h.docs.get(HISTORY(uid)), history);
  assert.deepEqual(h.docs.get(MANUAL_CAPACITY_PATH), capacity);
  assert.equal((await h.access(uid)).modules.reto90.state, "pending");
  const events = [...h.docs.entries()].filter(([k, d]) => k.startsWith("adminAudit/") && d.fields.action.stringValue === "enrollment.reinstated");
  assert.equal(events.length, 1);
  const audit = events[0][1].fields;
  for (const [key, value] of Object.entries({ fromStatus: "withdrawn", toStatus: "pending", targetUid: uid, actorUid: "admin-uid", reason: "Revisión de prueba", groupId: "ene27", capacityTier: "founder" })) {
    assert.equal(audit[key].stringValue, value);
  }
  assert.equal((await reinstate(h, uid)).reason, "not-withdrawn");
  assert.equal(h.commits, before + 1);
  h.seed(MANUAL_CAPACITY_PATH, { founderSold: 30, founderHeld: 0, normalSold: 0, normalHeld: 0 });
  const approve = tier => approveAdminEnrollmentWithCapacity(env, "admin-token", W(uid), "abr27", tier, { dependencies: h.deps });
  assert.equal((await approve("founder")).reason, "capacity-full");
  assert.equal(h.enrollment(uid).fields.status.stringValue, "pending");
  assert.equal((await approve("normal")).ok, true);
  assert.equal(h.enrollment(uid).fields.groupId.stringValue, "abr27");
  assert.equal(Number(h.docs.get(MANUAL_CAPACITY_PATH).fields.normalSold.integerValue), 1);
  assert.equal(Number(h.docs.get(MANUAL_CAPACITY_PATH).fields.founderSold.integerValue), 30);
});

test("staging refuses unauthorized, invalid, suspended and concurrent changes without partial writes", async () => {
  const h = setup(), uid = await h.approvedFounder(1);
  await withdraw(h, uid);
  const before = h.commits;
  const options = { dependencies: h.deps };
  assert.equal((await reinstateAdminEnrollment(env, "admin-token", W(uid), "Prueba", options)).status, 404);
  assert.equal((await reinstate(h, uid, "Prueba", "token-" + uid)).status, 403);
  assert.equal((await reinstate(h, uid, " ")).reason, "missing-reason");
  assert.equal((await reinstate(h, uid, "xx")).reason, "invalid-reason");
  const path = "participants/" + uid;
  h.seed(path, { accountStatus: "suspended" });
  assert.equal((await reinstate(h, uid)).reason, "account-suspended");
  h.seed(path, { accountStatus: "active" });
  const commit = h.deps.commitPrivateWrites;
  h.deps.commitPrivateWrites = (...args) => {
    h.seed(path, { accountStatus: "suspended" });
    return commit(...args);
  };
  assert.equal((await reinstate(h, uid)).reason, "enrollment-changed");
  assert.equal(h.docs.get(path).fields.accountStatus.stringValue, "suspended");
  assert.equal(h.enrollment(uid).fields.status.stringValue, "withdrawn");
  assert.equal(h.commits, before);
});
