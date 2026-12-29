/**
 * Firebase Authentication Identity Toolkit REST helpers.
 * The Firebase Web API key is public app configuration, not an admin secret.
 */
import { getGoogleAccessToken } from "./google-auth.js";
const IDENTITY_TOOLKIT = "https://identitytoolkit.googleapis.com/v1";
async function postIdentityToolkit(apiKey, endpoint, payload) {
  if (typeof apiKey !== "string" || !apiKey) throw new Error("Firebase Authentication is not configured");
  const response = await fetch(`${IDENTITY_TOOLKIT}/${endpoint}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return { ok: false, errorCode: result?.error?.message || "AUTH_REQUEST_FAILED" };
  return { ok: true, data: result };
}
export async function signInWithEmailAndPassword(apiKey, email, password) {
  return postIdentityToolkit(apiKey, "accounts:signInWithPassword", { email, password, returnSecureToken: true });
}
export async function createAuthUser(apiKey, email, password) {
  return postIdentityToolkit(apiKey, "accounts:signUp", { email, password, returnSecureToken: true });
}
export async function sendPasswordReset(apiKey, email) {
  return postIdentityToolkit(apiKey, "accounts:sendOobCode", { requestType: "PASSWORD_RESET", email });
}
export async function sendEmailVerification(apiKey, idToken) {
  return postIdentityToolkit(apiKey, "accounts:sendOobCode", { requestType: "VERIFY_EMAIL", idToken });
}
/**
 * Identity Toolkit validates the ID token and returns canonical account identity.
 * Do not assume end-user accounts:lookup returns custom claims.
 */
export async function verifyFirebaseIdToken(apiKey, idToken) {
  if (typeof idToken !== "string" || idToken.length < 100 || idToken.length > 10000 ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(idToken)) {
    return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  }
  const result = await postIdentityToolkit(apiKey, "accounts:lookup", { idToken });
  if (!result.ok) return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  const user = result.data?.users?.[0];
  if (!user || typeof user.localId !== "string" || !user.localId ||
      user.localId.length > 128 || user.disabled === true) {
    return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  }
  return { ok: true, uid: user.localId, emailVerified: user.emailVerified === true };
}
/**
 * Extended ID token lookup used by staging Google sign-in routes to inspect
 * verified email, display name, and linked provider IDs.
 */
export async function lookupFirebaseIdToken(apiKey, idToken) {
  if (typeof idToken !== "string" || idToken.length < 100 || idToken.length > 10000 ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(idToken)) {
    return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  }
  const result = await postIdentityToolkit(apiKey, "accounts:lookup", { idToken });
  if (!result.ok) return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  const user = result.data?.users?.[0];
  if (!user || typeof user.localId !== "string" || !user.localId ||
      user.localId.length > 128 || user.disabled === true) {
    return { ok: false, errorCode: "INVALID_ID_TOKEN" };
  }
  const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  const displayName = typeof user.displayName === "string" ? user.displayName.trim() : "";
  const providers = Array.isArray(user.providerUserInfo)
    ? user.providerUserInfo.map((p) => p?.providerId).filter((p) => typeof p === "string")
    : [];
  return {
    ok: true,
    uid: user.localId,
    emailVerified: user.emailVerified === true,
    email,
    displayName,
    providers,
  };
}
/**
 * Read custom claims through a developer-authenticated Identity Toolkit call.
 * The service account must have firebaseauth.users.get on this Firebase project.
 * This avoids relying on undocumented fields in the end-user accounts:lookup response.
 */
export async function getFirebaseAdminClaim(env, uid, { getAccessToken = getGoogleAccessToken, fetchImpl = fetch } = {}) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return false;
  const accessToken = await getAccessToken(env);
  const response = await fetchImpl(`${IDENTITY_TOOLKIT}/accounts:lookup`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ localId: [uid], targetProjectId: env?.FIREBASE_PROJECT_ID || "elesfit-90" }),
  });
  if (!response.ok) throw new Error("Firebase administrator lookup failed");
  const data = await response.json();
  const user = data?.users?.find((item) => item.localId === uid);
  if (!user || user.disabled === true || typeof user.customAttributes !== "string" ||
      user.customAttributes.length > 1000) return false;
  try {
    const claims = JSON.parse(user.customAttributes);
    return Boolean(claims && typeof claims === "object" && !Array.isArray(claims) && claims.admin === true);
  } catch { return false; }
}
/** Delete a newly-created Auth user during registration compensation. */
export async function deleteAuthUser(apiKey, idToken) {
  return postIdentityToolkit(apiKey, "accounts:delete", { idToken });
}

// Solo para reanudar un borrado ya confirmado. Nunca se guarda el token de la persona.
export async function deleteQueuedIdentity(env, uid) {
  const accessToken = await getGoogleAccessToken(env);
  const response = await fetch(`${IDENTITY_TOOLKIT}/projects/${env.FIREBASE_PROJECT_ID}/accounts:delete`, {
    method: "POST", redirect: "manual",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ localId: uid })
  });
  if (response.ok) return;
  const error = await response.json().catch(() => null);
  if (error?.error?.message !== "USER_NOT_FOUND") throw Error("Auth deletion pending");
}
