import { authorizeParticipantEdition } from "./account-service.js";
import {
  getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields,
} from "./firestore-rest.js";
import { validateProgressInput, calculateRankingScore, calculateProgressWindow } from "./ranking-policy.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import { closingWithdrawalWrites } from "./eps-closing-service.js";

const EDITION_ID = "ELESFIT_90";
const RANKING_PATH = `editions/${EDITION_ID}/rankingProgress`;
const REVIEW_PATH = `editions/${EDITION_ID}/rankingReviews`;
const defaults = {
  authorize: authorizeParticipantEdition,
  getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields,
  progressWindow: calculateProgressWindow,
};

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
function publicName(value) {
  if (typeof value !== "string") throw new Error("Invalid display name");
  const name = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 40 || /[<>\u0000-\u001f]/.test(name)) {
    throw new Error("Invalid display name");
  }
  return name;
}
export async function setRankingConsent(env, idToken, enabled, displayName, { dependencies = defaults } = {}) {
  const deps = dependencies;
  if (typeof enabled !== "boolean") throw new Error("Invalid consent");
  const access = await deps.authorize(env, idToken, EDITION_ID, { write: enabled });
  if (!access.ok) return { ok: false, status: access.status };
  const path = `participants/${access.uid}`;
  const profileDocument = await deps.getPrivateDocument(env, path);
  const profile = fieldsOf(profileDocument);
  if (profile.accountStatus !== "active") return { ok: false, status: 403 };
  if (!profileDocument.updateTime) return { ok: false, status: 409 };
  const now = new Date();
  const name = enabled ? publicName(displayName) : "";
  const writes = [{ mode: "update", path, updateTime: profileDocument.updateTime,
    fields: deps.firestoreFields({ rankingConsent: enabled, rankingDisplayName: name, rankingUpdatedAt: now }) }];
  if (!enabled || profile.rankingConsent !== true || profile.rankingDisplayName !== name) {
    writes.push({ mode: "delete", path: `${RANKING_PATH}/${access.uid}` });
  }
  if (!enabled) writes.push(...await closingWithdrawalWrites(env, access, { dependencies: deps }));
  const result = await deps.commitPrivateWrites(env, writes);
  if (!result.committed) return { ok: false, status: 409 };
  return enabled ? { ok: true, consent: true, displayName: name } : { ok: true, consent: false };
}

export async function getRankingConsent(env, idToken, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const access = await deps.authorize(env, idToken, EDITION_ID);
  if (!access.ok) return { ok: false, status: access.status };
  const profile = fieldsOf(await deps.getPrivateDocument(env, `participants/${access.uid}`));
  if (profile.accountStatus !== "active") return { ok: false, status: 403 };
  return {
    ok: true,
    consent: profile.rankingConsent === true,
    displayName: profile.rankingConsent === true && typeof profile.rankingDisplayName === "string"
      ? profile.rankingDisplayName : null,
  };
}

export async function updateRankingProgress(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const access = await deps.authorize(env, idToken, EDITION_ID, { write: true });
  if (!access.ok) return { ok: false, status: access.status };
  const profilePath = `participants/${access.uid}`;
  const profileDocument = await deps.getPrivateDocument(env, profilePath);
  const profile = fieldsOf(profileDocument);
  if (profile.accountStatus !== "active" || profile.rankingConsent !== true ||
      typeof profile.rankingDisplayName !== "string") return { ok: false, status: 403 };
  if (!profileDocument.updateTime) return { ok: false, status: 409 };
  // Participant-submitted controls and strength are informational only.
  // Eligibility and the strength component must come from a trainer-reviewed
  // server document; otherwise they remain zero and cannot qualify the user.
  const authoritativeWindow = deps.progressWindow(access.groupId);
  const submitted = validateProgressInput(input, authoritativeWindow);
  const review = fieldsOf(await deps.getPrivateDocument(env, `${REVIEW_PATH}/${access.uid}`));
  const reviewScore = typeof review.score === "number" &&
    Number.isFinite(review.score) && review.score >= 0 && review.score <= 100
    ? review.score : 0;
  const reviewedControls = Number.isInteger(review.completedControls) &&
    review.completedControls >= 0 && review.completedControls <= 4
    ? review.completedControls : 0;
  const reviewedStrength = typeof review.strengthScore === "number" &&
    Number.isFinite(review.strengthScore) && review.strengthScore >= 0 && review.strengthScore <= 100
    ? review.strengthScore : 0;
  const progress = {
    ...submitted,
    completedControls: reviewedControls,
    strengthScore: reviewedStrength,
  };
  const result = calculateRankingScore(progress, reviewScore);
  const now = new Date();
  const rankingPath = `${RANKING_PATH}/${access.uid}`;
  const previous = await deps.getPrivateDocument(env, rankingPath);
  if (previous && !previous.updateTime) return { ok: false, status: 409 };
  const fields = deps.firestoreFields({
    uid: access.uid, groupId: access.groupId, displayName: profile.rankingDisplayName, ...result, updatedAt: now,
  });
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "update", path: profilePath, updateTime: profileDocument.updateTime,
      fields: deps.firestoreFields({ rankingConsent: true }) },
    previous ? { mode: "update", path: rankingPath, updateTime: previous.updateTime, fields }
      : { mode: "create", path: rankingPath, fields },
  ]);
  if (!committed.committed) return { ok: false, status: 409 };
  // Activity is self-reported. Never treat mathematical eligibility as an
  // official award decision until an independently verified workflow exists.
  return { ok: true, score: result.total, official: false, eligible: false,
    criteriaMet: result.eligible, updatedAt: now.toISOString() };
}

