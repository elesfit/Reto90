/**
 * Revisión de reportes de la comunidad desde el panel de administración.
 * Misma verificación de admin que el resto del panel (claim + allowlist +
 * adminAccess). Cada decisión queda en adminAudit en el mismo commit.
 */
import { authorizeAdministrator } from "./admin-service.js";
import { getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import { isDocId } from "./community-policy.js";
import { REVIEW_PATH, reviewKey } from "./community-service.js";

const EDITION_ID = "ELESFIT_90";
const DECISIONS = { restaurar: "visible", ocultar: "oculta", borrar: "borrada" };
const REASONS = ["ofensivo", "spam", "privacidad", "otro"];
const defaults = {
  authorizeAdmin: authorizeAdministrator, getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields,
  now: () => new Date(), auditId: () => crypto.randomUUID(),
};

function fieldsOf(document) {
  const out = {};
  for (const [key, value] of Object.entries(document?.fields || {})) {
    if (Object.hasOwn(value, "stringValue")) out[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) out[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) out[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "doubleValue")) out[key] = value.doubleValue;
    else if (Object.hasOwn(value, "timestampValue")) out[key] = value.timestampValue;
  }
  return out;
}
const idOf = (document) => String(document?.name || "").split("/").pop();

/** grupo.publicación[.comentario] → rutas fijas; nunca acepta rutas del navegador. */
export function parseReviewKey(key) {
  if (typeof key !== "string" || key.length > 120) return null;
  const [groupId, post, comment, extra] = key.split(".");
  if (extra !== undefined || !ALLOWED_GROUP_IDS.includes(groupId) || !isDocId(post) || (comment !== undefined && !isDocId(comment))) return null;
  const postPath = `editions/${EDITION_ID}/communityGroups/${groupId}/posts/${post}`;
  return { key: reviewKey(groupId, post, comment), groupId, post, comment: comment || null, postPath,
    targetPath: comment ? `${postPath}/comments/${comment}` : postPath };
}

function cleanReason(value) {
  if (typeof value !== "string") throw new Error("Motivo inválido");
  const reason = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (reason.length < 3 || reason.length > 120 || /[<>\u0000-\u001f]/.test(reason)) throw new Error("Motivo inválido");
  return reason;
}

export async function listCommunityReports(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!await deps.authorizeAdmin(env, idToken)) return { ok: false, status: 403 };
  const queue = [];
  let token = "";
  for (let i = 0; i < 3; i++) {
    const page = await deps.listPrivateDocuments(env, REVIEW_PATH, 100, token);
    queue.push(...(page.documents || []));
    token = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!token) break;
  }
  const people = new Map();
  const person = (uid) => {
    if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return Promise.resolve({ name: "", username: "" });
    if (!people.has(uid)) people.set(uid, Promise.all([
      deps.getPrivateDocument(env, `participants/${uid}`), deps.getPrivateDocument(env, `editions/${EDITION_ID}/communityMembers/${uid}`),
    ]).then(([a, m]) => ({ username: fieldsOf(a).usernameLower || "", name: fieldsOf(m).communityDisplayName || "" })));
    return people.get(uid);
  };
  const items = [];
  for (let offset = 0; offset < queue.length; offset += 20) {
    const batch = await Promise.all(queue.slice(offset, offset + 20).map(async (q) => {
      const ref = parseReviewKey(idOf(q));
      if (!ref) return null;
      const meta = fieldsOf(q);
      const [targetDocument, postDocument, reportDocs] = await Promise.all([
        deps.getPrivateDocument(env, ref.targetPath),
        ref.comment ? deps.getPrivateDocument(env, ref.postPath) : null,
        deps.listPrivateDocuments(env, `${ref.targetPath}/reports`, 100, "").then((p) => p.documents || []).catch(() => []),
      ]);
      const target = fieldsOf(targetDocument), post = ref.comment ? fieldsOf(postDocument) : target;
      const reasons = Object.fromEntries(REASONS.map((r) => [r, 0]));
      for (const d of reportDocs) { const r = fieldsOf(d).reason; reasons[REASONS.includes(r) ? r : "otro"] += 1; }
      return {
        key: ref.key, type: ref.comment ? "comentario" : "publicacion", groupId: ref.groupId,
        exists: Boolean(targetDocument), author: await person(target.uid),
        text: target.text || "", kind: post.kind || "", ref: post.ref || "",
        postText: ref.comment ? (post.text || "") : "",
        reports: Number.isInteger(target.reports) ? target.reports : (meta.reports || 0),
        reasons, hidden: target.hidden === true, createdAt: target.createdAt || null, updatedAt: meta.updatedAt || null,
      };
    }));
    items.push(...batch.filter(Boolean));
  }
  items.sort((a, b) => Number(b.hidden) - Number(a.hidden) || b.reports - a.reports || String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return { ok: true, items };
}

export async function resolveCommunityReport(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["key", "decision", "reason"].includes(k))) throw new Error("Pedido inválido");
  const ref = parseReviewKey(input.key);
  if (!ref || !Object.hasOwn(DECISIONS, input.decision)) throw new Error("Pedido inválido");
  const reason = cleanReason(input.reason);
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  const queuePath = `${REVIEW_PATH}/${ref.key}`;
  const [queueDocument, targetDocument] = await Promise.all([deps.getPrivateDocument(env, queuePath), deps.getPrivateDocument(env, ref.targetPath)]);
  if (!queueDocument) return { ok: false, status: 404 };
  const target = fieldsOf(targetDocument), now = deps.now();
  const author = typeof target.uid === "string" ? target.uid : "";
  const authorUsername = author ? fieldsOf(await deps.getPrivateDocument(env, `participants/${author}`)).usernameLower || "" : "";
  const writes = [{ mode: "delete", path: queuePath }];
  const to = targetDocument ? DECISIONS[input.decision] : "borrada";
  if (targetDocument?.updateTime) {
    if (input.decision === "restaurar") {
      writes.push({ mode: "update", path: ref.targetPath, updateTime: targetDocument.updateTime,
        fields: deps.firestoreFields({ hidden: false, needsReview: false, reports: 0, moderation: "restaurada", reviewedAt: now }) });
    } else if (input.decision === "ocultar") {
      writes.push({ mode: "update", path: ref.targetPath, updateTime: targetDocument.updateTime,
        fields: deps.firestoreFields({ hidden: true, needsReview: false, moderation: "oculta", reviewedAt: now }) });
    } else {
      writes.push({ mode: "delete", path: ref.targetPath });
      if (ref.comment) {
        const postDocument = await deps.getPrivateDocument(env, ref.postPath);
        if (postDocument?.updateTime) writes.push({ mode: "update", path: ref.postPath, updateTime: postDocument.updateTime,
          fields: deps.firestoreFields({ comments: Math.max(0, (fieldsOf(postDocument).comments || 0) - 1) }) });
      }
    }
  }
  const audit = { actorUid, action: `community.report.${input.decision}`, editionId: EDITION_ID, groupId: ref.groupId,
    fromStatus: target.hidden === true ? "oculta" : targetDocument ? "visible" : "borrada", toStatus: to, reason, createdAt: now };
  if (author) audit.targetUid = author;
  if (authorUsername) audit.targetUsername = authorUsername;
  writes.push({ mode: "create", path: `adminAudit/${deps.auditId()}`, fields: deps.firestoreFields(audit) });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, key: ref.key, status: to } : { ok: false, status: 409 };
}
