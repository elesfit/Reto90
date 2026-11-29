/**
 * Firebase Authentication Identity Toolkit REST helpers.
 * The Firebase Web API key is public app configuration, not an admin secret.
 */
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
 * Delegate Firebase ID-token validation to Identity Toolkit instead of
 * implementing certificate/JWT verification in the Worker. The endpoint
 * validates the ID token and returns the canonical Firebase localId.
 * Callers must still enforce account/enrollment state in Firestore.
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


/** Delete a newly-created Auth user during registration compensation. */
export async function deleteAuthUser(apiKey, idToken) {
  return postIdentityToolkit(apiKey, "accounts:delete", { idToken });
}
