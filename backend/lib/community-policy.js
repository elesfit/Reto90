/**
 * Reglas puras de la comunidad del Reto (sin red ni Firestore).
 * Todo lo que llega del navegador se valida acá antes de escribir.
 */
export const COMMUNITY_TEXT_MAX = 280;
export const COMMUNITY_REPORTS_TO_HIDE = 3;
/** Días entre salir de la comunidad y el borrado definitivo de todo lo publicado. */
export const COMMUNITY_RETENTION_DAYS = 30;
// «comunidad»: la ve toda la comunidad ELESFIT, también las ediciones siguientes.
export const COMMUNITY_AUDIENCES = Object.freeze(["comunidad", "amigos"]);
/** Fotos: JPEG ya achicado en el teléfono; se guarda sin metadatos y se publica con aprobación. */
export const COMMUNITY_PHOTO_MAX = 350 * 1024;
/**
 * Chispas: publicaciones que se ven 24 horas. Sin foto, cuentan desde que se suben;
 * con foto, desde que ELESFIT la aprueba. Si en 48 horas nadie la revisó, vence sola.
 */
export const CHISPA_MS = 24 * 3600_000, CHISPA_WAIT_MS = 48 * 3600_000;
export const CHISPA_TEXT_MAX = 120, CHISPAS_ACTIVE_MAX = 10;
/** Días que una Chispa reportada y vencida espera la revisión antes de borrarse igual. */
export const CHISPA_REVIEW_DAYS = 30;
/** Likes mínimos para que un comentario quede destacado y para la insignia de comentario destacado. */
export const FEATURED_COMMENT_MIN = 2;
export const FEATURED_COMMENT_BADGE = 3;
/** Fuerza + comentarios mínimos para la publicación destacada de la semana. */
export const FEATURED_WEEK_MIN = 3;
/**
 * Insignias de comunidad. No suman puntos EPS ni tocan el ranking.
 * `counter` es el campo del perfil que las mueve; al llegar a `goal` quedan ganadas para siempre.
 */
// Cada familia tiene 4 niveles (bronce, plata, oro, oro con rubíes). «goal» es el nivel 1.
// La marca del nivel 1 sigue siendo badge_<id>; los niveles 2 a 4 son badge_<id>_<n>.
export const COMMUNITY_BADGES = Object.freeze([
  { id: "primera", art: "publicar", name: "Publicar", detail: "Publicaciones en la comunidad", counter: "postsCount", tiers: [1, 10, 25, 50] },
  { id: "voz", art: "voz", name: "Voz del grupo", detail: "Comentarios en publicaciones de otras personas", counter: "commentsCount", tiers: [3, 10, 25, 50] },
  { id: "alentador", art: "alentador", name: "Alentador", detail: "«Fuerza» dados a otras personas", counter: "fuerzaGiven", tiers: [5, 20, 50, 100] },
  { id: "comentario", art: "comentario", name: "Comentario destacado", detail: `Comentarios tuyos que llegaron a ${FEATURED_COMMENT_BADGE} «fuerza»`, counter: "featuredComments", tiers: [1, 3, 10, 25] },
  { id: "semana", art: "semana", name: "Publicación de la semana", detail: "Semanas en que tu publicación fue la de más fuerza y comentarios", counter: "weeklyWins", tiers: [1, 2, 4, 8] },
  { id: "conexion", art: "conexion", name: "Conexión", detail: "Amistades en la comunidad", counter: "friendsCount", tiers: [1, 3, 5, 10] },
  { id: "foto", art: "foto", name: "Foto aprobada", detail: "Fotos tuyas aprobadas por ELESFIT", counter: "photosApproved", tiers: [1, 3, 6, 12] },
].map((b) => Object.freeze({ ...b, goal: b.tiers[0], tiers: Object.freeze([...b.tiers]) })));
/** Nombre del campo que marca para siempre un nivel ganado. */
export const badgeFlag = (id, level) => (level === 1 ? `badge_${id}` : `badge_${id}_${level}`);
/**
 * Reacciones a publicaciones y al canal. Cada persona tiene una sola por contenido.
 * `fuerza` guarda el total (así destacados, insignias y datos viejos siguen igual)
 * y `r_<reacción>` las que no son «Fuerza».
 */
