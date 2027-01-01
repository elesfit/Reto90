/**
 * Comunidad del Reto: un muro único para toda la comunidad ELESFIT (todas las
 * ediciones), comentarios con «fuerza», fotos con aprobación, destacados,
 * insignias, seguidores, bloqueos y reportes. Solo el Worker lee y escribe
 * (cuenta de servicio); las reglas de Firestore niegan todo acceso directo.
 *
 * Privacidad: la app nunca recibe un uid. Cada persona se identifica con un
 * handle opaco al azar que se crea cuando activa la comunidad.
 * Las insignias de comunidad no suman puntos EPS ni tocan el ranking.
 */
import { authorizeCurrentGoal } from "./account-service.js";
import { batchGetPrivateDocuments, getPrivateDocument, commitPrivateWrites, listPrivateDocuments, queryPrivateDocuments, prefixPrivateDocuments, countPrivateDocuments, firestoreFields } from "./firestore-rest.js";
import { ALLOWED_GROUP_IDS } from "./admin-policy.js";
import { sanitizeInitialJpeg } from "./initial-photo-service.js";
import { reviewPhoto } from "./photo-review.js";
import {
  cleanText, cleanDisplayName, cleanAudience, cleanPost, knownTemplate, isHandle, isDocId, decodePhoto,
  postId as makePostId, chispaId, isChispaId, chispaCreatedAt, chispaLive, CHISPA_MS, CHISPA_WAIT_MS, CHISPAS_ACTIVE_MAX, commentId as makeCommentId, canSee, COMMUNITY_REPORTS_TO_HIDE, COMMUNITY_BADGES, badgeFlag, cleanLook, lookOf, prizesOf, searchName, cleanBio, cleanInstagram, INSTAGRAM_VIEWERS, instagramViewers,
  FEATURED_COMMENT_MIN, FEATURED_COMMENT_BADGE, FEATURED_WEEK_MIN, REACTIONS, QUOTE_MAX, reactionCounts, reactionOf, shiftReaction, weekStart, weekKey, WEEK_MS,
} from "./community-policy.js";

const EDITION_ID = "ELESFIT_90";
/** Un solo espacio para todas las ediciones: quien llega después ve lo de antes. */
export const COMMUNITY_SPACE = "comunidad";
export const SPACE_PATH = `editions/${EDITION_ID}/communityGroups/${COMMUNITY_SPACE}`;
export const REVIEW_PATH = `editions/${EDITION_ID}/communityReview`;
export const PHOTO_REVIEW_PATH = `editions/${EDITION_ID}/communityPhotoReview`;
export const photoPath = (post) => `${SPACE_PATH}/photos/${post}`;
export const facePath = (who) => `${SPACE_PATH}/faces/${who}`;
/** Dónde vive una publicación: las del muro y las Chispas van separadas, así las de 24 horas no tapan el muro. */
export const CHISPAS_PATH = `${SPACE_PATH}/chispas`;
export const contentPath = (id) => (isChispaId(id) ? `${CHISPAS_PATH}/${id}` : `${SPACE_PATH}/posts/${id}`);
/** Quien sale de la comunidad queda acá; a los 30 días se borra todo lo suyo. */
export const LEAVING_PATH = `editions/${EDITION_ID}/communityLeaving`;
export const CLEANUP_PATH = `editions/${EDITION_ID}/communityCleanup`;
// Enqueue in the same commit as removal of a visible parent. Firestore
// does not cascade deletes; a scheduled worker must drain descendants.
export function cleanupWrite(deps, post, comment = "") {
  return {mode:"create",path:`${CLEANUP_PATH}/${reviewKey(COMMUNITY_SPACE,post,comment)}`,
    fields:deps.firestoreFields({post,comment})};
}
/**
 * Índice de lo que cada persona escribió (publicaciones, comentarios, fuerza y
 * reportes), para poder borrarlo entero sin recorrer todo el muro.
 */
export const trailPath = (uid, path) => `editions/${EDITION_ID}/communityMembers/${uid}/trail/${path.slice(SPACE_PATH.length + 1).replaceAll("/", "~")}`;
const trail = (deps, uid, path, type) => ({ mode: "create", path: trailPath(uid, path), fields: deps.firestoreFields({ path, type }) });
const untrail = (uid, path) => ({ mode: "delete", path: trailPath(uid, path) });
/** Clave de la cola: espacio.publicación[.comentario]; los ids ya están validados. */
export function reviewKey(space, post, comment) {
  return comment ? `${space}.${post}.${comment}` : `${space}.${post}`;
}
/** Reportes al perfil (nombre y presentación): cuelgan del identificador público, no del uid. */
export const handlePath = (who) => `${SPACE_PATH}/handles/${who}`;
export const profileReviewKey = (who) => `${COMMUNITY_SPACE}.perfil.${who}`;
/** Lo que la persona escribió de sí misma, para su propia pantalla. */
const ownIntro = (p) => ({ bio: p.communityBio || "", instagram: p.communityInstagram || "", instagramViewers: instagramViewers(p.communityInstagramViewers), introHidden: p.introHidden === true });
/** Lo mismo, visto por otra persona. Oculto por reportes, no lo ve nadie más. */
function introFor(p, mine, link) {
  if (p.introHidden === true && !mine) return { bio: "", instagram: "" };
  const v = instagramViewers(p.communityInstagramViewers), ig = mine || v === "comunidad" || (v === "amigos" && link === "amigo");
  return { bio: p.communityBio || "", instagram: ig ? p.communityInstagram || "" : "" };
}
const PERSON_POSTS = 30;
// Se leen hasta 100 para saber cuáles puede ver esta persona y cuál es la destacada; al celular viajan de a 15. Las más viejas se leen de a 30.
const FEED_SIZE = 15, OLDER_SCAN = 30, SCAN_SIZE = 100, COMMENTS_SIZE = 100, LINKS_SIZE = 100, LINKS_PAGES = 20, PEOPLE_SIZE = 30;

function randomId(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  return [...bytes].map((b) => abc[b & 63]).join("");
}
const defaults = {
  authorize: authorizeCurrentGoal,
  getPrivateDocument, batchGetPrivateDocuments, commitPrivateWrites, listPrivateDocuments, queryPrivateDocuments, prefixPrivateDocuments, countPrivateDocuments, firestoreFields,
  now: () => Date.now(), random: randomId, reviewPhoto,
};

export function fieldsOf(document) {
  const out = {};
  for (const [key, value] of Object.entries(document?.fields || {})) {
    if (Object.hasOwn(value, "stringValue")) out[key] = value.stringValue;
    else if (Object.hasOwn(value, "booleanValue")) out[key] = value.booleanValue;
    else if (Object.hasOwn(value, "integerValue")) out[key] = Number(value.integerValue);
    else if (Object.hasOwn(value, "doubleValue")) out[key] = value.doubleValue;
    else if (Object.hasOwn(value, "timestampValue")) out[key] = value.timestampValue;
    else if (Object.hasOwn(value, "bytesValue")) out[key] = value.bytesValue;
  }
  return out;
}
const idOf = (document) => String(document?.name || "").split("/").pop();
const G = SPACE_PATH;
const fail = (status) => ({ ok: false, status });
const ms = (iso) => (iso ? Date.parse(iso) : NaN);

/** Suma contadores del perfil y marca para siempre las insignias que se alcanzan. */
export function counterWrite(deps, path, document, deltas, extra = {}) {
  const f = fieldsOf(document), out = { ...extra };
  for (const [key, delta] of Object.entries(deltas)) {
    const value = Math.max(0, (f[key] || 0) + delta);
    out[key] = value;
    for (const badge of COMMUNITY_BADGES) {
      if (badge.counter !== key) continue;
      badge.tiers.forEach((goal, i) => { const flag = badgeFlag(badge.id, i + 1); if (value >= goal && f[flag] !== true) out[flag] = true; });
    }
  }
  return { mode: "update", path, updateTime: document.updateTime, fields: deps.firestoreFields(out) };
}
/** Nivel ganado (0 a 4) y avance hacia el próximo nivel de cada familia. */
export function badgesOf(profile) {
  return COMMUNITY_BADGES.map((b) => {
    let level = 0;
    while (level < b.tiers.length && profile[badgeFlag(b.id, level + 1)] === true) level++;
    const goal = b.tiers[Math.min(level, b.tiers.length - 1)];
    return { id: b.id, art: b.art, name: b.name, detail: b.detail, goal, level, tiers: b.tiers,
      progress: Math.min(goal, Math.max(0, profile[b.counter] || 0)), earned: level > 0 };
  });
}

