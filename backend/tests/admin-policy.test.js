import test from "node:test";
import assert from "node:assert/strict";
import {
  planEnrollmentApproval, planEnrollmentRejection, planAccountStatusChange,
  isAuthorizedAdministrator, isAllowlistedAdministratorUid, validateAdminGroupId,
} from "../lib/admin-policy.js";
const pending = { uid: "uid-1", editionId: "ELESFIT_90", status: "pending" };
test("approval requires a pending enrollment and a server-allowlisted cohort", () => {
  assert.deepEqual(planEnrollmentApproval(pending, "ene27"), {
    from: "pending", to: "approved", uid: "uid-1", editionId: "ELESFIT_90", groupId: "ene27",
  });
  assert.throws(() => planEnrollmentApproval(pending, "custom"), /cohort/);
  assert.throws(() => planEnrollmentApproval({ ...pending, status: "approved" }, "ene27"), /not pending/);
  assert.throws(() => planEnrollmentApproval({ ...pending, status: "rejected" }, "ene27"), /not pending/);
});
test("only exact configured Firebase UIDs are allowlisted", () => {
  assert.equal(isAllowlistedAdministratorUid("uid-admin", "uid-one, uid-admin"), true);
  assert.equal(isAllowlistedAdministratorUid("uid-admin", "uid-admin2"), false);
  assert.equal(isAllowlistedAdministratorUid("uid-admin", ""), false);
  assert.equal(isAllowlistedAdministratorUid("bad uid", "bad uid"), false);
});
test("cohort list is closed to the two configured editions", () => {
  assert.equal(validateAdminGroupId("ene27"), "ene27");
  assert.equal(validateAdminGroupId("abr27"), "abr27");
  assert.throws(() => validateAdminGroupId(""), /cohort/);
});
test("rejection requires a reason and does not delete the account", () => {
  const plan = planEnrollmentRejection(pending, "Pago no acreditado");
  assert.equal(plan.to, "rejected");
  assert.equal(plan.reason, "Pago no acreditado");
  assert.equal("deleteAccount" in plan, false);
  assert.throws(() => planEnrollmentRejection(pending, " "), /reason/);\n  assert.throws(() => planEnrollmentRejection(pending, "Enviar a atleta@example.com"), /Invalid reason/);
  assert.throws(() => planEnrollmentRejection({ ...pending, status: "approved" }, "Motivo"), /not pending/);
});
test("account status changes require a valid transition and reason", () => {
  assert.deepEqual(planAccountStatusChange({ accountStatus: "active" }, "suspended", "Solicitud de revisión"), { from: "active", to: "suspended", reason: "Solicitud de revisión" });
  assert.throws(() => planAccountStatusChange({ accountStatus: "active" }, "active", "Motivo"), /already/);
  assert.throws(() => planAccountStatusChange({ accountStatus: "active" }, "deleted", "Motivo"), /target/);
  assert.throws(() => planAccountStatusChange({ accountStatus: "suspended" }, "active", ""), /reason/);
});
test("administrator authorization requires claim, allowlist and verified email", () => {
  assert.equal(isAuthorizedAdministrator({ tokenAdminClaim: true, allowlistedUid: true, emailVerified: true }), true);
  assert.equal(isAuthorizedAdministrator({ tokenAdminClaim: true, allowlistedUid: false, emailVerified: true }), false);
  assert.equal(isAuthorizedAdministrator({ tokenAdminClaim: false, allowlistedUid: true, emailVerified: true }), false);
  assert.equal(isAuthorizedAdministrator({ tokenAdminClaim: true, allowlistedUid: true, emailVerified: false }), false);
});
