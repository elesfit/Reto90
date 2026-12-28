/**
 * Revisión de reportes y aprobación de fotos de la comunidad desde el panel.
 * Misma verificación de admin que el resto del panel (claim + allowlist +
 * adminAccess). Cada decisión queda en adminAudit en el mismo commit.
 */
import { authorizeAdministrator } from "./admin-service.js";
import { getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import { isDocId, isHandle, isChispaId, chispaLive, CHISPA_MS } from "./community-policy.js";
import { REVIEW_PATH, PHOTO_REVIEW_PATH, COMMUNITY_SPACE, SPACE_PATH, photoPath, facePath, reviewKey, fieldsOf, trailPath, cleanupWrite, counterWrite, contentPath, memberPath, handlePath, profileReviewKey } from "./community-service.js";

const EDITION_ID = "ELESFIT_90";
const DECISIONS = { restaurar: "visible", ocultar: "oculta", borrar: "borrada" };
const REASONS = ["ofensivo", "spam", "privacidad", "otro"];
const defaults = {
  authorizeAdmin: authorizeAdministrator, getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields,
  now: () => new Date(), auditId: () => crypto.randomUUID(),
};

const idOf = (document) => String(document?.name || "").split("/").pop();

/** comunidad.publicación[.comentario] → rutas fijas; nunca acepta rutas del navegador. */
export function parseReviewKey(key) {
  if (typeof key !== "string" || key.length > 120) return null;
  const [space, post, comment, extra] = key.split(".");
  if (space === COMMUNITY_SPACE && post === "perfil") return extra === undefined && isHandle(comment) ? { key: profileReviewKey(comment), who: comment } : null;
  if (extra !== undefined || space !== COMMUNITY_SPACE || !isDocId(post) || (comment !== undefined && !isDocId(comment))) return null;
  const postPath = contentPath(post);
  return { key: reviewKey(space, post, comment), post, comment: comment || null, postPath,
    targetPath: comment ? `${postPath}/comments/${comment}` : postPath };
}
const editionOf = (value) => (ALLOWED_GROUP_IDS.includes(value) ? value : "");
function people(env, deps) {
  const cache = new Map();
  return (uid) => {
    if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return Promise.resolve({ name: "", username: "" });
    if (!cache.has(uid)) cache.set(uid, Promise.all([
      deps.getPrivateDocument(env, `participants/${uid}`), deps.getPrivateDocument(env, `editions/${EDITION_ID}/communityMembers/${uid}`),
    ]).then(([a, m]) => ({ username: fieldsOf(a).usernameLower || "", name: fieldsOf(m).communityDisplayName || "" })));
    return cache.get(uid);
  };
}
async function listQueue(env, deps, path) {
  const queue = [];
  let token = "";
  for (let i = 0; i < 3; i++) {
    const page = await deps.listPrivateDocuments(env, path, 100, token);
    queue.push(...(page.documents || []));
    token = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!token) break;
  }
  return { queue, more: Boolean(token) };
}

