/**
 * Pure administrative state-transition policy.
 * No authentication, I/O, or Firestore mutation occurs here.
 * Callers must enforce a verified Auth custom claim and server-side UID allowlist.
 */
const ENROLLMENT_STATES = new Set(["pending", "approved", "rejected", "withdrawn"]);
const ACCOUNT_STATES = new Set(["active", "suspended"]);
export const ALLOWED_GROUP_IDS = Object.freeze(["ene27", "abr27"]);
export function validateAdminGroupId(value) {
  if (!ALLOWED_GROUP_IDS.includes(value)) throw new Error("Invalid cohort");
  return value;
}
export function isAllowlistedAdministratorUid(uid, configuredAllowlist) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid) ||
      typeof configuredAllowlist !== "string" || configuredAllowlist.length > 4096) return false;
  const allowed = configuredAllowlist.split(",").map((item) => item.trim()).filter(Boolean);
  return allowed.includes(uid);
}
function requireCurrent(value, allowed, label) {
  if (!allowed.has(value)) throw new Error(`Invalid current ${label} state`);
}
function requireReason(value) {
  if (typeof value !== "string") throw new Error("A reason is required");
  const reason = value.trim();
  if (reason.length < 3 || reason.length > 120 || /[\u0000-\u001f]/.test(reason) || /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(reason) || /\+?\d[\d\s().-]{7,}\d/.test(reason)) throw new Error("Invalid reason");
  return reason;
}
export function planEnrollmentApproval(enrollment, groupId) {
  requireCurrent(enrollment?.status, ENROLLMENT_STATES, "enrollment");
  if (enrollment.status !== "pending") throw new Error("Enrollment is not pending");
  return Object.freeze({
    from: "pending", to: "approved", uid: enrollment.uid,
    editionId: enrollment.editionId, groupId: validateAdminGroupId(groupId),
  });
}
export function planEnrollmentRejection(enrollment, reason) {
  requireCurrent(enrollment?.status, ENROLLMENT_STATES, "enrollment");
  if (enrollment.status !== "pending") throw new Error("Enrollment is not pending");
  return Object.freeze({ from: "pending", to: "rejected", uid: enrollment.uid, editionId: enrollment.editionId, reason: requireReason(reason) });
}
/**
 * E01 refund decision (Leandro, 5/12/2026): an approved person loses access to
 * this edition only. The account stays active, history is kept and the seat is
 * not returned to sale. Only staging allows a separate return to pending.
 */
export function planEnrollmentWithdrawal(enrollment, reason) {
  requireCurrent(enrollment?.status, ENROLLMENT_STATES, "enrollment");
  if (enrollment.status !== "approved") throw new Error("Enrollment is not approved");
  return Object.freeze({ from: "approved", to: "withdrawn", uid: enrollment.uid, editionId: enrollment.editionId, reason: requireReason(reason) });
}
export function planEnrollmentReinstatement(enrollment, reason) {
  if (enrollment?.editionId !== "ELESFIT_90") throw new Error("Invalid edition");
  if (enrollment.status !== "withdrawn") throw new Error("La inscripción no está retirada");
  if (typeof reason !== "string" || !reason.trim()) throw new Error("Falta el motivo");
  return Object.freeze({ from: "withdrawn", to: "pending", uid: enrollment.uid, editionId: enrollment.editionId, reason: requireReason(reason) });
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
