/**
 * Pure administrative state-transition policy.
 * No authentication, I/O, or Firestore mutation occurs here.
 * Callers must enforce both a verified admin claim and server-side allowlist.
 */
const ENROLLMENT_STATES = new Set(["pending", "approved", "rejected"]);
const ACCOUNT_STATES = new Set(["active", "suspended"]);
function requireCurrent(value, allowed, label) {
  if (!allowed.has(value)) throw new Error(`Invalid current ${label} state`);
}
function requireReason(value) {
  if (typeof value !== "string") throw new Error("A reason is required");
  const reason = value.trim();
  if (reason.length < 3 || reason.length > 500) throw new Error("Invalid reason");
  return reason;
}
export function planEnrollmentApproval(enrollment) {
  requireCurrent(enrollment?.status, ENROLLMENT_STATES, "enrollment");
  if (enrollment.status !== "pending") throw new Error("Enrollment is not pending");
  return Object.freeze({ from: "pending", to: "approved", uid: enrollment.uid, editionId: enrollment.editionId });
}
export function planEnrollmentRejection(enrollment, reason) {
  requireCurrent(enrollment?.status, ENROLLMENT_STATES, "enrollment");
  if (enrollment.status !== "pending") throw new Error("Enrollment is not pending");
  return Object.freeze({ from: "pending", to: "rejected", uid: enrollment.uid, editionId: enrollment.editionId, reason: requireReason(reason) });
}
export function planAccountStatusChange(account, nextStatus, reason) {
  requireCurrent(account?.accountStatus, ACCOUNT_STATES, "account");
  if (!ACCOUNT_STATES.has(nextStatus)) throw new Error("Invalid target account state");
  if (account.accountStatus === nextStatus) throw new Error("Account already has requested state");
  return Object.freeze({ from: account.accountStatus, to: nextStatus, reason: requireReason(reason) });
}
export function isAuthorizedAdministrator({ tokenAdminClaim, allowlistedUid, emailVerified }) {
  return tokenAdminClaim === true && allowlistedUid === true && emailVerified === true;
}