const listProfileReports = (env, deps, who) => deps.listPrivateDocuments(env, `${handlePath(who)}/reports`, 100, "").then((p) => p.documents || []).catch(() => []);
/** «Borrar» deja el perfil sin foto, presentación ni Instagram; el nombre y las publicaciones siguen. */
async function resolveProfile(env, deps, ref, input, reason, actorUid) {
  const queuePath = `${REVIEW_PATH}/${ref.key}`, queueDocument = await deps.getPrivateDocument(env, queuePath);
  if (!queueDocument) return { ok: false, status: 404 };
  const uid = fieldsOf(await deps.getPrivateDocument(env, handlePath(ref.who))).uid, author = typeof uid === "string" ? uid : "";
  const [member, account, reports] = await Promise.all([author ? deps.getPrivateDocument(env, memberPath(author)) : null, author ? deps.getPrivateDocument(env, `participants/${author}`) : null, listProfileReports(env, deps, ref.who)]);
  const p = fieldsOf(member), now = deps.now(), to = member ? DECISIONS[input.decision] : "borrada", username = fieldsOf(account).usernameLower || "", edition = editionOf(p.groupId);
  const writes = [{ mode: "delete", path: queuePath }];
  if (input.decision !== "restaurar") writes.push({ mode: "delete", path: facePath(ref.who) });
  if (member?.updateTime) writes.push({ mode: "update", path: memberPath(author), updateTime: member.updateTime, fields: deps.firestoreFields({
    introReports: 0, introHidden: input.decision === "ocultar", introModeration: input.decision === "ocultar" ? "oculta" : "", introReviewedAt: now, ...(input.decision === "restaurar" ? {} : { communityFace: "" }),
    ...(input.decision === "borrar" ? { communityBio: "", communityInstagram: "" } : {}) }) });
  // Decidido, se puede volver a reportar si la persona escribe otra cosa. Van aparte: cada commit admite 10 escrituras.
  const old = reports.flatMap((d) => { const path = `${handlePath(ref.who)}/reports/${idOf(d)}`; return [path, trailPath(idOf(d), path)]; });
  for (let i = 0; i < old.length; i += 10) if (!(await deps.commitPrivateWrites(env, old.slice(i, i + 10).map((path) => ({ mode: "delete", path })))).committed) return { ok: false, status: 409 };
  writes.push({ mode: "create", path: `adminAudit/${deps.auditId()}`, fields: deps.firestoreFields({ actorUid, action: `community.report.${input.decision}`, editionId: EDITION_ID, ...(edition ? { groupId: edition } : {}),
    fromStatus: !member ? "borrada" : p.introHidden === true ? "oculta" : "visible", toStatus: to, reason, createdAt: now, ...(author ? { targetUid: author } : {}), ...(username ? { targetUsername: username } : {}) }) });
  return (await deps.commitPrivateWrites(env, writes)).committed ? { ok: true, key: ref.key, status: to } : { ok: false, status: 409 };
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
  const { queue, more } = await listQueue(env, deps, REVIEW_PATH);
  const person = people(env, deps);
  const items = [];
  for (let offset = 0; offset < queue.length; offset += 20) {
    const batch = await Promise.all(queue.slice(offset, offset + 20).map(async (q) => {
      const ref = parseReviewKey(idOf(q));
      if (!ref) return null;
      const meta = fieldsOf(q);
      if (ref.who) {
        const uid = fieldsOf(await deps.getPrivateDocument(env, handlePath(ref.who))).uid, known = typeof uid === "string";
        const [member, docs] = await Promise.all([known ? deps.getPrivateDocument(env, memberPath(uid)) : null, listProfileReports(env, deps, ref.who)]);
        const p = fieldsOf(member), reasons = Object.fromEntries(REASONS.map((r) => [r, 0]));
        for (const d of docs) { const r = fieldsOf(d).reason; reasons[REASONS.includes(r) ? r : "otro"] += 1; }
        return { key: ref.key, type: "perfil", groupId: editionOf(p.groupId || meta.edition), exists: Boolean(member), author: await person(uid), text: `${p.communityFace ? "[Con foto de perfil] " : ""}${p.communityBio || ""}`, instagram: p.communityInstagram || "",
          kind: "", ref: "", postText: "", reports: p.introReports || meta.reports || 0, reasons, hidden: p.introHidden === true, createdAt: null, updatedAt: meta.updatedAt || null };
      }
      const [targetDocument, postDocument, reportDocs] = await Promise.all([
        deps.getPrivateDocument(env, ref.targetPath),
        ref.comment ? deps.getPrivateDocument(env, ref.postPath) : null,
        deps.listPrivateDocuments(env, `${ref.targetPath}/reports`, 100, "").then((p) => p.documents || []).catch(() => []),
      ]);
      const target = fieldsOf(targetDocument), post = ref.comment ? fieldsOf(postDocument) : target;
      const reasons = Object.fromEntries(REASONS.map((r) => [r, 0]));
      for (const d of reportDocs) { const r = fieldsOf(d).reason; reasons[REASONS.includes(r) ? r : "otro"] += 1; }
      return {
        key: ref.key, type: ref.comment ? "comentario" : "publicacion", ...(isChispaId(ref.post) ? { chispa: true } : {}), groupId: editionOf(post.edition || meta.edition),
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
  return { ok: true, items, ...(more ? { more } : {}) };
}

export async function resolveCommunityReport(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["key", "decision", "reason"].includes(k))) throw new Error("Pedido inválido");
  const ref = parseReviewKey(input.key);
  if (!ref || !Object.hasOwn(DECISIONS, input.decision)) throw new Error("Pedido inválido");
  const reason = cleanReason(input.reason);
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  if (ref.who) return resolveProfile(env, deps, ref, input, reason, actorUid);
  const queuePath = `${REVIEW_PATH}/${ref.key}`;
  const [queueDocument, targetDocument] = await Promise.all([deps.getPrivateDocument(env, queuePath), deps.getPrivateDocument(env, ref.targetPath)]);
  if (!queueDocument) return { ok: false, status: 404 };
  const target = fieldsOf(targetDocument), now = deps.now();
  const edition = editionOf(ref.comment ? fieldsOf(await deps.getPrivateDocument(env, ref.postPath)).edition : target.edition);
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
      writes.push({ mode: "delete", path: ref.targetPath },cleanupWrite(deps,ref.post,ref.comment||""));
      if (author) writes.push({ mode: "delete", path: trailPath(author, ref.targetPath) });
      if (ref.comment) {
        const postDocument = await deps.getPrivateDocument(env, ref.postPath), post = fieldsOf(postDocument);
        const clearTop = post.topComment === ref.comment ? { topComment: "", topUid: "", topWho: "", topName: "", topText: "", topFuerza: 0 } : {};
        if (postDocument?.updateTime) writes.push({ mode: "update", path: ref.postPath, updateTime: postDocument.updateTime,
          fields: deps.firestoreFields({ comments: Math.max(0, (post.comments || 0) - 1), ...clearTop }) });
      } else {
        writes.push({ mode: "delete", path: photoPath(ref.post) }, { mode: "delete", path: `${PHOTO_REVIEW_PATH}/${ref.post}` });
      }
    }
  }
  const audit = { actorUid, action: `community.report.${input.decision}`, editionId: EDITION_ID, ...(edition ? { groupId: edition } : {}),
    fromStatus: target.hidden === true ? "oculta" : targetDocument ? "visible" : "borrada", toStatus: to, reason, createdAt: now };
  if (author) audit.targetUid = author;
  if (authorUsername) audit.targetUsername = authorUsername;
  writes.push({ mode: "create", path: `adminAudit/${deps.auditId()}`, fields: deps.firestoreFields(audit) });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, key: ref.key, status: to } : { ok: false, status: 409 };
}

