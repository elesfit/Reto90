/**
 * Allowlisted, append-only audit event shape for future admin services.
 * This module only validates/normalizes an in-memory event; it performs no I/O.
 * Never pass free-form notes, email addresses, tokens, photo data, or request bodies.
 */
const ACTIONS = new Set([
  "enrollment.approve",
  "enrollment.reject",
  "account.suspend",
  "account.activate"
]);
const OUTCOMES = new Set(["success", "denied", "conflict", "error"]);
const REASON_CODES = new Set([
  "payment_verified",
  "payment_not_verified",
  "identity_review",
  "user_request",
  "policy_review",
  "other"
]);
const ID = /^[A-Za-z0-9_-]{1,128}$/;
function requiredId(value, label) {
  if (typeof value !== "string" || !ID.test(value)) throw new Error(`Invalid ${label}`);
  return value;
}
export function buildAdminAuditEvent(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid audit event");
  const allowedKeys = new Set([
    "action", "outcome", "actorUid", "targetUid", "editionId",
    "from", "to", "reasonCode", "requestId", "occurredAt"
  ]);
  for (const key of Object.keys(input)) {
    if (!allowedKeys.has(key)) throw new Error("Unexpected audit field");
  }
  if (!ACTIONS.has(input.action)) throw new Error("Invalid audit action");
  if (!OUTCOMES.has(input.outcome)) throw new Error("Invalid audit outcome");
  const actorUid = requiredId(input.actorUid, "actor UID");
  const targetUid = requiredId(input.targetUid, "target UID");
  const requestId = requiredId(input.requestId, "request ID");
  const editionId = input.editionId == null ? null : requiredId(input.editionId, "edition ID");
  if (typeof input.from !== "string" || input.from.length > 32) throw new Error("Invalid prior state");
  if (typeof input.to !== "string" || input.to.length > 32) throw new Error("Invalid target state");
  if (!REASON_CODES.has(input.reasonCode)) throw new Error("Invalid reason code");
  if (typeof input.occurredAt !== "string" || !Number.isFinite(Date.parse(input.occurredAt))) {
    throw new Error("Invalid event timestamp");
  }
  return Object.freeze({
    schemaVersion: 1,
    action: input.action,
    outcome: input.outcome,
    actorUid,
    targetUid,
    editionId,
    transition: Object.freeze({ from: input.from, to: input.to }),
    reasonCode: input.reasonCode,
    requestId,
    occurredAt: new Date(input.occurredAt).toISOString()
  });
}
