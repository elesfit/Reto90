/**
 * Comunidad del Reto: muro por grupo, comentarios, «fuerza», amigos,
 * bloqueos y reportes. Solo el Worker lee y escribe (cuenta de servicio);
 * las reglas de Firestore niegan todo acceso directo desde la app.
 *
 * Privacidad: la app nunca recibe un uid. Cada persona se identifica con un
 * handle opaco al azar que se crea cuando activa la comunidad.
 */
import { authorizeCurrentGoal } from "./account-service.js";
import { getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields } from "./firestore-rest.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import {
  cleanText, cleanDisplayName, cleanAudience, cleanPost, isHandle, isDocId,
  postId as makePostId, commentId as makeCommentId, canSee, COMMUNITY_REPORTS_TO_HIDE,
} from "./community-policy.js";

const EDITION_ID = "ELESFIT_90";
export const REVIEW_PATH = `editions/${EDITION_ID}/communityReview`;
/** Clave de la cola: grupo.publicación[.comentario]; los ids ya están validados. */
export function reviewKey(groupId, post, comment) {
  return comment ? `${groupId}.${post}.${comment}` : `${groupId}.${post}`;
}
const FEED_SIZE = 40, COMMENTS_SIZE = 100, LINKS_SIZE = 100;

function randomId(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  return [...bytes].map((b) => abc[b & 63]).join("");
}
const defaults = {
  authorize: authorizeCurrentGoal,
  getPrivateDocument, commitPrivateWrites, listPrivateDocuments, firestoreFields,
  now: () => Date.now(), random: randomId,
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
const groupPath = (groupId) => `editions/${EDITION_ID}/communityGroups/${groupId}`;
const fail = (status) => ({ ok: false, status });

/**
 * Autoriza y carga el perfil de comunidad. `member` exige la comunidad activada.
 * El perfil va en su propio documento: las reglas solo dejan leer
 * participants/{uid} con una lista cerrada de campos y no hay que tocarla.
 */
const memberPath = (uid) => `editions/${EDITION_ID}/communityMembers/${uid}`;
async function context(env, idToken, deps, { write = false, member = true } = {}) {
  const access = await deps.authorize(env, idToken, { write });
  if (!access.ok) return access;
  if (!ALLOWED_GROUP_IDS.includes(access.groupId) || !/^[A-Za-z0-9_-]{1,128}$/.test(access.uid)) return fail(403);
  const profilePath = memberPath(access.uid);
  const [accountDocument, profileDocument] = await Promise.all([
    deps.getPrivateDocument(env, `participants/${access.uid}`), deps.getPrivateDocument(env, profilePath)]);
  if (fieldsOf(accountDocument).accountStatus !== "active") return fail(403);
  const profile = fieldsOf(profileDocument);
  const active = profile.communityConsent === true && profile.groupId === access.groupId &&
    isHandle(profile.communityHandle) && typeof profile.communityDisplayName === "string";
  if (member && !active) return fail(403);
  return { ok: true, uid: access.uid, groupId: access.groupId, G: groupPath(access.groupId),
    profilePath, profileDocument, profile, active };
}

async function listAll(env, deps, path, size, pages = 1) {
  const docs = [];
  let token = "";
  for (let i = 0; i < pages; i++) {
    const page = await deps.listPrivateDocuments(env, path, size, token);
    docs.push(...(page.documents || []));
    token = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!token) break;
  }
  return docs;
}

async function linksOf(env, deps, c) {
  const map = new Map();
  for (const d of await listAll(env, deps, `${c.G}/links/${c.uid}/with`, LINKS_SIZE, 3)) {
    const f = fieldsOf(d);
    map.set(idOf(d), f);
  }
  return map;
}

/** Autores activos con la comunidad prendida; se cachea por pedido. */
function authorCheck(env, deps) {
  const cache = new Map();
  return (uid) => {
    if (!cache.has(uid)) {
      cache.set(uid, Promise.all([deps.getPrivateDocument(env, `participants/${uid}`), deps.getPrivateDocument(env, memberPath(uid))])
        .then(([a, m]) => fieldsOf(a).accountStatus === "active" && fieldsOf(m).communityConsent === true));
    }
    return cache.get(uid);
  };
}