/* ---------- Fotos: se publican solo con aprobación ---------- */

const PHOTO_DECISIONS = { aprobar: "aprobada", rechazar: "rechazada" };

export async function listCommunityPhotos(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!await deps.authorizeAdmin(env, idToken)) return { ok: false, status: 403 };
  const { queue, more } = await listQueue(env, deps, PHOTO_REVIEW_PATH);
  const person = people(env, deps);
  const items = [];
  for (let offset = 0; offset < queue.length; offset += 20) {
    const batch = await Promise.all(queue.slice(offset, offset + 20).map(async (q) => {
      const post = idOf(q);
      if (!isDocId(post)) return null;
      const chispa = isChispaId(post), document = await deps.getPrivateDocument(env, contentPath(post)), p = fieldsOf(document);
      // Una Chispa que venció sin revisarse ya no se ofrece para aprobar.
      if (chispa && !chispaLive(p, new Date(deps.now()).getTime())) return null;
      return { post, ...(chispa ? { chispa: true, until: p.until } : {}), exists: Boolean(document), author: await person(p.uid), text: p.text || "", kind: p.kind || "", ref: p.ref || "",
        audience: p.audience || "", groupId: editionOf(p.edition), createdAt: p.createdAt || fieldsOf(q).createdAt || null };
    }));
    items.push(...batch.filter(Boolean));
  }
  items.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  return { ok: true, items, ...(more ? { more } : {}) };
}

