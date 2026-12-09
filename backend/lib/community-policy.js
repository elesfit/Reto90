/**
 * Reglas puras de la comunidad del Reto (sin red ni Firestore).
 * Todo lo que llega del navegador se valida acá antes de escribir.
 */
export const COMMUNITY_TEXT_MAX = 280;
export const COMMUNITY_REPORTS_TO_HIDE = 3;
export const COMMUNITY_AUDIENCES = Object.freeze(["edicion", "amigos"]);
export const COMMUNITY_KINDS = Object.freeze(["entreno", "racha", "insignia", "semana", "mensaje"]);

const CONTROL = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/;
// Sin enlaces, correos ni teléfonos: evita spam y que alguien exponga datos personales.
const LINK = /(?:https?:\/\/|www\.|\b[a-z0-9-]{2,}\.(?:com|net|org|ar|io|me|ly|app|link|gg|tv|co)\b|@[a-z0-9-]+\.[a-z]{2,})/i;
const PHONE = /(?:\d[\s().-]*){8,}/;

export function cleanText(value, { required = true, max = COMMUNITY_TEXT_MAX } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error("Texto requerido");
    return "";
  }
  if (typeof value !== "string" || value.length > max * 4) throw new Error("Texto inválido");
  const text = value.normalize("NFKC").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n").trim();
  if ((required && !text) || [...text].length > max || CONTROL.test(text.replace(/\n/g, ""))) throw new Error("Texto inválido");
  if (LINK.test(text) || PHONE.test(text)) throw new Error("Texto con datos de contacto o enlaces");
  return text;
}

export function cleanDisplayName(value) {
  if (typeof value !== "string") throw new Error("Nombre inválido");
  const name = value.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 40 || /[<>@]/.test(name) || CONTROL.test(name) || PHONE.test(name)) {
    throw new Error("Nombre inválido");
  }
  return name;
}

export function cleanAudience(value) {
  if (!COMMUNITY_AUDIENCES.includes(value)) throw new Error("Visibilidad inválida");
  return value;
}

/** Valida lo que se comparte. `ref` es un dato chico y acotado, nunca texto libre. */
export function cleanPost(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Publicación inválida");
  const allowed = new Set(["kind", "week", "session", "days", "badge", "text"]);
  if (Object.keys(input).some((key) => !allowed.has(key))) throw new Error("Campo no permitido");
  const kind = input.kind;
  if (!COMMUNITY_KINDS.includes(kind)) throw new Error("Tipo inválido");
  const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  let ref = "";
  if (kind === "entreno") {
    if (!int(input.week, 1, 13) || !int(input.session, 1, 7)) throw new Error("Entreno inválido");
    ref = `S${input.week}-E${input.session}`;
  } else if (kind === "semana") {
    if (!int(input.week, 1, 13)) throw new Error("Semana inválida");
    ref = `S${input.week}`;
  } else if (kind === "racha") {
    if (!int(input.days, 1, 91)) throw new Error("Racha inválida");
    ref = `R${input.days}`;
  } else if (kind === "insignia") {
    if (typeof input.badge !== "string" || !/^[a-z0-9][a-z0-9-]{1,39}$/.test(input.badge)) throw new Error("Insignia inválida");
    ref = input.badge;
  }
  const text = cleanText(input.text, { required: kind === "mensaje" });
  return { kind, ref, text };
}

/** Identificador público opaco: no deriva del uid y no permite reconstruirlo. */
export function isHandle(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{12}$/.test(value);
}
export function isDocId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(value);
}

/**
 * Ids ordenables: el listado de Firestore devuelve los documentos por nombre,
 * así que las publicaciones usan un prefijo invertido (la más nueva primero)
 * y los comentarios uno directo (el más viejo primero).
 */
const MAX_MS = 9_999_999_999_999;
export function postId(nowMs, random) {
  return String(MAX_MS - nowMs).padStart(13, "0") + "-" + random;
}
export function commentId(nowMs, random) {
  return String(nowMs).padStart(13, "0") + "-" + random;
}

/** Estado de la relación entre dos personas, visto desde `mine`. */
export const LINK_STATES = Object.freeze(["amigo", "enviada", "recibida", "bloqueaste", "te-bloqueo"]);

export function canSee({ post, viewerUid, link, authorActive }) {
  if (post.uid === viewerUid) return true;
  if (!authorActive || post.hidden === true) return false;
  if (link === "bloqueaste" || link === "te-bloqueo") return false;
  if (post.audience === "amigos") return link === "amigo";
  return post.audience === "edicion";
}
