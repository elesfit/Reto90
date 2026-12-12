import test from "node:test";
import assert from "node:assert/strict";
import { buildAdminAuditEvent } from "../lib/admin-audit.js";
const valid = {
  action: "enrollment.approve",
  outcome: "success",
  actorUid: "admin-uid",
  targetUid: "participant-uid",
  editionId: "ELESFIT_90",
  from: "pending",
  to: "approved",
  reasonCode: "payment_verified",
  requestId: "req_123",
  occurredAt: "2026-11-29T12:00:00-03:00"
};
test("builds a normalized immutable audit event with an allowlisted schema", () => {
  const event = buildAdminAuditEvent(valid);
  assert.equal(event.schemaVersion, 1);
  assert.equal(event.occurredAt, "2026-11-29T15:00:00.000Z");
  assert.deepEqual(event.transition, { from: "pending", to: "approved" });
  assert.equal(Object.isFrozen(event), true);
  assert.equal(Object.isFrozen(event.transition), true);
});
test("rejects free-form and unexpected fields to prevent accidental PII/secrets", () => {
  assert.throws(() => buildAdminAuditEvent({ ...valid, email: "private@example.com" }), /Unexpected/);
  assert.throws(() => buildAdminAuditEvent({ ...valid, note: "token=secret" }), /Unexpected/);
});
test("rejects invalid actions, outcomes, IDs, reason codes and timestamps", () => {
  assert.throws(() => buildAdminAuditEvent({ ...valid, action: "firestore.delete" }), /action/);
  assert.throws(() => buildAdminAuditEvent({ ...valid, outcome: "maybe" }), /outcome/);
  assert.throws(() => buildAdminAuditEvent({ ...valid, actorUid: "bad uid" }), /UID/);
  assert.throws(() => buildAdminAuditEvent({ ...valid, reasonCode: "free form reason" }), /reason/);
  assert.throws(() => buildAdminAuditEvent({ ...valid, occurredAt: "not-a-date" }), /timestamp/);
});
test("does not accept a caller-supplied schema version or arbitrary metadata", () => {
  assert.throws(() => buildAdminAuditEvent({ ...valid, schemaVersion: 9 }), /Unexpected/);
});
