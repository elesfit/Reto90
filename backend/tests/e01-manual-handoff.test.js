// E01 plan B end to end with synthetic data only: registration -> pending ->
// manual payment check -> admin approval that consumes a founder seat ->
// participant access. In-memory Firestore honours create/updateTime
// preconditions and all-or-nothing commits like the REST commit endpoint.
import test from "node:test";
import assert from "node:assert/strict";
import { registerParticipant, getPlatformAccess } from "../lib/account-service.js";
import { approveAdminEnrollmentWithCapacity, listAdminEnrollments, getAdminCapacity, holdAdminEnrollmentLink, releaseAdminEnrollmentLink, rejectAdminEnrollment, MANUAL_CAPACITY_PATH } from "../lib/admin-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";
import { COMMERCIAL_TERMS } from "../lib/commercial-capacity.js";
import { ensureManualCapacityCounter } from "../lib/manual-capacity-init.js";

const env = { ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "demo-elesfit-90", FIREBASE_WEB_API_KEY: "synthetic-key", ADMIN_UID_ALLOWLIST: "admin-uid" };

function memoryFirestore() {
  const docs = new Map();
  let revision = 0;
  const stamp = () => `2027-01-05T03:00:00.${String(++revision).padStart(6, "0")}Z`;
  const store = {
    docs, commits: 0,
    seed(path, values) { docs.set(path, { name: path, fields: firestoreFields(values), updateTime: stamp() }); },
    async getPrivateDocument(_env, path) { const d = docs.get(path); return d ? structuredClone(d) : null; },
    async listPrivateDocuments(_env, collection) {
      return { documents: [...docs.entries()].filter(([p]) => p.startsWith(collection + "/")).map(([, d]) => structuredClone(d)), nextPageToken: null };
    },
    async commitPrivateWrites(_env, writes) {
      for (const w of writes) {
        const current = docs.get(w.path);
        if (w.mode === "create" && current) return { committed: false };
        if (w.mode === "update" && (!current || current.updateTime !== w.updateTime)) return { committed: false };
      }
      for (const w of writes) {
        const fields = w.mode === "update" ? { ...docs.get(w.path).fields, ...w.fields } : w.fields;
        docs.set(w.path, { name: w.path, fields, updateTime: stamp() });
      }
      store.commits++;
      return { committed: true };
    },
  };
  return store;
}

function harness() {
  const db = memoryFirestore();
  const tokens = new Map([["admin-token", { ok: true, uid: "admin-uid", emailVerified: true }]]);
  let users = 0, clock = Date.parse("2027-01-06T15:00:00Z");
  db.seed("participants/admin-uid", { accountStatus: "active", usernameLower: "admin.ficticio" });
  db.seed("adminAccess/admin-uid", { enabled: true });
  db.seed(`editions/${COMMERCIAL_TERMS.editionId}`, { status: "upcoming", startAt: "2027-02-01T03:00:00Z", endAt: "2027-05-02T03:00:00Z" });
  db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 });
  const deps = {
    ...db,
    firestoreFields,
    createAuthUser: async () => { const uid = `ficticio-${++users}`; tokens.set(`token-${uid}`, { ok: true, uid, emailVerified: true }); return { ok: true, data: { localId: uid, idToken: `token-${uid}` } }; },
    sendEmailVerification: async () => ({ ok: true }),
    deleteAuthUser: async () => ({ ok: true }),
    verifyFirebaseIdToken: async (_key, token) => tokens.get(token) || { ok: false },
    getFirebaseAdminClaim: async (_env, uid) => uid === "admin-uid",
    now: () => clock,
  };
  return {
    db, deps,
    setClock(iso) { clock = Date.parse(iso); },
    async register(n) {
      await registerParticipant(env, { username: `prueba${n}`, email: `prueba${n}@example.invalid`, password: "Clave-ficticia-123", legalAccepted: true, legalVersion: "2026-12-e01-v1" }, { editionId: "ELESFIT_90", dependencies: deps });
      return `ficticio-${users}`;
    },
    access(uid) { return getPlatformAccess(env, `token-${uid}`, { dependencies: deps }); },
    approve(uid, tier) { return approveAdminEnrollmentWithCapacity(env, "admin-token", `ELESFIT_90_${uid}`, "ene27", tier, { dependencies: deps }); },
    hold(uid, tier, token = "admin-token") { return holdAdminEnrollmentLink(env, token, `ELESFIT_90_${uid}`, tier, { dependencies: deps }); },
    release(uid) { return releaseAdminEnrollmentLink(env, "admin-token", `ELESFIT_90_${uid}`, { dependencies: deps }); },
    reject(uid) { return rejectAdminEnrollment(env, "admin-token", `ELESFIT_90_${uid}`, "Pago no recibido", { dependencies: deps }); },
    enrollment(uid) { return Object.fromEntries(Object.entries(db.docs.get(`enrollments/ELESFIT_90_${uid}`).fields).map(([k, v]) => [k, Object.values(v)[0]])); },
    counter() { return Object.fromEntries(Object.entries(db.docs.get(MANUAL_CAPACITY_PATH).fields).map(([k, v]) => [k, Number(v.integerValue)])); },
  };
}