/**
 * Autoriza y carga el perfil de comunidad. `member` exige la comunidad activada.
 * El perfil va en su propio documento: las reglas solo dejan leer
 * participants/{uid} con una lista cerrada de campos y no hay que tocarla.
 * Con la edición terminada se sigue mirando. Publicar, comentar y reaccionar piden `write`;
 * borrar lo propio, reportar, bloquear, quitar a alguien y salir no, para que nadie quede atrapado.
 */
export const memberPath = (uid) => `editions/${EDITION_ID}/communityMembers/${uid}`;
async function context(env, idToken, deps, { write = false, member = true } = {}) {
  const access = await deps.authorize(env, idToken, { write });
  if (!access.ok) return access;
  if (!ALLOWED_GROUP_IDS.includes(access.groupId) || !/^[A-Za-z0-9_-]{1,128}$/.test(access.uid)) return fail(403);
  const profilePath = memberPath(access.uid);
  const [accountDocument, profileDocument] = await Promise.all([
    deps.getPrivateDocument(env, `participants/${access.uid}`), deps.getPrivateDocument(env, profilePath)]);
  if (fieldsOf(accountDocument).accountStatus !== "active") return fail(403);
  const profile = fieldsOf(profileDocument);
  // El perfil sirve para todas las ediciones: quien vuelve a inscribirse sigue con su nombre y su historia.
  const active = profile.communityConsent === true &&
    isHandle(profile.communityHandle) && typeof profile.communityDisplayName === "string";
  if (member && !active) return fail(403);
  return { ok: true, uid: access.uid, groupId: access.groupId, G, profilePath, profileDocument, profile, active };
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
  for (const d of await listAll(env, deps, `${G}/links/${c.uid}/with`, LINKS_SIZE, LINKS_PAGES)) {
    const f = fieldsOf(d);
    map.set(idOf(d), f);
  }
  return map;
}

/**
 * Perfil de quien escribe si está activo y con la comunidad prendida; si no, `false`.
 * Se cachea por pedido. `load` trae a muchas personas en una sola lectura: un muro lleno
 * no puede gastar una consulta por autor (Workers limita las consultas por pedido).
 */
function authorCheck(env, deps) {
  const cache = new Map();
  const author = (account, member) => { const profile = fieldsOf(member); return fieldsOf(account).accountStatus === "active" && profile.communityConsent === true && profile; };
  const check = (uid) => {
    if (!cache.has(uid)) {
      cache.set(uid, Promise.all([deps.getPrivateDocument(env, `participants/${uid}`), deps.getPrivateDocument(env, memberPath(uid))]).then(([a, m]) => author(a, m)));
    }
    return cache.get(uid);
  };
  check.load = async (uids) => {
    const list = [...new Set(uids)].filter((uid) => typeof uid === "string" && !cache.has(uid));
    const docs = await readMany(env, deps, list.flatMap((uid) => [`participants/${uid}`, memberPath(uid)]));
    list.forEach((uid, i) => cache.set(uid, author(docs[i * 2], docs[i * 2 + 1])));
  };
  return check;
}
async function readMany(env, deps, paths) {
  if (!paths.length) return [];
  const found = await deps.batchGetPrivateDocuments(env, paths);
  return paths.map((path) => found.get(path) || null);
}
/** Reacción propia en cada publicación, en el mismo orden. */
const myReactions = async (env, deps, c, ids) => (await readMany(env, deps, ids.map((id) => `${contentPath(id)}/fuerza/${c.uid}`))).map((d) => reactionOf(d && fieldsOf(d)));

async function visiblePost(env, deps, c, id) {
  if (!isDocId(id)) return { error: fail(400) };
  const path = contentPath(id);
  const document = await deps.getPrivateDocument(env, path);
  if (!document?.updateTime) return { error: fail(404) };
  const post = fieldsOf(document);
  const link = post.uid === c.uid ? null
    : fieldsOf(await deps.getPrivateDocument(env, `${G}/links/${c.uid}/with/${post.uid}`)).state;
  const authorActive = await authorCheck(env, deps)(post.uid);
  if (!canSee({ post, viewerUid: c.uid, link, authorActive: Boolean(authorActive), now: deps.now() })) return { error: fail(404) };
  return { path, document, post, link };
}

function publicPost(id, p, c, extra = {}) {
  const mine = p.uid === c.uid;
  const photo = p.photo === true && (p.photoStatus === "aprobada" || mine);
  return {
    id, who: p.who, name: p.displayName, kind: p.kind, ref: p.ref || "", text: p.text || "",
    ...(photo && p.kind === "mensaje" && knownTemplate(p.templateId, p.templateVersion)
      ? { templateId: p.templateId, templateVersion: p.templateVersion } : {}),
    audience: p.audience, edition: p.edition || "", color: p.color || "", ...(p.detail ? { detail: p.detail } : {}), ...(p.minutes ? { minutes: p.minutes } : {}), ...(p.volume ? { volume: p.volume } : {}), ...(p.chispa ? { chispa: true, until: p.until } : {}), createdAt: p.createdAt || null,
    fuerza: Math.max(0, p.fuerza || 0), reactions: reactionCounts(p), comments: p.chispa && !mine ? 0 : Math.max(0, p.comments || 0), photo, ...(photo && p.photoSensitive === true ? { tapada: true } : {}),
    mine, ...(mine ? { hidden: p.hidden === true } : {}),
    ...(mine && p.photo === true ? { photoStatus: p.photoStatus || "pendiente", ...(p.photoStatus === "rechazada" ? { photoNote: p.photoReason || "" } : {}) } : {}),
    ...extra,
  };
}

/** Comentario destacado guardado en la publicación, si su autor se puede ver. */
async function topOf(p, viewerUid, links, active) {
  if (!isDocId(p.topComment) || (p.topFuerza || 0) < FEATURED_COMMENT_MIN || typeof p.topUid !== "string") return null;
  if (p.topUid !== viewerUid) {
    const link = links.get(p.topUid)?.state;
    if (link === "bloqueaste" || link === "te-bloqueo" || !await active(p.topUid)) return null;
  }
  return { id: p.topComment, who: p.topWho || "", name: p.topName || "", text: p.topText || "", fuerza: p.topFuerza, mine: p.topUid === viewerUid };
}
const score = (p) => Math.max(0, p.fuerza || 0) + Math.max(0, p.comments || 0);
const featurable = (p) => p.audience === "comunidad" && p.hidden !== true && p.photoSensitive !== true && (p.photo !== true || p.photoStatus === "aprobada");
function bestOf(list) {
  let best = null;
  for (const item of list) {
    if (score(item.p) < FEATURED_WEEK_MIN) continue;
    if (!best || score(item.p) > score(best.p) || (score(item.p) === score(best.p) && ms(item.p.createdAt) < ms(best.p.createdAt))) best = item;
  }
  return best;
}

export { context as communityContext, defaults as communityDefaults };

/* ---------- Perfil ---------- */

export async function getCommunityProfile(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { member: false });
  if (!c.ok) return c;
  // Quien se sumó antes del buscador todavía no tiene el nombre para buscar. Si falla, queda para la próxima.
  if (c.active && c.profile.communitySearch !== searchName(c.profile.communityDisplayName) && c.profileDocument?.updateTime) {
    try { await deps.commitPrivateWrites(env, [{ mode: "update", path: c.profilePath, updateTime: c.profileDocument.updateTime, fields: deps.firestoreFields({ communitySearch: searchName(c.profile.communityDisplayName) }) }]); } catch { /* no impide ver el perfil */ }
  }
  return c.active
    ? { ok: true, consent: true, handle: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
      audience: c.profile.communityAudience === "amigos" ? "amigos" : "comunidad", badges: badgesOf(c.profile), look: lookOf(c.profile), premios: prizesOf(c.profile), conPremios: true, detail: true, chispas: true, respuestas: true, templateVersion: 1, templateEdition: c.groupId, ...ownIntro(c.profile) }
    : { ok: true, consent: false };
}