async function visiblePost(env, deps, c, id) {
  if (!isDocId(id)) return { error: fail(400) };
  const path = `${c.G}/posts/${id}`;
  const document = await deps.getPrivateDocument(env, path);
  if (!document?.updateTime) return { error: fail(404) };
  const post = fieldsOf(document);
  const link = post.uid === c.uid ? null
    : fieldsOf(await deps.getPrivateDocument(env, `${c.G}/links/${c.uid}/with/${post.uid}`)).state;
  const authorActive = await authorCheck(env, deps)(post.uid);
  if (!canSee({ post, viewerUid: c.uid, link, authorActive })) return { error: fail(404) };
  return { path, document, post, link };
}

function publicPost(id, p, c, extra = {}) {
  const mine = p.uid === c.uid;
  return {
    id, who: p.who, name: p.displayName, kind: p.kind, ref: p.ref || "", text: p.text || "",
    audience: p.audience, createdAt: p.createdAt || null,
    fuerza: Math.max(0, p.fuerza || 0), comments: Math.max(0, p.comments || 0),
    mine, ...(mine ? { hidden: p.hidden === true } : {}), ...extra,
  };
}

/* ---------- Perfil ---------- */

export async function getCommunityProfile(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { member: false });
  if (!c.ok) return c;
  return c.active
    ? { ok: true, consent: true, handle: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
      audience: c.profile.communityAudience === "amigos" ? "amigos" : "edicion" }
    : { ok: true, consent: false };
}

export async function setCommunityProfile(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || typeof input.consent !== "boolean") throw new Error("Consentimiento inválido");
  const c = await context(env, idToken, deps, { write: true, member: false });
  if (!c.ok) return c;
  const save = (fields) => c.profileDocument?.updateTime
    ? { mode: "update", path: c.profilePath, updateTime: c.profileDocument.updateTime, fields: deps.firestoreFields(fields) }
    : { mode: "create", path: c.profilePath, fields: deps.firestoreFields(fields) };
  if (!input.consent) {
    if (!c.profileDocument) return { ok: true, consent: false };
    const committed = await deps.commitPrivateWrites(env, [save({ communityConsent: false, communityUpdatedAt: new Date(deps.now()) })]);
    return committed.committed ? { ok: true, consent: false } : fail(409);
  }
  const displayName = cleanDisplayName(input.displayName);
  const audience = cleanAudience(input.audience ?? "edicion");
  const handle = isHandle(c.profile.communityHandle) ? c.profile.communityHandle : deps.random(12);
  const writes = [save({ communityConsent: true, communityDisplayName: displayName, groupId: c.groupId,
    communityAudience: audience, communityHandle: handle, communityUpdatedAt: new Date(deps.now()) })];
  if (handle !== c.profile.communityHandle) {
    writes.push({ mode: "create", path: `${c.G}/handles/${handle}`, fields: deps.firestoreFields({ uid: c.uid }) });
  }
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, consent: true, handle, displayName, audience } : fail(409);
}

/* ---------- Muro ---------- */

export async function readCommunityFeed(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const [docs, links] = await Promise.all([
    listAll(env, deps, `${c.G}/posts`, FEED_SIZE * 2 > 100 ? 100 : FEED_SIZE * 2),
    linksOf(env, deps, c),
  ]);
  const active = authorCheck(env, deps);
  const posts = [];
  for (const d of docs) {
    if (posts.length >= FEED_SIZE) break;
    const p = fieldsOf(d), id = idOf(d);
    if (!isDocId(id) || typeof p.uid !== "string") continue;
    const link = links.get(p.uid)?.state;
    if (!canSee({ post: p, viewerUid: c.uid, link, authorActive: p.uid === c.uid || await active(p.uid) })) continue;
    posts.push({ id, p, link });
  }
  const mineFuerza = await Promise.all(posts.map(({ id }) =>
    deps.getPrivateDocument(env, `${c.G}/posts/${id}/fuerza/${c.uid}`).then(Boolean)));
  return { ok: true, posts: posts.map(({ id, p, link }, i) =>
    publicPost(id, p, c, { myFuerza: mineFuerza[i], relation: p.uid === c.uid ? null : link || null })) };
}

