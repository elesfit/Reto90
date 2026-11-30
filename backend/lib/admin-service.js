import { verifyFirebaseIdToken, getFirebaseAdminClaim } from "./firebase-auth-rest.js";
import { getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import {
  isAllowlistedAdministratorUid, isAuthorizedAdministrator,
  planEnrollmentApproval, planEnrollmentRejection,
} from "./admin-policy.js";

const EDITION_ID = "ELESFIT_90";
const defaults = { verifyFirebaseIdToken, getFirebaseAdminClaim, getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields };
function fieldsOf(document) {
  const out = {};
  for (const [key, value] of Object.entries(document?.fields || {})) {
    if (Object.hasOwn(value, "stringValue")) out[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) out[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) out[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "timestampValue")) out[key] = value.timestampValue;
  }
  return out;
}
function safeEnrollmentId(value) {
  if (typeof value !== "string" || value.length > 180 || !value.startsWith(EDITION_ID + "_")) throw new Error("Invalid enrollment");
  const uid = value.slice(EDITION_ID.length + 1);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error("Invalid enrollment");
  return { id: value, uid, path: "enrollments/" + value };
}
async function requireAdmin(env, idToken, deps) {
  if (typeof env.ADMIN_UID_ALLOWLIST !== "string" || !env.ADMIN_UID_ALLOWLIST) return null;
  const identity = await deps.verifyFirebaseIdToken(env.FIREBASE_WEB_API_KEY, idToken);
  if (!identity.ok) return null;
  const allowed = isAllowlistedAdministratorUid(identity.uid, env.ADMIN_UID_ALLOWLIST);
  if (!allowed || identity.emailVerified !== true) return null;
  const adminClaim = await deps.getFirebaseAdminClaim(env, identity.uid);
  if (!isAuthorizedAdministrator({ tokenAdminClaim: adminClaim, allowlistedUid: allowed, emailVerified: identity.emailVerified })) return null;
  return identity.uid;
}
export async function listAdminEnrollments(env, idToken, { pageSize = 50, pageToken = "", dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const page = await deps.listPrivateDocuments(env, "enrollments", pageSize, pageToken);
  const items = [];
  for (const document of page.documents || []) {
    const fields = fieldsOf(document);
    if (fields.editionId !== EDITION_ID || fields.status !== "pending" ||
        typeof fields.uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(fields.uid)) continue;
    const profile = fieldsOf(await deps.getPrivateDocument(env, "participants/" + fields.uid));
    items.push({
      enrollmentId: document.name?.split("/").pop() || `${EDITION_ID}_${fields.uid}`,
      username: typeof profile.usernameLower === "string" ? profile.usernameLower : "Participante",
      status: "pending", createdAt: fields.createdAt || null,
    });
  }
  return { ok: true, items, nextPageToken: page.nextPageToken || null };
}
async function decideEnrollment(env, idToken, enrollmentId, decision, value, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const target = safeEnrollmentId(enrollmentId);
  const document = await deps.getPrivateDocument(env, target.path);
  if (!document || typeof document.updateTime !== "string") return { ok: false, status: 404 };
  const enrollment = fieldsOf(document);
  if (enrollment.uid !== target.uid || enrollment.editionId !== EDITION_ID) return { ok: false, status: 404 };
  const participant = fieldsOf(await deps.getPrivateDocument(env, "participants/" + target.uid));
  if (participant.accountStatus !== "active") return { ok: false, status: 403 };
  const plan = decision === "approve"
    ? planEnrollmentApproval(enrollment, value)
    : planEnrollmentRejection(enrollment, value);
  const now = new Date();
  const nextFields = decision === "approve"
    ? deps.firestoreFields({ status: "approved", groupId: plan.groupId, reviewedAt: now, reviewedBy: actorUid })
    : deps.firestoreFields({ status: "rejected", rejectionReason: plan.reason, reviewedAt: now, reviewedBy: actorUid });
  const auditId = crypto.randomUUID();
  const auditFields = deps.firestoreFields({
    actorUid, action: decision === "approve" ? "enrollment.approved" : "enrollment.rejected",
    targetUid: target.uid, editionId: EDITION_ID, fromStatus: plan.from, toStatus: plan.to,
    ...(decision === "approve" ? { groupId: plan.groupId } : { reason: plan.reason }),
    createdAt: now,
  });
  const result = await deps.commitPrivateWrites(env, [
    { mode: "update", path: target.path, updateTime: document.updateTime, fields: nextFields },
    { mode: "create", path: "adminAudit/" + auditId, fields: auditFields },
  ]);
  return result.committed ? { ok: true, status: plan.to, ...(plan.groupId ? { groupId: plan.groupId } : {}) } : { ok: false, status: 409 };
}
export function approveAdminEnrollment(env, idToken, enrollmentId, groupId, options) {
  return decideEnrollment(env, idToken, enrollmentId, "approve", groupId, options);
}
export function rejectAdminEnrollment(env, idToken, enrollmentId, reason, options) {
  return decideEnrollment(env, idToken, enrollmentId, "reject", reason, options);
}