export async function setCommunityProfile(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || typeof input.consent !== "boolean") throw new Error("Consentimiento inválido");
  const c = await context(env, idToken, deps, { write: input.consent, member: false });
  if (!c.ok) return c;
  if(c.profile.communityPurging===true)return fail(409);
  const save = (fields) => c.profileDocument?.updateTime
    ? { mode: "update", path: c.profilePath, updateTime: c.profileDocument.updateTime, fields: deps.firestoreFields(fields) }
    : { mode: "create", path: c.profilePath, fields: deps.firestoreFields(fields) };
  if (!input.consent) {
    if (!c.profileDocument) return { ok: true, consent: false };
    const now = new Date(deps.now()), leavingPath = `${LEAVING_PATH}/${c.uid}`;
    const writes = [save({ communityConsent: false, communityUpdatedAt: now })];
    // Cuenta desde la primera salida; volver antes de los 30 días lo cancela.
    if (!await deps.getPrivateDocument(env, leavingPath)) writes.push({ mode: "create", path: leavingPath, fields: deps.firestoreFields({ leftAt: now }) });
    const committed = await deps.commitPrivateWrites(env, writes);
    return committed.committed ? { ok: true, consent: false } : fail(409);
  }
  const displayName = cleanDisplayName(input.displayName);
  const audience = cleanAudience(input.audience ?? "comunidad");
  // Personaje o foto, de a uno: elegir un personaje saca la foto.
  const look = input.look === undefined ? {} : { ...cleanLook(input.look), communityFace: "" };
  if (input.instagramViewers !== undefined && !INSTAGRAM_VIEWERS.includes(input.instagramViewers)) throw new Error("Visibilidad inválida");
  const intro = { ...(input.bio === undefined ? {} : { communityBio: cleanBio(input.bio) }), ...(input.instagram === undefined ? {} : { communityInstagram: cleanInstagram(input.instagram) }),
    ...(input.instagramViewers === undefined ? {} : { communityInstagramViewers: input.instagramViewers }) };
  const handle = isHandle(c.profile.communityHandle) ? c.profile.communityHandle : deps.random(12);
  const writes = [save({ communityConsent: true, communityDisplayName: displayName, communitySearch: searchName(displayName), groupId: c.groupId,
    communityAudience: audience, communityHandle: handle, ...look, ...intro, communityUpdatedAt: new Date(deps.now()) })];
  if (handle !== c.profile.communityHandle) {
    writes.push({ mode: "create", path: `${G}/handles/${handle}`, fields: deps.firestoreFields({ uid: c.uid }) });
  }
  if (input.look !== undefined) writes.push({ mode: "delete", path: facePath(handle) });
  writes.push({ mode: "delete", path: `${LEAVING_PATH}/${c.uid}` });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, consent: true, handle, displayName, audience, badges: badgesOf(c.profile), look: lookOf({ ...c.profile, ...look }), premios: prizesOf(c.profile), conPremios: true, detail: true, chispas: true, respuestas: true, templateVersion: 1, templateEdition: c.groupId, ...ownIntro({ ...c.profile, ...intro }) } : fail(409);
}

/**
 * Foto de perfil: solo se guarda si el control automático la aprueba. Con dudas o sin
 * control se sigue viendo el personaje, así nadie tiene que revisar fotos de perfil a mano.
 */
export async function setCommunityFace(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).length !== 1 || !Object.hasOwn(input, "photo")) throw new Error("Foto inválida");
  let image = null;
  if (input.photo !== null) { try { image = sanitizeInitialJpeg(decodePhoto(input.photo)); } catch { throw new Error("Foto inválida"); } }
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  if (!c.profileDocument?.updateTime) return fail(409);
  const path = facePath(c.profile.communityHandle), profile = (face) => ({ mode: "update", path: c.profilePath, updateTime: c.profileDocument.updateTime, fields: deps.firestoreFields({ communityFace: face }) });
  if (!image) {
    const committed = await deps.commitPrivateWrites(env, [profile(""), { mode: "delete", path }]);
    return committed.committed ? { ok: true, look: lookOf({ ...c.profile, communityFace: "" }) } : fail(409);
  }
  if (c.profile.introHidden === true) return fail(403);
  const verdict = await deps.reviewPhoto(env, image);
  if (verdict !== "aprobar") return fail(verdict ? 422 : 503);
  const version = deps.random(8), before = await deps.getPrivateDocument(env, path), fields = deps.firestoreFields({ uid: c.uid, image, createdAt: new Date(deps.now()) });
  const committed = await deps.commitPrivateWrites(env, [profile(version),
    before?.updateTime ? { mode: "update", path, updateTime: before.updateTime, fields } : { mode: "create", path, fields }]);
  return committed.committed ? { ok: true, look: lookOf({ ...c.profile, communityFace: version }) } : fail(409);
}
/** La ve quien puede abrir ese perfil. */
export async function readCommunityFace(env, idToken, who, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!isHandle(who)) throw new Error("Persona inválida");
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const mine = who === c.profile.communityHandle;
  const uid = mine ? c.uid : fieldsOf(await deps.getPrivateDocument(env, handlePath(who))).uid;
  if (typeof uid !== "string") return fail(404);
  const [profile, link] = mine ? [c.profile, null] : await Promise.all([authorCheck(env, deps)(uid), deps.getPrivateDocument(env, `${G}/links/${c.uid}/with/${uid}`)]);
  const state = fieldsOf(link).state;
  if (!profile || !lookOf(profile)?.foto || state === "bloqueaste" || state === "te-bloqueo") return fail(404);
  const image = fieldsOf(await deps.getPrivateDocument(env, facePath(who))).image;
  return typeof image === "string" ? { ok: true, image } : fail(404);
}

/* ---------- Muro ---------- */

/**
 * Cierra la semana anterior una sola vez: guarda la publicación ganadora y le da la
 * insignia a quien la publicó. Solo cierra si el listado alcanza a cubrir esa semana.
 */
async function closeLastWeek(env, deps, items, complete, now) {
  const current = weekStart(now), previous = current - WEEK_MS;
  const path = `${G}/weeks/${weekKey(previous)}`;
  if (await deps.getPrivateDocument(env, path)) return;
  const covered = complete || items.some(({ p }) => ms(p.createdAt) < previous);
  if (!covered) return;
  const active = authorCheck(env, deps);
  await active.load(items.filter(({ p }) => ms(p.createdAt) >= previous && ms(p.createdAt) < current).map(({ p }) => p.uid));
  const candidates = [];
  for (const item of items) {
    const t = ms(item.p.createdAt);
    if (t >= previous && t < current && featurable(item.p) && await active(item.p.uid)) candidates.push(item);
  }
  const best = bestOf(candidates);
  const writes = [{ mode: "create", path, fields: deps.firestoreFields({ post: best?.id || "", score: best ? score(best.p) : 0, closedAt: new Date(now) }) }];
  if (best) {
    const winnerPath = memberPath(best.p.uid), winner = await deps.getPrivateDocument(env, winnerPath);
    if (winner?.updateTime) writes.push(counterWrite(deps, winnerPath, winner, { weeklyWins: 1 }));
  }
  await deps.commitPrivateWrites(env, writes);
}

/**
 * Desde dónde sigue lo anterior: la última que se mostró o, si entraron todas, la última
 * leída. Vacío cuando ya no hay nada más viejo.
 */
const nextCursor = (visible, size, documents, scan = SCAN_SIZE) => visible.length > size ? visible[size - 1].id : documents.length === scan ? idOf(documents.at(-1)) : "";

