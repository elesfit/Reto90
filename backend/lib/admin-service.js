import { verifyFirebaseIdToken, getFirebaseAdminClaim } from "./firebase-auth-rest.js";
import { deploymentOf } from "./deployment.js";
import { normalizeUsername } from "./account-policy.js";
import { calculateRankingScore, validateProgressInput, calculateProgressWindow, validateReviewedAdherence, calculateReviewedCandidate } from "./ranking-policy.js";
import { getPrivateDocument, batchGetPrivateDocuments, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import { initialControlPath, publicBaseline, initialControlEnabled } from "./initial-control-service.js";
import { initialPhotosEnabled, photoKeyFor, POSES } from "./initial-photo-service.js";
import { validateSandboxSeller } from "./mercadopago-orders.js";
import {challengeAccess} from "./platform-policy.js";
import { planCapacity, capacitySummary, COMMERCIAL_TERMS } from "./commercial-capacity.js";
import { withdrawalEnabled, WITHDRAWAL_COLLECTION } from "./withdrawal-service.js";
import {
  ALLOWED_GROUP_IDS, isAllowlistedAdministratorUid, isAuthorizedAdministrator,
  planEnrollmentApproval, planEnrollmentRejection, planEnrollmentWithdrawal, planEnrollmentReinstatement, planAccountStatusChange,
} from "./admin-policy.js";

const EDITION_ID = "ELESFIT_90";
const REVIEW_PATH = `editions/${EDITION_ID}/rankingReviews`;
// Server-only counter for manual (plan B) approvals; Firestore Rules' catch-all
// keeps it closed to clients. It must be seeded with zeros before use.
export const MANUAL_CAPACITY_PATH = `commercialCapacity/${EDITION_ID}`;
const CAPACITY_TIERS = Object.freeze(["founder", "normal"]);
const defaults = { verifyFirebaseIdToken, getFirebaseAdminClaim, getPrivateDocument, batchGetPrivateDocuments, listPrivateDocuments, commitPrivateWrites, firestoreFields, now: () => new Date() };
function fieldsOf(document) {
  const out = {};
  for (const [key, value] of Object.entries(document?.fields || {})) {
    if (Object.hasOwn(value, "stringValue")) out[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) out[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) out[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "doubleValue")) out[key] = value.doubleValue;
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
  const adminProfile = fieldsOf(await deps.getPrivateDocument(env, "participants/" + identity.uid));
  if (adminProfile.accountStatus !== "active") return null;
  // Match Firestore Rules: the server-managed registry is an independently
  // revocable authorization gate, not a client-controlled profile field.
  const adminAccess = fieldsOf(await deps.getPrivateDocument(env, "adminAccess/" + identity.uid));
  if (adminAccess.enabled !== true) return null;
  return identity.uid;
}
/** Para servicios que reutilizan la misma verificación de administrador (comunidad). */
export async function authorizeAdministrator(env, idToken, { dependencies = defaults } = {}) {
  return requireAdmin(env, idToken, dependencies);
}
// Internal scoped authorization for EPS review. The public endpoint must
// never return this context or accept its fields from the requesting client.
export async function authorizeEpsAdminTarget(env,idToken,usernameInput,{dependencies=defaults}={}){
  const actorUid=await requireAdmin(env,idToken,dependencies);if(!actorUid)return {ok:false,status:403};
  const username=normalizeUsername(usernameInput),index=fieldsOf(await dependencies.getPrivateDocument(env,`usernames/${username}`));
  if(typeof index.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(index.uid)||index.uid===actorUid)return {ok:false,status:404};
  const [p,e,d]=await Promise.all([dependencies.getPrivateDocument(env,`participants/${index.uid}`),dependencies.getPrivateDocument(env,`enrollments/${EDITION_ID}_${index.uid}`),dependencies.getPrivateDocument(env,`editions/${EDITION_ID}`)]);
  const account=fieldsOf(p),enrollment=fieldsOf(e),edition=fieldsOf(d),now=+dependencies.now();
  if(enrollment.uid!==index.uid||enrollment.editionId!==EDITION_ID)return {ok:false,status:404};
  const challenge=challengeAccess({account,enrollment,edition,now});
  if(!["read-write","read-only"].includes(challenge.state))return {ok:false,status:404};
  return {ok:true,actorUid,uid:index.uid,username,groupId:challenge.groupId,now,startAt:challenge.startAt,endAt:challenge.endAt};
}
export async function listAdminWithdrawals(env, idToken, {pageToken="", dependencies=defaults}={}) {
  if (!withdrawalEnabled(env)) return {ok:false,status:503};
  if (!await requireAdmin(env,idToken,dependencies)) return {ok:false,status:403};
  const page = await dependencies.listPrivateDocuments(env,WITHDRAWAL_COLLECTION,50,pageToken);
  return {ok:true, items:(page.documents||[]).map(fieldsOf).filter(f=>f.editionId==="ELESFIT_90").map(({number,name,contact,paymentDate,reason,status,receivedAt})=>({number,name,contact,paymentDate,reason,status,receivedAt})), nextPageToken:page.nextPageToken||null};
}
// Read-only provider readiness check; no order, credential or profile returned.
export async function getAdminSandboxPaymentReadiness(env, idToken, { dependencies = defaults, validateSeller = validateSandboxSeller } = {}) {
  if (env.ELESFIT_ENVIRONMENT !== "staging" || env.FIREBASE_PROJECT_ID !== "elesfit-90-staging" || env.MP_SANDBOX_ENABLED !== "false") return { ok: false, status: 503 };
  if (!await requireAdmin(env, idToken, dependencies)) return { ok: false, status: 403 };
  const result = await validateSeller(env);
  const allowedReasons=["configuration","credential-rejected","provider-forbidden","provider-rate-limit","provider-unavailable","unexpected-response","seller-mismatch","test-account-unconfirmed"];
  return { ok: true, sellerVerified: result.ok === true, sellerMatches: result.sellerMatches === true, testAccount: result.testAccount === true, applicationVerified: false, webhookConfigured: typeof env.MP_SANDBOX_WEBHOOK_SECRET === "string" && env.MP_SANDBOX_WEBHOOK_SECRET.length >= 20, diagnostic:result.ok===true?"seller-confirmed":allowedReasons.includes(result.reason)?result.reason:"provider-unavailable" };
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
      ...(fields.linkHoldStatus === "active" && CAPACITY_TIERS.includes(fields.linkHoldTier)
        ? { linkHold: { tier: fields.linkHoldTier, heldAt: fields.linkHoldAt || null, expiresAt: fields.linkHoldExpiresAt || null } }
        : {}),
    });
  }
  return { ok: true, items, nextPageToken: page.nextPageToken || null };
}
const LIST_STATUS_MAP = Object.freeze({
  "": "all", all: "all", todos: "all",
  active: "active", activos: "active", approved: "active",
  pending: "pending", pendientes: "pending",
  withdrawn: "withdrawn", retirados: "withdrawn",
  suspended: "suspended", suspendidos: "suspended",
});
const LIST_SCAN_LIMIT = 5;
const LIST_FS_PAGE_SIZE = 100;
const UID_RE = /^[A-Za-z0-9_-]{1,128}$/;

