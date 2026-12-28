import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeUsername, validateRegistrationInput, canAccessEdition, canWriteEdition, CURRENT_LEGAL_VERSION
} from "../lib/account-policy.js";

test("normalizes usernames and rejects unsafe or ambiguous forms", () => {
  assert.equal(normalizeUsername("  ELeS.Fit_90 "), "eles.fit_90");
  for (const value of ["ab", "contains space", "ñandú", "../admin", "-starts-wrong", "a".repeat(25), null]) {
    assert.throws(() => normalizeUsername(value), /Invalid username/);
  }
});

test("registration accepts only required identity fields and legal proof, ignoring privilege fields", () => {
  const result = validateRegistrationInput({
    username: "NuevoAlumno", email: " PERSONA@example.com ", password: "12345678",
    legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION,
    uid: "attacker", role: "admin", status: "active", approved: true, editionId: "fake"
  });
  assert.deepEqual(result, {
    username: "nuevoalumno", email: "persona@example.com", password: "12345678",
    legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION,
  });
  assert.throws(() => validateRegistrationInput({ username: "valid", email: "no-email", password: "12345678", legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION }));
  assert.throws(() => validateRegistrationInput({ username: "valid", email: "a@b.com", password: "short", legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION }));
  for (const badLegal of [
    {},
    { legalAccepted: false, legalVersion: CURRENT_LEGAL_VERSION },
    { legalAccepted: "true", legalVersion: CURRENT_LEGAL_VERSION },
    { legalAccepted: true },
    { legalAccepted: true, legalVersion: "old-version" },
  ]) {
    assert.throws(() => validateRegistrationInput({ username: "valid", email: "a@b.com", password: "12345678", ...badLegal }), /Legal acceptance is required/);
  }
});

const account = { accountStatus: "active" };
const approved = { status: "approved" };
const activeEdition = {
  status: "active",
  startAt: "2027-01-04T03:00:00.000Z",
  endAt: "2027-04-04T03:00:00.000Z"
};

test("edition access requires active account, approved enrollment and active date window", () => {
  const now = Date.parse("2027-02-01T12:00:00.000Z");
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: activeEdition, now }), true);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: activeEdition, now }), true);
  assert.equal(canAccessEdition({ account: { accountStatus: "suspended" }, enrollment: approved, edition: activeEdition, now }), false);
  assert.equal(canAccessEdition({ account, enrollment: { status: "pending" }, edition: activeEdition, now }), false);
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: { ...activeEdition, status: "upcoming" }, now }), false);
});

test("finished editions remain readable but never writable", () => {
  const finished = { ...activeEdition, status: "finished" };
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: finished, now: Date.now() }), true);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: finished, now: Date.now() }), false);
});

test("malformed edition windows fail closed", () => {
  const broken = { status: "active", startAt: "invalid", endAt: "also-invalid" };
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: broken }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: broken }), false);
});


test("edition access enforces inclusive start and exclusive end instants", () => {
  const start = Date.parse(activeEdition.startAt);
  const end = Date.parse(activeEdition.endAt);
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: activeEdition, now: start - 1 }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: activeEdition, now: start - 1 }), false);
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: activeEdition, now: start }), true);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: activeEdition, now: start }), true);
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: activeEdition, now: end - 1 }), true);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: activeEdition, now: end - 1 }), true);
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: activeEdition, now: end }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: activeEdition, now: end }), false);
});

test("finished edition history still requires an active account and approved enrollment", () => {
  const finished = { ...activeEdition, status: "finished" };
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: finished }), true);
  assert.equal(canAccessEdition({ account: { accountStatus: "suspended" }, enrollment: approved, edition: finished }), false);
  assert.equal(canAccessEdition({ account, enrollment: { status: "pending" }, edition: finished }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: finished }), false);
});

test("unknown edition states and reversed date windows fail closed", () => {
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: { ...activeEdition, status: "paused" } }), false);
  const reversed = { ...activeEdition, startAt: activeEdition.endAt, endAt: activeEdition.startAt };
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: reversed }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: reversed }), false);
});