test("E01 plan B: registration stays pending until a manual approval that sells a founder seat", async () => {
  const h = harness();
  const uid = await h.register(1);
  assert.equal((await h.access(uid)).modules.reto90.state, "pending");
  const queue = await listAdminEnrollments(env, "admin-token", { dependencies: h.deps });
  assert.deepEqual(queue.items.map((i) => i.username), ["prueba1"]);

  assert.deepEqual(await h.approve(uid, "founder"), { ok: true, status: "approved", groupId: "ene27", capacityTier: "founder" });
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 1, normalHeld: 0, normalSold: 0 });
  const enrollment = h.db.docs.get(`enrollments/ELESFIT_90_${uid}`).fields;
  assert.equal(enrollment.status.stringValue, "approved");
  assert.equal(enrollment.capacityTier.stringValue, "founder");
  const audit = [...h.db.docs.entries()].filter(([p]) => p.startsWith("adminAudit/")).map(([, d]) => d.fields);
  assert.equal(audit.length, 1);
  assert.equal(audit[0].action.stringValue, "enrollment.approved");
  assert.equal(audit[0].capacityTier.stringValue, "founder");

  const before = (await h.access(uid)).modules.reto90;
  assert.equal(before.state, "prelaunch");
  assert.equal(before.groupId, "ene27");
  h.setClock("2027-02-01T03:00:00Z");
  assert.equal((await h.access(uid)).modules.reto90.state, "read-write");
});

test("E01 plan B: the 31st founder approval is refused without writes and stays pending", async () => {
  const h = harness();
  const uids = [];
  for (let i = 1; i <= COMMERCIAL_TERMS.founder.limit + 1; i++) uids.push(await h.register(i));
  for (const uid of uids.slice(0, COMMERCIAL_TERMS.founder.limit)) assert.equal((await h.approve(uid, "founder")).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 0 });

  const last = uids.at(-1), commits = h.db.commits;
  assert.deepEqual(await h.approve(last, "founder"), { ok: false, status: 409, reason: "capacity-full" });
  assert.equal(h.db.commits, commits);
  assert.equal((await h.access(last)).modules.reto90.state, "pending");

  // The administrator can still admit the same person at the general price.
  assert.equal((await h.approve(last, "normal")).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 1 });
  assert.equal((await h.access(last)).modules.reto90.state, "prelaunch");
});

test("E01 plan B: concurrent approvals for the last founder seat cannot both commit", async () => {
  const h = harness();
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
  const a = await h.register(1), b = await h.register(2);
  const results = await Promise.all([h.approve(a, "founder"), h.approve(b, "founder")]);
  assert.deepEqual(results.map((r) => r.ok).sort(), [false, true]);
  assert.equal(h.counter().founderSold, 30);
  const states = await Promise.all([a, b].map(async (uid) => (await h.access(uid)).modules.reto90.state));
  assert.deepEqual(states.sort(), ["pending", "prelaunch"]);
});