export async function createCommunityPost(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const clean = cleanPost(input);
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const now = deps.now(), id = makePostId(now, deps.random(8));
  const fields = {
    uid: c.uid, who: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
    audience: c.profile.communityAudience === "amigos" ? "amigos" : "edicion",
    kind: clean.kind, ref: clean.ref, text: clean.text,
    fuerza: 0, comments: 0, reports: 0, hidden: false, createdAt: new Date(now),
  };
  const committed = await deps.commitPrivateWrites(env, [{ mode: "create", path: `${c.G}/posts/${id}`, fields: deps.firestoreFields(fields) }]);
  if (!committed.committed) return fail(409);
  return { ok: true, post: publicPost(id, { ...fields, createdAt: new Date(now).toISOString() }, c, { myFuerza: false, relation: null }) };
}

export async function deleteCommunityPost(env, idToken, id, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { write: true, member: false });
  if (!c.ok) return c;
  if (!isDocId(id)) return fail(400);
  const path = `${c.G}/posts/${id}`;
  const post = fieldsOf(await deps.getPrivateDocument(env, path));
  if (post.uid !== c.uid) return fail(404);
  const committed = await deps.commitPrivateWrites(env, [{ mode: "delete", path }]);
  return committed.committed ? { ok: true } : fail(409);
}

/* ---------- Comentarios ---------- */

export async function readCommunityComments(env, idToken, id, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  const [docs, links] = await Promise.all([listAll(env, deps, `${seen.path}/comments`, COMMENTS_SIZE), linksOf(env, deps, c)]);
  const active = authorCheck(env, deps);
  const comments = [];
  for (const d of docs) {
    const k = fieldsOf(d), cid = idOf(d), mine = k.uid === c.uid;
    if (!isDocId(cid) || typeof k.uid !== "string") continue;
    const link = links.get(k.uid)?.state;
    if (!mine && (k.hidden === true || link === "bloqueaste" || link === "te-bloqueo" || !await active(k.uid))) continue;
    comments.push({ id: cid, who: k.who, name: k.displayName, text: k.text, createdAt: k.createdAt || null, mine,
      ...(mine ? { hidden: k.hidden === true } : {}) });
  }
  return { ok: true, comments };
}

export async function addCommunityComment(env, idToken, id, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => k !== "text")) throw new Error("Comentario inválido");
  const text = cleanText(input.text);
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  if (seen.post.hidden === true) return fail(403);
  const now = deps.now(), cid = makeCommentId(now, deps.random(8));
  const fields = { uid: c.uid, who: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
    text, reports: 0, hidden: false, createdAt: new Date(now) };
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "create", path: `${seen.path}/comments/${cid}`, fields: deps.firestoreFields(fields) },
    { mode: "update", path: seen.path, updateTime: seen.document.updateTime,
      fields: deps.firestoreFields({ comments: Math.max(0, seen.post.comments || 0) + 1 }) },
  ]);
  if (!committed.committed) return fail(409);
  return { ok: true, comment: { id: cid, who: fields.who, name: fields.displayName, text, createdAt: new Date(now).toISOString(), mine: true, hidden: false } };
}

