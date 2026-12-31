/**
 * Firestore REST helpers for trusted Worker-only operations.
 * OAuth service-account calls bypass Firestore Security Rules.
 * Never accept arbitrary document paths from a browser request.
 */
import { getGoogleAccessToken, getServiceAccount } from "./google-auth.js";
const DATABASE_ID = "(default)";
function firestoreContext(env) {
  const projectId = env?.FIREBASE_PROJECT_ID || "elesfit-90";
  if (typeof projectId !== "string" || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) || getServiceAccount(env).project_id !== projectId) {
    throw new Error("Firestore project mismatch");
  }
  return { projectId, root: `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${DATABASE_ID}/documents` };
}

export function validateDocumentPath(path) {
  if (typeof path !== "string" || path.length > 512 || path.startsWith("/") ||
      path.endsWith("/") || path.split("/").length % 2 !== 0 ||
      path.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error("Invalid internal Firestore document path");
  }
  return path.split("/").map(encodeURIComponent).join("/");
}
async function firestoreRequest(env, path, options = {}) {
  const { root } = firestoreContext(env);
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${root}/${validateDocumentPath(path)}`, {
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
  const { root } = firestoreContext(env);
  const encodedPath = validateDocumentPath(path);
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new Error("Invalid Firestore fields");
  const segments = encodedPath.split("/");
  const documentId = segments.pop();
  const parentPath = segments.join("/");
  const token = await getGoogleAccessToken(env);
  const url = new URL(`${root}/${parentPath}`);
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
  const { root } = firestoreContext(env);
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${root}/${validateDocumentPath(path)}`, {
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
    else if (value instanceof Uint8Array && value.length <= 900 * 1024) {
      let binary = "";
      for (let i = 0; i < value.length; i += 0x8000) binary += String.fromCharCode(...value.subarray(i, i + 0x8000));
      fields[key] = { bytesValue: btoa(binary) };
    } else throw new Error("Unsupported Firestore field value");
  }
  return fields;
}
export async function updatePrivateDocument(env, path, fields) {
  const { root } = firestoreContext(env);
  const encodedPath = validateDocumentPath(path);
  if (!fields || typeof fields !== "object" || Array.isArray(fields) || Object.keys(fields).length === 0) throw new Error("Invalid Firestore fields");
  const token = await getGoogleAccessToken(env);
  const url = new URL(root + "/" + encodedPath);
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
 * Supports conditional updates, conditional creates, and snapshot deletion.
 * A deletion can be paired with a conditional profile update in one commit.
 */
export async function commitPrivateWrites(env, writes) {
  const { root } = firestoreContext(env);
  if (!Array.isArray(writes) || writes.length < 1 || writes.length > 10) throw new Error("Invalid Firestore write batch");
  const encoded = writes.map((write) => {
    const path = validateDocumentPath(write.path);
    const name = `projects/${firestoreContext(env).projectId}/databases/${DATABASE_ID}/documents/${path}`;
    if (write.mode === "delete") return { delete:name, ...(write.updateTime ? {currentDocument:{updateTime:write.updateTime}} : {}) };
    if (!write.fields || typeof write.fields !== "object" || Array.isArray(write.fields)) throw new Error("Invalid Firestore write fields");
    const update = { name, fields: write.fields };
    if (write.mode === "create") return { update, currentDocument: { exists: false } };
    if (write.mode === "update" && typeof write.updateTime === "string" && write.updateTime.length <= 64) {
      // Masked fields absent from the document are deleted by Firestore.
      const removed = write.deleteFields ?? [];
      if (!Array.isArray(removed) || removed.some(key => typeof key !== "string" || Object.hasOwn(write.fields, key))) throw new Error("Invalid Firestore field deletion");
      const fieldPaths = [...Object.keys(write.fields), ...removed];
      if (!fieldPaths.length || fieldPaths.some((key) => !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key))) throw new Error("Invalid Firestore update mask");
      return { update, updateMask: { fieldPaths }, currentDocument: { updateTime: write.updateTime } };
    }
    throw new Error("Invalid Firestore write precondition");
  });
  const token = await getGoogleAccessToken(env);
  const response = await fetch(`${root}:commit`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: encoded }),
  });
  if (response.status === 409 || response.status === 412 || response.status === 400) return { committed: false };
  if (!response.ok) throw new Error("Firestore atomic commit failed");
  return { committed: true, result: await response.json() };
}
/** One bounded page from a fixed collection path. */
export async function listPrivateDocuments(env, collectionPath, pageSize = 100, pageToken = "", showMissing = false) {
  const parts = typeof collectionPath === "string" ? collectionPath.split("/") : [];
  if (!parts.length || parts.length % 2 !== 1 || parts.some((part) => !part || part === "." || part === ".." || part.length > 150)) throw new Error("Invalid internal Firestore collection path");
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new Error("Invalid Firestore page size");
  if (typeof pageToken !== "string" || pageToken.length > 2048) throw new Error("Invalid Firestore page token");
  const { root } = firestoreContext(env);
  const token = await getGoogleAccessToken(env);
  const url = new URL(root + "/" + parts.map(encodeURIComponent).join("/"));
  url.searchParams.set("pageSize", String(pageSize));
  if(showMissing===true)url.searchParams.set("showMissing","true");
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  const response = await fetch(url.toString(), { method: "GET", headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error("Firestore backend list failed");
  return response.json();
}

/**
 * One bounded, name-ordered page that starts right after a known document id,
 * optionally only where one string field matches. Used to reach old content
 * without reading everything newer. Both forms use Firestore's automatic indexes.
 */
export async function queryPrivateDocuments(env, collectionPath, { after = "", limit = 100, equal = null } = {}) {
  const parts = typeof collectionPath === "string" ? collectionPath.split("/") : [];
  if (!parts.length || parts.length % 2 !== 1 || parts.some((part) => !part || part === "." || part === ".." || part.length > 150)) throw new Error("Invalid internal Firestore collection path");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid Firestore query size");
  if (typeof after !== "string" || (after && !/^[A-Za-z0-9_-]{1,150}$/.test(after))) throw new Error("Invalid Firestore query cursor");
  if (equal && (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(equal.field) || typeof equal.value !== "string")) throw new Error("Invalid Firestore query filter");
  const { root, projectId } = firestoreContext(env);
  const token = await getGoogleAccessToken(env);
  const parent = parts.slice(0, -1).map(encodeURIComponent).join("/");
  const response = await fetch(`${root}${parent ? `/${parent}` : ""}:runQuery`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ structuredQuery: {
      from: [{ collectionId: parts.at(-1) }],
      ...(equal ? { where: { fieldFilter: { field: { fieldPath: equal.field }, op: "EQUAL", value: { stringValue: equal.value } } } } : {}),
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      ...(after ? { startAt: { values: [{ referenceValue: `projects/${projectId}/databases/${DATABASE_ID}/documents/${collectionPath}/${after}` }], before: false } } : {}),
      limit,
    } }),
  });
  if (!response.ok) throw new Error("Firestore query failed");
  return { documents: (await response.json()).flatMap((row) => (row.document ? [row.document] : [])) };
}

