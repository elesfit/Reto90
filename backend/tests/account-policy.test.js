import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeUsername, validateRegistrationInput, canAccessEdition, canWriteEdition
} from "../lib/account-policy.js";

test("normalizes usernames and rejects unsafe or ambiguous forms", () => {
  assert.equal(normalizeUsername("  ELeS.Fit_90 "), "eles.fit_90");
  for (const value of ["ab", "contains space", "ñandú", "../admin", "-starts-wrong", "a".repeat(25), null]) {
    assert.throws(() => normalizeUsername(value), /Invalid username/);
  }
});

test("registration accepts only required identity fields and ignores privilege fields", () => {
  const result = validateRegistrationInput({
    username: "NuevoAlumno", email: " PERSONA@example.com ", password: "12345678",
    uid: "attacker", role: "admin", status: "active", approved: true, editionId: "fake"
  });
  assert.deepEqual(result, {
    username: "nuevoalumno", email: "persona@example.com", password: "12345678"
  });
  assert.throws(() => validateRegistrationInput({ username: "valid", email: "no-email", password: "12345678" }));
  assert.throws(() => validateRegistrationInput({ username: "valid", email: "a@b.com", password: "short" }));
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
  const broken = { status: "active", startsAt: "invalid", endsAt: "also-invalid" };
  assert.equal(canAccessEdition({ account, enrollment: approved, edition: broken }), false);
  assert.equal(canWriteEdition({ account, enrollment: approved, edition: broken }), false);
});