export const REACTIONS = Object.freeze(["fuerza", "fuego", "aplauso", "crack", "abrazo", "risa"]);
const EXTRA_REACTIONS = REACTIONS.slice(1);
export function reactionCounts(target) {
  const out = {};
  let rest = Math.max(0, target.fuerza || 0);
  for (const kind of EXTRA_REACTIONS) { out[kind] = Math.min(rest, Math.max(0, target[`r_${kind}`] || 0)); rest -= out[kind]; }
  return { fuerza: rest, ...out };
}
/** Reacción guardada; las anteriores a las reacciones no tienen tipo y son «Fuerza». */
export const reactionOf = (saved) => (saved ? (EXTRA_REACTIONS.includes(saved.kind) ? saved.kind : "fuerza") : null);
/** Campos a guardar cuando alguien pasa de una reacción a otra (null = ninguna). */
export function shiftReaction(target, from, to) {
  const out = { fuerza: Math.max(0, (target.fuerza || 0) + (to ? 1 : 0) - (from ? 1 : 0)) };
  for (const kind of EXTRA_REACTIONS) {
    const delta = (to === kind ? 1 : 0) - (from === kind ? 1 : 0);
    if (delta) out[`r_${kind}`] = Math.max(0, (target[`r_${kind}`] || 0) + delta);
  }
  return out;
}
export const QUOTE_MAX = 90;
export const CHANNEL_TEXT_MAX = 600;
/** Personaje y colores: listas cerradas, así no hace falta revisar imágenes de perfil. */
export const COMMUNITY_AVATARS = Object.freeze(["rafaga", ...REACTIONS]);
export const COMMUNITY_COLORS = Object.freeze(["hueso", "rosa", "palo", "bordo"]);
/** Premios de los cofres de racha: lista cerrada. En el perfil solo se guarda lo ya comprobado (0 = sin nada). */
export const PRIZE_DAYS = Object.freeze([7, 30, 60, 90]);
export const PRIZE_FIELDS = Object.freeze({ marco: "communityMarco", fondo: "communityFondo", titulo: "communityTitulo" });
const prize = (value) => (PRIZE_DAYS.includes(value) ? value : null);
/** `null` si la persona nunca eligió ninguno. */
export const prizesOf = (profile) => Number.isInteger(profile?.communityMarco)
  ? Object.fromEntries(Object.entries(PRIZE_FIELDS).map(([k, field]) => [k, prize(profile[field])])) : null;
