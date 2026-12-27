/**
 * Google service-account primitives for Cloudflare Workers.
 * Required Worker secret: FIREBASE_SERVICE_ACCOUNT_JSON.
 * Optional environment selector: FIREBASE_PROJECT_ID (defaults to production).
 * Web Crypto only; no Node.js crypto dependency.
 */
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const DATASTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const IDENTITYTOOLKIT_SCOPE = "https://www.googleapis.com/auth/identitytoolkit";
const VISION_SCOPE = "https://www.googleapis.com/auth/cloud-vision";
const STAGING_SERVICE_ACCOUNT = "elesfit-worker-staging@elesfit-90-staging.iam.gserviceaccount.com";
const IDENTITY_TOOLKIT_AUD = "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit";
let cachedAccessToken = null;
let cachedVision = null;
let cachedAccessTokenExpiresAt = 0;
let cachedSigningKeyPromise = null;
let cachedServiceAccount = null;
let cachedServiceAccountSource = null;
function expectedProjectId(env) {
  const mode = env?.ELESFIT_ENVIRONMENT || "production";
  const value = env?.FIREBASE_PROJECT_ID || "elesfit-90";
  if (!["production", "staging"].includes(mode) ||
      typeof value !== "string" || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(value) ||
      (mode === "production" && value !== "elesfit-90") ||
      (mode === "staging" && value !== "elesfit-90-staging")) {
    throw new Error("Server authentication is not configured");
  }
  return value;
}
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function b64urlText(value) { return b64url(new TextEncoder().encode(value)); }
function pemToArrayBuffer(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
export function getServiceAccount(env) {
  const projectId = expectedProjectId(env);
  const source=env?.FIREBASE_SERVICE_ACCOUNT_JSON;
  if(typeof source!=="string"||!source)throw new Error("Server authentication is not configured");
  if (cachedServiceAccount) {
    if (cachedServiceAccount.project_id !== projectId||source!==cachedServiceAccountSource) throw new Error("Server authentication is not configured");
    return cachedServiceAccount;
  }
  let account;
  try { account = JSON.parse(source); } catch { throw new Error("Server authentication is not configured"); }
  if (typeof account.client_email !== "string" || typeof account.private_key !== "string" || account.project_id !== projectId ||
      (projectId === "elesfit-90-staging" && account.client_email !== STAGING_SERVICE_ACCOUNT)) throw new Error("Server authentication is not configured");
  cachedServiceAccount = account;
  cachedServiceAccountSource=source;
  return account;
}
async function signingKey(env) {
  if (!cachedSigningKeyPromise) {
    cachedSigningKeyPromise = crypto.subtle.importKey("pkcs8", pemToArrayBuffer(getServiceAccount(env).private_key),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"])
      .catch((error) => { cachedSigningKeyPromise = null; throw error; });
  }
  return cachedSigningKeyPromise;
}
export async function signServiceAccountJwt(env, claims) {
  const account = getServiceAccount(env);
  const unsigned = b64urlText(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64urlText(JSON.stringify(claims));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", await signingKey(env), new TextEncoder().encode(unsigned));
  return unsigned + "." + b64url(new Uint8Array(signature));
}
async function requestToken(env, scope) {
  const account = getServiceAccount(env);
  const now = Math.floor(Date.now() / 1000);
  const assertion = await signServiceAccountJwt(env, {
    iss: account.client_email, scope,
    aud: TOKEN_ENDPOINT, iat: now, exp: now + 3600,
  });
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  if (!response.ok) throw new Error("Google backend authentication failed");
  const result = await response.json();
  if (typeof result.access_token !== "string" || !Number.isFinite(Number(result.expires_in))) throw new Error("Google backend authentication failed");
  return { token: result.access_token, expiresAt: now + Number(result.expires_in) };
}
export async function getGoogleAccessToken(env) {
  getServiceAccount(env);
  if (cachedAccessToken && Date.now() / 1000 < cachedAccessTokenExpiresAt - 60) return cachedAccessToken;
  const { token, expiresAt } = await requestToken(env, `${DATASTORE_SCOPE} ${IDENTITYTOOLKIT_SCOPE}`);
  cachedAccessToken = token; cachedAccessTokenExpiresAt = expiresAt;
  return token;
}
/** Permiso aparte, solo para revisar fotos: el de la base de datos no cambia. */
export async function getVisionAccessToken(env) {
  getServiceAccount(env);
  if (cachedVision && Date.now() / 1000 < cachedVision.expiresAt - 60) return cachedVision.token;
  cachedVision = await requestToken(env, VISION_SCOPE);
  return cachedVision.token;
}
export async function createFirebaseCustomToken(env, uid) {
  if (typeof uid !== "string" || uid.length < 1 || uid.length > 128) throw new Error("Invalid Firebase UID");
  const account = getServiceAccount(env);
  const now = Math.floor(Date.now() / 1000);
  return signServiceAccountJwt(env, {
    iss: account.client_email, sub: account.client_email, aud: IDENTITY_TOOLKIT_AUD,
    iat: now, exp: now + 300, uid,
  });
}