export async function deleteCommunityComment(env, idToken, id, commentId, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { write: true, member: false });
  if (!c.ok) return c;
  if (!isDocId(id) || !isDocId(commentId)) return fail(400);
  const postPath = `${c.G}/posts/${id}`, path = `${postPath}/comments/${commentId}`;
  const [postDocument, commentDocument] = await Promise.all([deps.getPrivateDocument(env, postPath), deps.getPrivateDocument(env, path)]);
  const comment = fieldsOf(commentDocument), post = fieldsOf(postDocument);
  // Lo borra quien lo escribió o quien es dueño de la publicación.
  if (!commentDocument || (comment.uid !== c.uid && post.uid !== c.uid)) return fail(404);
  const writes = [{ mode: "delete", path }];
  if (postDocument?.updateTime) writes.push({ mode: "update", path: postPath, updateTime: postDocument.updateTime,
    fields: deps.firestoreFields({ comments: Math.max(0, (post.comments || 0) - 1) }) });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true } : fail(409);
}

/* ---------- Fuerza y reportes ---------- */

export async function setCommunityFuerza(env, idToken, id, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input.on !== "boolean" || Object.keys(input).length !== 1) throw new Error("Fuerza inválida");
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  const path = `${seen.path}/fuerza/${c.uid}`;
  const had = Boolean(await deps.getPrivateDocument(env, path));
  const count = Math.max(0, seen.post.fuerza || 0);
  if (had === input.on) return { ok: true, on: had, fuerza: count };
  const next = Math.max(0, count + (input.on ? 1 : -1));
  const committed = await deps.commitPrivateWrites(env, [
    input.on ? { mode: "create", path, fields: deps.firestoreFields({ createdAt: new Date(deps.now()) }) } : { mode: "delete", path },
    { mode: "update", path: seen.path, updateTime: seen.document.updateTime, fields: deps.firestoreFields({ fuerza: next }) },
  ]);
  return committed.committed ? { ok: true, on: input.on, fuerza: next } : fail(409);
}

/** Un reporte por persona; con 3 se oculta solo hasta que el admin lo revise. */
export async function reportCommunityContent(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["post", "comment", "reason"].includes(k))) throw new Error("Reporte inválido");
  const reason = ["ofensivo", "spam", "privacidad", "otro"].includes(input.reason) ? input.reason : "otro";
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, input.post);
  if (seen.error) return seen.error;
  let targetPath = seen.path, target = seen.post, targetDocument = seen.document;
  if (input.comment !== undefined) {
    if (!isDocId(input.comment)) return fail(400);
    targetPath = `${seen.path}/comments/${input.comment}`;
    targetDocument = await deps.getPrivateDocument(env, targetPath);
    if (!targetDocument?.updateTime) return fail(404);
    target = fieldsOf(targetDocument);
  }
  if (target.uid === c.uid) return fail(400);
  // Ya revisado y ocultado por el admin: no vuelve a la cola.
  if (target.moderation === "oculta") return { ok: true, hidden: true };
  const reports = Math.max(0, target.reports || 0) + 1;
  const hide = reports >= COMMUNITY_REPORTS_TO_HIDE;
  const now = new Date(deps.now());
  // Cola de revisión del panel: un documento por contenido reportado.
  const key = reviewKey(c.groupId, seen.path.split("/").pop(), input.comment);
  const queuePath = `${REVIEW_PATH}/${key}`;
  const queueDocument = await deps.getPrivateDocument(env, queuePath);
  const queueFields = deps.firestoreFields({ groupId: c.groupId, post: seen.path.split("/").pop(),
    comment: input.comment || "", type: input.comment ? "comentario" : "publicacion",
    reports, hidden: hide || target.hidden === true, lastReason: reason, updatedAt: now });
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "create", path: `${targetPath}/reports/${c.uid}`, fields: deps.firestoreFields({ reason, createdAt: now }) },
    { mode: "update", path: targetPath, updateTime: targetDocument.updateTime,
      fields: deps.firestoreFields(hide ? { reports, hidden: true, hiddenAt: now, needsReview: true } : { reports, needsReview: true }) },
    queueDocument?.updateTime ? { mode: "update", path: queuePath, updateTime: queueDocument.updateTime, fields: queueFields }
      : { mode: "create", path: queuePath, fields: queueFields },
  ]);
  // Si ya lo había reportado, la creación falla: se responde igual, sin contar dos veces.
  return { ok: true, hidden: committed.committed ? hide : target.hidden === true };
}