async function runFirestoreQuery(env, collectionPath, action, body) {
  const parts = typeof collectionPath === "string" ? collectionPath.split("/") : [];
  if (!parts.length || parts.length % 2 !== 1 || parts.some((part) => !part || part === "." || part === ".." || part.length > 150)) throw new Error("Invalid internal Firestore collection path");
  const { root } = firestoreContext(env);
  const token = await getGoogleAccessToken(env), parent = parts.slice(0, -1).map(encodeURIComponent).join("/");
  const response = await fetch(`${root}${parent ? `/${parent}` : ""}:${action}`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body([{ collectionId: parts.at(-1) }])),
  });
  if (!response.ok) throw new Error("Firestore query failed");
  return response.json();
}
const FIELD_NAME = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
/**
 * Documents ordered by a text field and starting with `prefix` (empty: all that have the field).
 * `after` is `{ value, id }` of the last one seen. Range and order use the same field, so the
 * automatic index is enough.
 */
export async function prefixPrivateDocuments(env, collectionPath, { field, prefix = "", after = null, limit = 30 } = {}) {
  if (!FIELD_NAME.test(field || "") || typeof prefix !== "string" || prefix.length > 100 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid Firestore query filter");
  if (after && (typeof after.value !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(after.id || ""))) throw new Error("Invalid Firestore query cursor");
  const { projectId } = firestoreContext(env), fieldPath = { fieldPath: field };
  const limitOf = (op, stringValue) => ({ fieldFilter: { field: fieldPath, op, value: { stringValue } } });
  const rows = await runFirestoreQuery(env, collectionPath, "runQuery", (from) => ({ structuredQuery: {
    from,
    ...(prefix ? { where: { compositeFilter: { op: "AND", filters: [limitOf("GREATER_THAN_OR_EQUAL", prefix), limitOf("LESS_THAN", `${prefix}\uf8ff`)] } } } : {}),
    orderBy: [{ field: fieldPath, direction: "ASCENDING" }, { field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
    ...(after ? { startAt: { values: [{ stringValue: after.value }, { referenceValue: `projects/${projectId}/databases/${DATABASE_ID}/documents/${collectionPath}/${after.id}` }], before: false } } : {}),
    limit,
  } }));
  return { documents: rows.flatMap((row) => (row.document ? [row.document] : [])) };
}
/** How many documents have one of these values in a text field, without reading them. */
export async function countPrivateDocuments(env, collectionPath, { field, values } = {}) {
  if (!FIELD_NAME.test(field || "") || !Array.isArray(values) || !values.length || values.length > 10 || values.some((v) => typeof v !== "string")) throw new Error("Invalid Firestore query filter");
  const rows = await runFirestoreQuery(env, collectionPath, "runAggregationQuery", (from) => ({ structuredAggregationQuery: {
    structuredQuery: { from, where: { fieldFilter: { field: { fieldPath: field }, op: "IN", value: { arrayValue: { values: values.map((stringValue) => ({ stringValue })) } } } } },
    aggregations: [{ alias: "total", count: {} }],
  } }));
  const total = Number(rows.find((row) => row.result)?.result.aggregateFields?.total?.integerValue);
  if (!Number.isInteger(total) || total < 0) throw new Error("Firestore query failed");
  return total;
}

/**
 * Read many fixed-path documents in one request per 100, so a large group does
 * not exhaust the Worker's subrequest limit. Returns Map(path -> document|null)
 * and fails closed if Firestore omits any requested document.
 */
export async function batchGetPrivateDocuments(env, paths, fieldPaths = null) {
  const { root, projectId } = firestoreContext(env);
  if (!Array.isArray(paths) || paths.length > 2000 || new Set(paths).size !== paths.length) throw new Error("Invalid Firestore batch read");
  if (fieldPaths !== null && (!Array.isArray(fieldPaths) || !fieldPaths.length || fieldPaths.some((k) => !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k)))) throw new Error("Invalid Firestore read mask");
  const names = new Map(paths.map((path) => { validateDocumentPath(path); return [`projects/${projectId}/databases/${DATABASE_ID}/documents/${path}`, path]; }));
  const found = new Map(), all = [...names.keys()];
  const token = all.length ? await getGoogleAccessToken(env) : null;
  for (let i = 0; i < all.length; i += 100) {
    const response = await fetch(`${root}:batchGet`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ documents: all.slice(i, i + 100), ...(fieldPaths ? { mask: { fieldPaths } } : {}) }),
    });
    if (!response.ok) throw new Error("Firestore batch read failed");
    for (const item of await response.json()) {
      const name = item.found?.name ?? item.missing;
      if (names.has(name)) found.set(names.get(name), item.found ?? null);
    }
  }
  if (found.size !== paths.length) throw new Error("Incomplete Firestore batch read");
  return found;
}