test("E01 plan B: approval fails closed without a seeded counter and never double-counts", async () => {
  const h = harness();
  const uid = await h.register(1);
  h.db.docs.delete(MANUAL_CAPACITY_PATH);
  assert.deepEqual(await h.approve(uid, "founder"), { ok: false, status: 503 });
  assert.equal((await h.access(uid)).modules.reto90.state, "pending");
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 });
  assert.equal((await h.approve(uid, "founder")).ok, true);
  await assert.rejects(h.approve(uid, "founder"), /not pending/);
  assert.equal(h.counter().founderSold, 1);
  await assert.rejects(approveAdminEnrollmentWithCapacity(env, "admin-token", `ELESFIT_90_${uid}`, "ene27", "vip", { dependencies: h.deps }), /capacity tier/);
});

test("counter initialization is repeatable and never overwrites stored counts", async () => {
  const db = memoryFirestore(), deps = { ...db, firestoreFields };
  assert.deepEqual(await ensureManualCapacityCounter(env, { dependencies: deps }), { created: true, path: MANUAL_CAPACITY_PATH, counts: { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 } });
  const first = db.docs.get(MANUAL_CAPACITY_PATH).updateTime;
  assert.equal((await ensureManualCapacityCounter(env, { dependencies: deps })).created, false);
  assert.equal(db.docs.get(MANUAL_CAPACITY_PATH).updateTime, first);

  db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 4 });
  const stored = db.docs.get(MANUAL_CAPACITY_PATH).updateTime, commits = db.commits;
  assert.deepEqual((await ensureManualCapacityCounter(env, { dependencies: deps })).counts, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 4 });
  assert.equal(db.docs.get(MANUAL_CAPACITY_PATH).updateTime, stored);
  assert.equal(db.commits, commits);

  db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 31, normalHeld: 0, normalSold: 0 });
  await assert.rejects(ensureManualCapacityCounter(env, { dependencies: deps }), /exceeds/);
  assert.equal(db.commits, commits);
});

test("counter initialization refuses production and reports a concurrent winner untouched", async () => {
  const db = memoryFirestore(), deps = { ...db, firestoreFields };
  for (const bad of [{ ...env, ELESFIT_ENVIRONMENT: "production", FIREBASE_PROJECT_ID: "elesfit-90" }, { ...env, FIREBASE_PROJECT_ID: "elesfit-90" }, { ...env, FIREBASE_PROJECT_ID: "otro-proyecto" }]) {
    await assert.rejects(ensureManualCapacityCounter(bad, { dependencies: deps }), /staging or demo/);
  }
  assert.equal(db.commits, 0);
  const racing = { ...deps, commitPrivateWrites: async () => { db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 1, founderSold: 2, normalHeld: 0, normalSold: 0 }); return { committed: false }; } };
  assert.deepEqual(await ensureManualCapacityCounter(env, { dependencies: racing }), { created: false, path: MANUAL_CAPACITY_PATH, counts: { founderHeld: 1, founderSold: 2, normalHeld: 0, normalSold: 0 } });
});

test("E01 plan B: a person with a sandbox checkout attempt cannot also be approved manually", async () => {
  const h = harness();
  const uid = await h.register(1);
  h.db.seed(`sandboxPaymentAttempts/${uid}`, { reference: "00000000-0000-4000-8000-000000000001" });
  const commits = h.db.commits;
  assert.deepEqual(await h.approve(uid, "founder"), { ok: false, status: 409, reason: "payment-order-exists" });
  assert.equal(h.db.commits, commits);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 });
  assert.equal((await h.access(uid)).modules.reto90.state, "pending");
});

