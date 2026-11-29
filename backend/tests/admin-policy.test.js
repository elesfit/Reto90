import test from "node:test";
import assert from "node:assert/strict";
import { planEnrollmentApproval, planEnrollmentRejection, planAccountStatusChange, isAuthorizedAdministrator } from "../lib/admin-policy.js";
const pending = { uid: "uid-1", editionId: "ELESFIT_90", status: "pending" };
test("approval plans only a pending enrollment and preserves identity", () => {
  assert.deepEqual(planEnrollmentApproval(pending), { from: "pending", to: "approved", uid: "uid-1", editionId: "ELESFIT_90" });
  assert.throws(() => planEnrollmentApproval({ ...pending, status: "approved" }), /not pending/);
  assert.throws(() => planEnrollmentApproval({ ...pending, status: "rejected" }), /not pending/);
});
test("rejection requires a reason and does not delete the account", () => {
  const plan = planEnrollmentRejection(pending, "Pago no acreditado");
  assert.equal(plan.to, "rejected");
  assert.equal(plan.reason, "Pago no acreditado");
  assert.equal("deleteAccount" in plan, false);
  assert.throws(() => planEnrollmentRejection(pending, " "), /reason/);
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
