/**
 * Firestore REST helpers for trusted Worker-only operations.
 * OAuth service-account calls bypass Firestore Security Rules.
 * Never accept arbitrary document paths from a browser request.
 */
import { getGoogleAccessToken, getServiceAccount } from "./google-auth.js";
const PROJECT_ID = "elesfit-90";
const DATABASE_ID = "(default)";
const ROOT = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
function validateDocumentPath(path) {
  if (typeof path !== "string" || path.length > 512 || path.startsWith("/") ||
      path.endsWith("/") || path.split("/").length % 2 !== 0 ||
      path.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid internal Firestore document path");
  }
  return path.split("/").map(encodeURIComponent).join("/");
}
async function firestoreRequest(env, path, options = {}) {
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${ROOT}/${validateDocumentPath(path)}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Firestore backend request failed");
  if (response.status === 204) return { ok: true };
  return response.json();
}
export async function getPrivateDocument(env, path) {
  return firestoreRequest(env, path, { method: "GET" });
}
export async function createPrivateDocument(env, path, fields) {
  const encodedPath = validateDocumentPath(path);
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${ROOT}/${encodedPath}?currentDocument.exists=false`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (response.status === 409 || response.status === 412) return { created: false };
  if (!response.ok) throw new Error("Firestore backend write failed");
  return { created: true, document: await response.json() };
}