/** Nombre para buscar: sin tildes ni mayúsculas. Sale del nombre visible, no agrega ningún dato. */
export const searchName = (name) => String(name || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ").slice(0, 60);
/** Personaje, versión de la foto si subió una, y marco y título. `null` si todavía no eligió nada: la app muestra uno de partida. */
export function lookOf(profile) {
  const marco = prize(profile?.communityMarco), titulo = prize(profile?.communityTitulo), extra = { ...(marco ? { marco } : {}), ...(titulo ? { titulo } : {}) };
  const look = COMMUNITY_AVATARS.includes(profile?.communityAvatar) && COMMUNITY_COLORS.includes(profile?.communityColor)
    ? { avatar: profile.communityAvatar, color: profile.communityColor } : null;
  // Un perfil oculto por reportes tampoco muestra la foto.
  return profile?.communityFace && profile.introHidden !== true ? { ...look, foto: profile.communityFace, ...extra } : look || marco || titulo ? { ...look, ...extra } : null;
}
export function cleanLook(value) {
  if (!value || typeof value !== "object" || Object.keys(value).length !== 2 ||
    !COMMUNITY_AVATARS.includes(value.avatar) || !COMMUNITY_COLORS.includes(value.color)) throw new Error("Personaje inválido");
  return { communityAvatar: value.avatar, communityColor: value.color };
}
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

/** Mensaje del canal: lo escribe ELESFIT, así que puede llevar un enlace (por ejemplo, el de un vivo). */
export function cleanChannelMessage(value) {
  if (typeof value !== "string" || value.length > CHANNEL_TEXT_MAX * 4) throw new Error("Texto inválido");
  const text = value.normalize("NFKC").replace(/\r\n?/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (!text || [...text].length > CHANNEL_TEXT_MAX || CONTROL.test(text.replace(/\n/g, ""))) throw new Error("Texto inválido");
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

/** Presentación del perfil: una sola línea, con el mismo filtro que los comentarios. */
export const BIO_MAX = 120;
export function cleanBio(value) {
  if (value !== "" && typeof value !== "string") throw new Error("Presentación inválida");
  return cleanText(value.replace(/\s+/g, " "), { required: false, max: BIO_MAX });
}
/** Solo el usuario de Instagram, nunca un enlace. Vacío lo saca. */
export function cleanInstagram(value) {
  if (typeof value !== "string" || value.length > 40) throw new Error("Instagram inválido");
  const user = value.normalize("NFKC").trim().replace(/^@/, "").toLowerCase();
  if (user && (!/^[a-z0-9._]{1,30}$/.test(user) || /^\.|\.$|\.\./.test(user))) throw new Error("Instagram inválido");
  return user;
}
export const INSTAGRAM_VIEWERS = Object.freeze(["nadie", "amigos", "comunidad"]);
export const instagramViewers = (value) => (INSTAGRAM_VIEWERS.includes(value) ? value : "amigos");

export function cleanAudience(value) {
  if (!COMMUNITY_AUDIENCES.includes(value)) throw new Error("Visibilidad inválida");
  return value;
}

/** Ejercicios de un entreno: «f2a.gym.0x3@42.5!» = rutina, lugar, ejercicio × series, kilos (si los muestra) y récord. */
const DETAIL_ITEM = String.raw`\d{1,2}x[1-9](?:@\d{1,3}(?:\.\d{1,2})?)?!?`;
const DETAIL = new RegExp(`^[a-z0-9]{2,8}\\.(?:gym|casa)\\.${DETAIL_ITEM}(?:,${DETAIL_ITEM}){0,11}$`);

/** Valida lo que se comparte. `ref` es un dato chico y acotado, nunca texto libre. */
// Un diseño describe la presentación de una foto, nunca una acreditación.
export function knownTemplate(id, version) {
  return version === 1 && ["S01", "R01", "C01"].includes(id);
}
const templateKeys = ["templateId", "templateVersion", "templateEdition", "requestId"];
const imageKeys = new Set(["kind", "text", "photo", "audience", "chispa", ...templateKeys]);

export function cleanPost(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Publicación inválida");
  const allowed = new Set(["kind", "week", "session", "days", "badge", "text", "audience", "photo", "color", "detail", "minutes", "volume", "chispa", ...templateKeys]);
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
  if (input.photo !== undefined && (typeof input.photo !== "string" || !input.photo)) throw new Error("Foto inválida");
  if (input.color !== undefined && !COMMUNITY_COLORS.includes(input.color)) throw new Error("Color inválido");
  if (input.detail !== undefined && (kind !== "entreno" || typeof input.detail !== "string" || !DETAIL.test(input.detail))) throw new Error("Detalle inválido");
  // Duración y kilos movidos: solo acompañan a un entreno, dentro de lo posible para una persona.
  if (input.minutes !== undefined && (kind !== "entreno" || !int(input.minutes, 1, 300))) throw new Error("Duración inválida");
  if (input.volume !== undefined && (kind !== "entreno" || !int(input.volume, 1, 200_000))) throw new Error("Kilos inválidos");
  if (input.chispa !== undefined && input.chispa !== true) throw new Error("Chispa inválida");
  if (input.chispa && kind === "mensaje" && input.photo === undefined) throw new Error("Foto requerida en una chispa, dato inválido");
  const text = cleanText(input.text, { required: kind === "mensaje" && input.photo === undefined, ...(input.chispa ? { max: CHISPA_TEXT_MAX } : {}) });
  const audience = input.audience === undefined ? undefined : cleanAudience(input.audience);
  if (templateKeys.some(key => Object.hasOwn(input, key))) {
    const { templateId, templateVersion, templateEdition, requestId } = input;
    if (!knownTemplate(templateId, templateVersion) || kind !== "mensaje" || !input.photo ||
        !audience || typeof templateEdition !== "string" || !/^[a-z]{3}[0-9]{2}$/.test(templateEdition) ||
        typeof requestId !== "string" || !/^[a-f0-9]{32}$/.test(requestId) ||
        /[<>]/.test(text) || Object.keys(input).some(key => !imageKeys.has(key))) {
      throw new Error("Plantilla inválida");
    }
    return { kind, ref, text, audience, photo: input.photo, chispa: input.chispa === true,
      templateId, templateVersion, templateEdition, requestId };
  }
  return { kind, ref, text, ...(audience ? { audience } : {}), ...(input.color ? { color: input.color } : {}), ...(input.detail ? { detail: input.detail } : {}), ...(input.minutes ? { minutes: input.minutes } : {}), ...(input.volume ? { volume: input.volume } : {}), ...(input.chispa ? { chispa: true } : {}), ...(input.photo !== undefined ? { photo: input.photo } : {}) };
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
/** Las Chispas llevan «ch» adelante: el identificador alcanza para saber dónde están guardadas y cuándo se crearon. */
export const chispaId = (nowMs, random) => `ch${postId(nowMs, random)}`;
export const isChispaId = (id) => typeof id === "string" && /^ch\d{13}-/.test(id);
export const chispaCreatedAt = (id) => MAX_MS - Number(id.slice(2, 15));
export const chispaLive = (post, now) => Date.parse(post?.until || "") > now;
export function commentId(nowMs, random) {
  return String(nowMs).padStart(13, "0") + "-" + random;
}

/** Estado de la relación entre dos personas, visto desde `mine`. */
export const LINK_STATES = Object.freeze(["amigo", "enviada", "recibida", "bloqueaste", "te-bloqueo"]);

export function canSee({ post, viewerUid, link, authorActive, now }) {
  // Vencida, una Chispa no la ve nadie, tampoco quien la subió, aunque todavía no se haya borrado.
  if (post.chispa === true && !chispaLive(post, now)) return false;
  if (post.uid === viewerUid) return true;
  if (!authorActive || post.hidden === true) return false;
  // Una publicación con foto no se ve hasta que ELESFIT aprueba la foto.
  if (post.photo === true && post.photoStatus !== "aprobada") return false;
  if (link === "bloqueaste" || link === "te-bloqueo") return false;
  if (post.audience === "amigos") return link === "amigo";
  return post.audience === "comunidad";
}

/** Base64 estricto a bytes, con tope de tamaño antes de decodificar. */
export function decodePhoto(base64) {
  if (typeof base64 !== "string" || base64.length > Math.ceil(COMMUNITY_PHOTO_MAX / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4) {
    throw new Error("Foto inválida");
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  if (bytes.length > COMMUNITY_PHOTO_MAX) throw new Error("Foto inválida");
  return bytes;
}
export function encodeBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Semana de la comunidad: de lunes 00:00 a domingo 23:59, hora de Argentina (UTC-3). */
const AR_OFFSET = 3 * 3600_000, WEEK = 7 * 86_400_000;
export function weekStart(ms) {
  const local = ms - AR_OFFSET;
  const day = new Date(local).getUTCDay();
  const midnight = local - (local % 86_400_000);
  return midnight - ((day + 6) % 7) * 86_400_000 + AR_OFFSET;
}
export function weekKey(startMs) {
  return new Date(startMs - AR_OFFSET).toISOString().slice(0, 10);
}
export { WEEK as WEEK_MS };