/** El muro, de lo más nuevo a lo más viejo. Con `after` sigue desde esa publicación hacia atrás, sin límite de antigüedad. */
export async function readCommunityFeed(env, idToken, { after = "", dependencies = defaults } = {}) {
  if (after !== "" && !isDocId(after)) return fail(400);
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const scan = after ? OLDER_SCAN : SCAN_SIZE;
  const [page, links] = await Promise.all([after ? deps.queryPrivateDocuments(env, `${G}/posts`, { after, limit: scan }) : deps.listPrivateDocuments(env, `${G}/posts`, SCAN_SIZE, ""), linksOf(env, deps, c)]);
  const docs = page.documents || [];
  const all = docs.map((d) => ({ id: idOf(d), p: fieldsOf(d) })).filter(({ id, p }) => isDocId(id) && typeof p.uid === "string");
  const now = deps.now();
  if (!after) await closeLastWeek(env, deps, all, !page.nextPageToken, now);
  const active = authorCheck(env, deps);
  await active.load(all.flatMap(({ p }) => p.uid === c.uid ? [] : [p.uid, p.topUid]).filter(Boolean));
  const visible = [];
  for (const item of all) {
    const link = links.get(item.p.uid)?.state;
    if (canSee({ post: item.p, viewerUid: c.uid, link, authorActive: item.p.uid === c.uid || await active(item.p.uid) })) visible.push({ ...item, link });
  }
  const thisWeek = weekStart(now);
  const featured = after ? null : bestOf(visible.filter(({ p }) => featurable(p) && ms(p.createdAt) >= thisWeek));
  const shown = visible.slice(0, FEED_SIZE);
  if (featured && !shown.includes(featured)) shown.unshift(featured);
  const looks = await Promise.all(shown.map(async ({ p }) => lookOf(p.uid === c.uid ? c.profile : await active(p.uid))));
  const [mineFuerza, tops] = await Promise.all([
    myReactions(env, deps, c, shown.map(({ id }) => id)),
    Promise.all(shown.map(({ p }) => topOf(p, c.uid, links, active))),
  ]);
  // Si quien mira ya le dio me gusta al comentario destacado: una sola consulta para todos.
  const withTop = shown.flatMap(({ id }, i) => (tops[i] && !tops[i].mine ? [{ i, path: `${G}/posts/${id}/comments/${tops[i].id}/fuerza/${c.uid}` }] : []));
  if (withTop.length) (await readMany(env, deps, withTop.map((x) => x.path))).forEach((d, n) => { tops[withTop[n].i].myFuerza = Boolean(d); });
  return { ok: true, featured: featured?.id || null, next: nextCursor(visible, FEED_SIZE, docs, scan), posts: shown.map(({ id, p, link }, i) =>
    publicPost(id, p, c, { myFuerza: Boolean(mineFuerza[i]), myReaction: mineFuerza[i], relation: p.uid === c.uid ? null : link || null, top: tops[i], look: looks[i] })) };
}

// El recibo privado sobrevive al borrado del post para impedir su resurrección.
// La purga de la cuenta vacía trail. No conserva texto, imagen ni métricas.
async function receiptFor(c, clean) {
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return {
    path: c.profilePath + "/trail/template~" + clean.requestId,
    fingerprint: Array.from(digest, b => b.toString(16).padStart(2, "0")).join("")
  };
}

async function previousPost(env, deps, c, receipt) {
  const doc = await deps.getPrivateDocument(env, receipt.path);
  if (!doc) return null;
  const { fingerprint, post } = fieldsOf(doc);
  if (fingerprint !== receipt.fingerprint || !isDocId(post)) return fail(409);
  const p = fieldsOf(await deps.getPrivateDocument(env, contentPath(post)));
  if (p.uid !== c.uid || p.edition !== c.groupId ||
      !canSee({ post:p, viewerUid:c.uid, authorActive:true, now:deps.now() })) return fail(409);
  return { ok:true, post:publicPost(post, p, c, { look:lookOf(c.profile) }) };
}

export async function createCommunityPost(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const clean = cleanPost(input);
  // La foto se valida y se limpia (sin EXIF ni GPS) antes de autorizar nada.
  let image = null;
  if (clean.photo !== undefined) {
    try { image = sanitizeInitialJpeg(decodePhoto(clean.photo)); } catch { throw new Error("Foto inválida"); }
  }
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  if (!c.profileDocument?.updateTime) return fail(409);
  let receipt;
  if (clean.templateId) {
    if (clean.templateEdition !== c.groupId) return fail(403);
    receipt = await receiptFor(c, clean);
    const previous = await previousPost(env, deps, c, receipt);
    if (previous) return previous;
  }
  // Una insignia de comunidad se comparte solo si está ganada.
  const badge = clean.kind === "insignia" && /^com-([a-z]+)-([1-4])$/.exec(clean.ref);
  if (badge && c.profile[badgeFlag(badge[1], Number(badge[2]))] !== true) return fail(400);
  const now = deps.now(), id = (clean.chispa ? chispaId : makePostId)(now, deps.random(8)), path = contentPath(id);
  if (clean.chispa && (await recentChispas(env, deps, now)).filter(({ p }) => p.uid === c.uid && chispaLive(p, now)).length >= CHISPAS_ACTIVE_MAX) return fail(429);
  // Desnudos o violencia clara: no se guarda nada. Sin veredicto, espera la revisión de ELESFIT.
  const verdict = image ? await deps.reviewPhoto(env, image) : null;
  if (verdict === "rechazar") return fail(422);
  const lista = verdict === "aprobar" || verdict === "tapar";
  const fields = {
    uid: c.uid, who: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
    audience: clean.audience || (c.profile.communityAudience === "amigos" ? "amigos" : "comunidad"),
    ...(receipt ? { templateId:clean.templateId, templateVersion:clean.templateVersion } : {}),
    edition: c.groupId, kind: clean.kind, ref: clean.ref, text: clean.text, ...(clean.color ? { color: clean.color } : {}), ...(clean.detail ? { detail: clean.detail } : {}), ...(clean.minutes ? { minutes: clean.minutes } : {}), ...(clean.volume ? { volume: clean.volume } : {}),
    ...(clean.chispa ? { chispa: true, until: new Date(now + (image && !lista ? CHISPA_WAIT_MS : CHISPA_MS)) } : {}),
    fuerza: 0, comments: 0, reports: 0, hidden: false, createdAt: new Date(now),
    ...(image ? { photo: true, photoStatus: lista ? "aprobada" : "pendiente", ...(lista ? { photoAuto: true, photoReviewedAt: new Date(now) } : {}), ...(verdict === "tapar" ? { photoSensitive: true } : {}) } : {}),
  };
  const writes = [{ mode: "create", path, fields: deps.firestoreFields(fields) }, trail(deps, c.uid, path, "post")];
  if (image) {
    writes.push({ mode: "create", path: photoPath(id), fields: deps.firestoreFields({ uid: c.uid, image, createdAt: new Date(now) }) });
    if (!lista) writes.push({ mode: "create", path: `${PHOTO_REVIEW_PATH}/${id}`, fields: deps.firestoreFields({ post: id, createdAt: new Date(now) }) });
  }
  if (receipt) writes.push({ mode:"create", path:receipt.path,
    fields:deps.firestoreFields({ type:"templateReceipt", post:id, fingerprint:receipt.fingerprint }) });
  // La insignia «Publicar» es del muro: una Chispa no la suma.
  const suma = { ...(clean.chispa ? {} : { postsCount: 1 }), ...(verdict === "aprobar" ? { photosApproved: 1 } : {}) };
  if (Object.keys(suma).length) writes.push(counterWrite(deps, c.profilePath, c.profileDocument, suma));
  const committed = await deps.commitPrivateWrites(env, writes);
  if (!committed.committed) {
    if (receipt) return (await previousPost(env, deps, c, receipt)) || fail(409);
    return fail(409);
  }
  return { ok: true, post: publicPost(id, { ...fields, createdAt: new Date(now).toISOString(), ...(fields.until ? { until: fields.until.toISOString() } : {}) }, c, { myFuerza: false, myReaction: null, relation: null, top: null, look: lookOf(c.profile) }) };
}