/** La foto pendiente, para verla antes de decidir. */
export async function readCommunityPhotoForReview(env, idToken, post, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!isDocId(post)) throw new Error("Pedido inválido");
  if (!await deps.authorizeAdmin(env, idToken)) return { ok: false, status: 403 };
  const image = fieldsOf(await deps.getPrivateDocument(env, photoPath(post))).image;
  return typeof image === "string" ? { ok: true, image } : { ok: false, status: 404 };
}

export async function decideCommunityPhoto(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["post", "decision", "reason"].includes(k))) throw new Error("Pedido inválido");
  if (!isDocId(input.post) || !Object.hasOwn(PHOTO_DECISIONS, input.decision)) throw new Error("Pedido inválido");
  const reason = input.decision === "aprobar" && (input.reason === undefined || (typeof input.reason === "string" && !input.reason.trim()))
    ? "Foto aprobada" : cleanReason(input.reason);
  const actorUid = await deps.authorizeAdmin(env, idToken);
  if (!actorUid) return { ok: false, status: 403 };
  const queuePath = `${PHOTO_REVIEW_PATH}/${input.post}`, postPath = contentPath(input.post);
  const [queueDocument, postDocument] = await Promise.all([deps.getPrivateDocument(env, queuePath), deps.getPrivateDocument(env, postPath)]);
  if (!queueDocument) return { ok: false, status: 404 };
  const post = fieldsOf(postDocument), now = deps.now(), to = PHOTO_DECISIONS[input.decision];
  const writes = [{ mode: "delete", path: queuePath }];
  if (postDocument?.updateTime) {
    writes.push({ mode: "update", path: postPath, updateTime: postDocument.updateTime, fields: deps.firestoreFields(
      to === "aprobada" ? { photoStatus: to, photoReviewedAt: now, ...(isChispaId(input.post) ? { until: new Date(new Date(now).getTime() + CHISPA_MS) } : {}) } : { photoStatus: to, photoReason: reason, photoReviewedAt: now }) });
  }
  // Una foto rechazada no se guarda.
  if (to === "rechazada" || !postDocument) writes.push({ mode: "delete", path: photoPath(input.post) });
  const author = typeof post.uid === "string" ? post.uid : "";
  const username = author ? fieldsOf(await deps.getPrivateDocument(env, `participants/${author}`)).usernameLower || "" : "";
  // Suma a la insignia Foto aprobada del autor.
  if (to === "aprobada" && postDocument && author) {
    const memberDocument = await deps.getPrivateDocument(env, memberPath(author));
    if (memberDocument?.updateTime) writes.push(counterWrite(deps, memberPath(author), memberDocument, { photosApproved: 1 }));
  }
  const edition = editionOf(post.edition);
  const audit = { actorUid, action: `community.photo.${input.decision}`, editionId: EDITION_ID, ...(edition ? { groupId: edition } : {}),
    fromStatus: "pendiente", toStatus: postDocument ? to : "borrada", reason, createdAt: now,
    ...(author ? { targetUid: author } : {}), ...(username ? { targetUsername: username } : {}) };
  writes.push({ mode: "create", path: `adminAudit/${deps.auditId()}`, fields: deps.firestoreFields(audit) });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, post: input.post, status: postDocument ? to : "borrada" } : { ok: false, status: 409 };
}
