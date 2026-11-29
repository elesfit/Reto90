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