export async function deleteCommunityPost(env, idToken, id, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { write: false, member: false });
  if (!c.ok) return c;
  if (!isDocId(id)) return fail(400);
  const path = contentPath(id);
  const post = fieldsOf(await deps.getPrivateDocument(env, path));
  if (post.uid !== c.uid) return fail(404);
  const committed = await deps.commitPrivateWrites(env, [{ mode: "delete", path }, cleanupWrite(deps,id), untrail(c.uid, path), { mode: "delete", path: photoPath(id) },
    { mode: "delete", path: `${PHOTO_REVIEW_PATH}/${id}` }, { mode: "delete", path: `${REVIEW_PATH}/${reviewKey(COMMUNITY_SPACE, id)}` }]);
  return committed.committed ? { ok: true } : fail(409);
}

/* ---------- Chispas: 24 horas ---------- */

/** Las que todavía pueden estar vigentes. Vienen de la más nueva a la más vieja, así que corta apenas pasa el plazo máximo. */
async function recentChispas(env, deps, now) {
  const out = [], oldest = now - CHISPA_WAIT_MS - CHISPA_MS;
  let token = "";
  for (let i = 0; i < 3; i++) {
    const page = await deps.listPrivateDocuments(env, CHISPAS_PATH, SCAN_SIZE, token);
    for (const d of page.documents || []) {
      const id = idOf(d), p = fieldsOf(d);
      if (!isChispaId(id)) continue;
      if (chispaCreatedAt(id) < oldest) return out;
      if (typeof p.uid === "string") out.push({ id, p });
    }
    token = typeof page.nextPageToken === "string" ? page.nextPageToken : "";
    if (!token) break;
  }
  return out;
}

/** Chispas vigentes agrupadas por persona: primero las propias, después las de amigos y el resto por la más nueva. */
export async function readCommunityChispas(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const now = deps.now();
  const [all, links] = await Promise.all([recentChispas(env, deps, now), linksOf(env, deps, c)]);
  const live = all.filter(({ p }) => chispaLive(p, now)), active = authorCheck(env, deps);
  await active.load(live.map(({ p }) => p.uid).filter((uid) => uid !== c.uid));
  const seen = [];
  for (const { id, p } of live) {
    const link = links.get(p.uid)?.state;
    if (canSee({ post: p, viewerUid: c.uid, link, authorActive: p.uid === c.uid || await active(p.uid), now })) seen.push({ id, p, link });
  }
  const reactions = await myReactions(env, deps, c, seen.map(({ id }) => id)), people = new Map();
  for (const [i, { id, p, link }] of seen.entries()) {
    const mine = p.uid === c.uid, profile = mine ? c.profile : await active(p.uid);
    if (!people.has(p.uid)) people.set(p.uid, { who: p.who, name: profile.communityDisplayName || p.displayName, look: lookOf(profile), mine, relation: mine ? null : link || null, items: [] });
    people.get(p.uid).items.unshift(publicPost(id, p, c, { myFuerza: Boolean(reactions[i]), myReaction: reactions[i] }));
  }
  const rank = (g) => (g.mine ? 0 : g.relation === "amigo" ? 1 : 2);
  return { ok: true, people: [...people.values()].sort((a, b) => rank(a) - rank(b)) };
}

/** Foto de una publicación que la persona puede ver. */
export async function readCommunityPhoto(env, idToken, id, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  if (seen.post.photo !== true) return fail(404);
  const image = fieldsOf(await deps.getPrivateDocument(env, photoPath(id))).image;
  return typeof image === "string" ? { ok: true, image } : fail(404);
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
  await active.load(docs.map((d) => fieldsOf(d).uid).filter((uid) => uid !== c.uid));
  const comments = [], replies = new Map();
  for (const d of docs) {
    const k = fieldsOf(d), cid = idOf(d), mine = k.uid === c.uid;
    if (!isDocId(cid) || typeof k.uid !== "string") continue;
    // Lo que se le responde a una Chispa es para quien la subió: el resto ve solo lo suyo.
    if (seen.post.chispa === true && !mine && seen.post.uid !== c.uid) continue;
    const link = links.get(k.uid)?.state;
    if (!mine && (k.hidden === true || link === "bloqueaste" || link === "te-bloqueo" || !await active(k.uid))) continue;
    comments.push({ id: cid, who: k.who, look: lookOf(mine ? c.profile : await active(k.uid)), name: k.displayName, text: k.text, createdAt: k.createdAt || null, mine,
      fuerza: Math.max(0, k.fuerza || 0), edited: Boolean(k.editedAt), ...(mine ? { hidden: k.hidden === true } : {}) });
    if (isDocId(k.replyTo)) replies.set(cid, k.replyTo);
  }
  // La cita se arma acá con lo que quien lee puede ver: si el original se borró, se ocultó o hay un bloqueo, no se muestra.
  const byId = new Map(comments.map((k) => [k.id, k]));
  for (const [cid, to] of replies) byId.get(cid).reply = quoteOf(byId.get(to));
  const liked = await readMany(env, deps, comments.map((k) => `${seen.path}/comments/${k.id}/fuerza/${c.uid}`));
  comments.forEach((k, i) => { k.myFuerza = Boolean(liked[i]); });
  // Destacado: el de más «fuerza» (mínimo FEATURED_COMMENT_MIN); a igualdad, el más viejo. Va primero.
  let featured = null;
  for (const k of comments) if (!k.hidden && k.fuerza >= FEATURED_COMMENT_MIN && (!featured || k.fuerza > featured.fuerza)) featured = k;
  if (featured) { featured.featured = true; comments.splice(comments.indexOf(featured), 1); comments.unshift(featured); }
  return { ok: true, comments };
}

const quoteOf = (k) => {
  if (!k || k.hidden) return { gone: true };
  const text = [...String(k.text || "").replace(/\s+/g, " ")];
  return { id: k.id, name: k.name, text: text.length > QUOTE_MAX ? text.slice(0, QUOTE_MAX).join("").trimEnd() + "…" : text.join("") };
};

export async function addCommunityComment(env, idToken, id, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["text", "reply"].includes(k))) throw new Error("Comentario inválido");
  if (input.reply !== undefined && !isDocId(input.reply)) throw new Error("Respuesta inválida");
  const text = cleanText(input.text);
  if (isChispaId(id) && input.reply !== undefined) return fail(400);
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const seen = await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  if (seen.post.hidden === true) return fail(403);
  if (seen.post.chispa === true && seen.post.uid === c.uid) return fail(400);
  let quote = null;
  if (input.reply !== undefined) {
    const original = fieldsOf(await deps.getPrivateDocument(env, `${seen.path}/comments/${input.reply}`));
    if (typeof original.uid !== "string" || original.hidden === true) return fail(404);
    if (original.uid !== c.uid) {
      const link = fieldsOf(await deps.getPrivateDocument(env, `${G}/links/${c.uid}/with/${original.uid}`)).state;
      if (link === "bloqueaste" || link === "te-bloqueo" || !await authorCheck(env, deps)(original.uid)) return fail(404);
    }
    quote = quoteOf({ id: input.reply, name: original.displayName, text: original.text });
  }
  const now = deps.now(), cid = makeCommentId(now, deps.random(8));
  const fields = { uid: c.uid, who: c.profile.communityHandle, displayName: c.profile.communityDisplayName,
    text, fuerza: 0, reports: 0, hidden: false, createdAt: new Date(now), ...(quote ? { replyTo: input.reply } : {}) };
  const writes = [
    { mode: "create", path: `${seen.path}/comments/${cid}`, fields: deps.firestoreFields(fields) },
    trail(deps, c.uid, `${seen.path}/comments/${cid}`, "comment"),
    { mode: "update", path: seen.path, updateTime: seen.document.updateTime,
      fields: deps.firestoreFields({ comments: Math.max(0, seen.post.comments || 0) + 1 }) },
  ];
  // Cuenta para «Voz del grupo» solo si comenta lo de otra persona.
  if (seen.post.uid !== c.uid && c.profileDocument?.updateTime) writes.push(counterWrite(deps, c.profilePath, c.profileDocument, { commentsCount: 1 }));
  const committed = await deps.commitPrivateWrites(env, writes);
  if (!committed.committed) return fail(409);
  return { ok: true, comment: { id: cid, who: fields.who, look: lookOf(c.profile), name: fields.displayName, text, createdAt: new Date(now).toISOString(),
    mine: true, hidden: false, fuerza: 0, myFuerza: false, edited: false, ...(quote ? { reply: quote } : {}) } };
}