test("E01 plan B: operators read seat counts before sending a link; participants cannot", async () => {
  const h = harness();
  const read = (token) => getAdminCapacity(env, token, { dependencies: h.deps });
  const uid = await h.register(1);
  assert.deepEqual(await read(`token-${uid}`), { ok: false, status: 403 });
  assert.deepEqual(await read("admin-token"), { ok: true, initialized: true, founder: { limit: 30, held: 0, sold: 0, remaining: 30 }, normal: { limit: 70, held: 0, sold: 0, remaining: 70 } });
  await h.approve(uid, "founder");
  assert.equal((await read("admin-token")).founder.remaining, 29);
  h.db.docs.delete(MANUAL_CAPACITY_PATH);
  assert.deepEqual(await read("admin-token"), { ok: true, initialized: false });
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 31, normalHeld: 0, normalSold: 0 });
  await assert.rejects(read("admin-token"), /Invalid capacity counter/);
});

// Link holds: the seat is reserved when the manual payment link is sent, so
// links in flight count against the limit before anyone pays.
test("E01 link hold: sending a founder link reserves the seat; approval converts it without double counting", async () => {
  const h = harness();
  const uid = await h.register(1);
  const held = await h.hold(uid, "founder");
  assert.equal(held.ok, true);
  assert.equal(held.expiresAt, "2027-01-08T15:00:00.000Z"); // 48 h after the synthetic clock
  assert.deepEqual(h.counter(), { founderHeld: 1, founderSold: 0, normalHeld: 0, normalSold: 0 });
  assert.equal((await h.access(uid)).modules.reto90.state, "pending");
  const queue = await listAdminEnrollments(env, "admin-token", { dependencies: h.deps });
  assert.deepEqual(queue.items[0].linkHold, { tier: "founder", heldAt: "2027-01-06T15:00:00.000Z", expiresAt: "2027-01-08T15:00:00.000Z" });

  assert.deepEqual(await h.approve(uid, "founder"), { ok: true, status: "approved", groupId: "ene27", capacityTier: "founder" });
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 1, normalHeld: 0, normalSold: 0 });
  assert.equal(h.enrollment(uid).linkHoldStatus, "converted");
  assert.equal((await h.access(uid)).modules.reto90.state, "prelaunch");
  const audit = [...h.db.docs.entries()].filter(([p]) => p.startsWith("adminAudit/")).map(([, d]) => d.fields.action.stringValue).sort();
  assert.deepEqual(audit, ["enrollment.approved", "enrollment.link-hold.created"]);
});

test("E01 link hold: links in flight block new links and approvals once the founder limit is reached", async () => {
  const h = harness();
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 28, normalHeld: 0, normalSold: 0 });
  const a = await h.register(1), b = await h.register(2), c = await h.register(3);
  assert.equal((await h.hold(a, "founder")).ok, true);
  assert.equal((await h.hold(b, "founder")).ok, true);
  const commits = h.db.commits;
  assert.deepEqual(await h.hold(c, "founder"), { ok: false, status: 409, reason: "capacity-full" });
  assert.deepEqual(await h.approve(c, "founder"), { ok: false, status: 409, reason: "capacity-full" });
  assert.equal(h.db.commits, commits);
  assert.deepEqual(await getAdminCapacity(env, "admin-token", { dependencies: h.deps }).then((r) => r.founder), { limit: 30, held: 2, sold: 28, remaining: 0 });
  // The holders still get in: their seats were already counted.
  assert.equal((await h.approve(a, "founder")).ok, true);
  assert.equal((await h.approve(b, "founder")).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 0 });
});