export async function getRankingLeaderboard(env, idToken, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const access = await deps.authorize(env, idToken, EDITION_ID);
  if (!access.ok) return { ok: false, status: access.status };
  if (!ALLOWED_GROUP_IDS.includes(access.groupId)) return { ok: false, status: 403 };
  const edition = fieldsOf(await deps.getPrivateDocument(env, "editions/" + EDITION_ID));
  if (!["upcoming", "active", "finished"].includes(edition.status)) {
    return { ok: true, groupId: access.groupId, official: false, entries: [], updatedAt: null };
  }
  // Firestore listDocuments is paginated. Never rank only the first page:
  // document-name order is not score order and would hide later participants.
  const rankingDocuments = [];
  let pageToken = "";
  let hasMore = false;
  for (let pageNumber = 0; pageNumber < 10; pageNumber++) {
    const page = await deps.listPrivateDocuments(env, RANKING_PATH, 100, pageToken);
    rankingDocuments.push(...(page.documents || []));
    pageToken = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!pageToken) break;
    if (pageNumber === 9) hasMore = true;
  }
  // Fail closed rather than publish a misleading partial ranking if the
  // edition grows beyond the bounded scan capacity (1,000 participants).
  if (hasMore) return { ok: false, status: 503 };
  const candidates = rankingDocuments.map(fieldsOf)
    .filter((p) => typeof p.uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(p.uid) &&
      typeof p.displayName === "string" && p.groupId === access.groupId);
  const verified = [];
  // Bound concurrent Firestore reads; each candidate needs profile + enrollment checks.
  for (let offset = 0; offset < candidates.length; offset += 25) {
    const batch = candidates.slice(offset, offset + 25);
    const results = await Promise.all(batch.map(async (p) => {
      const [profileDocument, enrollmentDocument] = await Promise.all([
        deps.getPrivateDocument(env, "participants/" + p.uid),
        deps.getPrivateDocument(env, "enrollments/" + EDITION_ID + "_" + p.uid),
      ]);
      const profile = fieldsOf(profileDocument), enrollment = fieldsOf(enrollmentDocument);
      return profile.accountStatus === "active" && profile.rankingConsent === true &&
        profile.rankingDisplayName === p.displayName &&
        enrollment.uid === p.uid && enrollment.editionId === EDITION_ID &&
        enrollment.status === "approved" && enrollment.groupId === access.groupId ? p : null;
    }));
    verified.push(...results);
  }
  const entries = verified.filter(Boolean)
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) ||
      (b.total || 0) - (a.total || 0) ||
      (b.compliance || 0) - (a.compliance || 0) ||
      String(a.updatedAt || "").localeCompare(String(b.updatedAt || "")))
    .slice(0, 100)
    .map((p, index) => ({
      rank: index + 1, displayName: p.displayName,
      score: p.total || 0, eligible: false, criteriaMet: p.eligible === true,
      status: p.eligible === true ? "Pendiente de verificación" : "En progreso",
      updatedAt: p.updatedAt || null,
    }));
  return { ok: true, groupId: access.groupId, official: false, entries, updatedAt: entries[0]?.updatedAt || null };
}