async function ownComment(env, deps, c, id, commentId) {
  if (!isDocId(id) || !isDocId(commentId)) return { error: fail(400) };
  const postPath = contentPath(id), path = `${postPath}/comments/${commentId}`;
  const [postDocument, commentDocument] = await Promise.all([deps.getPrivateDocument(env, postPath), deps.getPrivateDocument(env, path)]);
  if (!commentDocument?.updateTime) return { error: fail(404) };
  return { postPath, path, postDocument, commentDocument, post: fieldsOf(postDocument), comment: fieldsOf(commentDocument) };
}

/** Solo quien lo escribió puede editarlo; queda marcado «editado». */
export async function editCommunityComment(env, idToken, id, commentId, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => k !== "text")) throw new Error("Comentario inválido");
  const text = cleanText(input.text);
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const own = await ownComment(env, deps, c, id, commentId);
  if (own.error) return own.error;
  if (own.comment.uid !== c.uid) return fail(404);
  if (own.comment.hidden === true) return fail(403);
  const now = new Date(deps.now());
  const writes = [{ mode: "update", path: own.path, updateTime: own.commentDocument.updateTime, fields: deps.firestoreFields({ text, editedAt: now }) }];
  if (own.post.topComment === commentId && own.postDocument?.updateTime) {
    writes.push({ mode: "update", path: own.postPath, updateTime: own.postDocument.updateTime, fields: deps.firestoreFields({ topText: text }) });
  }
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, comment: { id: commentId, text, edited: true } } : fail(409);
}

export async function deleteCommunityComment(env, idToken, id, commentId, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { write: false, member: false });
  if (!c.ok) return c;
  const own = await ownComment(env, deps, c, id, commentId);
  if (own.error) return own.error;
  // Lo borra quien lo escribió o quien es dueño de la publicación.
  if (own.comment.uid !== c.uid && own.post.uid !== c.uid) return fail(404);
  const writes = [{ mode: "delete", path: own.path }, cleanupWrite(deps,id,commentId), { mode: "delete", path: `${REVIEW_PATH}/${reviewKey(COMMUNITY_SPACE, id, commentId)}` }];
  if (typeof own.comment.uid === "string") writes.push(untrail(own.comment.uid, own.path));
  if (own.postDocument?.updateTime) writes.push({ mode: "update", path: own.postPath, updateTime: own.postDocument.updateTime,
    fields: deps.firestoreFields({ comments: Math.max(0, (own.post.comments || 0) - 1), ...(own.post.topComment === commentId ? CLEAR_TOP : {}) }) });
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true } : fail(409);
}
const CLEAR_TOP = Object.freeze({ topComment: "", topUid: "", topWho: "", topName: "", topText: "", topFuerza: 0 });

/* ---------- Fuerza y reportes ---------- */

/**
 * Reacción a una publicación o a un mensaje del canal, o «Fuerza» a un comentario.
 * No vale reaccionar a lo propio. Si mucha gente reacciona a la vez, reintenta.
 */
export async function setCommunityFuerza(env, idToken, id, input, options) {
  if (!input || typeof input.on !== "boolean" || Object.keys(input).some((k) => !["on", "comment", "kind"].includes(k)) ||
    (input.comment !== undefined && !isDocId(input.comment)) ||
    (input.kind !== undefined && (!REACTIONS.includes(input.kind) || input.comment !== undefined))) throw new Error("Fuerza inválida");
  return retryBusy(() => react(env, idToken, id, input, "post", options));
}
export async function setChannelReaction(env, idToken, id, input, options) {
  if (!input || typeof input.on !== "boolean" || Object.keys(input).some((k) => !["on", "kind"].includes(k)) ||
    (input.kind !== undefined && !REACTIONS.includes(input.kind))) throw new Error("Reacción inválida");
  return retryBusy(() => react(env, idToken, id, input, "channel", options));
}
async function retryBusy(run) {
  let result;
  for (let i = 0; i < 4; i++) { result = await run(); if (result.ok || result.busy !== true) return result; }
  return fail(409);
}
export const channelPath = (id) => `${G}/channel/${id}`;
async function channelMessage(env, deps, c, id) {
  if (!isDocId(id)) return { error: fail(400) };
  const path = channelPath(id), document = await deps.getPrivateDocument(env, path), post = fieldsOf(document);
  if (!document?.updateTime || (post.edition && post.edition !== c.groupId)) return { error: fail(404) };
  return { path, document, post };
}
async function react(env, idToken, id, input, where, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps, { write: true });
  if (!c.ok) return c;
  const seen = where === "channel" ? await channelMessage(env, deps, c, id) : await visiblePost(env, deps, c, id);
  if (seen.error) return seen.error;
  let targetPath = seen.path, target = seen.post, targetDocument = seen.document;
  if (input.comment !== undefined) {
    targetPath = `${seen.path}/comments/${input.comment}`;
    targetDocument = await deps.getPrivateDocument(env, targetPath);
    if (!targetDocument?.updateTime) return fail(404);
    target = fieldsOf(targetDocument);
    if (target.hidden === true) return fail(404);
  }
  if (target.uid === c.uid) return fail(400);
  const path = `${targetPath}/fuerza/${c.uid}`, savedDocument = await deps.getPrivateDocument(env, path);
  const from = reactionOf(savedDocument && fieldsOf(savedDocument));
  const to = input.on ? (input.kind || from || "fuerza") : null;
  const answer = (t, kind) => ({ ok: true, on: Boolean(kind), fuerza: Math.max(0, t.fuerza || 0),
    ...(input.comment === undefined ? { reaction: kind, reactions: reactionCounts(t) } : {}) });
  if (from === to) return answer(target, from);
  const changed = shiftReaction(target, from, to), next = changed.fuerza;
  const writes = !to ? [{ mode: "delete", path }, untrail(c.uid, path)]
    : from ? [{ mode: "update", path, updateTime: savedDocument.updateTime, fields: deps.firestoreFields({ kind: to }) }]
      : [{ mode: "create", path, fields: deps.firestoreFields({ kind: to, createdAt: new Date(deps.now()) }) }, trail(deps, c.uid, path, "fuerza")];
  if (input.comment === undefined) {
    writes.push({ mode: "update", path: targetPath, updateTime: targetDocument.updateTime, fields: deps.firestoreFields(changed) });
  } else {
    const cid = input.comment, post = seen.post, isTop = post.topComment === cid;
    const awards = input.on && next >= FEATURED_COMMENT_BADGE && target.featuredAwarded !== true;
    writes.push({ mode: "update", path: targetPath, updateTime: targetDocument.updateTime,
      fields: deps.firestoreFields({ fuerza: next, ...(awards ? { featuredAwarded: true } : {}) }) });
    let top = null;
    if (next >= FEATURED_COMMENT_MIN && (isTop || next > (post.topFuerza || 0))) {
      top = { topComment: cid, topUid: target.uid, topWho: target.who || "", topName: target.displayName || "", topText: target.text || "", topFuerza: next };
    } else if (isTop) top = next < FEATURED_COMMENT_MIN ? CLEAR_TOP : { topFuerza: next };
    if (top) writes.push({ mode: "update", path: seen.path, updateTime: seen.document.updateTime, fields: deps.firestoreFields(top) });
    if (awards) {
      const authorPath = memberPath(target.uid), author = await deps.getPrivateDocument(env, authorPath);
      if (author?.updateTime) writes.push(counterWrite(deps, authorPath, author, { featuredComments: 1 }));
    }
  }
  // Cambiar de reacción no suma de nuevo a «Alentador»; el canal tampoco: no es aliento a otra persona.
  if (where === "post" && Boolean(from) !== Boolean(to) && c.profileDocument?.updateTime) {
    writes.push(counterWrite(deps, c.profilePath, c.profileDocument, { fuerzaGiven: to ? 1 : -1 }));
  }
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? answer({ ...target, ...changed }, to) : { ...fail(409), busy: true };
}

