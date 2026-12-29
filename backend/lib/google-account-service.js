/**
 * Staging-only Google Sign-In account workflows.
 *
 * Security invariants:
 * - Strictly restricted to staging (`ELESFIT_ENVIRONMENT === "staging"` and
 *   `FIREBASE_PROJECT_ID === "elesfit-90-staging"`). Production always returns 404.
 * - Existing email/password accounts (participants/{uid} without `googleLinkedAt`)
 *   ALWAYS require current-password confirmation before Google sign-in is accepted,
 *   even when Google reports a verified email.
 * - New Google users still go through explicit username selection, mandatory legal
 *   acceptance, and pending enrollment approval by Leandro.
 */
import { normalizeUsername, CURRENT_LEGAL_VERSION } from "./account-policy.js";
import { lookupFirebaseIdToken, signInWithEmailAndPassword } from "./firebase-auth-rest.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const PRODUCTION_FIREBASE_API_KEY = "AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk";

function normalizeVerifiedEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

const defaults = {
  lookupFirebaseIdToken,
  signInWithEmailAndPassword,
  getPrivateDocument,
  commitPrivateWrites,
  firestoreFields,
  now: () => new Date(),
};

function stringField(document, name) {
  const value = document?.fields?.[name]?.stringValue;
  return typeof value === "string" ? value : "";
}
function timestampField(document, name) {
  const value = document?.fields?.[name]?.timestampValue;
  return typeof value === "string" ? value : "";
}
function assertEditionId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
    throw new Error("Invalid server edition configuration");
  }
  return value;
}

export function isStagingGoogleAuthEnabled(env) {
  const apiKey = env?.FIREBASE_WEB_API_KEY;
  return (
    env?.ELESFIT_ENVIRONMENT === "staging" &&
    env?.FIREBASE_PROJECT_ID === "elesfit-90-staging" &&
    typeof apiKey === "string" &&
    apiKey.length > 0 &&
    apiKey !== PRODUCTION_FIREBASE_API_KEY
  );
}

/**
 * Inspect whether a Google-authenticated Firebase user:
 * - needs to finish registration (`needs-registration`)
 * - belongs to an existing password account not yet linked (`requires-password-link`)
 * - already has a Google-linked active ELESFIT account (`ready`)
 */
export async function getGoogleAuthStatus(env, idToken, { dependencies = defaults } = {}) {
  if (!isStagingGoogleAuthEnabled(env)) return { ok: false, status: 404 };
  const deps = dependencies;
  const identity = await deps.lookupFirebaseIdToken(env.FIREBASE_WEB_API_KEY, idToken);
  if (!identity?.ok) return { ok: false, status: 401 };
  if (identity.emailVerified !== true || !identity.email) return { ok: false, status: 403 };

  const uid = identity.uid;
  const [participantDoc, privateDoc] = await Promise.all([
    deps.getPrivateDocument(env, `participants/${uid}`),
    deps.getPrivateDocument(env, `privateAccounts/${uid}`),
  ]);

  if (!participantDoc) {
    return {
      ok: true,
      status: "needs-registration",
      email: identity.email,
      displayName: identity.displayName || "",
    };
  }
  if (stringField(participantDoc, "accountStatus") !== "active") {
    return { ok: false, status: 403 };
  }
  if (!privateDoc) return { ok: false, status: 403 };
  if (timestampField(privateDoc, "googleLinkedAt")) {
    return { ok: true, status: "ready" };
  }
  // Existing password account: MUST confirm current password before Google is accepted.
  return { ok: true, status: "requires-password-link" };
}

/**
 * Confirms the participant knows their current password before linking Google
 * to an existing email/password account (preserving the exact same UID, progress,
 * enrollment, and ranking).
 */