export function normalizeEnrollmentListStatus(value = "") {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  return Object.hasOwn(LIST_STATUS_MAP, key) ? LIST_STATUS_MAP[key] : null;
}

function encodeEnrollmentCursor(fsToken, offset) {
  const bytes = new TextEncoder().encode(JSON.stringify({ t: fsToken, o: offset }));
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return "v1." + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeEnrollmentListCursor(pageToken = "") {
  if (pageToken === "") return { fsToken: "", offset: 0 };
  if (typeof pageToken !== "string" || pageToken.length > 2048 || !pageToken.startsWith("v1.")) return null;
  try {
    const raw = pageToken.slice(3).replace(/-/g, "+").replace(/_/g, "/");
    const padded = raw + "=".repeat((4 - (raw.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    if (typeof parsed.t !== "string" || parsed.t.length > 1500) return null;
    if (!Number.isInteger(parsed.o) || parsed.o < 0 || parsed.o > LIST_FS_PAGE_SIZE) return null;
    return { fsToken: parsed.t, offset: parsed.o };
  } catch {
    return null;
  }
}

const foldSearch = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const cleanVisibleName = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

function deriveListState(enrollmentStatus, accountStatus) {
  if (accountStatus === "suspended") return "suspended";
  if (enrollmentStatus === "approved") return "active";
  if (enrollmentStatus === "pending") return "pending";
  if (enrollmentStatus === "withdrawn") return "withdrawn";
  if (enrollmentStatus === "rejected") return "rejected";
  return null;
}

async function readDirectoryProfiles(env, deps, uids) {
  if (!uids.length) return new Map();
  const uniqueUids = [...new Set(uids)];
  const paths = [
    ...uniqueUids.map((uid) => "participants/" + uid),
    ...uniqueUids.map((uid) => `editions/${EDITION_ID}/communityMembers/${uid}`),
  ];
  if (typeof deps.batchGetPrivateDocuments === "function") {
    return deps.batchGetPrivateDocuments(env, paths);
  }
  const entries = await Promise.all(paths.map(async (path) => [path, await deps.getPrivateDocument(env, path)]));
  return new Map(entries);
}

/**
 * Read-only directory of current-edition enrollments for admins.
 * Filters by derived status and username/visible name; never reads or exposes email.
 */
export async function listAdminEnrollmentsDirectory(
  env,
  idToken,
  { status = "all", q = "", pageSize = 25, pageToken = "", dependencies = defaults } = {},
) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };

  const statusFilter = normalizeEnrollmentListStatus(status);
  if (!statusFilter) return { ok: false, status: 400 };
  if (typeof q !== "string" || q.length > 60 || /[\u0000-\u001f]/.test(q)) return { ok: false, status: 400 };
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50) return { ok: false, status: 400 };
  const cursor = decodeEnrollmentListCursor(pageToken);
  if (!cursor) return { ok: false, status: 400 };

  const needle = foldSearch(q.trim().replace(/^@+/, ""));
  const items = [];
  let fsToken = cursor.fsToken;
  let offset = cursor.offset;
  let nextPageToken = null;

  for (let scan = 0; scan < LIST_SCAN_LIMIT; scan++) {
    const page = await deps.listPrivateDocuments(env, "enrollments", LIST_FS_PAGE_SIZE, fsToken);
    const docs = Array.isArray(page?.documents) ? page.documents : [];
    const pageNext = typeof page?.nextPageToken === "string" && page.nextPageToken ? page.nextPageToken : "";

    const candidates = [];
    for (let rawIndex = offset; rawIndex < docs.length; rawIndex++) {
      const document = docs[rawIndex];
      const fields = fieldsOf(document);
      if (fields.editionId !== EDITION_ID || typeof fields.uid !== "string" || !UID_RE.test(fields.uid)) continue;
      candidates.push({ rawIndex, document, fields });
    }

    const profiles = await readDirectoryProfiles(env, deps, candidates.map((c) => c.fields.uid));
    const matched = [];
    for (const { rawIndex, document, fields } of candidates) {
      const profile = fieldsOf(profiles.get("participants/" + fields.uid));
      const member = fieldsOf(profiles.get(`editions/${EDITION_ID}/communityMembers/${fields.uid}`));
      const accountStatus = profile.accountStatus === "suspended" ? "suspended" : "active";
      const listState = deriveListState(fields.status, accountStatus);
      if (!listState) continue;
      if (statusFilter !== "all" && listState !== statusFilter) continue;

      const username = typeof profile.usernameLower === "string" && profile.usernameLower ? profile.usernameLower : "Participante";
      const displayName = cleanVisibleName(member.communityDisplayName)
        || cleanVisibleName(profile.rankingDisplayName)
        || cleanVisibleName(profile.displayName)
        || null;
      if (needle) {
        const hitUser = foldSearch(username).includes(needle);
        const hitName = displayName !== null && foldSearch(displayName).includes(needle);
        if (!hitUser && !hitName) continue;
      }

      matched.push({
        rawIndex,
        item: {
          enrollmentId: document.name?.split("/").pop() || `${EDITION_ID}_${fields.uid}`,
          username,
          displayName,
          groupId: ALLOWED_GROUP_IDS.includes(fields.groupId) ? fields.groupId : null,
          status: fields.status,
          accountStatus,
          listState,
          createdAt: typeof fields.createdAt === "string"
            ? fields.createdAt
            : (typeof profile.createdAt === "string" ? profile.createdAt : null),
          ...(listState === "pending" && fields.linkHoldStatus === "active" && CAPACITY_TIERS.includes(fields.linkHoldTier)
            ? { linkHold: { tier: fields.linkHoldTier, heldAt: fields.linkHoldAt || null, expiresAt: fields.linkHoldExpiresAt || null } }
            : {}),
        },
      });
    }

    const need = pageSize - items.length;
    if (matched.length > need) {
      for (let i = 0; i < need; i++) items.push(matched[i].item);
      nextPageToken = encodeEnrollmentCursor(fsToken, matched[need].rawIndex);
      break;
    }
    for (const entry of matched) items.push(entry.item);

    if (items.length >= pageSize) {
      nextPageToken = pageNext ? encodeEnrollmentCursor(pageNext, 0) : null;
      break;
    }
    if (!pageNext) {
      nextPageToken = null;
      break;
    }
    fsToken = pageNext;
    offset = 0;
    if (scan === LIST_SCAN_LIMIT - 1) {
      nextPageToken = encodeEnrollmentCursor(fsToken, 0);
    }
  }

  return { ok: true, items, nextPageToken };
}
async function decideEnrollment(env, idToken, enrollmentId, decision, value, { dependencies = defaults, capacityTier } = {}) {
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
  // Manual approval after a verified payment sells one seat directly: the same
  // pure reserve+confirm plan used by checkout, committed with the decision.
  let capacityWrite = null;
  const activeHold = enrollment.linkHoldStatus === "active" && CAPACITY_TIERS.includes(enrollment.linkHoldTier);
  let holdFields = {};
  if (capacityTier !== undefined) {
    if (decision !== "approve" || !CAPACITY_TIERS.includes(capacityTier)) throw new Error("Invalid capacity tier");
    if (enrollment.capacityTier !== undefined) return { ok: false, status: 409 };
    // A sandbox checkout attempt already holds (or sold) a seat in its own
    // counter; approving manually too would count the same person twice.
    const attempt = await deps.getPrivateDocument(env, `sandboxPaymentAttempts/${target.uid}`);
    if (attempt) return { ok: false, status: 409, reason: "payment-order-exists" };
    // A link hold already reserved this person's seat at one price: approving
    // at another price would leave that hold orphaned in the counter.
    if (activeHold && enrollment.linkHoldTier !== capacityTier) return { ok: false, status: 409, reason: "link-hold-tier-mismatch" };
    const counter = await deps.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
    if (!counter || typeof counter.updateTime !== "string") return { ok: false, status: 503 };
    // With an active hold the seat is converted (held -> sold) and never
    // counted twice; without one it is reserved and sold in the same commit.
    const reserved = activeHold ? fieldsOf(counter) : planCapacity(fieldsOf(counter), capacityTier, "reserve");
    if (!reserved) return { ok: false, status: 409, reason: "capacity-full" };
    const sold = planCapacity(reserved, capacityTier, "confirm");
    capacityWrite = { mode: "update", path: MANUAL_CAPACITY_PATH, updateTime: counter.updateTime, fields: deps.firestoreFields(sold) };
    if (activeHold) holdFields = { linkHoldStatus: "converted" };
  } else if (decision === "reject" && activeHold) {
    // Rejecting someone who still holds a link seat gives that seat back.
    const counter = await deps.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
    if (!counter || typeof counter.updateTime !== "string") return { ok: false, status: 503 };
    const released = planCapacity(fieldsOf(counter), enrollment.linkHoldTier, "release-confirmed-unpaid");
    capacityWrite = { mode: "update", path: MANUAL_CAPACITY_PATH, updateTime: counter.updateTime, fields: deps.firestoreFields(released) };
    holdFields = { linkHoldStatus: "released" };
  }
  const now = new Date();
  const nextFields = decision === "approve"
    ? deps.firestoreFields({ status: "approved", groupId: plan.groupId, reviewedAt: now, reviewedBy: actorUid, ...(capacityTier !== undefined ? { capacityTier } : {}), ...holdFields })
    : deps.firestoreFields({ status: "rejected", rejectionReason: plan.reason, reviewedAt: now, reviewedBy: actorUid, ...holdFields });
  const auditId = crypto.randomUUID();
  const auditFields = deps.firestoreFields({
    actorUid, action: decision === "approve" ? "enrollment.approved" : "enrollment.rejected",
    targetUid: target.uid, editionId: EDITION_ID, fromStatus: plan.from, toStatus: plan.to,
    ...(typeof participant.usernameLower === "string" ? { targetUsername: participant.usernameLower } : {}),
    ...(decision === "approve" ? { groupId: plan.groupId } : { reason: plan.reason }),
    ...(capacityTier !== undefined ? { capacityTier } : {}),
    ...(holdFields.linkHoldStatus ? { linkHoldStatus: holdFields.linkHoldStatus, linkHoldTier: enrollment.linkHoldTier } : {}),
    createdAt: now,
  });
  const result = await deps.commitPrivateWrites(env, [
    { mode: "update", path: target.path, updateTime: document.updateTime, fields: nextFields },
    { mode: "create", path: "adminAudit/" + auditId, fields: auditFields },
    ...(capacityWrite ? [capacityWrite] : []),
  ]);
  return result.committed ? { ok: true, status: plan.to, ...(plan.groupId ? { groupId: plan.groupId } : {}), ...(capacityTier !== undefined ? { capacityTier } : {}) } : { ok: false, status: 409 };
}
// Internal policy primitive without capacity accounting. Not routed: the admin
// API only exposes approveAdminEnrollmentWithCapacity (see routes.js).
export function approveAdminEnrollment(env, idToken, enrollmentId, groupId, options) {
  return decideEnrollment(env, idToken, enrollmentId, "approve", groupId, options);
}
/** Read-only seat counts for the operator before sending a manual payment link. */
export async function getAdminCapacity(env, idToken, { dependencies = defaults } = {}) {
  if (!await requireAdmin(env, idToken, dependencies)) return { ok: false, status: 403 };
  const counter = await dependencies.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
  if (!counter) return { ok: true, initialized: false };
  return { ok: true, initialized: true, ...capacitySummary(fieldsOf(counter)) };
}
/** Plan B: approve a manually verified payment and consume one founder/normal seat atomically. */
export async function approveAdminEnrollmentWithCapacity(env, idToken, enrollmentId, groupId, capacityTier, options = {}) {
  if (!CAPACITY_TIERS.includes(capacityTier)) throw new Error("Invalid capacity tier");
  return decideEnrollment(env, idToken, enrollmentId, "approve", groupId, { ...options, capacityTier });
}
export const LINK_HOLD_HOURS = 48;
async function loadPendingTarget(env, idToken, enrollmentId, deps) {
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { error: { ok: false, status: 403 } };
  const target = safeEnrollmentId(enrollmentId);
  const document = await deps.getPrivateDocument(env, target.path);
  if (!document || typeof document.updateTime !== "string") return { error: { ok: false, status: 404 } };
  const enrollment = fieldsOf(document);
  if (enrollment.uid !== target.uid || enrollment.editionId !== EDITION_ID) return { error: { ok: false, status: 404 } };
  if (enrollment.status !== "pending") return { error: { ok: false, status: 409, reason: "not-pending" } };
  const participant = fieldsOf(await deps.getPrivateDocument(env, "participants/" + target.uid));
  if (participant.accountStatus !== "active") return { error: { ok: false, status: 403 } };
  const counter = await deps.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
  if (!counter || typeof counter.updateTime !== "string") return { error: { ok: false, status: 503 } };
  return { actorUid, target, document, enrollment, participant, counter };
}
function linkHoldAudit(deps, ctx, action, tier, now, extra = {}) {
  return { mode: "create", path: "adminAudit/" + crypto.randomUUID(), fields: deps.firestoreFields({
    actorUid: ctx.actorUid, action, targetUid: ctx.target.uid, editionId: EDITION_ID, capacityTier: tier,
    ...(typeof ctx.participant.usernameLower === "string" ? { targetUsername: ctx.participant.usernameLower } : {}),
    ...extra, createdAt: now,
  }) };
}
/**
 * Plan B: reserve one seat when the operator sends a manual payment link, so
 * links in flight count against the limit. Approval later converts the hold;
 * an unpaid link is released by the operator (there is no automatic expiry).
 */
export async function holdAdminEnrollmentLink(env, idToken, enrollmentId, capacityTier, { dependencies = defaults } = {}) {
  if (!CAPACITY_TIERS.includes(capacityTier)) throw new Error("Invalid capacity tier");
  const deps = dependencies;
  const ctx = await loadPendingTarget(env, idToken, enrollmentId, deps);
  if (ctx.error) return ctx.error;
  if (ctx.enrollment.capacityTier !== undefined || ctx.enrollment.linkHoldStatus === "active") return { ok: false, status: 409, reason: "link-hold-exists" };
  const attempt = await deps.getPrivateDocument(env, `sandboxPaymentAttempts/${ctx.target.uid}`);
  if (attempt) return { ok: false, status: 409, reason: "payment-order-exists" };
  const now = new Date(deps.now());
  // No new founder links after the presale closes (18/1 23:59 AR). Approving a
  // payment made before the close is still allowed. The opening date is not
  // enforced so staging can be verified before 5/1.
  if (capacityTier === "founder" && now.getTime() >= Date.parse(COMMERCIAL_TERMS.founder.closesAt)) return { ok: false, status: 409, reason: "founder-closed" };
  const reserved = planCapacity(fieldsOf(ctx.counter), capacityTier, "reserve");
  if (!reserved) return { ok: false, status: 409, reason: "capacity-full" };
  const expiresAt = new Date(now.getTime() + LINK_HOLD_HOURS * 3600 * 1000);
  const result = await deps.commitPrivateWrites(env, [
    { mode: "update", path: ctx.target.path, updateTime: ctx.document.updateTime, fields: deps.firestoreFields({ linkHoldStatus: "active", linkHoldTier: capacityTier, linkHoldAt: now, linkHoldExpiresAt: expiresAt, linkHoldBy: ctx.actorUid }) },
    { mode: "update", path: MANUAL_CAPACITY_PATH, updateTime: ctx.counter.updateTime, fields: deps.firestoreFields(reserved) },
    linkHoldAudit(deps, ctx, "enrollment.link-hold.created", capacityTier, now, { expiresAt }),
  ]);
  return result.committed ? { ok: true, tier: capacityTier, expiresAt: expiresAt.toISOString() } : { ok: false, status: 409 };
}
/** Give back the seat of an unpaid or expired link. Pending enrollments only. */
export async function releaseAdminEnrollmentLink(env, idToken, enrollmentId, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const ctx = await loadPendingTarget(env, idToken, enrollmentId, deps);
  if (ctx.error) return ctx.error;
  const tier = ctx.enrollment.linkHoldTier;
  if (ctx.enrollment.linkHoldStatus !== "active" || !CAPACITY_TIERS.includes(tier)) return { ok: false, status: 409, reason: "no-link-hold" };
  const released = planCapacity(fieldsOf(ctx.counter), tier, "release-confirmed-unpaid");
  const now = new Date(deps.now());
  const result = await deps.commitPrivateWrites(env, [
    { mode: "update", path: ctx.target.path, updateTime: ctx.document.updateTime, fields: deps.firestoreFields({ linkHoldStatus: "released", linkHoldReleasedAt: now, linkHoldReleasedBy: ctx.actorUid }) },
    { mode: "update", path: MANUAL_CAPACITY_PATH, updateTime: ctx.counter.updateTime, fields: deps.firestoreFields(released) },
    linkHoldAudit(deps, ctx, "enrollment.link-hold.released", tier, now),
  ]);
  return result.committed ? { ok: true, tier } : { ok: false, status: 409 };
}
/**
 * Find one participant's E01 enrollment by username, whatever its state, so
 * the operator can act on an approved person (refund, withdrawal). Read-only.
 */
export async function findAdminEnrollmentByUsername(env, idToken, usernameInput, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const username = normalizeUsername(usernameInput);
  const index = fieldsOf(await deps.getPrivateDocument(env, "usernames/" + username));
  if (typeof index.uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(index.uid)) return { ok: false, status: 404 };
  const enrollmentId = `${EDITION_ID}_${index.uid}`;
  const [enrollmentDocument, participantDocument] = await Promise.all([
    deps.getPrivateDocument(env, "enrollments/" + enrollmentId),
    deps.getPrivateDocument(env, "participants/" + index.uid),
  ]);
  const enrollment = fieldsOf(enrollmentDocument);
  if (enrollment.uid !== index.uid || enrollment.editionId !== EDITION_ID) return { ok: false, status: 404 };
  const participant = fieldsOf(participantDocument);
  const text = (value) => (typeof value === "string" ? value : null);
  return {
    ok: true, enrollmentId, username,
    ...(enrollment.status === "pending" && enrollment.linkHoldStatus === "active" && CAPACITY_TIERS.includes(enrollment.linkHoldTier)
      ? { linkHold: { tier: enrollment.linkHoldTier, heldAt: text(enrollment.linkHoldAt), expiresAt: text(enrollment.linkHoldExpiresAt) } }
      : {}),
    status: text(enrollment.status), accountStatus: text(participant.accountStatus),
    groupId: text(enrollment.groupId), capacityTier: CAPACITY_TIERS.includes(enrollment.capacityTier) ? enrollment.capacityTier : null,
    reviewedAt: text(enrollment.reviewedAt), withdrawnAt: text(enrollment.withdrawnAt), withdrawalReason: text(enrollment.withdrawalReason),
  };
}
/**
 * Withdraw an approved person from E01 after a refund. One commit: the
 * enrollment (approved -> withdrawn) and its audit record. It never writes the
 * account, the seat counter or any progress document.
 */
export async function withdrawAdminEnrollment(env, idToken, enrollmentId, reason, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const target = safeEnrollmentId(enrollmentId);
  if (target.uid === actorUid) return { ok: false, status: 409 };
  const document = await deps.getPrivateDocument(env, target.path);
  if (!document || typeof document.updateTime !== "string") return { ok: false, status: 404 };
  const enrollment = fieldsOf(document);
  if (enrollment.uid !== target.uid || enrollment.editionId !== EDITION_ID) return { ok: false, status: 404 };
  if (enrollment.status !== "approved") return { ok: false, status: 409, reason: "not-approved" };
  const plan = planEnrollmentWithdrawal(enrollment, reason);
  const participant = fieldsOf(await deps.getPrivateDocument(env, "participants/" + target.uid));
  const now = new Date(deps.now());
  const result = await deps.commitPrivateWrites(env, [
    { mode: "update", path: target.path, updateTime: document.updateTime, fields: deps.firestoreFields({ status: plan.to, withdrawnAt: now, withdrawnBy: actorUid, withdrawalReason: plan.reason }) },
    { mode: "create", path: "adminAudit/" + crypto.randomUUID(), fields: deps.firestoreFields({
      actorUid, action: "enrollment.withdrawn", targetUid: target.uid, editionId: EDITION_ID,
      ...(typeof participant.usernameLower === "string" ? { targetUsername: participant.usernameLower } : {}),
      fromStatus: plan.from, toStatus: plan.to, reason: plan.reason,
      ...(typeof enrollment.groupId === "string" ? { groupId: enrollment.groupId } : {}),
      ...(CAPACITY_TIERS.includes(enrollment.capacityTier) ? { capacityTier: enrollment.capacityTier } : {}),
      createdAt: now,
    }) },
  ]);
  return result.committed ? { ok: true, status: plan.to } : { ok: false, status: 409 };
}
export async function reinstateAdminEnrollment(env, idToken, enrollmentId, reason, { dependencies: deps = defaults } = {}) {
  if (deploymentOf(env) !== "staging") return { ok: false, status: 404 };
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const target = safeEnrollmentId(enrollmentId);
  if (target.uid === actorUid) return { ok: false, status: 409 };
  const document = await deps.getPrivateDocument(env, target.path);
  const enrollment = fieldsOf(document);
  if (!document?.updateTime || enrollment.uid !== target.uid || enrollment.editionId !== EDITION_ID) return { ok: false, status: 404 };
  if (enrollment.status !== "withdrawn") return { ok: false, status: 409, reason: "not-withdrawn" };
  let plan;
  try { plan = planEnrollmentReinstatement(enrollment, reason); }
  catch { return { ok: false, status: 400, reason: typeof reason === "string" && reason.trim() ? "invalid-reason" : "missing-reason" }; }

  const profilePath = "participants/" + target.uid;
  const profile = await deps.getPrivateDocument(env, profilePath);
  const participant = fieldsOf(profile);
  if (participant.accountStatus === "suspended") return { ok: false, status: 409, reason: "account-suspended" };
  if (participant.accountStatus !== "active" || !profile?.updateTime) return { ok: false, status: 409, reason: "account-unavailable" };

  const result = await deps.commitPrivateWrites(env, [
    // Guard against suspension between the read and commit. The value stays unchanged.
    { mode: "update", path: profilePath, updateTime: profile.updateTime, fields: deps.firestoreFields({ accountStatus: "active" }) },
    {
      mode: "update", path: target.path, updateTime: document.updateTime,
      // A new approval must select a group and pass the usual capacity checks.
      deleteFields: ["withdrawnAt", "withdrawnBy", "withdrawalReason", "groupId", "capacityTier", "reviewedAt", "reviewedBy"],
      fields: {
        ...deps.firestoreFields({ status: plan.to }),
        previousWithdrawnAt: document.fields.withdrawnAt ?? { nullValue: null },
        previousWithdrawalReason: document.fields.withdrawalReason ?? { nullValue: null },
      },
    },
    { mode: "create", path: "adminAudit/" + crypto.randomUUID(), fields: deps.firestoreFields({
      actorUid, action: "enrollment.reinstated", targetUid: target.uid, editionId: EDITION_ID,
      ...(typeof participant.usernameLower === "string" ? { targetUsername: participant.usernameLower } : {}),
      fromStatus: plan.from, toStatus: plan.to, reason: plan.reason, createdAt: new Date(deps.now()),
      ...(typeof enrollment.groupId === "string" ? { groupId: enrollment.groupId } : {}),
      ...(CAPACITY_TIERS.includes(enrollment.capacityTier) ? { capacityTier: enrollment.capacityTier } : {}),
    }) },
  ]);
  return result.committed ? { ok: true, status: plan.to } : { ok: false, status: 409, reason: "enrollment-changed" };
}

export function rejectAdminEnrollment(env, idToken, enrollmentId, reason, options) {
  return decideEnrollment(env, idToken, enrollmentId, "reject", reason, options);
}

export async function changeAdminAccountStatus(env, idToken, usernameInput, nextStatus, reason, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const username = normalizeUsername(usernameInput);
  const usernameIndex = fieldsOf(await deps.getPrivateDocument(env, "usernames/" + username));
  const uid = usernameIndex.uid;
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return { ok: false, status: 404 };
  if (uid === actorUid && nextStatus === "suspended") return { ok: false, status: 409 };
  const path = "participants/" + uid;
  const document = await deps.getPrivateDocument(env, path);
  if (!document || typeof document.updateTime !== "string") return { ok: false, status: 404 };
  const account = fieldsOf(document);
  const plan = planAccountStatusChange(account, nextStatus, reason);
  const now = new Date();
  const auditId = crypto.randomUUID();
  const writes = [
    {
      mode: "update", path, updateTime: document.updateTime,
      fields: deps.firestoreFields({ accountStatus: plan.to, updatedAt: now }),
    },
    {
      mode: "create", path: "adminAudit/" + auditId,
      fields: deps.firestoreFields({
        actorUid, action: plan.to === "suspended" ? "account.suspended" : "account.activated",
        targetUid: uid, targetUsername: username, fromStatus: plan.from, toStatus: plan.to,
        reason: plan.reason, createdAt: now,
      }),
    },
  ];
  // Suspending a privileged account also revokes its independent admin
  // registry entry atomically. Reactivation never silently restores admin.
  if (plan.to === "suspended") {
    const adminAccessPath = "adminAccess/" + uid;
    const adminAccessDocument = await deps.getPrivateDocument(env, adminAccessPath);
    const adminAccess = fieldsOf(adminAccessDocument);
    if (adminAccess.enabled === true) {
      if (typeof adminAccessDocument?.updateTime !== "string") return { ok: false, status: 409 };
      writes.push({
        mode: "update", path: adminAccessPath, updateTime: adminAccessDocument.updateTime,
        fields: deps.firestoreFields({ enabled: false, updatedAt: now }),
      });
    }
  }
  const result = await deps.commitPrivateWrites(env, writes);
  return result.committed ? { ok: true, accountStatus: plan.to } : { ok: false, status: 409 };
}

export async function listAdminAudit(env, idToken, { pageSize = 50, pageToken = "", dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const page = await deps.listPrivateDocuments(env, "adminAudit", pageSize, pageToken);
  const events = (page.documents || []).map(fieldsOf)
    .filter((event) => typeof event.action === "string" && typeof event.createdAt === "string")
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .map((event) => ({
      action: event.action,
      actorUid: event.actorUid || null,
      targetUsername: event.targetUsername || null,
      fromStatus: event.fromStatus || null,
      toStatus: event.toStatus || null,
      groupId: event.groupId || null,
      previousScore: Number.isFinite(event.previousScore) ? event.previousScore : null,
      score: Number.isFinite(event.score) ? event.score : null,
      previousStrengthScore: Number.isFinite(event.previousStrengthScore) ? event.previousStrengthScore : null,
      strengthScore: Number.isFinite(event.strengthScore) ? event.strengthScore : null,
      previousCompletedControls: Number.isInteger(event.previousCompletedControls) ? event.previousCompletedControls : null,
      completedControls: Number.isInteger(event.completedControls) ? event.completedControls : null,
      adherenceReviewed: typeof event.adherenceReviewed === "boolean" ? event.adherenceReviewed : null,
      verifiedWorkouts: Number.isInteger(event.verifiedWorkouts) ? event.verifiedWorkouts : null,
      verifiedStepDays: Number.isInteger(event.verifiedStepDays) ? event.verifiedStepDays : null,
      reviewedThroughDay: Number.isInteger(event.reviewedThroughDay) ? event.reviewedThroughDay : null,
      reason: event.reason || null,
      createdAt: event.createdAt,
    }));
  return { ok: true, events, nextPageToken: page.nextPageToken || null };
}


function validReviewReason(value) {
  if (typeof value !== "string") throw new Error("A review reason is required");
  const reason = value.trim();
  if (reason.length < 3 || reason.length > 120 || /[\u0000-\u001f]/.test(reason) ||
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(reason) ||
      /\+?\d[\d\s().-]{7,}\d/.test(reason)) throw new Error("Invalid review reason");
  return reason;
}
function validReviewNumber(value, min, max) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

export async function changeEditionStatus(env,idToken,input,{dependencies=defaults}={}) {
  const actorUid=await requireAdmin(env,idToken,dependencies);
  if(!actorUid)return {ok:false,status:403};
  const next=input?.status;
  if(!["upcoming","active","paused","finished"].includes(next))throw new Error("Invalid edition status");
  const reason=validReviewReason(input.reason);
  const path=`editions/${EDITION_ID}`, previous=await dependencies.getPrivateDocument(env,path);
  const prior=fieldsOf(previous);
  if(!previous?.updateTime||!["upcoming","active","paused","finished"].includes(prior.status))return {ok:false,status:404};
  const now=dependencies.now();
  const result=await dependencies.commitPrivateWrites(env,[
    {mode:"update",path,updateTime:previous.updateTime,fields:dependencies.firestoreFields({status:next})},
    {mode:"create",path:`adminAudit/${crypto.randomUUID()}`,fields:dependencies.firestoreFields({actorUid,action:"edition.status.changed",editionId:EDITION_ID,fromStatus:prior.status,toStatus:next,reason,createdAt:now})},
  ]);
  return result.committed?{ok:true,editionStatus:next}:{ok:false,status:409};
}

// Sensitive control is accessible only to the existing verified administrator.
// Resolve the participant by username; neither a UID nor arbitrary path is accepted.
export async function getAdminInitialControl(env,idToken,usernameInput,{dependencies=defaults}={}){
  const actor=await requireAdmin(env,idToken,dependencies);if(!actor)return {ok:false,status:403};
  if(!initialControlEnabled(env))return {ok:false,status:503};
  const username=normalizeUsername(usernameInput);
  const index=fieldsOf(await dependencies.getPrivateDocument(env,`usernames/${username}`));
  if(typeof index.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(index.uid))return {ok:false,status:404};
  const enrollment=fieldsOf(await dependencies.getPrivateDocument(env,`enrollments/${EDITION_ID}_${index.uid}`));
  if(enrollment.uid!==index.uid||enrollment.editionId!==EDITION_ID||enrollment.status!=="approved"||!ALLOWED_GROUP_IDS.includes(enrollment.groupId))return {ok:false,status:404};
  const baseline=publicBaseline(await dependencies.getPrivateDocument(env,initialControlPath(index.uid)),enrollment.groupId);
  const logged=await dependencies.commitPrivateWrites(env,[{mode:"create",path:`adminAudit/${crypto.randomUUID()}`,fields:dependencies.firestoreFields({actorUid:actor,action:"initial-control.viewed",targetUid:index.uid,editionId:EDITION_ID,createdAt:dependencies.now()})}]);
  if(!logged.committed)return {ok:false,status:503};
  return {ok:true,username,baseline:baseline.baseline};
}

export async function getAdminInitialPhoto(env,idToken,usernameInput,pose,{dependencies=defaults}={}){
  const actor=await requireAdmin(env,idToken,dependencies);if(!actor)return {ok:false,status:403};
  if(!initialPhotosEnabled(env))return {ok:false,status:503};
  if(!POSES.includes(pose))return {ok:false,status:400};
  const username=normalizeUsername(usernameInput),index=fieldsOf(await dependencies.getPrivateDocument(env,`usernames/${username}`));
  if(typeof index.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(index.uid))return {ok:false,status:404};
  const enrollment=fieldsOf(await dependencies.getPrivateDocument(env,`enrollments/${EDITION_ID}_${index.uid}`));
  if(enrollment.uid!==index.uid||enrollment.editionId!==EDITION_ID||enrollment.status!=="approved"||!ALLOWED_GROUP_IDS.includes(enrollment.groupId))return {ok:false,status:404};
  const key=await photoKeyFor(env,index.uid,enrollment.groupId,pose,dependencies);if(!key)return {ok:false,status:404};
  const object=await env.PRIVATE_PHOTOS.get(key);if(!object)return {ok:false,status:404};
  const logged=await dependencies.commitPrivateWrites(env,[{mode:"create",path:`adminAudit/${crypto.randomUUID()}`,fields:dependencies.firestoreFields({actorUid:actor,action:"initial-photo.viewed",targetUid:index.uid,editionId:EDITION_ID,createdAt:dependencies.now()})}]);
  if(!logged.committed){await object.body?.cancel?.();return {ok:false,status:503};}
  return {ok:true,body:object.body};
}

export async function getAdminRankingReview(env,idToken,usernameInput,{dependencies=defaults}={}) {
  const actor=await requireAdmin(env,idToken,dependencies);if(!actor)return {ok:false,status:403};
  const username=normalizeUsername(usernameInput),index=fieldsOf(await dependencies.getPrivateDocument(env,`usernames/${username}`));
  if(typeof index.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(index.uid))return {ok:false,status:404};
  const [p,e,r]=await Promise.all([dependencies.getPrivateDocument(env,`participants/${index.uid}`),dependencies.getPrivateDocument(env,`enrollments/${EDITION_ID}_${index.uid}`),dependencies.getPrivateDocument(env,`${REVIEW_PATH}/${index.uid}`)]);
  const profile=fieldsOf(p), enrollment=fieldsOf(e), review=fieldsOf(r);
  if(profile.accountStatus!=="active"||profile.rankingConsent!==true||enrollment.uid!==index.uid||enrollment.editionId!==EDITION_ID||enrollment.status!=="approved"||!ALLOWED_GROUP_IDS.includes(enrollment.groupId))return {ok:false,status:404};
  const now=dependencies.now(),window=calculateProgressWindow(enrollment.groupId,now);
  const logged=await dependencies.commitPrivateWrites(env,[{mode:"create",path:`adminAudit/${crypto.randomUUID()}`,fields:dependencies.firestoreFields({actorUid:actor,action:"ranking.review.viewed",targetUid:index.uid,editionId:EDITION_ID,createdAt:now})}]);
  if(!logged.committed)return {ok:false,status:503};
  return {ok:true,username,groupId:enrollment.groupId,window,revision:r?.updateTime??null,review:r?{
    score:validReviewNumber(review.score,0,100)?review.score:null,
    strengthScore:validReviewNumber(review.strengthScore,0,100)?review.strengthScore:null,
    completedControls:Number.isInteger(review.completedControls)&&review.completedControls>=0&&review.completedControls<=4?review.completedControls:null,
    verifiedWorkouts:Number.isInteger(review.verifiedWorkouts)&&review.adherenceGroupId===enrollment.groupId&&review.adherenceReviewed===true?review.verifiedWorkouts:null,
    verifiedStepDays:Number.isInteger(review.verifiedStepDays)&&review.adherenceGroupId===enrollment.groupId&&review.adherenceReviewed===true?review.verifiedStepDays:null,
  }:null,verifiedCandidate:calculateReviewedCandidate(review,enrollment.groupId,now)};
}

/**
 * Trainer-only review write. Resolves a username server-side, verifies active
 * participant + approved ELESFIT_90 enrollment, and commits review + audit
 * atomically. No client-supplied UID or arbitrary Firestore path is accepted.
 */
export async function saveAdminRankingReview(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const actorUid = await requireAdmin(env, idToken, deps);
  if (!actorUid) return { ok: false, status: 403 };
  const username = normalizeUsername(input?.username);
  const score = input?.score, strengthScore = input?.strengthScore, completedControls = input?.completedControls;
  if (!validReviewNumber(score, 0, 100) || !validReviewNumber(strengthScore, 0, 100) ||
      !Number.isInteger(completedControls) || completedControls < 0 || completedControls > 4) {
    throw new Error("Invalid trainer review values");
  }
  const reason = validReviewReason(input?.reason);
  const usernameIndex = fieldsOf(await deps.getPrivateDocument(env, "usernames/" + username));
  const uid = usernameIndex.uid;
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return { ok: false, status: 404 };
  const [participantDocument, enrollmentDocument] = await Promise.all([
    deps.getPrivateDocument(env, "participants/" + uid),
    deps.getPrivateDocument(env, "enrollments/" + EDITION_ID + "_" + uid),
  ]);
  const participant = fieldsOf(participantDocument), enrollment = fieldsOf(enrollmentDocument);
  if (!participantDocument || participant.accountStatus !== "active" || participant.rankingConsent !== true ||
      enrollment.uid !== uid || enrollment.editionId !== EDITION_ID || enrollment.status !== "approved" ||
      !ALLOWED_GROUP_IDS.includes(enrollment.groupId)) {
    return { ok: false, status: 404 };
  }
  const reviewPath = REVIEW_PATH + "/" + uid;
  const [previous, progressDocument] = await Promise.all([
    deps.getPrivateDocument(env, reviewPath),
    deps.getPrivateDocument(env, "editions/" + EDITION_ID + "/rankingProgress/" + uid),
  ]);
  const old = fieldsOf(previous);
  if (Object.hasOwn(input,"expectedRevision") && input.expectedRevision !== (previous?.updateTime??null)) return {ok:false,status:409};
  if (Object.hasOwn(input,"adherenceReviewed") && !Object.hasOwn(input,"expectedRevision")) throw Error("Load prior review before changing adherence");
  const currentProgress = fieldsOf(progressDocument);
  const now = deps.now();
  let adherence = {};
  if (input.adherenceReviewed === true) {
    adherence = validateReviewedAdherence(input,enrollment.groupId,now);
  } else if (input.adherenceReviewed === false) {
    if (Object.hasOwn(input,"verifiedWorkouts") || Object.hasOwn(input,"verifiedStepDays")) throw Error("Unexpected adherence values");
    adherence = {adherenceReviewed:false,verifiedWorkouts:0,verifiedStepDays:0,reviewedThroughDay:0,adherenceGroupId:enrollment.groupId,adherenceReviewedAt:now};
  } else if (Object.hasOwn(input,"adherenceReviewed") || Object.hasOwn(input,"verifiedWorkouts") || Object.hasOwn(input,"verifiedStepDays")) {
    throw Error("Explicit adherence review required");
  }
  const candidate = calculateReviewedCandidate({...old,...adherence,score,strengthScore,completedControls},enrollment.groupId,now);
  const reviewFields = deps.firestoreFields({
    score, strengthScore, completedControls, reviewedAt: now, reviewedBy: actorUid,
    reviewReason: reason, ...adherence,
  });
  const auditId = crypto.randomUUID();
  const auditFields = deps.firestoreFields({
    actorUid, action: "ranking.review.saved", targetUid: uid, targetUsername: username,
    editionId: EDITION_ID, previousScore: validReviewNumber(old.score, 0, 100) ? old.score : 0,
    score, previousStrengthScore: validReviewNumber(old.strengthScore, 0, 100) ? old.strengthScore : 0,
    strengthScore, previousCompletedControls: Number.isInteger(old.completedControls) ? old.completedControls : 0,
    completedControls, reason, createdAt: now,
    ...(Object.hasOwn(adherence,"adherenceReviewed")?{adherenceReviewed:adherence.adherenceReviewed,verifiedWorkouts:adherence.verifiedWorkouts,verifiedStepDays:adherence.verifiedStepDays,reviewedThroughDay:adherence.reviewedThroughDay}:{}),
  });
  const writes = previous?.updateTime
    ? [{ mode: "update", path: reviewPath, updateTime: previous.updateTime, fields: reviewFields },
       { mode: "create", path: "adminAudit/" + auditId, fields: auditFields }]
    : [{ mode: "create", path: reviewPath, fields: reviewFields },
       { mode: "create", path: "adminAudit/" + auditId, fields: auditFields }];
  if (Object.hasOwn(adherence,"adherenceReviewed")) {
    // A reviewed candidate must not be committed against a concurrently
    // withdrawn consent, suspended profile or reassigned enrollment.
    if (!participantDocument.updateTime || !enrollmentDocument?.updateTime) return {ok:false,status:409};
    writes.push({mode:"update",path:`participants/${uid}`,updateTime:participantDocument.updateTime,fields:deps.firestoreFields({rankingConsent:true})},
      {mode:"update",path:`enrollments/${EDITION_ID}_${uid}`,updateTime:enrollmentDocument.updateTime,fields:deps.firestoreFields({status:"approved",groupId:enrollment.groupId})});
  }
  let rankingUpdated = false;
  if (progressDocument?.updateTime) {
    try {
      const authoritativeWindow = calculateProgressWindow(enrollment.groupId, now);
      const reviewedProgress = validateProgressInput({
        workouts: currentProgress.workouts,
        plannedWorkouts: authoritativeWindow.plannedWorkouts,
        stepDays: currentProgress.stepDays,
        plannedStepDays: authoritativeWindow.plannedStepDays,
        strengthScore, completedControls,
      }, authoritativeWindow);
      const ranking = calculateRankingScore(reviewedProgress, score);
      writes.push({
        mode: "update",
        path: "editions/" + EDITION_ID + "/rankingProgress/" + uid,
        updateTime: progressDocument.updateTime,
        fields: deps.firestoreFields({ ...ranking, updatedAt: now }),
      });
      rankingUpdated = true;
    } catch {
      // Preserve the review and audit; the next valid participant sync will
      // recompute the leaderboard from the reviewed values.
    }
  }
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed
    ? { ok: true, username, score, strengthScore, completedControls, rankingUpdated, reviewedAt: now.toISOString(), ...(candidate?{verifiedCandidate:candidate}:{}) }
    : { ok: false, status: 409 };
}