/* ---------- Amigos y bloqueos ---------- */

export async function readCommunityFriends(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const people = [];
  for (const [, f] of await linksOf(env, deps, c)) {
    if (!isHandle(f.otherWho) || f.state === "te-bloqueo") continue;
    people.push({ who: f.otherWho, name: f.otherName || "", state: f.state });
  }
  return { ok: true, people };
}

const ACTIONS = { pedir: 1, aceptar: 1, quitar: 1, bloquear: 1, desbloquear: 1 };

export async function changeCommunityRelation(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || !isHandle(input.who) || !Object.hasOwn(ACTIONS, input.action) || Object.keys(input).length !== 2) throw new Error("Relación inválida");
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  if (input.who === c.profile.communityHandle) return fail(400);
  const handle = fieldsOf(await deps.getPrivateDocument(env, `${c.G}/handles/${input.who}`));
  if (typeof handle.uid !== "string" || handle.uid === c.uid) return fail(404);
  const other = handle.uid;
  const otherProfile = fieldsOf(await deps.getPrivateDocument(env, memberPath(other)));
  const otherActive = await authorCheck(env, deps)(other) && otherProfile.groupId === c.groupId;
  const minePath = `${c.G}/links/${c.uid}/with/${other}`, theirsPath = `${c.G}/links/${other}/with/${c.uid}`;
  const [mineDoc, theirsDoc] = await Promise.all([deps.getPrivateDocument(env, minePath), deps.getPrivateDocument(env, theirsPath)]);
  const state = fieldsOf(mineDoc).state || null;
  const now = new Date(deps.now());
  const me = { otherWho: c.profile.communityHandle, otherName: c.profile.communityDisplayName };
  const them = { otherWho: input.who, otherName: otherProfile.communityDisplayName || "" };
  const put = (path, doc, fields) => doc?.updateTime
    ? { mode: "update", path, updateTime: doc.updateTime, fields: deps.firestoreFields({ ...fields, updatedAt: now }) }
    : { mode: "create", path, fields: deps.firestoreFields({ ...fields, updatedAt: now }) };
  const del = (path, doc) => doc ? [{ mode: "delete", path }] : [];
  let writes, result;
  switch (input.action) {
    case "pedir":
      if (!otherActive || state === "bloqueaste" || state === "te-bloqueo") return fail(404);
      if (state === "amigo" || state === "enviada") return { ok: true, state };
      if (state === "recibida") return changeCommunityRelation(env, idToken, { who: input.who, action: "aceptar" }, { dependencies: deps });
      writes = [put(minePath, mineDoc, { ...them, state: "enviada" }), put(theirsPath, theirsDoc, { ...me, state: "recibida" })];
      result = "enviada"; break;
    case "aceptar":
      if (state !== "recibida") return fail(409);
      writes = [put(minePath, mineDoc, { ...them, state: "amigo" }), put(theirsPath, theirsDoc, { ...me, state: "amigo" })];
      result = "amigo"; break;
    case "quitar":
      if (!["amigo", "enviada", "recibida"].includes(state)) return { ok: true, state: state === "bloqueaste" ? state : null };
      writes = [...del(minePath, mineDoc), ...del(theirsPath, theirsDoc)];
      result = null; break;
    case "bloquear":
      if (state === "bloqueaste") return { ok: true, state };
      writes = [put(minePath, mineDoc, { ...them, state: "bloqueaste" }), put(theirsPath, theirsDoc, { ...me, state: "te-bloqueo" })];
      result = "bloqueaste"; break;
    case "desbloquear":
      if (state !== "bloqueaste") return { ok: true, state };
      writes = [...del(minePath, mineDoc), ...del(theirsPath, theirsDoc)];
      result = null; break;
  }
  if (!writes.length) return { ok: true, state: result };
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, state: result } : fail(409);
}