/** Reporte de un perfil: con 3 se ocultan la presentación y el Instagram hasta que el admin los revise. */
async function reportProfile(env, deps, c, who, reason) {
  if (!isHandle(who)) return fail(400);
  if (who === c.profile.communityHandle) return fail(400);
  const uid = fieldsOf(await deps.getPrivateDocument(env, handlePath(who))).uid;
  if (typeof uid !== "string" || uid === c.uid) return fail(404);
  const path = memberPath(uid), queuePath = `${REVIEW_PATH}/${profileReviewKey(who)}`, own = `${handlePath(who)}/reports/${c.uid}`;
  const [active, document, link, queueDocument] = await Promise.all([authorCheck(env, deps)(uid), deps.getPrivateDocument(env, path),
    deps.getPrivateDocument(env, `${G}/links/${c.uid}/with/${uid}`), deps.getPrivateDocument(env, queuePath)]);
  if (!active || !document?.updateTime || fieldsOf(link).state === "te-bloqueo") return fail(404);
  const p = fieldsOf(document);
  if (p.introModeration === "oculta") return { ok: true, hidden: true };
  const reports = Math.max(0, p.introReports || 0) + 1, hide = reports >= COMMUNITY_REPORTS_TO_HIDE, now = new Date(deps.now());
  const queue = deps.firestoreFields({ groupId: COMMUNITY_SPACE, who, edition: p.groupId || "", type: "perfil", reports, hidden: hide || p.introHidden === true, lastReason: reason, updatedAt: now });
  const committed = await deps.commitPrivateWrites(env, [
    { mode: "create", path: own, fields: deps.firestoreFields({ reason, createdAt: now }) }, trail(deps, c.uid, own, "report"),
    { mode: "update", path, updateTime: document.updateTime, fields: deps.firestoreFields(hide ? { introReports: reports, introHidden: true } : { introReports: reports }) },
    queueDocument?.updateTime ? { mode: "update", path: queuePath, updateTime: queueDocument.updateTime, fields: queue } : { mode: "create", path: queuePath, fields: queue }]);
  return { ok: true, hidden: committed.committed ? hide : p.introHidden === true };
}

/** Un reporte por persona; con 3 se oculta solo hasta que el admin lo revise. */
export async function reportCommunityContent(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["post", "comment", "who", "reason"].includes(k)) || (input.who !== undefined && (input.post !== undefined || input.comment !== undefined))) throw new Error("Reporte inválido");
  const reason = ["ofensivo", "spam", "privacidad", "otro"].includes(input.reason) ? input.reason : "otro";
  const c = await context(env, idToken, deps, { write: false });
  if (!c.ok) return c;
  if (input.who !== undefined) return reportProfile(env, deps, c, input.who, reason);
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
  const post = seen.path.split("/").pop();
  // Cola de revisión del panel: un documento por contenido reportado.
  const key = reviewKey(COMMUNITY_SPACE, post, input.comment);
  const queuePath = `${REVIEW_PATH}/${key}`;
  const queueDocument = await deps.getPrivateDocument(env, queuePath);
  const queueFields = deps.firestoreFields({ groupId: COMMUNITY_SPACE, post, edition: seen.post.edition || "",
    comment: input.comment || "", type: input.comment ? "comentario" : "publicacion",
    reports, hidden: hide || target.hidden === true, lastReason: reason, updatedAt: now });
  const writes = [
    { mode: "create", path: `${targetPath}/reports/${c.uid}`, fields: deps.firestoreFields({ reason, createdAt: now }) },
    trail(deps, c.uid, `${targetPath}/reports/${c.uid}`, "report"),
    { mode: "update", path: targetPath, updateTime: targetDocument.updateTime,
      fields: deps.firestoreFields(hide ? { reports, hidden: true, hiddenAt: now, needsReview: true } : { reports, needsReview: true }) },
    queueDocument?.updateTime ? { mode: "update", path: queuePath, updateTime: queueDocument.updateTime, fields: queueFields }
      : { mode: "create", path: queuePath, fields: queueFields },
  ];
  // Una respuesta reportada retiene la Chispa hasta que se revise; si no, se iría a las 24 horas con la prueba.
  if (seen.post.chispa === true && input.comment !== undefined && seen.post.needsReview !== true) {
    writes.push({ mode: "update", path: seen.path, updateTime: seen.document.updateTime, fields: deps.firestoreFields({ needsReview: true }) });
  }
  // Un comentario oculto deja de ser el destacado de la publicación.
  if (hide && input.comment !== undefined && seen.post.topComment === input.comment) {
    writes.push({ mode: "update", path: seen.path, updateTime: seen.document.updateTime, fields: deps.firestoreFields(CLEAR_TOP) });
  }
  const committed = await deps.commitPrivateWrites(env, writes);
  // Si ya lo había reportado, la creación falla: se responde igual, sin contar dos veces.
  return { ok: true, hidden: committed.committed ? hide : target.hidden === true };
}

/* ---------- Seguir y bloquear ----------
   Estados guardados, siempre de a pares: «enviada» lo sigo, «recibida» me sigue, «amigo» nos seguimos,
   «bloqueaste» y «te-bloqueo». Solo «amigo» abre lo de «Solo amigos». */
const FOLLOWING = ["enviada", "amigo"], FOLLOWERS = ["recibida", "amigo"];
const publicPerson = (p, state) => ({ who: p.communityHandle, name: p.communityDisplayName, look: lookOf(p), edition: p.groupId || "", state: state || null });

/** Buscador: gente con la comunidad activa, por comienzo del nombre. Sin bloqueos de ningún lado, sin uid y sin datos de actividad. */
export async function listCommunityPeople(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || typeof input !== "object" || Object.keys(input).some((k) => !["name", "after"].includes(k)) || typeof (input.name ?? "") !== "string" || (input.name || "").length > 40 ||
    (input.after !== undefined && !isHandle(input.after))) throw new Error("Búsqueda inválida");
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const prefix = searchName(input.name), folder = memberPath("x").slice(0, -2), active = authorCheck(env, deps), people = [];
  let after = null;
  if (input.after !== undefined) {
    // La marca de página es pública (el identificador): el uid no sale del servidor.
    const uid = fieldsOf(await deps.getPrivateDocument(env, handlePath(input.after))).uid;
    const value = typeof uid === "string" ? fieldsOf(await deps.getPrivateDocument(env, memberPath(uid))).communitySearch : null;
    if (typeof value !== "string") return fail(409);
    after = { value, id: uid };
  }
  let next = "";
  for (let i = 0; i < 4 && people.length < PEOPLE_SIZE; i++) {
    const size = PEOPLE_SIZE + 10, { documents } = await deps.prefixPrivateDocuments(env, folder, { field: "communitySearch", prefix, after, limit: size });
    const uids = documents.map(idOf), others = uids.filter((uid) => uid !== c.uid), links = await readMany(env, deps, others.map((uid) => `${G}/links/${c.uid}/with/${uid}`));
    await active.load(others);
    const stateOf = new Map(others.map((uid, k) => [uid, fieldsOf(links[k]).state]));
    let k = 0;
    for (; k < documents.length && people.length < PEOPLE_SIZE; k++) {
      const uid = uids[k], f = fieldsOf(documents[k]), state = stateOf.get(uid);
      after = { value: f.communitySearch, id: uid }; if (isHandle(f.communityHandle)) next = f.communityHandle;
      const profile = uid !== c.uid && state !== "bloqueaste" && state !== "te-bloqueo" && await active(uid);
      if (profile && isHandle(profile.communityHandle)) people.push(publicPerson(profile, state));
    }
    if (k === documents.length && documents.length < size) return { ok: true, people, next: "" };
  }
  return { ok: true, people, next };
}

export async function readCommunityFriends(env, idToken, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const people = [];
  for (const [uid, f] of await linksOf(env, deps, c)) {
    if (!isHandle(f.otherWho) || f.state === "te-bloqueo") continue;
    people.push({ uid, who: f.otherWho, name: f.otherName || "", state: f.state });
  }
  const active = authorCheck(env, deps); await active.load(people.map(({ uid }) => uid));
  const out = [];
  for (const { uid, ...x } of people) {
    const profile = await active(uid);
    // A quien bloqueaste lo seguís viendo para poder desbloquearlo; el resto sale solo si sigue en la comunidad.
    if (profile) out.push({ ...x, name: profile.communityDisplayName || x.name, look: lookOf(profile), edition: profile.groupId || "" }); else if (x.state === "bloqueaste") out.push({ ...x, look: null, edition: "" });
  }
  return { ok: true, people: out };
}

