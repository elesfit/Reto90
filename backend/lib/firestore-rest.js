/**
 * Firestore REST helpers for trusted Worker-only operations.
 * OAuth service-account calls bypass Firestore Security Rules.
 * Never accept arbitrary document paths from a browser request.
 */
import { getGoogleAccessToken, getServiceAccount } from "./google-auth.js";
const PROJECT_ID = "elesfit-90";
const DATABASE_ID = "(default)";
const ROOT = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

export function validateDocumentPath(path) {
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
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  const encodedPath = validateDocumentPath(path);
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new Error("Invalid Firestore fields");
  const segments = encodedPath.split("/");
  const documentId = segments.pop();
  const parentPath = segments.join("/");
  const token = await getGoogleAccessToken(env);
  const url = new URL(`${ROOT}/${parentPath}`);
  url.searchParams.set("documentId", decodeURIComponent(documentId));
  const response = await fetch(url.toString(), {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (response.status === 409) return { created: false };
  if (!response.ok) throw new Error("Firestore backend write failed");
  return { created: true, document: await response.json() };
}
export async function deletePrivateDocument(env, path) {
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${ROOT}/${validateDocumentPath(path)}`, {
    method: "DELETE", headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 404) return { deleted: false };
  if (!response.ok) throw new Error("Firestore backend delete failed");
  return { deleted: true };
}
export function firestoreFields(values) {
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Invalid Firestore values");
  const fields = {};
  for (const [key, value] of Object.entries(values)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key)) throw new Error("Invalid Firestore field");
    if (typeof value === "string") fields[key] = { stringValue: value };
    else if (typeof value === "boolean") fields[key] = { booleanValue: value };
    else if (typeof value === "number" && Number.isFinite(value)) {
      if (Number.isInteger(value) && !Number.isSafeInteger(value)) throw new Error("Unsafe Firestore integer");
      fields[key] = Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
    } else if (value instanceof Date && Number.isFinite(value.getTime())) fields[key] = { timestampValue: value.toISOString() };
    else throw new Error("Unsupported Firestore field value");
  }
  return fields;
}
export async function updatePrivateDocument(env, path, fields) {
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  const encodedPath = validateDocumentPath(path);
  if (!fields || typeof fields !== "object" || Array.isArray(fields) || Object.keys(fields).length === 0) throw new Error("Invalid Firestore fields");
  const token = await getGoogleAccessToken(env);
  const url = new URL(ROOT + "/" + encodedPath);
  for (const key of Object.keys(fields)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key)) throw new Error("Invalid Firestore field");
    url.searchParams.append("updateMask.fieldPaths", key);
  }
  const response = await fetch(url.toString(), {
    method: "PATCH", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!response.ok) throw new Error("Firestore backend update failed");
  return response.json();
}
/**
 * Commit a small, atomic set of fixed-path Firestore writes.
 * Each write is either a conditional update (requires updateTime) or create
 * (requires the document not to exist). This is used for admin state + audit.
 */
export async function commitPrivateWrites(env, writes) {
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  if (!Array.isArray(writes) || writes.length < 1 || writes.length > 10) throw new Error("Invalid Firestore write batch");
  const encoded = writes.map((write) => {
    const path = validateDocumentPath(write.path);
    if (!write.fields || typeof write.fields !== "object" || Array.isArray(write.fields)) throw new Error("Invalid Firestore write fields");
    const name = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${path}`;
    const update = { name, fields: write.fields };
    if (write.mode === "create") return { update, currentDocument: { exists: false } };
    if (write.mode === "update" && typeof write.updateTime === "string" && write.updateTime.length <= 64) {
      const fieldPaths = Object.keys(write.fields);\n      if (!fieldPaths.length || fieldPaths.some((key) => !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key))) throw new Error("Invalid Firestore update mask");\n      return { update, updateMask: { fieldPaths }, currentDocument: { updateTime: write.updateTime } };
    }
    throw new Error("Invalid Firestore write precondition");
  });
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${ROOT}:commit`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: encoded }),
  });
  if (response.status === 409 || response.status === 400) return { committed: false };
  if (!response.ok) throw new Error("Firestore atomic commit failed");
  return { committed: true, result: await response.json() };
}
/** One bounded page from a fixed collection path. */
export async function listPrivateDocuments(env, collectionPath, pageSize = 100, pageToken = "") {
  const parts = typeof collectionPath === "string" ? collectionPath.split("/") : [];
  if (!parts.length || parts.length % 2 !== 1 || parts.some((part) => !part || part === "." || part === ".." || part.length > 150)) throw new Error("Invalid internal Firestore collection path");
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new Error("Invalid Firestore page size");
  if (typeof pageToken !== "string" || pageToken.length > 2048) throw new Error("Invalid Firestore page token");
  if (getServiceAccount(env).project_id !== PROJECT_ID) throw new Error("Firestore project mismatch");
  const token = await getGoogleAccessToken(env);
  const url = new URL(ROOT + "/" + parts.map(encodeURIComponent).join("/"));
  url.searchParams.set("pageSize", String(pageSize));
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  const response = await fetch(url.toString(), { method: "GET", headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error("Firestore backend list failed");
  return response.json();
}
