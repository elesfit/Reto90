/**
 * Trusted account workflows. Do not expose directly as routes until HTTP
 * validation, abuse controls, and integration tests are complete.
 */
import { normalizeUsername, validateRegistrationInput, canAccessEdition, canWriteEdition } from "./account-policy.js";
import {
  createAuthUser, signInWithEmailAndPassword, sendPasswordReset, deleteAuthUser, verifyFirebaseIdToken,
} from "./firebase-auth-rest.js";
import {
  getPrivateDocument, createPrivateDocument, deletePrivateDocument, firestoreFields,
} from "./firestore-rest.js";
import { createFirebaseCustomToken } from "./google-auth.js";

function stringField(document, name) {
  const value = document?.fields?.[name]?.stringValue;
  return typeof value === "string" ? value : null;
}
function assertEditionId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) {
    throw new Error("Invalid server edition configuration");
  }
  return value;
}
function requiredApiKey(env) {
  if (typeof env.FIREBASE_WEB_API_KEY !== "string" || !env.FIREBASE_WEB_API_KEY) {
    throw new Error("Authentication is not configured");
  }
  return env.FIREBASE_WEB_API_KEY;
}

/**
 * Creates Auth identity + private username/email indexes + public participant
 * profile + pending enrollment. The edition ID is server configuration only.
 * A partial failure triggers best-effort compensation and never approves access.
 */
export async function registerParticipant(env, input, { editionId }) {
  const { username, email, password } = validateRegistrationInput(input);
  const safeEditionId = assertEditionId(editionId);
  const apiKey = requiredApiKey(env);
  const auth = await createAuthUser(apiKey, email, password);
  if (!auth.ok) {
    // Never disclose whether an email already exists.
    throw new Error("Registration could not be completed");
  }
  const uid = auth.data?.localId;
  const idToken = auth.data?.idToken;
  if (typeof uid !== "string" || !uid || typeof idToken !== "string" || !idToken) {
    if (typeof idToken === "string" && idToken) {
      try { await deleteAuthUser(apiKey, idToken); } catch { /* manual reconciliation may be required */ }
    }
    throw new Error("Registration could not be completed");
  }

  const usernamePath = `usernames/${username}`;
  const privatePath = `privateAccounts/${uid}`;
  const participantPath = `participants/${uid}`;
  const enrollmentPath = `enrollments/${safeEditionId}_${uid}`;
  const created = [];
  try {
    const reserved = await createPrivateDocument(env, usernamePath, firestoreFields({
      uid, createdAt: new Date(),
    }));
    if (!reserved.created) throw new Error("Registration could not be completed");
    created.push(usernamePath);

    await createPrivateDocument(env, privatePath, firestoreFields({
      email, usernameLower: username, createdAt: new Date(),
    }));
    created.push(privatePath);

    await createPrivateDocument(env, participantPath, firestoreFields({
      usernameLower: username, accountStatus: "active",
      createdAt: new Date(), updatedAt: new Date(),
    }));
    created.push(participantPath);

    await createPrivateDocument(env, enrollmentPath, firestoreFields({
      uid, editionId: safeEditionId, status: "pending", createdAt: new Date(),
    }));
    created.push(enrollmentPath);
    return { ok: true, enrollmentStatus: "pending" };
  } catch {
    // Best effort, reverse order. Auth delete is attempted even if a Firestore
    // cleanup fails; no response includes email, UID, or provider error detail.
    for (const path of created.reverse()) {
      try { await deletePrivateDocument(env, path); } catch { /* reconciliation required */ }
    }
    try { await deleteAuthUser(apiKey, idToken); } catch { /* reconciliation required */ }
    throw new Error("Registration could not be completed");
  }
}

/** Username login never returns the private email address to the browser. */
export async function loginWithUsername(env, usernameInput, password) {
  let username;
  try { username = normalizeUsername(usernameInput); }
  catch { throw new Error("Invalid username or password"); }
  if (typeof password !== "string" || password.length < 1 || password.length > 128) {
    throw new Error("Invalid username or password");
  }
  const apiKey = requiredApiKey(env);
  const index = await getPrivateDocument(env, `usernames/${username}`);
  const uid = stringField(index, "uid");
  if (!uid) throw new Error("Invalid username or password");
  const privateAccount = await getPrivateDocument(env, `privateAccounts/${uid}`);
  const email = stringField(privateAccount, "email");
  if (!email) throw new Error("Invalid username or password");
  const signedIn = await signInWithEmailAndPassword(apiKey, email, password);
  if (!signedIn.ok) throw new Error("Invalid username or password");
  const participant = await getPrivateDocument(env, `participants/${uid}`);
  if (stringField(participant, "accountStatus") !== "active") {
    throw new Error("Invalid username or password");
  }
  const customToken = await createFirebaseCustomToken(env, uid);
  return { ok: true, customToken };
}

/** Always return the same outward result to avoid username/email enumeration. */
export async function requestPasswordReset(env, usernameInput) {
  try {
    const username = normalizeUsername(usernameInput);
    const index = await getPrivateDocument(env, `usernames/${username}`);
    const uid = stringField(index, "uid");
    if (uid) {
      const privateAccount = await getPrivateDocument(env, `privateAccounts/${uid}`);
      const email = stringField(privateAccount, "email");
      if (email) await sendPasswordReset(requiredApiKey(env), email);
    }
  } catch {
    // Deliberately swallow lookup/provider errors for a non-enumerating response.
  }
  return { ok: true, message: "If the account exists, recovery instructions will be sent." };
}


function documentFields(document) {
  const source = document?.fields || {};
  const result = {};
  for (const [key, value] of Object.entries(source)) {
    if (Object.hasOwn(value, "stringValue")) result[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) result[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) result[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "doubleValue")) result[key] = value.doubleValue;
    else if (Object.hasOwn(value, "timestampValue")) result[key] = value.timestampValue;
  }
  return result;
}

/**
 * Server-side gate for sensitive participant operations (e.g. photo upload).
 * The edition ID must come from trusted route/config context, not the body.
 */
export async function authorizeParticipantEdition(env, idToken, editionId, { write = false } = {}) {
  const safeEditionId = assertEditionId(editionId);
  const apiKey = requiredApiKey(env);
  const identity = await verifyFirebaseIdToken(apiKey, idToken);
  if (!identity.ok) return { ok: false, status: 401 };
  const uid = identity.uid;
  const [participantDoc, enrollmentDoc, editionDoc] = await Promise.all([
    getPrivateDocument(env, `participants/${uid}`),
    getPrivateDocument(env, `enrollments/${safeEditionId}_${uid}`),
    getPrivateDocument(env, `editions/${safeEditionId}`),
  ]);
  const account = documentFields(participantDoc);
  const enrollment = documentFields(enrollmentDoc);
  const edition = documentFields(editionDoc);
  // Verify the relationship fields too; do not rely on a coincidentally named doc.
  if (enrollment.uid !== uid || enrollment.editionId !== safeEditionId) {
    return { ok: false, status: 403 };
  }
  const allowed = write
    ? canWriteEdition({ account, enrollment, edition })
    : canAccessEdition({ account, enrollment, edition });
  return allowed ? { ok: true, uid } : { ok: false, status: 403 };
}