test("E01 link hold: an unpaid link is released and the seat goes to the next person", async () => {
  const h = harness();
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
  const a = await h.register(1), b = await h.register(2);
  assert.equal((await h.hold(a, "founder")).ok, true);
  assert.equal((await h.hold(b, "founder")).reason, "capacity-full");
  h.setClock("2027-01-08T16:00:00Z"); // link expired, nothing happens automatically
  assert.equal(h.counter().founderHeld, 1);
  assert.deepEqual(await h.release(a), { ok: true, tier: "founder" });
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
  assert.equal(h.enrollment(a).linkHoldStatus, "released");
  assert.deepEqual(await h.release(a), { ok: false, status: 409, reason: "no-link-hold" });
  assert.equal((await h.hold(b, "founder")).ok, true);
  assert.equal((await h.approve(b, "founder")).ok, true);
  // A released person who pays late is approved only if a seat is free.
  assert.deepEqual(await h.approve(a, "founder"), { ok: false, status: 409, reason: "capacity-full" });
  assert.equal((await h.approve(a, "normal")).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 30, normalHeld: 0, normalSold: 1 });
});

test("E01 link hold: duplicates, price mismatch, rejection and sandbox orders keep the counter exact", async () => {
  const h = harness();
  const a = await h.register(1), b = await h.register(2), c = await h.register(3);
  assert.equal((await h.hold(a, "founder")).ok, true);
  assert.deepEqual(await h.hold(a, "founder"), { ok: false, status: 409, reason: "link-hold-exists" });
  assert.deepEqual(await h.hold(a, "normal"), { ok: false, status: 409, reason: "link-hold-exists" });
  assert.deepEqual(await h.approve(a, "normal"), { ok: false, status: 409, reason: "link-hold-tier-mismatch" });
  assert.deepEqual(h.counter(), { founderHeld: 1, founderSold: 0, normalHeld: 0, normalSold: 0 });

  // Rejecting a person with a live link gives the seat back in the same commit.
  assert.equal((await h.reject(a)).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 });
  assert.equal(h.enrollment(a).linkHoldStatus, "released");
  assert.deepEqual(await h.hold(a, "founder"), { ok: false, status: 409, reason: "not-pending" });

  h.db.seed(`sandboxPaymentAttempts/${b}`, { reference: "00000000-0000-4000-8000-000000000002" });
  assert.deepEqual(await h.hold(b, "founder"), { ok: false, status: 409, reason: "payment-order-exists" });
  assert.deepEqual(await h.hold(c, "founder", `token-${c}`), { ok: false, status: 403 });
  assert.equal((await h.approve(c, "founder")).ok, true);
  assert.deepEqual(await h.hold(c, "founder"), { ok: false, status: 409, reason: "not-pending" });
  h.db.docs.delete(MANUAL_CAPACITY_PATH);
  const d = await h.register(4);
  assert.deepEqual(await h.hold(d, "founder"), { ok: false, status: 503 });
});

test("E01 link hold: two operators holding the last founder seat cannot both commit", async () => {
  const h = harness();
  h.db.seed(MANUAL_CAPACITY_PATH, { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
  const a = await h.register(1), b = await h.register(2);
  const results = await Promise.all([h.hold(a, "founder"), h.hold(b, "founder")]);
  assert.deepEqual(results.map((r) => r.ok).sort(), [false, true]);
  assert.deepEqual(h.counter(), { founderHeld: 1, founderSold: 29, normalHeld: 0, normalSold: 0 });
});

test("E01 link hold: no new founder links after the presale closes; paid holds still convert", async () => {
  const h = harness();
  const a = await h.register(1), b = await h.register(2);
  h.setClock("2027-01-19T02:59:59Z"); // 18/1 23:59:59 AR
  assert.equal((await h.hold(a, "founder")).ok, true);
  h.setClock("2027-01-19T03:00:00Z"); // 19/1 00:00 AR
  const commits = h.db.commits;
  assert.deepEqual(await h.hold(b, "founder"), { ok: false, status: 409, reason: "founder-closed" });
  assert.equal(h.db.commits, commits);
  assert.equal((await h.hold(b, "normal")).ok, true);
  // A founder link sent before the close and paid on time is still approved.
  assert.equal((await h.approve(a, "founder")).ok, true);
  assert.deepEqual(h.counter(), { founderHeld: 0, founderSold: 1, normalHeld: 1, normalSold: 0 });
});