/**
 * Perfil de una persona de la comunidad: nombre, personaje, insignias y lo que publicó
 * y quien mira puede ver. Nunca incluye peso, medidas, controles, objetivo ni el uid.
 */
export async function readCommunityPerson(env, idToken, who, { after = "", dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!isHandle(who) || (after !== "" && !isDocId(after))) return fail(400);
  const c = await context(env, idToken, deps);
  if (!c.ok) return c;
  const mine = who === c.profile.communityHandle;
  const uid = mine ? c.uid : fieldsOf(await deps.getPrivateDocument(env, `${G}/handles/${who}`)).uid;
  if (typeof uid !== "string") return fail(404);
  const [profile, linkDocument] = mine ? [c.profile, null]
    : await Promise.all([authorCheck(env, deps)(uid), deps.getPrivateDocument(env, `${G}/links/${c.uid}/with/${uid}`)]);
  const link = fieldsOf(linkDocument).state;
  if (!profile || link === "bloqueaste" || link === "te-bloqueo") return fail(404);
  // Se pide lo de esta persona, no lo último de todos: si no, su perfil se vaciaría con el tiempo.
  const page = await deps.queryPrivateDocuments(env, `${G}/posts`, { after, limit: SCAN_SIZE, equal: { field: "uid", value: uid } });
  const seen = page.documents.map((d) => ({ id: idOf(d), p: fieldsOf(d) }))
    .filter(({ id, p }) => isDocId(id) && p.uid === uid && canSee({ post: p, viewerUid: c.uid, link, authorActive: true })), own = seen.slice(0, PERSON_POSTS);
  const reactions = await myReactions(env, deps, c, own.map(({ id }) => id));
  const look = lookOf(profile), relation = mine ? null : link || null;
  const [followers, following] = await Promise.all([FOLLOWERS, FOLLOWING].map((values) => deps.countPrivateDocuments(env, `${G}/links/${uid}/with`, { field: "state", values })));
  return { ok: true, who, name: profile.communityDisplayName || "", edition: profile.groupId || "", look, mine, relation, ...introFor(profile, mine, link),
    friends: Math.max(0, profile.friendsCount || 0), followers, following, premios: prizesOf(profile),
    badges: badgesOf(profile).filter((b) => b.earned).map(({ id, art, name, detail, level }) => ({ id, art, name, detail, level })),
    next: nextCursor(seen, PERSON_POSTS, page.documents),
    posts: own.map(({ id, p }, i) => publicPost(id, p, c, { myFuerza: Boolean(reactions[i]), myReaction: reactions[i], relation, top: null, look })) };
}

// «pedir», «aceptar» y «quitar» quedan para las apps que todavía no se actualizaron.
const ACTIONS = { seguir: 1, dejar: 1, "quitar-seguidor": 1, pedir: 1, aceptar: 1, quitar: 1, bloquear: 1, desbloquear: 1 };

export async function changeCommunityRelation(env, idToken, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  if (!input || !isHandle(input.who) || !Object.hasOwn(ACTIONS, input.action) || Object.keys(input).length !== 2) throw new Error("Relación inválida");
  const c = await context(env, idToken, deps, { write: ["seguir", "pedir", "aceptar"].includes(input.action) });
  if (!c.ok) return c;
  if (input.who === c.profile.communityHandle) return fail(400);
  const handle = fieldsOf(await deps.getPrivateDocument(env, `${G}/handles/${input.who}`));
  if (typeof handle.uid !== "string" || handle.uid === c.uid) return fail(404);
  const other = handle.uid;
  const otherDocument = await deps.getPrivateDocument(env, memberPath(other));
  const otherProfile = fieldsOf(otherDocument);
  const otherActive = await authorCheck(env, deps)(other);
  const minePath = `${G}/links/${c.uid}/with/${other}`, theirsPath = `${G}/links/${other}/with/${c.uid}`;
  const [mineDoc, theirsDoc] = await Promise.all([deps.getPrivateDocument(env, minePath), deps.getPrivateDocument(env, theirsPath)]);
  // Cada persona levanta solo su bloqueo: si la otra también bloqueó, el suyo queda.
  const state = fieldsOf(mineDoc).state || null, theyBlock = fieldsOf(theirsDoc).state === "bloqueaste";
  const now = new Date(deps.now());
  const me = { otherWho: c.profile.communityHandle, otherName: c.profile.communityDisplayName };
  const them = { otherWho: input.who, otherName: otherProfile.communityDisplayName || "" };
  const put = (path, doc, fields) => doc?.updateTime
    ? { mode: "update", path, updateTime: doc.updateTime, fields: deps.firestoreFields({ ...fields, updatedAt: now }) }
    : { mode: "create", path, fields: deps.firestoreFields({ ...fields, updatedAt: now }) };
  const del = (path, doc) => doc ? [{ mode: "delete", path }] : [];
  // Cuenta amistades para la insignia Conexión. Los niveles ganados no se pierden al quitar a alguien.
  const friends = (delta) => [[c.profilePath, c.profileDocument], [memberPath(other), otherDocument]]
    .filter(([, doc]) => doc?.updateTime).map(([path, doc]) => counterWrite(deps, path, doc, { friendsCount: delta }));
  let writes, result;
  switch (input.action) {
    case "seguir": case "pedir":
      if (!otherActive || state === "bloqueaste" || state === "te-bloqueo") return fail(404);
      if (state === "amigo" || state === "enviada") return { ok: true, state };
      if (state === "recibida") return changeCommunityRelation(env, idToken, { who: input.who, action: "aceptar" }, { dependencies: deps });
      writes = [put(minePath, mineDoc, { ...them, state: "enviada" }), put(theirsPath, theirsDoc, { ...me, state: "recibida" })];
      result = "enviada"; break;
    case "aceptar":
      if (state !== "recibida") return fail(409);
      writes = [put(minePath, mineDoc, { ...them, state: "amigo" }), put(theirsPath, theirsDoc, { ...me, state: "amigo" }), ...friends(1)];
      result = "amigo"; break;
    case "dejar": case "quitar-seguidor": {
      // De los dos, el lado que se corta: lo sigo yo, o me sigue la otra persona.
      const [cut, mineLeft, theirsLeft] = input.action === "dejar" ? ["enviada", "recibida", "enviada"] : ["recibida", "enviada", "recibida"];
      if (state === "amigo") writes = [put(minePath, mineDoc, { ...them, state: mineLeft }), put(theirsPath, theirsDoc, { ...me, state: theirsLeft }), ...friends(-1)];
      else if (state === cut) writes = [...del(minePath, mineDoc), ...del(theirsPath, theirsDoc)];
      else return { ok: true, state };
      result = state === "amigo" ? mineLeft : null; break;
    }
    case "quitar":
      if (!["amigo", "enviada", "recibida"].includes(state)) return { ok: true, state: state === "bloqueaste" ? state : null };
      writes = [...del(minePath, mineDoc), ...del(theirsPath, theirsDoc), ...(state === "amigo" ? friends(-1) : [])];
      result = null; break;
    case "bloquear":
      if (state === "bloqueaste") return { ok: true, state };
      writes = [put(minePath, mineDoc, { ...them, state: "bloqueaste" }), ...(theyBlock ? [] : [put(theirsPath, theirsDoc, { ...me, state: "te-bloqueo" })]), ...(state === "amigo" ? friends(-1) : [])];
      result = "bloqueaste"; break;
    case "desbloquear":
      if (state !== "bloqueaste") return { ok: true, state };
      writes = theyBlock ? [put(minePath, mineDoc, { ...them, state: "te-bloqueo" })] : [...del(minePath, mineDoc), ...del(theirsPath, theirsDoc)];
      result = null; break;
  }
  if (!writes.length) return { ok: true, state: result };
  const committed = await deps.commitPrivateWrites(env, writes);
  return committed.committed ? { ok: true, state: result } : fail(409);
}