export async function confirmGoogleAccountLink(env, idToken, input, { dependencies = defaults } = {}) {
  if (!isStagingGoogleAuthEnabled(env)) return { ok: false, status: 404 };
  const deps = dependencies;
  const password = typeof input?.password === "string" ? input.password : "";
  if (password.length < 1 || password.length > 128) return { ok: false, status: 400 };

  const identity = await deps.lookupFirebaseIdToken(env.FIREBASE_WEB_API_KEY, idToken);
  if (!identity?.ok) return { ok: false, status: 401 };
  if (identity.emailVerified !== true) return { ok: false, status: 403 };

  const uid = identity.uid;
  const [participantDoc, privateDoc] = await Promise.all([
    deps.getPrivateDocument(env, `participants/${uid}`),
    deps.getPrivateDocument(env, `privateAccounts/${uid}`),
  ]);
  if (!participantDoc || stringField(participantDoc, "accountStatus") !== "active") {
    return { ok: false, status: 403 };
  }
  const email = stringField(privateDoc, "email");
  if (!privateDoc || !email || typeof privateDoc.updateTime !== "string") {
    return { ok: false, status: 403 };
  }

  const signedIn = await deps.signInWithEmailAndPassword(env.FIREBASE_WEB_API_KEY, email, password);
  if (!signedIn?.ok || signedIn.data?.localId !== uid) {
    return { ok: false, status: 401 };
  }

  if (timestampField(privateDoc, "googleLinkedAt")) {
    return { ok: true, linked: true };
  }

  const now = deps.now ? deps.now() : new Date();
  const committed = await deps.commitPrivateWrites(env, [
    {
      mode: "update",
      path: `privateAccounts/${uid}`,
      updateTime: privateDoc.updateTime,
      fields: deps.firestoreFields({ googleLinkedAt: now }),
    },
  ]);
  if (!committed?.committed) return { ok: false, status: 409 };
  return { ok: true, linked: true };
}

/**
 * Completes registration for a brand-new Google-authenticated user in staging.
 * Requires a unique username and explicit acceptance of current legal terms.
 * Never overwrites an existing participant document.
 */
export async function registerGoogleParticipant(env, idToken, input, { editionId, dependencies = defaults } = {}) {
  if (!isStagingGoogleAuthEnabled(env)) return { ok: false, status: 404 };
  const deps = dependencies;
  const safeEditionId = assertEditionId(editionId);

  let username;
  try { username = normalizeUsername(input?.username); }
  catch { return { ok: false, status: 400 }; }
  if (input?.legalAccepted !== true || input?.legalVersion !== CURRENT_LEGAL_VERSION) {
    return { ok: false, status: 400, reason: "legal-acceptance-required" };
  }

  const identity = await deps.lookupFirebaseIdToken(env.FIREBASE_WEB_API_KEY, idToken);
  if (!identity?.ok) return { ok: false, status: 401 };
  if (identity.emailVerified !== true) return { ok: false, status: 403 };
  const email = normalizeVerifiedEmail(identity.email);
  if (!email) return { ok: false, status: 403 };

  const uid = identity.uid;
  const existing = await deps.getPrivateDocument(env, `participants/${uid}`);
  if (existing) return { ok: false, status: 409 };

  const now = deps.now ? deps.now() : new Date();
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "create", path: `usernames/${username}`, fields: deps.firestoreFields({ uid, createdAt: now }) },
    {
      mode: "create",
      path: `privateAccounts/${uid}`,
      fields: deps.firestoreFields({
        email,
        usernameLower: username,
        createdAt: now,
        legalAcceptedAt: now,
        legalVersion: CURRENT_LEGAL_VERSION,
        googleLinkedAt: now,
      }),
    },
    {
      mode: "create",
      path: `participants/${uid}`,
      fields: deps.firestoreFields({ usernameLower: username, accountStatus: "active", createdAt: now, updatedAt: now }),
    },
    {
      mode: "create",
      path: `enrollments/${safeEditionId}_${uid}`,
      fields: deps.firestoreFields({ uid, editionId: safeEditionId, status: "pending", createdAt: now }),
    },
  ]);
  if (!committed?.committed) return { ok: false, status: 409 };
  return { ok: true, enrollmentStatus: "pending" };
}
