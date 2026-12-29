/**
 * Permiso opcional de la beta anticipada para que ELESFIT comparta en sus redes
 * publicaciones de la comunidad del participante. Solo opera en staging con beta
 * configurada; se corta automáticamente cuando vence la beta.
 */
import { authorizeCurrentGoal } from "./account-service.js";
import { betaWindowStatus } from "./beta-policy.js";
import { authorizeAdministrator } from "./admin-service.js";
import { getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const defaults = {
  authorize: authorizeCurrentGoal,
  authorizeAdmin: authorizeAdministrator,
  getPrivateDocument,
  listPrivateDocuments,
  commitPrivateWrites,
  firestoreFields,
  now: () => Date.now(),
};

function fieldsOf(document) {
  const out = {};
  for (const [k, v] of Object.entries(document?.fields || {})) {
    if (Object.hasOwn(v, "stringValue")) out[k] = v.stringValue;
    else if (Object.hasOwn(v, "booleanValue")) out[k] = v.booleanValue;
    else if (Object.hasOwn(v, "timestampValue")) out[k] = v.timestampValue;
  }
  return out;
}

function stagingBetaActive(env, now) {
  if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging") return { ok: false, status: 404 };
  let beta;
  try { beta = betaWindowStatus(env, now); } catch { return { ok: false, status: 503 }; }
  if (!beta) return { ok: false, status: 404 };
  if (beta.ended) return { ok: false, status: 403 };
  return { ok: true, beta };
}

export async function getBetaSocialConsent(env, idToken, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const now = deps.now ? deps.now() : Date.now();
  const check = stagingBetaActive(env, now);
  if (!check.ok) return check;
  const access = await deps.authorize(env, idToken, { write: false });
  if (!access.ok) return access;
  const doc = await deps.getPrivateDocument(env, `participants/${access.uid}`);
  const f = fieldsOf(doc);
  const allowed = f.betaSocialConsent === true;
  return {
    ok: true,
    allowed,
    acceptedAt: allowed && typeof f.betaSocialConsentAt === "string" && f.betaSocialConsentAt ? f.betaSocialConsentAt : null,
  };
}

export async function setBetaSocialConsent(env, idToken, body, { dependencies = defaults } = {}) {
  const deps = dependencies;
  const now = deps.now ? deps.now() : Date.now();
  const check = stagingBetaActive(env, now);
  if (!check.ok) return check;
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 || typeof body.allow !== "boolean") {
    return { ok: false, status: 400 };
  }
  const access = await deps.authorize(env, idToken, { write: true });
  if (!access.ok) return access;
  const path = `participants/${access.uid}`;
  const doc = await deps.getPrivateDocument(env, path);
  if (!doc || typeof doc.updateTime !== "string") return { ok: false, status: 404 };
  const f = fieldsOf(doc);
  if (f.accountStatus !== "active") return { ok: false, status: 403 };
  const allow = body.allow;
  const at = new Date(access.now ?? now);
  const fields = allow
    ? { betaSocialConsent: true, betaSocialConsentAt: at, betaSocialConsentUpdatedAt: at }
    : { betaSocialConsent: false, betaSocialConsentAt: "", betaSocialConsentUpdatedAt: at };
  const res = await deps.commitPrivateWrites(env, [
    { mode: "update", path, updateTime: doc.updateTime, fields: deps.firestoreFields(fields) },
  ]);
  if (!res?.committed) return { ok: false, status: 409 };
  return { ok: true, allowed: allow, acceptedAt: allow ? at.toISOString() : null };
}

export async function listAdminBetaSocialConsents(env, idToken, { dependencies = defaults } = {}) {
  const deps = dependencies;
  if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging") return { ok: false, status: 404 };
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  const items = [];
  let pageToken = "";
  for (let page = 0; page < 20; page++) {
    const listed = await deps.listPrivateDocuments(env, "participants", 100, pageToken);
    for (const doc of listed?.documents || []) {
      const f = fieldsOf(doc);
      if (f.betaSocialConsent !== true) continue;
      if (typeof f.usernameLower !== "string" || !f.usernameLower) continue;
      items.push({
        username: f.usernameLower,
        acceptedAt: typeof f.betaSocialConsentAt === "string" && f.betaSocialConsentAt ? f.betaSocialConsentAt : null,
      });
    }
    pageToken = typeof listed?.nextPageToken === "string" ? listed.nextPageToken : "";
    if (!pageToken) break;
  }
  items.sort((a, b) => String(b.acceptedAt || "").localeCompare(String(a.acceptedAt || "")));
  return { ok: true, items };
}
