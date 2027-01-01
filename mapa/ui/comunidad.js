/* Comunidad ELESFIT: un muro para todas las ediciones, con fotos aprobadas,
   «fuerza» en publicaciones y comentarios, destacados e insignias.
   Toda la información pasa por el Worker (client.community). La vista previa sin
   cliente usa ejemplos marcados y no envía nada. */

import { pilotoLocal } from "./compartir.js";
import { CORONA } from "./podio.js";
import { vibrar } from "./vibrar.js";
import { REACCIONES_CHICAS as DIBUJO_CHICO, montarReaccion } from "./reacciones.js";
import { bandejaDeReacciones, volarReaccion } from "./deslizar.js";
import { fondo, iguales, nombreTitulo, retrato as conMarco, titulo } from "./cofres.js";
import { COLORES, INSIGNIA_COM, aspecto, avatar as avatarDe, dibujo, figura, insigniaDe, pose, tarjeta, tarjetita, caras, selector } from "./personajes.js";
import { leerDetalle } from "../data/entreno-historial.js";
import { CHISPAS, chispear, completar, viajar } from "./botones.js";
import { compressImage, montarEncuadre, prepararFoto, soltarFoto, verFoto } from "./encuadre.js";
import { escena, queda, silueta, visor } from "./chispas.js";
import { iniciarCarga, terminarCarga, quitarAviso, avisoCarga, muroGris, comentariosGris } from "./carga.js";
import { sonar } from "./sonidos.js";

const ICON = {
  fuerza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  com: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.600"/><path d="M16.500 7.500v.01" stroke-width="2.600"/></svg>',
  llama: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a6.500 6.500 0 0 0 6.500-6.500c0-4.500-4-6-4.500-11-3 1.500-4.500 4.500-4 7.500-1-.5-1.700-1.500-1.800-2.800C6.500 10 5.500 12 5.500 14.500A6.500 6.500 0 0 0 12 21z"/></svg>',
  mundo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c3 2.500 3 14.500 0 17M12 3.500c-3 2.500-3 14.500 0 17"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  buscar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8"/></svg>',
};
/** Reacciones: una por persona. El total es el mismo «fuerza» de siempre. */
export const REACCIONES = [["fuerza", "Fuerza"], ["fuego", "Cometa"], ["aplauso", "Aplauso"], ["crack", "Crack"], ["abrazo", "Abrazo"], ["risa", "Risa"]];
// Cada copia lleva identificadores propios: si no, dos dibujos iguales comparten degradados.
let copia = 0;
const rxSvg = (k) => DIBUJO_CHICO[k].replaceAll(`rx-${k}-`, `rx-s${++copia}-${k}-`);
const RX_NAME = Object.fromEntries(REACCIONES);
const smile = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 1-7-7.900M8.500 14a4 4 0 0 0 7 0M9 9.500v.1M15 9.500v.1M19 2v6M16 5h6"/></svg>';
/** Reacciones de una publicación en un solo renglón: tu reacción con el total al lado y, a la derecha, las que ya puso
    la gente (o la carita), que abren las seis. Un toque manda «Fuerza»; mantener apretado deja deslizar. */
export function reactionBar(x, { disabled = false, extra = "" } = {}) {
  const mine = x.myReaction || (x.myFuerza ? "fuerza" : null), k = RX_NAME[mine] ? mine : "fuerza", total = Math.max(0, Number(x.fuerza) || 0);
  const others = REACCIONES.filter(([id]) => (x.reactions?.[id] || 0) > 0);
  const top = [...others].sort((a, b) => x.reactions[b[0]] - x.reactions[a[0]]).slice(0, 3), son = others.map(([id, n]) => `${n}: ${Number(x.reactions[id])}`).join(", ");
  const caras = top.map(([id]) => `<i><img src="${dibujo(id)}" alt=""></i>`).join(""), cuantas = `${total} ${total === 1 ? "reacción" : "reacciones"}`;
  const boton = disabled ? !total ? "" : `<span class="cm-act quieto" role="img" aria-label="${cuantas}"><i class="cm-rx">${rxSvg(top[0]?.[0] || "fuerza")}</i><b>${total || ""}</b></span>`
    : `<button type="button" class="cm-act${mine ? " on" : ""}" data-act="fuerza" data-hold data-mine="${mine ? k : ""}" aria-pressed="${mine ? "true" : "false"}" aria-label="${RX_NAME[k]}. ${cuantas}"><i class="cm-rx">${rxSvg(k)}</i><b>${total || RX_NAME[k]}</b></button>`;
  const mix = caras ? `<span class="cm-mix" role="img" aria-label="${son}">${caras}</span>` : "";
  return `<div class="cm-react">${boton}${extra}${disabled ? mix : `<button type="button" class="cm-act cm-pick${caras ? " con-caras" : ""}" data-act="pick" aria-label="Elegir otra reacción${son ? `. ${son}` : ""}" aria-expanded="false">${mix || smile}</button>`}</div>`;
}
/** Corazón de un comentario: grande, a la derecha y con el número debajo. En los propios solo se ve el total. */
function corazon(k) {
  const n = Math.max(0, Number(k.fuerza) || 0) || "";
  return k.mine ? `<button type="button" class="cm-cor mia${n ? " con" : ""}" data-act="clikemio" aria-label="${n ? `Tu comentario tiene ${n} me gusta` : "Tu comentario todavía no tiene me gusta"}">${ICON.heart}<b>${n}</b></button>`
    : `<button type="button" class="cm-cor${k.myFuerza ? " on" : ""}" data-act="clike" aria-pressed="${k.myFuerza ? "true" : "false"}" aria-label="Me gusta el comentario de ${esc(k.name)}">${ICON.heart}${CHISPAS}<b>${n}</b></button>`;
}
/** De un enlace pegado o de «@usuario» queda solo el usuario. */
export const usuarioDeInstagram = (v) => String(v || "").trim().replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "").toLowerCase();
const IG_OK = /^(?!\.)(?!.*\.\.)[a-z0-9._]{1,30}(?<!\.)$/;
/** El mejor peso de cada ejercicio, sacado solo de los entrenos publicados con los pesos a la vista. */
export function marcasDe(posts) {
  const m = new Map();
  for (const p of posts) for (const x of (p.kind === "entreno" && leerDetalle(p.detail)) || []) if (x.kg > (m.get(x.nombre) || 0)) m.set(x.nombre, x.kg);
  return [...m].sort((a, b) => b[1] - a[1]);
}
const BADGE_ICON = { primera: ICON.flag, voz: ICON.com, alentador: ICON.fuerza, comentario: ICON.star, semana: ICON.trophy, conexion: ICON.fuerza, foto: ICON.camera };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Dibujo de cada insignia. El servidor nuevo lo manda en `art`; el anterior no, y sin esto quedaba un ícono genérico.
const BADGE_ART = { primera: "publicar", voz: "voz", alentador: "alentador", comentario: "comentario", semana: "semana", conexion: "conexion", foto: "foto" };
export const BADGE_TIER = ["Sin ganar", "Bronce", "Plata", "Oro", "Rubí"];
export const badgeLevel = (b) => Math.max(0, Math.min(4, Number(b?.level ?? (b?.earned ? 1 : 0)) || 0));
export const badgeSrc = (b, level = badgeLevel(b)) => {
  const art = Object.hasOwn(BADGE_ART, b?.id) ? BADGE_ART[b.id] : /^[a-z]+$/.test(b?.art || "") ? b.art : "";
  return art ? `../assets/v/insignias/comunidad/insignia-${art}-${Math.max(1, Math.min(4, level))}.webp` : "";
};
/** Una entrada por nivel ganado, con la forma que usa el aviso de insignias. */
export const badgeWins = (list) => (Array.isArray(list) ? list : []).flatMap((b) => Array.from({ length: badgeSrc(b) ? badgeLevel(b) : 0 }, (_, i) => ({
  key: `com-${b.id}-${i}`, src: badgeSrc(b, i + 1), name: b.name, community: true, lvl: i,
  how: `${BADGE_TIER[i + 1]} · ${b.detail}${Array.isArray(b.tiers) ? `: ${b.tiers[i]}` : ""}` })));

export function kindLine(kind, ref, badgeName = (id) => "") {
  let m;
  if (kind === "entreno" && (m = /^S(\d+)-E(\d+)$/.exec(ref))) return `Completó el entreno ${m[2]} de la semana ${m[1]}`;
  if (kind === "semana" && (m = /^S(\d+)$/.exec(ref))) return `Cerró la semana ${m[1]} completa`;
  if (kind === "racha" && (m = /^R(\d+)$/.exec(ref))) return `Lleva ${m[1]} ${m[1] === "1" ? "día" : "días"} de racha`;
  if (kind === "insignia") return `Ganó la insignia ${badgeName(ref) || insigniaDe(ref)?.nombre || ""}`.trim();
  return "";
}

/** Lo que guarda el servidor: «enviada» lo sigo, «recibida» me sigue, «amigo» nos seguimos los dos. */
const SIGO = ["enviada", "amigo"], ME_SIGUE = ["recibida", "amigo"];

/** Edición en la que estaba quien publicó: así quien llega después sabe de cuándo es. */
export function editionLabel(group, breve = false) {
  if (breve) return { ene27: "Ed. Feb 2027", abr27: "Ed. May 2027" }[group] || "";
  return { ene27: "Edición febrero 2027", abr27: "Edición mayo 2027" }[group] || "";
}

export function ago(iso, now = Date.now()) {
  const t = Date.parse(iso || ""); if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "recién";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ayer" : d < 7 ? `hace ${d} días` : new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

/** Texto del canal: se escapa entero y solo los enlaces https se pueden tocar. */
export function linkify(text) {
  return String(text ?? "").split(/(https:\/\/[^\s<>"']+)/).map((part, i) => {
    if (i % 2 === 0) return esc(part);
    const tail = /[.,;:!?)]+$/.exec(part)?.[0] || "", url = part.slice(0, part.length - tail.length);
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>${esc(tail)}`;
  }).join("");
}

/** Conversaciones: cada comentario con sus respuestas debajo, en un solo nivel de sangría. */
export function hilos(comments) {
  const por = new Map(comments.map((k) => [k.id, k])), out = new Map();
  const raiz = (k) => { let x = k; for (let i = 0; i < 60 && x.reply && !x.reply.gone && por.has(x.reply.id); i++) x = por.get(x.reply.id); return x; };
  for (const k of comments) { const a = raiz(k); if (!out.has(a)) out.set(a, []); if (a !== k) out.get(a).push(k); }
  return [...out].map(([k, hijos]) => [k, hijos.sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0))]);
}
/** Lo que el servidor va a guardar como referencia, para mostrar la tarjeta antes de publicar. */
export const refDe = (b) => b?.kind === "entreno" ? `S${b.week}-E${b.session}` : b?.kind === "semana" ? `S${b.week}` : b?.kind === "racha" ? `R${b.days}` : b?.badge || "";

const toBase64 = (bytes) => { let b = ""; for (let i = 0; i < bytes.length; i += 0x8000) b += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(b); };
const fromBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// Datos de ejemplo: solo para mostrar cómo se ve cuando no hay servicio. Nunca se envían.
const EXAMPLE = (() => {
  const h = (min) => new Date(Date.now() - min * 60000).toISOString();
  return {
    featured: "ejemplo-002",
    posts: [
      { id: "ejemplo-001", who: "ejemploAAAAA", name: "Participante A", kind: "entreno", ref: "S3-E2", text: "Hoy costó, pero salió completo.", audience: "comunidad", edition: "ene27", createdAt: h(12), fuerza: 8, comments: 2, myFuerza: true, reactions: { fuerza: 5, fuego: 3 }, photo: true, examplePhoto: true,
        top: { id: "ejemplo-c1", who: "ejemploDDDDD", name: "Participante D", text: "¡Esa barra está pesada! Vamos que se puede.", fuerza: 4 } },
      { id: "ejemplo-002", who: "ejemploBBBBB", name: "Participante B", kind: "mensaje", ref: "", text: "Terminé el reto: 90 días, 39 entrenos y 2 kilos más en sentadilla de lo que pensaba. Gracias a todos por el aguante 💪", audience: "comunidad", edition: "ene27", createdAt: h(60 * 30), fuerza: 21, comments: 9, myFuerza: false },
      { id: "ejemplo-003", who: "ejemploCCCCC", name: "Participante C", kind: "racha", ref: "R15", text: "", audience: "comunidad", edition: "ene27", createdAt: h(95), fuerza: 5, comments: 0, myFuerza: false },
    ],
    comments: [
      { id: "ejemplo-c1", who: "ejemploDDDDD", name: "Participante D", text: "¡Esa barra está pesada! Vamos que se puede.", createdAt: h(9), fuerza: 4, featured: true },
      { id: "ejemplo-c2", who: "ejemploEEEEE", name: "Participante E", text: "Yo también entreno a la mañana.", createdAt: h(5), fuerza: 0, edited: true, reply: { id: "ejemplo-c1", name: "Participante D", text: "¡Esa barra está pesada! Vamos que se puede." } },
    ],
    channel: [{ id: "ejemplo-m1", text: "Mañana arranca la semana 5. Suben las series: miren el descanso entre una y otra.", createdAt: h(50), fuerza: 14, reactions: { fuerza: 8, fuego: 6 }, myReaction: null }],
    badges: [
      { id: "primera", name: "Primer paso", detail: "Tu primera publicación en la comunidad", goal: 1, progress: 1, earned: true },
      { id: "voz", name: "Voz del grupo", detail: "10 comentarios en publicaciones de otras personas", goal: 10, progress: 4, earned: false },
      { id: "alentador", name: "Alentador", detail: "25 «fuerza» dados a otras personas", goal: 25, progress: 11, earned: false },
      { id: "comentario", name: "Comentario destacado", detail: "Un comentario tuyo llegó a 3 «fuerza»", goal: 1, progress: 0, earned: false },
      { id: "semana", name: "Publicación de la semana", detail: "La publicación con más fuerza y comentarios de la semana", goal: 1, progress: 0, earned: false },
    ],
  };
})();

// El JPEG moderado es la representación compatible. Nunca interpretar datos
// de una tarjeta como una concesión de EPS, de insignia o de posición.
export function etiquetaPlantilla(p) {
  if (p?.kind !== "mensaje" || p.templateVersion !== 1 || !p.photo) return "";
  const nombres = { S01:"Entrenamiento", R01:"Racha", C01:"Resumen semanal" };
  return typeof p.templateId === "string" && Object.hasOwn(nombres,p.templateId)
    ? nombres[p.templateId] + " · publicación personal" : "";
}

const nombrePlantilla = { S01:"Serie", R01:"Encendido", C01:"Balance" };

export function mountCommunity({ root, disenar = null, client, shareables = () => [], badgeName, readOnly = false, suggestedName = "", ownName = () => "", premios = { leer: () => null, respaldo: () => "", emparejar: () => false, guardados() {}, activarRespaldo() {} }, puesto = async () => null, jefes = () => "", vistas = { leer: () => [], guardar() {} }, isCurrent = ()=>true, onBadges = () => {},
  // Foto o personaje de la app: es el mismo en los dos lados.
  cara = { look: () => null, foto: async () => null, guardar() {}, adoptar() {}, elegir: null, rechazada() {}, subida() {} } }) {
  if (!root || root.dataset.cm) return { refresh() {}, entrar() {}, precargar() {}, puedePublicar: () => false, publicar() {}, publicarImagen() {}, check() {}, showBadges() {}, repintarPersona() {}, canal() {}, perfil() {}, elegirCara() {}, caraElegida() {}, miPerfil: async () => false, quienSoy: async () => null, closeSheet: () => false, aspecto: async () => {}, foto: async () => {} };
  root.dataset.cm = "1";
  const box = root.querySelector("#cm-box");
  const st = { seguidoresVistos: new Set(vistas.leer("seguidores")), gente: { tab: "buscar", q: "", lista: null, next: "", turno: 0, estado: "" }, profile: null, channel: [], reply: null, visto: new Set(), abiertos: new Set(), openMe: "", posts: [], next: "", buscando: false, chispas: [], chispasVistas: new Set(vistas.leer()), featured: null, people: [], tab: "muro", example: false, comments: new Map(),
    busy: false, photos: new Map(), destapadas: new Set(), editing: null, draft: { text: "", share: null, color: null, audience: null, photo: null, chispa: false } };
  let disposed=false;
  const live=()=>!disposed&&isCurrent();
  const api = (action, opts) => live()&&client && typeof client.community === "function" ? client.community(action, opts) : Promise.reject(new Error("sin servicio"));

  function toast(msg) {
    // Una hoja que se está cerrando no puede mostrarlo: va a la de abajo o al muro, y el muro lo conserva al redibujarse.
    const l = layers.findLast((x) => !x.yendo), n = (l ? l.el : root).querySelector(".cm-status"); if (!n) return;
    n.textContent = msg; toast.muro = l ? "" : msg; clearTimeout(toast.t); toast.t = setTimeout(() => { toast.muro = ""; for (const x of [n, root.querySelector("#cm-status")]) if (x) x.textContent = ""; }, 4200);
  }

  function joinCard() {
    const p = st.profile || {};
    const aud = p.audience === "amigos" ? "amigos" : "comunidad";
    return `<div class="cm-join" id="cm-join">
      ${p.consent ? "" : `<div class="cm-join-hd f-rosa"><h3>Sumate a la comunidad</h3><p>Compartí tus entrenos, rachas y fotos, y alentá a los demás. Es voluntario y podés salir cuando quieras.</p><span class="per"><img src="assets/rafi/celebra.webp" alt="" decoding="async"></span></div>`}
      <label class="f" for="cm-name">Nombre que van a ver</label>
      <input class="inp" id="cm-name" maxlength="40" autocomplete="nickname" value="${esc(p.displayName || suggestedName)}" placeholder="Cómo querés aparecer">
      <label class="f">Quién ve lo que publicás (podés cambiarlo en cada publicación)</label>
      <div class="seg desliza cm-aud" role="radiogroup">
        <button type="button" role="radio" data-aud="comunidad" aria-checked="${aud === "comunidad"}">Toda la comunidad</button>
        <button type="button" role="radio" data-aud="amigos" aria-checked="${aud === "amigos"}">Solo amigos</button>
      </div>
      <p class="small">Tus amigos son las personas que seguís y que también te siguen.</p>
      <details class="cm-rules-fold"><summary>¿Quién ve lo que publico y cómo se moderan las fotos?</summary><p class="small cm-rules">Lo que publiques para «Toda la comunidad» lo ve cualquier persona de la comunidad ELESFIT, también quienes se sumen en próximas ediciones. Un control automático revisa cada foto: si muestra desnudez o violencia no se publica, y si hay dudas sale tapada. Si el control no responde, la foto espera a que ELESFIT la apruebe. Sin enlaces, teléfonos ni correos. Si tres personas reportan algo, se oculta hasta que Leandro lo revise. Si alguien de la comunidad toca tu nombre, ve tu personaje, tus insignias de comunidad, cuántas personas te siguen y a cuántas seguís, y lo que publicaste para esa persona. Nunca tu peso, tus medidas ni tus controles.</p></details>
      <div class="stack"><button class="btn" type="button" id="cm-save">${p.consent ? "Guardar cambios" : "Unirme a la comunidad"}</button>
      ${p.consent ? '<button class="btn-text" type="button" id="cm-leave">Salir de la comunidad</button>' : ""}</div></div>`;
  }

  function badgesView() {
    const list = st.profile?.badges || [];
    if (!list.length) return "";
    const card = (b) => {
      const lvl = badgeLevel(b), src = badgeSrc(b);
      const img = src ? `<img class="cm-bimg" src="${src}" alt="" decoding="async" loading="lazy">` : `<span class="cm-bic">${BADGE_ICON[b.id] || ICON.star}</span>`;
      const next = lvl >= 4 ? "Nivel máximo" : lvl && !b.tiers ? "Ganada" : `${b.progress}/${b.goal}${lvl ? " para el próximo" : ""}`;
      return `<div class="cm-bdg${lvl ? " on" : ""}" title="${esc(b.detail)}">${img}<b>${esc(b.name)}</b><em>${BADGE_TIER[lvl]}</em><small>${next}</small></div>`;
    };
    return `<section class="cm-badges" aria-label="Tus insignias de comunidad"><h3 class="cm-h">Insignias de comunidad <small>no suman puntos al ranking</small></h3>
      <div class="cm-brow">${list.map(card).join("")}</div></section>`;
  }

  // El servidor nuevo manda `look` en el perfil. Con el anterior no hay personaje, color ni perfiles completos.
  const nuevo = () => st.example || !!(st.profile && "look" in st.profile);
  const yo = () => ({ who: st.profile?.handle || "", name: st.profile?.displayName || suggestedName || "Vos", look: conMiFoto((st.profile?.consent || st.example ? st.profile?.look : null) || cara.look()) });
  const mia = (who) => !!who && who === st.profile?.handle;
  /** Lo propio se ve igual en toda la app: con la foto de este celular, aunque el control todavía no la haya aprobado para los demás. */
  const miFoto = () => cara.url?.() || "", soloYoLaVeo = () => !st.example && !!miFoto() && !st.profile?.look?.foto;
  const conMiFoto = (look) => miFoto() ? { ...look, url: miFoto() } : look;
  const avatar = (look, who, clase) => avatarDe(mia(who) ? conMiFoto(look) : look, who, clase);

  /* ---------- Publicar ---------- */
  function opciones() {
    const ganadas = nuevo() && !st.example ? (st.profile?.badges || []).filter((b) => badgeLevel(b) && Object.hasOwn(INSIGNIA_COM, b.id)).map((b) => ({ label: `Insignia ${b.name}`, body: { kind: "insignia", badge: `com-${b.id}-${badgeLevel(b)}` } })) : [];
    return [...shareables(), ...ganadas];
  }
  const conDetalle = () => st.profile?.detail === true;
  // El detalle va solo si el servidor lo acepta; los pesos, solo si la persona los muestra.
  const detalleDe = (o, d) => (o?.detalle && conDetalle() ? (d.pesos ? o.conPesos : o.detalle) : "");
  const claveDe = (o) => o.id || `${o.body.kind}|${refDe(o.body)}`;
  const elegida = (d) => (d.share === null ? null : opciones().find((o) => claveDe(o) === d.share && (d.chispa || !o.soloChispa))) || null;
  // El servidor nuevo avisa que acepta Chispas y los números del entreno; al anterior no se le manda nada de eso.
  const conChispas = () => st.profile?.chispas === true;
  const numerosDe = (o, d) => (conChispas() && o?.detalle ? { ...(o.minutos ? { minutes: o.minutos } : {}), ...(d.pesos && o.kilos ? { volume: o.kilos } : {}) } : {});
  const ICO_KIND = { entreno: ICON.fuerza, racha: ICON.llama, semana: ICON.flag, insignia: ICON.star };
  /** Entreno, racha o insignia: se suma solo si la persona lo elige. Lo que es propio de esa tarjeta va acá mismo. */
  function menuTarjetas(d, o, color, vista) {
    const conPesos = o && detalleDe(o, d) && o.conPesos !== o.detalle;
    const op = (id, on, ico, t) => `<button type="button" data-share="${esc(id)}" aria-pressed="${on}">${ico}<span>${esc(t)}</span></button>`;
    return `<div class="pu-menu" id="pu-menu"><div class="pu-ops" role="group" aria-label="Qué sumás">${op("", !o, ICON.x, d.chispa ? "Solo foto" : "Sin tarjeta")}${opciones().filter((x) => d.chispa || !x.soloChispa).map((x) => op(claveDe(x), x === o, x.soloChispa ? ICON.trophy : ICO_KIND[x.body.kind] || ICON.star, x.label)).join("")}</div>${d.chispa ? `${extras(d, o, color, conPesos)}<button type="button" class="pu-listo" data-act="tarjetas">Listo</button>` : ""}</div>`;
  }
  const extras = (d, o, color, conPesos) => `${conPesos ? `<button type="button" class="cm-tog" role="switch" aria-checked="${!!d.pesos}" data-act="pesos"><span>Mostrar mis pesos<small>Si no, se ven solo los ejercicios${o.minutos && conChispas() ? ", las series y los minutos" : " y las series"}.</small></span><i></i></button>` : ""}${o && !d.photo && nuevo() ? `<div class="cm-colores" role="group" aria-label="Color de la tarjeta">${COLORES.map(([id, n]) => `<button type="button" class="f-${id}" data-color="${id}" aria-pressed="${color === id}" aria-label="${n}"></button>`).join("")}</div>` : ""}`;
  const LLENAR = { chispa: "Llenar 9:16", muro: "4:5 Vertical" };
  /** La foto tal como va a quedar: encuadre, fondo desenfocado y lo que lleve encima. */
  function marcoFoto(d, encima) {
    const f = d.photo, tipo = d.chispa ? "chispa" : "muro", llena = f?.modo === "llenar" && !f.armada, url = f ? esc(verFoto(f)) : "";
    return `<div class="lz ${d.chispa ? "lz-ch" : "lz-mu"}${f ? (llena ? " mueve" : " original") : ""}${f?.armada ? " armada" : ""}${d.escribe && d.chispa ? " escribe" : ""}"${llena ? ' tabindex="0" role="group" aria-label="Encuadre de la foto. Arrastrá para moverla y acercá con dos dedos. Con teclado, flechas y más o menos."' : ""}>
      ${f ? `${llena ? "" : `<img class="lz-fondo" src="${url}" alt="">`}<img class="lz-foto" src="${url}" alt="Foto elegida" draggable="false">` : ""}${encima}
      ${f && !f.armada ? `<button type="button" class="lz-modo" data-act="encuadre" aria-label="Formato: ${llena ? LLENAR[tipo] : "Original"}. Tocá para cambiarlo">${llena ? LLENAR[tipo] : "Original"}</button>${llena && !f.movida ? '<p class="lz-tip">Arrastrá o acercá con dos dedos</p>' : ""}` : ""}</div>`;
  }
  const botonFoto = (d, clase, texto) => `<label class="${clase}"${texto ? "" : ` aria-label="${d.photo ? "Cambiar foto" : "Elegir foto"}"`}>${ICON.camera}${texto}<input type="file" id="cm-file" accept="image/*" hidden></label>`;
  const ICO_DISENO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/></svg>';
  /** Abre las plantillas 9:16. Una imagen que ya llegó armada desde un logro no se vuelve a abrir. */
  const botonDiseno = (d, o, texto) => disenar && (d.photo ? !d.photo.armada || d.photo.diseno : o) ? `<button type="button" ${texto ? "" : 'class="lz-ico lz-dis" '}data-act="disenar" aria-label="${d.photo?.armada ? "Editar el diseño" : "Diseñar con plantillas"}">${ICO_DISENO}${texto ? "<span>Diseñar</span>" : ""}</button>` : "";
  function composer() {
    const d = st.draft, o = elegida(d), kind = o?.body.kind, member = !!st.profile?.consent;
    const aud = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad"), amigos = aud === "amigos";
    const color = d.color || { racha: "hueso", entreno: "palo", semana: "rosa", insignia: "bordo" }[kind];
    const vista = o && { kind, ref: refDe(o.body), color, detail: detalleDe(o, d), chispa: d.chispa, ...numerosDe(o, d) };
    const donde = d.photo?.plantilla
      ? `<strong>${d.chispa ? "Chispa · 24 h" : "Muro"} · ${esc(nombrePlantilla[d.photo.plantilla.templateId])}</strong><button type="button" data-act="sinplantilla" style="min-height:44px">Quitar plantilla</button>`
      : conChispas() ? `<div class="seg desliza cm-donde" role="radiogroup" aria-label="Dónde lo compartís"><button type="button" role="radio" data-donde="muro" aria-checked="${!d.chispa}">En el muro</button><button type="button" role="radio" data-donde="chispa" aria-checked="${!!d.chispa}">Chispa de 24 h</button></div>` : "";
    const menu = d.menu ? menuTarjetas(d, o, color, vista) : "";
    const subir = (t) => `<button class="btn cm-pub${member ? "" : " ghost"}" type="button" id="cm-pub">${t}</button>`;
    const cuenta = (tope) => `<span class="small" id="cm-count">${[...d.text].length}/${tope}</span>`;
    if (d.chispa) {
      const x = { ...(vista || { kind: "mensaje", ref: "", chispa: true }), photo: !!d.photo, text: d.text.trim() }, hay = d.photo || o;
      const encima = `<div class="ver lz-capa">${hay ? escena(x, "") : ""}${d.photo ? '<p class="lz-rev">En revisión · Las 24 h empiezan al aprobarse</p>' : ""}</div>
        ${hay ? "" : botonFoto(d, "lz-elegir", "<span>Elegí una foto</span><small>Entrenando o de tu equipo. Sin terceros sin permiso, menores ni datos personales.</small>")}
        <div class="lz-der">${botonDiseno(d, o)}${d.photo?.armada ? "" : `<button type="button" class="lz-ico" data-act="escribir" aria-label="Escribir una frase" aria-pressed="${!!d.escribe}">Aa</button><button type="button" class="lz-ico" data-act="tarjetas" aria-label="Sumar entreno, racha o insignia" aria-expanded="${!!d.menu}" aria-controls="pu-menu">${ICON.llama}</button>`}${hay ? botonFoto(d, "lz-ico", "") : ""}${d.photo ? '<button type="button" class="lz-ico" data-act="unphoto" aria-label="Quitar foto">×</button>' : ""}</div>
        ${d.escribe && !d.menu ? `<textarea class="inp cm-text" id="cm-text" maxlength="120" rows="2" aria-label="Frase sobre la foto" placeholder="Escribí una frase">${esc(d.text)}</textarea>${cuenta(120)}` : ""}${menu}`;
      return `<div class="pu"><div class="pu-cab">${donde}</div>${marcoFoto(d, encima)}
        <div class="cm-fijo"><div class="seg desliza cm-paud" role="radiogroup" aria-label="Quién lo ve"><button type="button" role="radio" data-paud="comunidad" aria-checked="${!amigos}">Toda la comunidad</button><button type="button" role="radio" data-paud="amigos" aria-checked="${amigos}">${ICON.lock}Solo amigos</button></div>${subir("Subir mi chispa")}</div></div>`;
    }
    const conPesos = o && detalleDe(o, d) && o.conPesos !== o.detalle;
    const encima = `${o ? `<div class="lz-capa">${silueta(vista) || `<p>${esc(kindLine(kind, refDe(o.body), badgeName))}</p>`}</div>` : ""}<button type="button" class="lz-ico" data-act="unphoto" aria-label="Quitar foto">×</button>`;
    return `<div class="pu"><div class="pu-cab">${donde}<button type="button" class="pu-aud" data-act="audiencia" aria-label="Lo ve ${amigos ? "solo quien es amigo" : "toda la comunidad"}. Tocá para cambiarlo">${amigos ? `${ICON.lock}Solo amigos` : `${ICON.mundo}Comunidad`}</button></div>
      <textarea class="inp cm-text" id="cm-text" maxlength="280" rows="${d.photo || o ? 2 : 4}" aria-label="Mensaje" placeholder="Contá cómo te fue hoy...">${esc(d.text)}</textarea>
      ${d.photo ? `${marcoFoto(d, encima)}<p class="small pu-nota">Tu foto se va a ver cuando ELESFIT la apruebe.</p>` : o ? `<div class="pu-tar">${tarjeta(vista)}</div>` : ""}
      ${extras(d, o, color, conPesos)}
      <div class="pu-her">${botonFoto(d, "", `<span>${d.photo ? "Cambiar" : "Foto"}</span>`)}${botonDiseno(d, (d.photo || pilotoLocal()) && o, true)}${d.photo?.armada ? "" : `<button type="button" data-act="tarjetas" aria-expanded="${!!d.menu}" aria-controls="pu-menu">${ICON.llama}<span>${d.photo && disenar ? "Logro" : o ? "Cambiar logro/entreno" : "Sumar logro/entreno"}</span></button>`}</div>${menu}
      <p class="small cm-photo-rules">Fotos entrenando o de tu equipo. Sin terceros sin permiso, menores ni datos personales. ${cuenta(280)}</p>
      <div class="cm-fijo">${subir("Publicar en el muro")}</div></div>`;
  }
  /** Después de dibujar: encuadre con el dedo y lo de encima a escala. */
  function prepararLienzo(l) {
    const caja = l.el.querySelector(".lz"); if (!caja) return; const d = st.draft, img = caja.querySelector(".lz-foto"), base = d.chispa ? 390 : 358;
    const escala = () => { caja.style.setProperty("--base", `${base}px`); caja.style.setProperty("--k", caja.clientWidth / base); }; escala(); new ResizeObserver(escala).observe(caja);
    if (img && d.photo.modo === "llenar" && !d.photo.armada) { montarEncuadre(caja, img, d.photo); caja.addEventListener("pointerdown", () => { d.photo && (d.photo.movida = true); }, { once: true }); }
  }

  /* ---------- Muro ---------- */
  const tapada = (p) => p.tapada && !p.mine && !st.destapadas.has(p.id);
  const foto = (p, boton = true) => p.photo ? (p.examplePhoto ? '<div class="cm-photo is-example"><span>FOTO DE EJEMPLO</span></div>'
    : `<div class="cm-photo${tapada(p) ? " tapada" : ""}" data-photo="${esc(p.id)}"><img alt="${tapada(p) ? "Foto tapada" : esc(etiquetaPlantilla(p)) || `Foto de ${esc(p.name)}`}" loading="lazy" decoding="async">${tapada(p) && boton ? `<button type="button" data-act="destapar" data-foto="${esc(p.id)}">Puede ser sensible<b>Ver la foto</b></button>` : ""}</div>`) : "";
  /** El logro es la imagen: tarjeta de color con personaje. Con foto, el texto va encima. */
  const portada = (p) => { const line = kindLine(p.kind, p.ref, badgeName), sil = p.photo && silueta(p);
    return sil ? `<div class="cm-hero has-photo con-sil" data-hero>${foto(p)}${sil}</div>` : p.photo ? `<div class="cm-hero has-photo" data-hero>${foto(p)}${line ? `<p class="cm-kind">${esc(line)}</p>` : ""}</div>` : tarjeta(p, { marco: "data-hero" }); };
  const ejercicios = (p) => { const l = p.kind === "entreno" && leerDetalle(p.detail); if (!l) return ""; const t = l.length === 1 ? "Ver el ejercicio" : `Ver los ${l.length} ejercicios`;
    return `<button type="button" class="cm-verej" data-act="ejercicios" data-t="${t}" aria-expanded="false">${t}</button><ul class="cm-ej" hidden>${l.map((x) => `<li><span>${esc(x.nombre)}</span>${x.record ? '<em class="exf-re">Récord</em>' : ""}<b>${x.series} ${x.series === 1 ? "serie" : "series"}${x.kg ? `<br>${esc(String(x.kg).replace(".", ","))} kg` : ""}</b></li>`).join("")}</ul>`; };
  /** Un solo botón que dice cómo están: «amigo» es que se siguen los dos. */
  const botonSeguir = (rel) => SIGO.includes(rel) ? `<button type="button" class="cm-ami ya" data-act="dejar" aria-label="${rel === "amigo" ? "Son amigos: se siguen los dos" : "Siguiendo"}. Tocá para dejar de seguir">${rel === "amigo" ? "Amigos" : "Siguiendo"}</button>`
    : `<button type="button" class="cm-ami" data-act="seguir">${rel === "recibida" ? "Seguir también" : "Seguir"}</button>`;
  const pieDe = (p) => { const n = Number(p.comments) || 0;
    return reactionBar(p, { disabled: p.mine, extra: `<button type="button" class="cm-act cm-coms" data-act="comments" aria-haspopup="dialog" aria-label="${n ? `${n} ${n === 1 ? "comentario" : "comentarios"}` : "Comentar"}">${ICON.com}<b>${n || ""}</b></button>` }); };
  /** El mejor comentario, con su propio corazón. */
  const mejor = (p) => p.top ? `<div class="cm-top" data-cid="${esc(p.top.id)}"><button type="button" data-act="comments"><b>${esc(p.top.name)}</b> ${esc(p.top.text)}</button>${corazon(p.top)}</div>` : "";
  // El alias local es solo para quien está mirando. Los formularios conservan el nombre público.
  const nombreVisible = (x) => (mia(x.who) && ownName()) || x.name;
  function postCard(p) {
    const feat = p.id === st.featured, hero = portada(p);
    const meta = [nombreTitulo(p.look?.titulo), ago(p.createdAt), editionLabel(p.edition, true), p.audience === "amigos" ? "solo amigos" : ""].filter(Boolean).join(" · ");
    return `<article class="cm-post${hero ? "" : " is-text"}${p.hidden ? " is-hidden" : ""}${feat ? " is-feat" : ""}${p.look?.marco === 90 ? " leyenda" : ""}" data-id="${esc(p.id)}" data-who="${esc(p.who)}">
      ${feat ? `<p class="cm-featlabel">${ICON.trophy}Destacada de la semana</p>` : ""}
      <header><button type="button" class="cm-quien" data-act="person">${avatar(p.look, p.who)}<span class="cm-who"><b>${esc(nombreVisible(p))}</b><small>${esc(meta)}</small></span></button>
      <button type="button" class="cm-more" data-act="menu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button></header>
      ${p.hidden ? '<p class="cm-flag">Oculta por reportes. Solo vos la ves hasta que Leandro la revise.</p>' : ""}
      ${p.photoStatus === "pendiente" ? '<p class="cm-flag soft">Foto en revisión: solo vos la ves hasta que ELESFIT la apruebe.</p>' : ""}
      ${p.photoStatus === "rechazada" ? `<p class="cm-flag">La foto no se aprobó${p.photoNote ? `: ${esc(p.photoNote)}` : ""}. Podés borrar la publicación y subir otra.</p>` : ""}
      ${hero}${hero ? "" : `<p class="cm-txt">${esc(p.text)}</p>`}
      <footer>${pieDe(p)}</footer>
      ${hero && p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}${ejercicios(p)}
      ${mejor(p)}
    </article>`;
  }

  function commentRow(p, k) {
    const editing = st.editing && st.editing.post === p.id && st.editing.cid === k.id;
    return `<div class="cm-c" data-cid="${esc(k.id)}" data-who="${esc(k.who)}"><button type="button" class="cm-cav" data-act="person" aria-label="Ver el perfil de ${esc(nombreVisible(k))}">${avatar(k.look, k.who, "sm")}</button>
      <div class="cm-cb"><p class="cm-cn"><b>${esc(nombreVisible(k))}</b> <small>${k.look?.titulo ? `${esc(nombreTitulo(k.look.titulo))} · ` : ""}${esc(ago(k.createdAt))}${k.edited ? " · editado" : ""}${k.hidden ? " · oculto por reportes" : ""}</small></p>${editing
        ? `<form class="cm-eform"><input class="inp" maxlength="280" value="${esc(k.text)}" aria-label="Editar comentario"><button class="btn" type="submit">Guardar</button><button class="btn ghost" type="button" data-act="cancel">Cancelar</button></form>`
        : `${k.featured ? `<i class="cm-tag">Comentario destacado</i>` : ""}${k.reply?.gone ? '<small class="cm-q">El comentario original ya no está.</small>' : ""}<p class="cm-ct">${k.reply && !k.reply.gone ? `<em>${esc(k.reply.name)}</em> ` : ""}${esc(k.text)}</p>
      <div class="cm-cacts">${readOnly || k.hidden || p.chispa ? "" : '<button type="button" data-act="creply">Responder</button>'}<button type="button" class="cm-more" data-act="cmenu" aria-label="Más opciones del comentario de ${esc(k.name)}" aria-expanded="false">${ICON.more}</button></div>`}</div>${editing ? "" : corazon(k)}</div>`;
  }
  const menuComentario = (p, k) => `<div class="cm-menu" role="menu">${[...(k.mine && !readOnly ? [["cedit", "Editar"]] : []), ...(k.mine || p.mine ? [["cdel", "Borrar"]] : []), ...(k.mine ? [] : [["crep", "Reportar"]])].map(([a, t]) => `<button type="button" role="menuitem" data-act="${a}">${t}</button>`).join("")}</div>`;
  /** Un comentario y sus respuestas con sangría. Con varias, se ve la primera y el resto se abre. */
  function hilo(p, k, hijos) {
    const abierto = hijos.length < 2 || st.abiertos.has(k.id) || hijos.some((x) => x.id === st.editing?.cid), ver = abierto ? hijos : hijos.slice(0, 1), n = hijos.length - 1;
    return `<div class="cm-hilo">${commentRow(p, k)}${hijos.length ? `<div class="cm-hijos">${ver.map((x) => commentRow(p, x)).join("")}</div>${n ? `<button type="button" class="cm-vmas" data-mas="${esc(k.id)}" aria-expanded="${abierto}">${abierto ? "Ocultar respuestas" : `Ver ${n} ${n === 1 ? "respuesta" : "respuestas"} más`}</button>` : ""}` : ""}</div>`;
  }

  /* ---------- Capas: hojas y perfil encima del muro. El botón Atrás cierra la de arriba. ---------- */
  const host = document.createElement("div"); host.className = "cm-capas";
  const layers = [];
  const capa = (kind) => layers.findLast((x) => x.kind === kind);
  const cerrarCapa = (kind) => { const l = capa(kind); if (l) { l.yendo = true; history.back(); } };
  // Con el teclado abierto la hoja se acomoda arriba de él.
  const fitSheet = () => { const v = window.visualViewport; if (v) for (const l of layers) { l.el.style.height = `${v.height}px`; l.el.style.top = `${v.offsetTop}px`; } };
  function abrir(kind, titulo, data = {}) {
    const el = document.createElement("div"), l = { kind, titulo, el, back: document.activeElement, ...data }; tray.cerrar();
    if (kind === "chispas") { el.className = "cm-sheet cm-visor"; el.innerHTML = `<section class="ver" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" tabindex="-1"></section><p class="small cm-status" role="status"></p>`; }
    else if (kind === "persona") { el.className = "cm-sheet cm-pf"; el.innerHTML = `<section class="cm-perfil" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" tabindex="-1" data-who="${esc(l.who)}"></section><p class="small cm-status" role="status"></p>`; }
    else { el.className = "cm-sheet"; el.innerHTML = `<button type="button" class="cm-shade" data-act="closesheet" tabindex="-1" aria-label="Cerrar"></button>
      <section class="cm-panel${kind === "comentarios" ? " alta" : ""}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" tabindex="-1"${l.post ? ` data-id="${esc(l.post)}"` : ""}>
      <div class="cm-sheet-hd"><h3>${esc(titulo)}</h3><button type="button" data-act="closesheet" aria-label="Cerrar">×</button></div>
      <div class="${kind === "comentarios" ? "cm-comments" : "cm-des"}"></div><p class="small cm-status" role="status"></p>
      ${kind !== "comentarios" || readOnly || l.sola ? "" : `<div class="cm-replying" hidden><span></span><button type="button" data-act="unreply">Quitar</button></div>
      <form class="cm-cform"><input class="inp" maxlength="280" autocomplete="off" placeholder="Escribí un comentario" aria-label="Comentario"><button class="btn" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form>`}</section>`; }
    layers.push(l); host.append(el); dibujar(l); fitSheet(); el.querySelector("section").focus({ preventScroll: true });
    history.pushState({ ...(history.state || {}), comentarios: layers.length }, "");
    return l;
  }
  function dibujar(l) {
    const des = l.el.querySelector(".cm-des");
    if (l.kind === "comentarios") paintSheet(l);
    else if (l.kind === "persona") paintPerson(l);
    else if (l.kind === "chispas") l.visor?.pinta();
    else if (des) des.innerHTML = { publicar: composer, gente: genteView, ajustes: editarPerfil, personaje: elegirPersonaje }[l.kind]();
    if (l.kind === "publicar") prepararLienzo(l);
    hydratePhotos(l.el);
  }
  function paintSheet(l) {
    const p = postDe(l.post), list = l.el.querySelector(".cm-comments"); if (!p || !list) return;
    const cs = st.comments.get(p.id);
    list.innerHTML = (l.portada ? `<div class="cm-vista">${portada(p)}${p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}</div>` : "")
      + (cs === undefined ? (l.cargando ? comentariosGris() : "") : cs.length ? hilos(cs).map(([k, hijos]) => hilo(p, k, hijos)).join("") : '<p class="cm-none">Todavía no hay comentarios. Escribí el primero.</p>');
    const bar = l.el.querySelector(".cm-replying"); if (!bar) return;
    bar.hidden = !st.reply; bar.querySelector("span").textContent = st.reply ? `Respondés a ${st.reply.name}` : "";
  }
  function verComentarios(p, conPortada) {
    st.reply = null;
    // La lectura arranca antes de armar la hoja para no sumar el armado del DOM al viaje de red.
    const pedido = st.example ? null : api("comments", { query: { post: p.id } });
    const l = abrir("comentarios", p.chispa ? "Respuestas" : "Comentarios", { post: p.id, portada: conPortada, sola: p.chispa === true, cargando: !st.example });
    return cargarComentarios(l, pedido);
  }
  async function cargarComentarios(l, pedido = null) {
    const id = l.post, lista = l.el.querySelector(".cm-comments"), anteriores = st.comments.get(id);
    if (st.example) { st.comments.set(id, id === "ejemplo-001" ? EXAMPLE.comments.map((k) => ({ ...k })) : []); paintSheet(l); return; }
    const lectura = pedido || api("comments", { query: { post: id } });
    l.cargando = true;
    iniciarCarga(lista, comentariosGris);
    if (l.portada && !anteriores && !lista.querySelector("[data-carga]")) { paintSheet(l); hydratePhotos(l.el); }
    let error;
    try {
      const { comments } = await lectura;
      if (!live() || !layers.includes(l)) return;
      // No pisar un comentario enviado mientras llegaba la lectura.
      if (st.comments.get(id) === anteriores) st.comments.set(id, comments || []);
    } catch { error = "No se pudieron cargar los comentarios."; }
    if (!live() || !layers.includes(l)) return;
    l.cargando = false;
    if (!error) { paintSheet(l); hydratePhotos(l.el); }
    terminarCarga(lista, error, () => cargarComentarios(l));
  }
  function closeSheet() {
    const l = layers.pop(); if (!l) return false;
    if (l.kind === "comentarios") st.reply = st.editing = null;
    l.visor?.parar();
    if (l.kind === "publicar") { soltarFoto(st.draft.photo); st.draft.menu = st.draft.escribe = false; } // la memoria se libera; si vuelve, la foto elegida sigue
    l.el.remove(); if (layers.length) dibujar(layers.at(-1));
    if (live()) paint();
    if (l.back?.isConnected) l.back.focus({ preventScroll: true });
    return true;
  }
  const onKey = (e) => { if (e.key === "Escape" && layers.length) history.back(); };

  /* ---------- Perfil de cada persona ---------- */
  /** Lo que ya se sabe de alguien por el muro; el servidor completa el resto. */
  function conocida(who) {
    const p = st.posts.find((x) => x.who === who), f = st.people.find((x) => x.who === who), k = [...st.comments.values()].flat().find((x) => x.who === who), x = p || f || k || {};
    const posts = st.posts.filter((y) => y.who === who);
    if (mia(who)) return { ...yo(), mine: true, bio: st.profile?.bio || "", instagram: st.profile?.instagram || "", edition: posts[0]?.edition || "", followers: st.people.filter((y) => ME_SIGUE.includes(y.state)).length, following: st.people.filter((y) => SIGO.includes(y.state)).length, badges: st.profile?.badges || [], posts };
    return { who, name: x.name || "", bio: "", instagram: "", look: x.look || null, edition: p?.edition || "", relation: f ? f.state : p?.relation || null, posts, badges: null, followers: null, following: null };
  }
  function openPerson(who) {
    if (!who || capa("persona")?.who === who) return;
    st.visto.add(who); const l = abrir("persona", "Perfil", { who }); void traerPersona(l);
  }
  async function traerPersona(l) {
    if (st.example || !nuevo()) return;
    try { const r = await api("person", { query: { who: l.who } }); l.data = mia(l.who) ? { ...r, badges: st.profile.badges || [] } : r;
      // El puesto sale de la tabla que ya ve esta persona: si alguien no aceptó el ranking, ahí no está.
      if (!st.example) void puesto(l.who).then((n) => { if (n && layers.includes(l) && !l.gone) { l.puesto = n; paintPerson(l); } }).catch(() => {}); }
    catch (e) { if (e?.status === 404) l.gone = true; else if (layers.at(-1) === l) toast("No se pudo cargar todo el perfil."); }
    if (live() && layers.includes(l)) { paintPerson(l); hydratePhotos(); }
  }
  const PESTANAS = [["pub", "Publicado"], ["ins", "Insignias"], ["mar", "Marcas"]];
  function panelPerfil(l, x) {
    const mine = mia(l.who), posts = x.posts || [], vacia = (t) => `<p class="cm-ayuda cm-nada">${t}</p>`;
    const tile = (p) => { const t = tarjetita(p); return `<button type="button" class="${p.photo ? "f-gris con-foto" : t.clase}" data-act="tile" data-id="${esc(p.id)}" aria-label="${esc(kindLine(p.kind, p.ref, badgeName) || p.text || "Foto")}">${p.photo ? foto(p, false) : t.html}</button>`; };
    if (l.tab === "ins") {
      if (mine) return badgesView() || vacia("Todavía no hay insignias para mostrar.");
      const g = (x.badges || []).filter((b) => badgeLevel(b));
      return g.length ? `<div class="cm-ins">${g.map((b) => `<div><img src="${badgeSrc(b)}" alt="" decoding="async"><b>${esc(b.name)}</b><small>${BADGE_TIER[badgeLevel(b)]}</small></div>`).join("")}</div>` : vacia("Todavía no ganó insignias de comunidad.");
    }
    if (l.tab === "mar") {
      const m = marcasDe(posts);
      return m.length ? `<ul class="cm-mar">${m.map(([n, kg]) => `<li>${esc(n)}<b>${esc(String(kg).replace(".", ","))} kg</b></li>`).join("")}</ul><p class="small">El mayor peso de cada ejercicio en los entrenos que ${mine ? "publicaste" : "publicó"} mostrando los pesos.</p>`
        : vacia(mine ? "Cuando publiques un entreno y prendas «Mostrar mis pesos», tus mejores marcas aparecen acá." : "No publicó entrenos con los pesos a la vista.");
    }
    return posts.length || x.next ? `<div class="cm-gri">${posts.map(tile).join("")}</div>${botonAntes(x.next, "antes-persona", "Ver más")}` : vacia(mine ? "Todavía no publicaste nada." : "Todavía no publicó nada.");
  }
  /** Cómo va: puesto y puntos de la tabla provisional, y el rango según su mejor insignia de comunidad. Nada que esta persona no pueda ver ya. */
  function comoVa(l, x, mine) {
    const ins = (mine ? st.profile?.badges || [] : x.badges || []).filter((b) => badgeLevel(b)), nivel = Math.max(0, ...ins.map(badgeLevel)), p = l.puesto;
    if (!p && !ins.length) return "";
    const dato = (clase, arriba, abajo) => `<div class="${clase}"><b>${arriba}</b><span>${abajo}</span></div>`;
    return `<section class="cm-va" aria-label="Cómo va en el reto">${p ? dato(`cm-puesto p${Math.min(4, p.puesto)}`, `${p.puesto === 1 ? CORONA : ""}Puesto ${p.puesto}`, `de ${p.de} · provisional`) : ""}${p?.total != null ? dato("", p.total.toLocaleString("es-AR"), "puntos") : ""}${nivel ? dato(`r${nivel}`, `Rango ${BADGE_TIER[nivel]}`, `${ins.length} ${ins.length === 1 ? "insignia" : "insignias"}`) : ""}</section>`;
  }
  /** Vitrina: las tres insignias de comunidad de más nivel, con acceso a todas. */
  function vitrina(l, x, mine) {
    const ins = (mine ? st.profile?.badges || [] : x.badges || []).filter((b) => badgeLevel(b)); if (!ins.length || l.tab === "ins") return "";
    const top = [...ins].sort((a, b) => badgeLevel(b) - badgeLevel(a)).slice(0, 3);
    return `<section class="cm-vit" aria-label="Vitrina de insignias"><header><h3>Vitrina</h3><button type="button" class="cm-link" data-act="vitrina">Ver todas (${ins.length})</button></header><div>${top.map((b) => `<figure><img src="${badgeSrc(b)}" alt="" decoding="async"><figcaption>${esc(b.name)}<small class="r${badgeLevel(b)}">${BADGE_TIER[badgeLevel(b)]}</small></figcaption></figure>`).join("")}</div></section>`;
  }
  function paintPerson(l) {
    const x = l.data || conocida(l.who), box = l.el.querySelector(".cm-perfil"), a = aspecto(x.look, l.who), mine = mia(l.who), posts = x.posts || []; l.tab ||= "pub";
    // Las listas de personas son privadas: en el perfil ajeno se ve solo la cantidad.
    const num = (n, uno, varios, abre = "") => n === null || n === undefined ? "" : mine && abre && !st.example ? `<button type="button" data-act="gente" data-gente="${abre}"><b>${n}</b><span>${n === 1 ? uno : varios}</span></button>` : `<div><b>${n}</b><span>${n === 1 ? uno : varios}</span></div>`, ig = IG_OK.test(x.instagram || "") ? x.instagram : "";
    const lookPublico = mine && !l.data ? st.profile?.look : x.look;
    // En el perfil propio, lo elegido en este celular. En el de otra persona, solo lo que el servidor comprobó.
    const px = (!l.gone && (mine ? premios.leer() : x.premios || x.look)) || {}, faltan = mine && !st.example && conPremios() && !iguales(px, st.profile.premios);
    const retrato = px.marco ? conMarco(avatar(lookPublico, l.who), px.marco) : !l.gone && (lookPublico?.foto || (mine && miFoto()))
      ? avatar(lookPublico, l.who, "cm-retrato")
      : `<button type="button" class="per" data-act="gesto" data-k="${a.avatar}" aria-label="Cambiar el gesto del personaje">${figura(a.avatar, 14, 1.7)}</button>`;
    box.innerHTML = `<div class="tapa f-${a.color}${px.fondo ? " con-fondo" : ""}">${fondo(px.fondo)}${retrato}<button type="button" data-act="closesheet" aria-label="Volver">${ICON.back}</button>${mine && !readOnly && !st.example ? `<button type="button" class="camb" data-act="personaje" aria-label="Cambiar tu foto o personaje">${ICON.camera}</button>` : ""}${mine || l.gone || st.example ? "" : `<button type="button" class="mas" data-act="pmenu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button>`}</div>
      <div class="cuerpo">${l.gone ? "<h2>Este perfil ya no está</h2><p>La persona salió de la comunidad o no podés verla.</p>" : `<div class="cm-nom"><div><h2>${esc(nombreVisible({ who: l.who, name: x.name }))}</h2><p>${esc(editionLabel(x.edition) || "Comunidad ELESFIT")}</p>${titulo(px.titulo)}</div>${mine ? '<button type="button" class="cm-ami ya" data-act="ajustes">Editar perfil</button>' : readOnly && !SIGO.includes(x.relation) ? "" : botonSeguir(x.relation)}</div>
      ${x.bio ? `<p class="cm-bio">${esc(x.bio)}</p>` : mine && conBio() ? '<button type="button" class="cm-sumar" data-act="ajustes">Sumá una presentación</button>' : ""}
      ${ig ? `<a class="cm-ig" href="https://www.instagram.com/${ig}/" target="_blank" rel="noopener noreferrer" aria-label="Instagram de ${esc(x.name)}: ${ig}">${ICON.ig}${ig}</a>` : ""}
      ${mine && soloYoLaVeo() ? `<p class="cm-flag soft">${esc(porQueNoSeVe())}${cara.estado?.() ? "" : ' <button type="button" class="cm-link" data-act="usarfoto">Mostrarla en la comunidad</button>'}</p>` : ""}
      ${faltan ? `<p class="cm-flag soft">${esc(porQueNoSeVen())}${premios.respaldo() === "apagado" ? ' <button type="button" class="cm-link" data-act="respaldo">Activar</button>' : ""}</p>` : ""}
      ${mine && st.profile?.introHidden ? '<p class="cm-flag">Tu presentación está oculta por reportes. Solo vos la ves hasta que Leandro la revise.</p>' : ""}
      ${comoVa(l, x, mine)}
      ${mine && !st.example && l.tab !== "ins" ? jefes(false) : ""}${vitrina(l, x, mine)}
      <div class="cm-cif">${num(posts.length >= 30 ? "30+" : posts.length, "publicación", "publicaciones")}${num(x.followers, "seguidor", "seguidores", "seguidores")}${num(x.following, "siguiendo", "siguiendo", "siguiendo")}</div>
      <div class="cm-tabs desliza" role="tablist" aria-label="Qué ver del perfil">${PESTANAS.map(([k, t]) => `<button type="button" role="tab" data-pf="${k}" aria-selected="${l.tab === k}">${t}</button>`).join("")}</div>
      <div class="cm-pp" role="tabpanel">${panelPerfil(l, x)}</div>
      <p class="small cm-nota">Solo se ve lo que cada persona publicó. El peso corporal, las medidas y las fotos de control nunca aparecen acá.</p>`}</div>`;
  }
  /** Un solo formulario para todo lo que se ve de vos en la comunidad. */
  const conBio = () => !!(st.profile && "bio" in st.profile);
  function editarPerfil() {
    const p = st.profile || {}, aud = p.audience === "amigos" ? "amigos" : "comunidad", ve = p.instagramViewers || "amigos";
    const opciones = (dato, sel, ops) => ops.map(([v, t]) => `<button type="button" role="radio" data-${dato}="${v}" aria-checked="${sel === v}">${t}</button>`).join("");
    const marco = premios.leer() ? '<button type="button" class="cm-ami ya" data-premios>Marco, fondo y título</button>' : "";
    return `<div class="cm-join cm-editar">${nuevo() ? `<div class="cm-ed-pj cm-ed-fila">${avatar(yo().look, yo().who)}<button type="button" class="cm-ami ya" data-act="personaje" aria-label="Cambiar foto o personaje">Cambiar foto</button>${marco}</div>` : marco && `<div class="cm-ed-fila">${marco}</div>`}
      <label class="f" for="cm-name">Nombre que van a ver</label><input class="inp" id="cm-name" maxlength="40" autocomplete="nickname" value="${esc(p.displayName || "")}">
      ${conBio() ? `<label class="f" for="cm-bio">Presentación</label><textarea class="inp" id="cm-bio" maxlength="120" rows="2" placeholder="Contá algo de vos, si querés">${esc(p.bio)}</textarea><p class="small cm-der"><span id="cm-bio-n">${[...(p.bio || "")].length}</span>/120. Sin enlaces, teléfonos ni correos.</p>
      <label class="f" for="cm-ig">Instagram, si querés compartirlo</label><div class="cm-ig-in">${ICON.ig}<input class="inp" id="cm-ig" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(p.instagram)}" placeholder="tu.usuario"></div>
      <label class="f">Quién ve tu Instagram</label><div class="seg desliza cm-igv" role="radiogroup" aria-label="Quién ve tu Instagram">${opciones("igv", ve, [["nadie", "Nadie"], ["amigos", "Mis amigos"], ["comunidad", "Todos"]])}</div>
      <p class="small">La presentación la ve cualquiera de la comunidad que abra tu perfil.</p>` : ""}
      <label class="f">Quién ve lo que publicás</label><div class="seg desliza cm-aud" role="radiogroup" aria-label="Quién ve lo que publicás">${opciones("aud", aud, [["comunidad", "Toda la comunidad"], ["amigos", "Solo amigos"]])}</div>
      <button class="btn-text cm-salir" type="button" id="cm-leave">Salir de la comunidad</button><div class="cm-fijo"><button class="btn" type="button" id="cm-save">Guardar</button></div></div>`;
  }
  /** Por qué los demás todavía ven el personaje y no la foto. */
  const porQueNoSeVe = () => ({ no: "El control automático no aprobó tu foto para la comunidad. Vos la ves; los demás ven tu personaje.", si: "Tu foto espera el control automático. Mientras tanto, los demás ven tu personaje." })[cara.estado?.()] || "Esta foto la ves solo vos. Los demás ven tu personaje.";
  function elegirPersonaje() {
    const a = aspecto(yo().look, yo().who), foto = !!(yo().look?.foto || miFoto());
    return `<p class="cm-ayuda">Te representa en toda la app: arriba, en tu perfil, en el muro y en los comentarios.</p>${cara.elegir ? `<div class="cm-ed-pj">${avatar(yo().look, yo().who)}<div><button type="button" class="cm-ami ya" data-act="mifoto">${foto ? "Cambiar mi foto" : "Usar una foto"}</button>${foto ? '<button type="button" class="cm-link" data-act="sinfoto">Quitar foto</button>' : ""}</div></div>${foto && esMiembro() && soloYoLaVeo() ? `<p class="small">${esc(porQueNoSeVe())}</p>` : ""}` : ""}<p class="cm-ayuda">O elegí un personaje</p>${selector({ ...a, foto })}<button type="button" class="btn cm-pub" data-act="closesheet">Listo</button>`;
  }
  /* ---------- Premios de los cofres a la vista de los demás ---------- */
  const conPremios = () => !!st.profile?.conPremios;
  const porQueNoSeVen = () => premios.respaldo() === "apagado" ? "Activá el respaldo para que los demás vean tus premios."
    : "Los demás van a ver tus premios cuando se guarde tu racha en tu cuenta.";
  let enviando = null;
  /** Manda lo elegido. El servidor devuelve solo lo que pudo comprobar con las semanas respaldadas. */
  function mandarPremios() {
    if (enviando) return enviando.then(() => iguales(premios.leer(), st.profile?.premios) ? null : mandarPremios());
    const mias = premios.leer(); if (!mias) return Promise.resolve();
    enviando = api("premios", { body: { marco: mias.marco, fondo: mias.fondo, titulo: mias.titulo } }).then((r) => {
      if (!live() || !st.profile) return;
      st.profile.premios = r.premios; if (iguales(mias, r.premios) && iguales(mias, premios.leer())) premios.guardados();
      poner(r.look, layers.filter((l) => l.kind !== "ajustes")); // no se pisa lo que se está escribiendo
    }).finally(() => { enviando = null; });
    return enviando;
  }
  /** Al entrar y cada vez que el respaldo termina de guardar. */
  async function emparejarPremios() {
    if (st.example || !st.profile?.consent || !conPremios()) return;
    if (premios.emparejar(st.profile.premios)) await mandarPremios().catch(() => {}); else { const l = capa("persona"); if (l && mia(l.who)) paintPerson(l); }
  }
  /** Para el editor: guarda y cuenta quién lo ve. */
  async function avisoPremios() {
    if (!st.profile && live()) st.profile = await api("profile").catch(() => null);
    if (!st.profile || st.example) return "Por ahora solo lo ves vos.";
    if (!st.profile.consent) return "Por ahora solo lo ves vos. Si te sumás a la comunidad, lo ven los demás.";
    if (!conPremios()) return "Por ahora solo lo ves vos.";
    try { if (!iguales(premios.leer(), st.profile.premios)) await mandarPremios(); } catch { return "No se pudo guardar en la comunidad. Probamos de nuevo cuando vuelvas a entrar."; }
    return iguales(premios.leer(), st.profile?.premios) ? "Así te ven en la comunidad." : porQueNoSeVen();
  }
  async function cambiarAspecto(cambio) {
    const a = { ...aspecto(yo().look, yo().who), ...cambio }, look = { avatar: a.avatar, color: a.color }, puesto = conSusPremios(look), antes = st.profile.look;
    if (readOnly) return guard(async () => {});
    if (!esMiembro()) { cara.guardar(look); return; } // sin comunidad queda en este celular
    if (st.busy) return; poner(puesto);
    return guard(async () => { try { await api("profile", { body: { consent: true, displayName: st.profile.displayName, audience: st.profile.audience === "amigos" ? "amigos" : "comunidad", look } }); cara.guardar(look); } catch (e) { poner(antes); throw e; } }, "", "No se pudo guardar tu personaje.");
  }
  /** Cambiar de personaje no saca el marco ni el título. */
  /** La foto o el personaje cambió en la app: se ve al instante en todo lo que esté abierto. */
  cara.alCambiar = () => { if (!live()) return; if (st.profile?.consent && box.childElementCount) paint(); for (const l of layers) if (l.kind === "persona" || l.kind === "personaje") dibujar(l); for (const x of host.querySelectorAll(".cm-editar .cm-ed-pj>.cm-av")) x.outerHTML = avatar(yo().look, yo().who); };
  const conSusPremios = (look) => { const { marco, titulo } = st.profile?.look || {}; return { ...look, ...(marco ? { marco } : {}), ...(titulo ? { titulo } : {}) }; };
  function poner(v, capas = layers) {
    st.profile.look = v; for (const p of st.posts) if (mia(p.who)) p.look = v; for (const g of st.chispas) if (g.mine) g.look = v;
    for (const cs of st.comments.values()) for (const k of cs) if (mia(k.who)) k.look = v; for (const l of layers) if (l.data?.mine) l.data.look = v; capas.forEach(dibujar); paint();
  }
  /** Sube la foto de la app a la comunidad. Devuelve qué pasó, para decirlo en la pantalla que la eligió. */
  async function subirFoto() {
    const blob = await cara.foto(); if (!blob || !esMiembro() || !live()) return "";
    try {
      const { look } = await api("face", { body: { photo: toBase64(new Uint8Array(await blob.arrayBuffer())) } }); if (!live()) return "";
      const k = `${st.profile.handle}|${look.foto}`;
      carasBlob.set(k, blob); caras.set(k, URL.createObjectURL(blob)); cara.subida(look.foto); poner(look); return "Tu foto se ve en la app y en la comunidad.";
    } catch (e) {
      if (e?.status === 422) { cara.rechazada(); return "El control automático no aprobó esa foto para la comunidad: ahí se ve tu personaje."; }
      return "Tu foto se ve en la app. En la comunidad, por ahora, se ve tu personaje.";
    }
  }
  const esMiembro = () => !st.example && !readOnly && !!st.profile?.consent && nuevo();
  const conPerfil = async () => { if (!st.profile && live()) st.profile = await api("profile").catch(() => null); return esMiembro(); };
  /** Deja igual la app y la comunidad. Manda la cuenta, así lo que se quitó en un celular no vuelve desde otro. */
  let probada = false;
  async function emparejar() {
    if (!esMiembro()) return;
    const mio = cara.look(), suyo = st.profile.look?.avatar || st.profile.look?.foto ? st.profile.look : null, sinSubir = mio?.foto && !mio.v;
    if (!suyo && !mio) return;
    if (sinSubir && !suyo?.foto) { if (!probada) { probada = true; await subirFoto(); } return; }
    if (!suyo || (mio && mio.avatar === suyo.avatar && mio.color === suyo.color && (mio.v || "") === (suyo.foto || ""))) return;
    let blob = null;
    if (suyo.foto) {
      blob = await pedirCara(st.profile.handle, suyo.foto);
      if (!blob) try { blob = new Blob([fromBase64((await api("face", { query: { who: st.profile.handle } })).image)], { type: "image/jpeg" }); } catch { return; }
    }
    if (live()) cara.adoptar({ ...aspecto(suyo, st.profile.handle), v: suyo.foto || "" }, blob);
  }

  /* ---------- Canal de Leandro ---------- */
  function channelCard(m) {
    const member = !!st.profile?.consent;
    return `<article class="cm-msg" data-mid="${esc(m.id)}"><header><img class="cm-ef" src="../assets/logo-elesfit.png" alt=""><div class="cm-who"><b>Leandro</b><small>${esc(ago(m.createdAt))}</small></div></header>
      <p class="cm-mtxt">${linkify(m.text)}</p>${member || st.example ? reactionBar(m) : ""}</article>`;
  }
  const fresh = () => { const m = st.channel[0]; return m && Date.now() - Date.parse(m.createdAt) < 48 * 3600_000 ? m : null; };
  const channelView = () => st.channel.length ? `<div class="cm-chan">${st.channel.map(channelCard).join("")}</div>`
    : '<div class="pcard cm-empty"><b>Leandro todavía no escribió</b><p>Acá vas a ver sus avisos y mensajes.</p></div>';

  function menu(p) {
    const items = (p.mine ? [["del", "Borrar publicación"]] : [
      SIGO.includes(p.relation) ? ["dejar", "Dejar de seguir"] : ["seguir", p.relation === "recibida" ? "Seguir también" : "Seguir"],
      ...(ME_SIGUE.includes(p.relation) ? [["quitar", "Quitar de mis seguidores"]] : []),
      ...(p.persona ? (conBio() ? [["prep", "Reportar perfil"]] : []) : [["report", "Reportar"]]), ["block", "Bloquear"]]).filter(([a]) => !readOnly || a !== "seguir");
    return `<div class="cm-menu" role="menu">${items.map(([a, t]) => `<button type="button" role="menuitem" data-act="${a}">${t}</button>`).join("")}</div>`;
  }

  /* ---------- Personas: buscar, a quién seguís y quién te sigue ---------- */
  const seguidoresNuevos = () => st.people.filter((x) => ME_SIGUE.includes(x.state) && !st.seguidoresVistos.has(x.who));
  function abrirGente(tab = "") {
    const g = st.gente; g.tab = tab || (seguidoresNuevos().length ? "seguidores" : "buscar"); g.q = ""; g.lista = null; g.next = ""; g.estado = "";
    abrir("gente", "Personas"); if (g.tab === "buscar") void buscarGente();
  }
  /** Ver la lista cuenta como visto, pero el aviso «Nuevo» queda hasta cerrar. */
  function verSeguidores(l) {
    l.nuevos ||= new Set(seguidoresNuevos().map((x) => x.who));
    st.seguidoresVistos = new Set(st.people.filter((x) => ME_SIGUE.includes(x.state)).map((x) => x.who)); vistas.guardar([...st.seguidoresVistos], "seguidores");
  }
  const filaPersona = (x, botones, extra = "") => `<div class="cm-person" data-who="${esc(x.who)}"><button type="button" class="cm-quien" data-act="person">${avatar(x.look, x.who)}<span class="cm-who"><b>${esc(x.name)}</b><small>${extra || esc(editionLabel(x.edition, true))}</small></span></button><span class="cm-pacts">${botones}</span></div>`;
  function genteView() {
    const g = st.gente, l = capa("gente"); if (g.tab === "seguidores") verSeguidores(l);
    const nuevos = seguidoresNuevos().length;
    return `<div class="cm-sol desliza cm-gtabs" role="tablist" aria-label="Personas">${[["buscar", "Buscar"], ["siguiendo", "Siguiendo"], ["seguidores", "Seguidores"]].map(([k, t]) => `<button type="button" role="tab" data-gtab="${k}" aria-selected="${g.tab === k}">${t}${k === "seguidores" && nuevos ? '<i class="cm-punto" aria-label="Hay seguidores nuevos"></i>' : ""}</button>`).join("")}</div>
      ${g.tab === "buscar" ? `<label class="cm-busca">${ICON.buscar}<input class="inp" id="cm-q" type="search" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="search" placeholder="Nombre" aria-label="Buscar personas por nombre" value="${esc(g.q)}"></label>` : ""}
      <div class="cm-lista" aria-live="polite">${listaGente()}</div>
      <button type="button" class="cm-ami ya cm-inv" data-invite>Invitar a alguien al reto</button>`;
  }
  function listaGente() {
    const g = st.gente, l = capa("gente"), puede = (x) => readOnly && !SIGO.includes(x.state) ? "" : botonSeguir(x.state);
    if (g.tab === "buscar") {
      if (g.estado === "error") return '<p class="cm-ayuda">No se pudo buscar. <button type="button" class="cm-link" data-act="reintentar-gente">Reintentar</button></p>';
      if (!g.lista) return '<p class="cm-ayuda" role="status">Buscando…</p>';
      const lista = g.lista.filter((x) => x.state !== "bloqueaste");
      return lista.length ? lista.map((x) => filaPersona(x, puede(x))).join("") + (g.next ? '<button type="button" class="cm-antes" data-act="mas-gente">Ver más</button>' : "")
        : `<p class="cm-ayuda">${g.q.trim() ? `No encontramos a nadie que empiece con «${esc(g.q.trim())}».` : "Todavía no hay otras personas en la comunidad."}</p>`;
    }
    const sigue = g.tab === "siguiendo", lista = st.people.filter((x) => (sigue ? SIGO : ME_SIGUE).includes(x.state)).sort((a, b) => (l?.nuevos?.has(b.who) || 0) - (l?.nuevos?.has(a.who) || 0) || String(a.name).localeCompare(b.name, "es"));
    const bloq = sigue ? [] : st.people.filter((x) => x.state === "bloqueaste");
    return (lista.map((x) => sigue ? filaPersona(x, puede(x)) : filaPersona(x, `${SIGO.includes(x.state) ? "" : puede(x)}<button type="button" class="cm-ami ya" data-act="quitar" aria-label="Quitar a ${esc(x.name)} de tus seguidores">Quitar</button>`, x.state === "amigo" ? "Son amigos" : l?.nuevos?.has(x.who) ? '<em class="cm-nuevo">Nuevo</em>' : "")).join("")
      || (sigue ? sinSeguir() : '<p class="cm-ayuda">Todavía no te sigue nadie. Cuando alguien lo haga, lo vas a ver acá.</p>'))
      + (bloq.length ? `<h3>Bloqueados</h3>${bloq.map((x) => filaPersona(x, '<button type="button" class="cm-ami ya" data-act="unblock">Desbloquear</button>')).join("")}` : "");
  }
  /** Redibuja la lista sin tocar el campo: el teclado no se cierra. */
  const pintarGente = () => { const x = capa("gente")?.el.querySelector(".cm-lista"); if (x) { x.innerHTML = listaGente(); hydratePhotos(); } };
  async function buscarGente(mas = false) {
    const g = st.gente, turno = ++g.turno; if (st.example) { g.lista = []; pintarGente(); return; }
    if (!mas) { g.estado = ""; g.next = ""; }
    try {
      const name = g.q.trim(), r = await api("people", { body: { ...(name ? { name } : {}), ...(mas ? { after: g.next } : {}) } });
      if (!live() || turno !== g.turno) return;
      const ya = new Set(mas ? g.lista.map((x) => x.who) : []); g.lista = [...(mas ? g.lista : []), ...(r.people || []).filter((x) => !ya.has(x.who))]; g.next = r.next || ""; g.estado = "";
    } catch (e) { if (turno !== g.turno) return; if (mas) toast("No se pudieron traer más. Probá de nuevo."); else g.estado = "error"; if (e?.status === 429) toast("Demasiadas búsquedas seguidas. Esperá un momento."); }
    pintarGente();
  }

  /** La destacada de la semana va primero; el resto, de la más nueva a la más vieja. */
  function ordered() {
    const f = st.posts.find((p) => p.id === st.featured);
    return f ? [f, ...st.posts.filter((p) => p !== f)] : st.posts;
  }

  /* ---------- Chispas ---------- */
  const nuevas = (g) => g.items.some((x) => !st.chispasVistas.has(x.id));
  /** Quienes tienen una chispa prendida. El aro rojo es lo que falta ver; gris, lo ya visto. */
  function filaChispas() {
    const otros = st.chispas.filter((g) => !g.mine), mia = st.chispas.find((g) => g.mine);
    const cara = (g, k) => `<button type="button" data-chispa="${k}" aria-label="${g.mine ? "Tu chispa" : `Chispa de ${esc(g.name)}`}${nuevas(g) ? ", sin ver" : ""}"><span class="aro${nuevas(g) ? " nuevo" : ""}">${avatar(g.look, g.who)}</span><span class="nom">${g.mine ? "La tuya" : esc(String(g.name).split(" ")[0])}</span></button>`;
    const fila = `<div class="cm-gente" data-noswipe>${readOnly ? "" : `<button type="button" class="yo" data-act="chispa" aria-label="Subí tu chispa"><span class="aro">${avatar(yo().look, yo().who)}<i>${ICON.plus}</i></span>Subir</button>`}${st.chispas.map((g, k) => (g === mia ? cara(g, k) : "")).join("")}${st.chispas.map((g, k) => (g === mia ? "" : cara(g, k))).join("")}${otros.length || mia || readOnly ? "" : '<p class="cm-gente-i"><b>Subí tu chispa</b>Tu entreno de hoy, por 24 horas.</p>'}</div>`;
    return fila;
  }
  function verChispas(desde) {
    if (!st.chispas[desde]) return;
    const l = abrir("chispas", "Chispas"), caja = l.el.querySelector(".ver"), lista = st.chispas.map((g) => ({ ...g, items: [...g.items] }));
    const avanzable = () => { const f = l.visor.en.item, x = f?.photo ? st.photos.get(f.id) : "error"; return layers.at(-1) === l && !caja.querySelector(".cm-menu") && (x === "error" || String(x).startsWith("blob:")) && !caja.querySelector(".ver-res input:is(:focus,:not(:placeholder-shown))"); };
    const mostrar = (g, i) => {
      const x = g.items[i], sig = g.items[i + 1]; st.chispasVistas.add(x.id);
      const vivas = new Set(st.chispas.flatMap((y) => y.items.map((z) => z.id))); vistas.guardar([...st.chispasVistas].filter((id) => vivas.has(id)));
      const conFoco = caja.contains(document.activeElement);
      caja.innerHTML = `${escena(x, foto(x))}${sig?.photo ? `<div hidden>${foto(sig)}</div>` : ""}
        <button type="button" class="ver-z ant" data-paso="-1" aria-label="Anterior"></button><button type="button" class="ver-z" data-paso="1" aria-label="Siguiente"></button>
        <div class="ver-seg" aria-hidden="true">${g.items.map((_, n) => `<i style="--p:${n < i ? 1 : 0}"></i>`).join("")}</div>
        <header data-who="${esc(g.who)}"><button type="button" class="cm-quien" data-act="person">${avatar(g.look, g.who, "sm")}<span class="cm-who"><b>${g.mine ? "Tu chispa" : esc(g.name)}</b><small>${esc(ago(x.createdAt))}${x.audience === "amigos" ? " · solo amigos" : ""}</small></span></button><button type="button" class="cm-more" data-act="vermenu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button><button type="button" class="cm-more" data-act="closesheet" aria-label="Cerrar">×</button></header>
        <footer>${pieChispa(g, x)}</footer>`; hydratePhotos(); if (conFoco) caja.focus({ preventScroll: true }); // al redibujar se pierde y el teclado dejaría de andar
    };
    mostrar.avance = (p) => caja.querySelector(`.ver-seg i:nth-child(${l.visor.en.i + 1})`)?.style.setProperty("--p", p);
    l.visor = visor({ grupos: lista, desde, vista: (id) => st.chispasVistas.has(id), mostrar, listo: avanzable, fin: () => history.back() });
    const suelta = () => l.visor.apretar(false); let desdeCuando = 0;
    caja.addEventListener("pointerdown", (e) => { if (e.target.closest(".ver-z")) { l.visor.apretar(true); desdeCuando = Date.now(); caja.classList.add("quieta"); } });
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) caja.addEventListener(n, () => { suelta(); caja.classList.remove("quieta"); });
    // Mantener apretado frena; al soltar sigue la misma, no pasa a la otra.
    caja.addEventListener("click", (e) => { const z = e.target.closest("[data-paso]"); if (!z) return; const largo = desdeCuando && Date.now() - desdeCuando > 350; desdeCuando = 0; if (!largo && !caja.querySelector(".cm-menu")) l.visor.mover(+z.dataset.paso); });
    caja.addEventListener("contextmenu", (e) => e.preventDefault());
    caja.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); l.visor.mover(d); caja.focus({ preventScroll: true }); } });
    l.visor.empezar();
  }
  /** Abajo: las seis reacciones, o en la propia lo que recibió y cuánto le queda. */
  function pieChispa(g, x) {
    if (!g.mine) return `<div class="ver-rea" role="group" aria-label="Reaccionar">${REACCIONES.map(([k, n]) => `<button type="button" data-rea="${k}" aria-label="${n}" aria-pressed="${x.myReaction === k}"><img src="${dibujo(k)}" alt=""></button>`).join("")}</div>${readOnly || !st.profile?.respuestas ? "" : `<form class="ver-res"><input maxlength="280" autocomplete="off" enterkeyhint="send" placeholder="Respondele a ${esc(String(g.name).split(" ")[0])}" aria-label="Tu respuesta. Solo la ve ${esc(g.name)}"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form>`}`;
    const estado = x.photoStatus === "pendiente" ? "En revisión · Las 24 h empiezan al aprobarse" : x.photoStatus === "rechazada" ? `La foto no se aprobó${x.photoNote ? `: ${esc(x.photoNote)}` : ""}.` : x.hidden ? "Oculta por reportes hasta que Leandro la revise." : queda(x.until);
    const r = REACCIONES.filter(([k]) => x.reactions?.[k] > 0);
    return `<p class="ver-mia${x.photoStatus === "pendiente" ? " rev" : ""}">${r.length ? `<span class="cm-mix" role="img" aria-label="${r.map(([k, n]) => `${n}: ${x.reactions[k]}`).join(", ")}">${r.map(([k]) => `<i><img src="${dibujo(k)}" alt=""></i>`).join("")}</span><b>${x.fuerza}</b>` : ""}<span>${estado}</span></p>${x.comments ? `<button type="button" class="ver-leer" data-act="verresp">${x.comments === 1 ? "1 respuesta" : `${x.comments} respuestas`}</button>` : ""}`;
  }
  const deChispa = () => { const l = layers.at(-1); return l?.visor ? { l, ...l.visor.en } : null; };
  function reaccionarChispa(kind) {
    const v = deChispa(); if (!v || v.grupo.mine) return;
    const x = v.item, pie = () => { if (layers.includes(v.l) && v.l.visor.en.item === x) v.l.el.querySelectorAll("[data-rea]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rea === x.myReaction))); };
    return guard(async () => {
      const was = previo(x), on = adelantar(x, was, kind); pie();
      if (on) { sonar("like"); estallar(v.l.el.querySelector(".ver"), kind); }
      try { put(x, await api("fuerza", { query: { post: x.id }, body: on ? { on, kind } : { on } })); if (on && !was.on) counted("alentador"); } catch (e) { put(x, was); throw e; } finally { pie(); }
    });
  }
  function sacarChispa(v) {
    st.chispas = st.chispas.map((g) => ({ ...g, items: g.items.filter((x) => x.id !== v.item.id) })).filter((g) => g.items.length);
    if (layers.includes(v.l) && !v.l.visor.sacar()) cerrarCapa("chispas");
  }

  /** Arriba del muro: publicar, seguidores y quienes compartieron hace poco. El aro rojo es lo que todavía no abriste. */
  function gente() {
    const m = new Map(); for (const x of [...st.people.filter((y) => ME_SIGUE.includes(y.state)), ...st.posts, ...st.people.filter((y) => SIGO.includes(y.state))]) if (!mia(x.who) && !x.mine && x.state !== "bloqueaste" && !m.has(x.who)) m.set(x.who, x);
    const con = new Set(st.posts.map((p) => p.who));
    return `<div class="cm-gente" data-noswipe>${readOnly ? "" : `<button type="button" class="yo" data-act="compose"><span class="aro">${avatar(yo().look, yo().who)}<i>${ICON.plus}</i></span>Publicar</button>`}${[...m.values()].slice(0, 20).map((x) => `<button type="button" data-act="person" data-who="${esc(x.who)}"><span class="aro${con.has(x.who) && !st.visto.has(x.who) ? " nuevo" : ""}">${avatar(x.look, x.who)}</span><span class="nom">${esc(String(x.name).split(" ")[0])}</span></button>`).join("")}</div>`;
  }
  /** Lo viejo no se borra ni se amontona: se trae de a tandas cuando la persona lo pide. */
  const botonAntes = (hay, act, texto) => hay ? `<button type="button" class="cm-antes" data-act="${act}">${texto}</button>` : "";
  async function verAnteriores(t) {
    if (!live() || st.buscando || !st.next) return;
    const turno = cargaMuro, siguiendo = st.tab === "siguiendo"; let vistos = 0; st.buscando = true; t.disabled = true; t.textContent = "Buscando…";
    try {
      // Una tanda puede venir sin nada para mostrar acá (por ejemplo, en «Siguiendo»): sigue un poco más antes de volver a preguntar.
      for (let i = 0; i < 4 && st.next && !vistos; i++) {
        const r = await api("feed", { query: { after: st.next } });
        if (!live() || turno !== cargaMuro) return;
        const ya = new Set(st.posts.map((p) => p.id)), mas = (r.posts || []).filter((p) => !ya.has(p.id));
        st.posts = [...st.posts, ...mas]; st.next = r.next || ""; vistos = mas.filter((p) => !siguiendo || SIGO.includes(p.relation)).length;
      }
      toast.muro = ""; paint(); if (!vistos) toast(st.next ? "Todavía no apareció nada. Podés seguir buscando." : "No hay publicaciones más viejas.");
      box.querySelector(".cm-antes")?.focus({ preventScroll: true });
    } catch { if (live() && turno === cargaMuro) { paint(); toast("No se pudieron traer las anteriores. Probá de nuevo."); } }
    finally { st.buscando = false; }
  }
  async function verMasDePersona(t, l) {
    if (!live() || l.buscando || !l.data?.next) return;
    l.buscando = true; t.disabled = true; t.textContent = "Buscando…";
    try {
      const r = await api("person", { query: { who: l.who, after: l.data.next } }), ya = new Set((l.data.posts || []).map((p) => p.id));
      l.data = { ...l.data, posts: [...(l.data.posts || []), ...(r.posts || []).filter((p) => !ya.has(p.id))], next: r.next || "" };
    } catch { toast("No se pudieron traer las anteriores. Probá de nuevo."); }
    finally { l.buscando = false; }
    if (live() && layers.includes(l)) { l.el.querySelector(".cm-pp").innerHTML = panelPerfil(l, l.data); hydratePhotos(l.el); }
  }
  const sinSeguir = () => `<div class="cm-nadie"><img src="assets/cards/amigos-empty.webp" alt="" decoding="async"><h3>Todavía no seguís a nadie</h3><p>Buscá a quienes entrenan con vos y mirá acá lo que publican.</p>${readOnly ? "" : '<button type="button" class="btn" data-act="gente" data-gente="buscar">Buscar personas</button>'}</div>`;
  const vacio = (t, d, boton = "") => `<div class="cm-vacio f-palo"><h3>${t}</h3><p>${d}</p>${boton}</div>`;
  let pintada = 0;
  function paint() {
    if(!live())return;
    const member = !!st.profile?.consent, ver = member || st.example, nuevos = seguidoresNuevos().length;
    const head = fresh(), lista = st.tab === "siguiendo" ? ordered().filter((p) => SIGO.includes(p.relation)) : ordered(), x = root.querySelector(".cm-gente")?.scrollLeft || 0;
    box.innerHTML = `<div class="cm-cab"><h1>Comunidad</h1>${ver ? `<button type="button" data-act="gente" aria-label="Buscar personas y ver a quién seguís${nuevos ? `. ${nuevos === 1 ? "1 seguidor nuevo" : `${nuevos} seguidores nuevos`}` : ""}">${ICON.people}${nuevos ? "<em></em>" : ""}</button>` : ""}${member ? `<button type="button" class="yo" data-act="yo" >Mi perfil</button>` : ""}</div>
      ${st.example ? '<p class="cm-example">EJEMPLO · Así se va a ver. La comunidad se activa cuando el servicio esté disponible; no se envía nada.</p>' : ""}
      ${ver ? "" : st.tab === "canal" ? st.channel.slice(0, 3).map(channelCard).join("") + joinCard() : joinCard() + st.channel.slice(0, 3).map(channelCard).join("")}
      ${ver ? `${conChispas() ? filaChispas() : gente()}<div class="cm-sol desliza" role="tablist" aria-label="Qué ver">${[["muro", "Todos"], ["siguiendo", "Siguiendo"], ["canal", "Leandro"]].map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${st.tab === k}">${t}</button>`).join("")}</div>
      ${st.tab === "canal" ? channelView() : (st.tab === "muro" && head ? channelCard(head) : "") + (lista.length ? lista.map(postCard).join("") : st.tab === "siguiendo" ? st.people.some((x) => SIGO.includes(x.state)) ? vacio("Todavía no hay publicaciones", "Cuando alguien que seguís publique algo, lo ves acá.", '<button type="button" class="cm-ami" data-act="gente" data-gente="buscar">Buscar personas</button>') : sinSeguir()
        : vacio("Todavía no hay publicaciones", "Compartí tu primer entreno y arrancá el muro.", readOnly ? "" : '<button type="button" class="cm-ami" data-act="compose">Publicar</button>')) + botonAntes(st.next, "antes", "Ver publicaciones anteriores")}` : ""}
      <p class="small cm-status" id="cm-status" role="status">${esc(toast.muro || "")}</p>`;
    const g = root.querySelector(".cm-gente"), k = ["muro", "siguiendo", "canal"].indexOf(st.tab); if (g) g.scrollLeft = x;
    if (k !== pintada) { viajar(box.querySelector(".cm-sol"), pintada); pintada = k; }
    hydratePhotos(); tray.preparar(box); verMas();
  }
  /** «+» para publicar, siempre a mano sobre la barra de abajo. No aparece si todavía no participa o si la edición terminó. */
  const mas = document.createElement("button");
  mas.type = "button"; mas.className = "cm-mas"; mas.dataset.act = "mas"; mas.hidden = true; mas.setAttribute("aria-label", "Publicar en la comunidad"); mas.innerHTML = ICON.plus; root.append(mas);
  function verMas() { mas.hidden = readOnly || !(st.profile?.consent || st.example); }
  /** Redibuja solo las reacciones: el resto de la pantalla no parpadea. */
  const pedidas = new Set(), carasEnVuelo = new Map(), carasBlob = new Map();
  const todas = (q) => [root, host].flatMap((x) => [...x.querySelectorAll(q)]);
  function repaint(x) {
    root.querySelectorAll(`.cm-post[data-id="${CSS.escape(x.id)}"]`).forEach((el) => { el.querySelector("footer").innerHTML = pieDe(x); });
    root.querySelectorAll(`[data-mid="${CSS.escape(x.id)}"] .cm-react`).forEach((el) => { el.outerHTML = reactionBar(x); });
    tray.preparar(box);
  }

  function falloFoto(holder) {
    holder.classList.add("is-error");
    if (!holder.closest(".cm-hero") || holder.querySelector(".carga-aviso")) return;
    holder.append(avisoCarga("No se pudo cargar la foto.", () => {
      st.photos.delete(holder.dataset.photo);
      for (const el of [root, host]) {
        for (const otra of el.querySelectorAll(`[data-photo="${CSS.escape(holder.dataset.photo)}"]`)) {
          otra.classList.remove("is-error");
          otra.querySelector(".carga-aviso")?.remove();
        }
      }
      hydratePhotos();
    }));
  }

  const ponerCara = (k) => {
    const url = caras.get(k); if (!url) return;
    for (const i of document.querySelectorAll(`img[data-cara="${CSS.escape(k)}"]`)) { i.src = url; i.hidden = false; i.removeAttribute("data-cara"); }
  };
  /** Pide una foto de perfil una sola vez por «persona|versión» y comparte el pedido entre avatares y sincronización. */
  function pedirCara(who, foto) {
    if (!who || !foto || st.example) return Promise.resolve(null);
    const k = `${who}|${foto}`;
    if (caras.get(k)) { ponerCara(k); return Promise.resolve(carasBlob.get(k) || null); }
    if (carasEnVuelo.has(k)) return carasEnVuelo.get(k);
    if (pedidas.has(k)) return Promise.resolve(null);
    pedidas.add(k);
    const p = api("face", { query: { who } }).then(({ image }) => {
      if (!live()) return null;
      const blob = new Blob([fromBase64(image)], { type: "image/jpeg" });
      carasBlob.set(k, blob);
      caras.set(k, URL.createObjectURL(blob));
      ponerCara(k);
      return blob;
    }).catch(() => null).finally(() => { carasEnVuelo.delete(k); });
    carasEnVuelo.set(k, p);
    return p;
  }
  function pedirFoto(id) {
    if (!id || st.example) return;
    const have = st.photos.get(id);
    if (typeof have === "string") return;
    st.photos.set(id, "cargando");
    api("photo", { query: { post: id } }).then(({ image }) => {
      if (!live()) return;
      const url = URL.createObjectURL(new Blob([fromBase64(image)], { type: "image/jpeg" }));
      st.photos.set(id, url);
      for (const target of todas(`[data-photo="${CSS.escape(id)}"] img`)) target.src = url;
    }).catch(() => { if (!live()) return; st.photos.set(id, "error"); for (const x of todas(`[data-photo="${CSS.escape(id)}"]`)) falloFoto(x); });
  }

  // Las fotos del muro se piden cuando están por aparecer: una pantalla antes.
  const cerca = "IntersectionObserver" in globalThis ? new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { cerca.unobserve(x.target); pedirFoto(x.target.dataset.photo); } }, { rootMargin: "900px 0px" }) : null;
  /** Las fotos se piden con la sesión y se muestran como imagen local; nunca hay una URL pública. */
  function hydratePhotos(scope) {
    const origen = scope ? [scope] : [root, host];
    const enOrigen = (q) => origen.flatMap((x) => [...x.querySelectorAll(q)]);
    for (const k of new Set(enOrigen("img[data-cara]").map((i) => i.dataset.cara))) {
      const [who, foto] = k.split("|");
      void pedirCara(who, foto);
    }
    for (const holder of enOrigen("[data-photo]")) {
      const id = holder.dataset.photo, img = holder.querySelector("img"), have = st.photos.get(id);
      if (typeof have === "string" && have !== "cargando" && have !== "error") { img.src = have; continue; }
      if (have === "error") { falloFoto(holder); continue; }
      if (have === "cargando" || st.example) continue;
      if (cerca && holder.closest(".cm-post")) cerca.observe(holder); else pedirFoto(id);
    }
  }

  // Avisa las insignias ganadas. Quien monta la comunidad recuerda cuáles ya mostró.
  const tellBadges = () => { if (live() && !st.example && st.profile?.consent) onBadges(badgeWins(st.profile.badges)); };
  let cargaMuro = 0, cargadoEn = 0;
  async function checkBadges() {
    if (!live() || box.getAttribute("aria-busy") === "true") return;
    const turno = cargaMuro;
    try { const p = await api("profile"); if (!live() || turno !== cargaMuro) return; st.profile = p; st.example = false; tellBadges(); } catch { /* se revisa al volver a entrar */ }
  }
  // Suma localmente y consulta el perfil solo cuando esa insignia puede haber subido.
  function counted(id) {
    const b = (st.profile?.badges || []).find((x) => x.id === id);
    if (!b || (badgeLevel(b) >= 4) || (b.earned && !b.tiers)) return;
    b.progress = (Number(b.progress) || 0) + 1;
    if (b.progress >= b.goal) void checkBadges();
  }

  function limpiarMuro() {
    st.posts = []; st.next = ""; st.featured = null; st.people = []; st.chispas = []; st.comments.clear();
    while (layers.length) closeSheet();
  }

  async function load() {
    if (!live()) return;
    const turno = ++cargaMuro;
    iniciarCarga(box, () => muroGris(readOnly));
    let error;
    if (!client?.community) {
      st.example = true; st.profile = { consent: false, badges: EXAMPLE.badges };
      st.posts = EXAMPLE.posts.map((x) => ({ ...x })); st.featured = EXAMPLE.featured; st.people = []; st.channel = EXAMPLE.channel.map((x) => ({ ...x }));
    } else {
      // El canal es público dentro del reto. Solo el perfil habilita las otras lecturas.
      const [muro, canal] = await Promise.allSettled([
        api("profile").then(async perfil => {
          if (!live() || turno !== cargaMuro) return;
          if (!perfil.consent) return { perfil, datos: [] };
          // Foto de perfil propia: ya sale de `profile` y corre en paralelo con el muro, sin esperar sus IDs.
          if (perfil.handle && perfil.look?.foto) void pedirCara(perfil.handle, perfil.look.foto);
          const conCh = perfil.chispas === true;
          const datos = await Promise.allSettled([
            api("feed").then(r => {
              if (live() && turno === cargaMuro && st.tab !== "canal") {
                let fotos = 0;
                for (const p of r.posts || []) {
                  if (st.tab === "siguiendo" && !SIGO.includes(p.relation)) continue;
                  if (p.photo && fotos++ < 3) pedirFoto(p.id); // las de más abajo se piden al acercarse
                  if (p.who && p.look?.foto) void pedirCara(p.who, p.look.foto);
                }
              }
              return r;
            }),
            api("friends").then(r => {
              if (live() && turno === cargaMuro && !conCh) {
                for (const x of (r.people || []).filter(y => y.state !== "bloqueaste").slice(0, 20)) {
                  if (x.who && x.look?.foto) void pedirCara(x.who, x.look.foto);
                }
              }
              return r;
            }),
            conCh ? api("chispas").then(r => {
              if (live() && turno === cargaMuro) {
                for (const g of r.people || []) if (g.who && g.look?.foto) void pedirCara(g.who, g.look.foto);
              }
              return r;
            }) : null
          ]);
          return { perfil, datos };
        }),
        api("channel")
      ]);
      if (!live() || turno !== cargaMuro) return;
      if (muro.status === "rejected") {
        terminarCarga(box, "No se pudo cargar la comunidad.", load);
        return;
      }
      const { perfil, datos } = muro.value;
      const eraMiembro = st.profile?.consent;
      st.profile = perfil;
      if (canal.status === "fulfilled") st.channel = canal.value.messages || [];
      if (!perfil.consent) { if (eraMiembro || st.posts.length) limpiarMuro(); }
      else {
        const [feed, gente, chispas] = datos;
        if (feed.status === "fulfilled") {
          st.posts = feed.value.posts || []; st.next = feed.value.next || ""; st.featured = feed.value.featured || null;
        } else if (box.querySelector("[data-carga]")) {
          terminarCarga(box, "No se pudo cargar el muro.", load);
          return;
        }
        if (gente.status === "fulfilled") st.people = gente.value.people || [];
        if (!capa("chispas") && chispas.status === "fulfilled") st.chispas = chispas.value?.people || [];
      }
      if ([canal, ...datos].some(r => r.status === "rejected")) error = "No se pudo actualizar toda la comunidad.";
    }
    if (!st.example && st.profile?.consent) cara.nombre?.(st.profile.displayName); // un solo nombre: el que ven los demás
    terminarCarga(box, error, load); if (!error) cargadoEn = Date.now();
    void emparejar(); void emparejarPremios();
    paint(); for (const l of layers) if (l.kind !== "publicar" && l.kind !== "ajustes" && l.kind !== "chispas") dibujar(l); tellBadges();
    // Desde el aviso de una insignia ganada o desde «Mi perfil»: abre el perfil propio.
    if (st.openMe && live()) { const tab = st.openMe; st.openMe = ""; if (st.profile?.handle && root.classList.contains("on")) { openPerson(st.profile.handle); const l = capa("persona"); if (l) { l.tab = tab; paintPerson(l); hydratePhotos(); if (tab === "ins") l.el.querySelector(".cm-tabs")?.scrollIntoView({ block: "start" }); } } }
  }

  const guard = async (fn, ok, bad = "Revisá el texto: no se permiten enlaces, teléfonos ni correos.", cerrada = false) => {
    if(!live())return;
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    if (readOnly && !cerrada) { toast("Tu edición terminó. Podés mirar, pero no publicar."); return; }
    if (st.busy) return; st.busy = true;
    try { const dice = await fn(); if (dice || ok) toast(dice || ok); }
    catch (e) { sonar("error"); toast(e?.texto ? e.texto : e?.status === 429 ? "Demasiados intentos. Esperá un momento." : e?.status === 400 ? bad : e?.status === 409 ? "Algo cambió mientras tanto. Probá de nuevo." : "No se pudo completar. Intentá de nuevo."); }
    finally { st.busy = false; }
  };
  /** Lo que sigue disponible con la edición terminada: borrar lo propio, reportar, bloquear y salir. */
  const siempre = (fn, ok) => guard(fn, ok, undefined, true);
  /** El botón gira mientras guarda y termina en una tilde. */
  const conBoton = async (t, fn) => { const b = completar(t); try { const r = await fn(); await b.hecho(); return r; } catch (e) { b.falla(); throw e; } };
  /** Me gusta en un comentario: se marca al instante y, si el servicio falla, vuelve atrás. */
  const gustando = new Set();
  async function gustar(p, k) {
    if (!live() || k.mine) return;
    if (st.example || readOnly) return guard(async () => {});
    if (gustando.has(k.id)) return; gustando.add(k.id);
    const todos = () => [(st.comments.get(p.id) || []).find((x) => x.id === k.id), p.top?.id === k.id ? p.top : null].filter(Boolean);
    const poner = (on, n, salta) => {
      for (const x of new Set([k, ...todos()])) { x.myFuerza = on; x.fuerza = n; }
      for (const z of [root, host]) z.querySelectorAll(`[data-cid="${CSS.escape(k.id)}"] .cm-cor`).forEach((b) => { b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.querySelector("b").textContent = n || ""; if (salta) chispear(b); });
    };
    const antes = [!!k.myFuerza, Math.max(0, Number(k.fuerza) || 0)], on = !antes[0];
    poner(on, Math.max(0, antes[1] + (on ? 1 : -1)), on); if (on) sonar("like"); if (on) vibrar(12);
    try {
      const r = await api("fuerza", { query: { post: p.id }, body: { on, comment: k.id } }); if (!live()) return; poner(r.on, r.fuerza);
      // El mejor comentario del muro se actualiza; la lista abierta no se reordena mientras la estás leyendo.
      const lista = st.comments.get(p.id); if (lista) { const m = [...lista].filter((x) => !x.hidden && x.fuerza >= 2).sort((a, b) => b.fuerza - a.fuerza)[0]; for (const x of lista) x.featured = x === m; p.top = m ? { id: m.id, who: m.who, name: m.name, text: m.text, fuerza: m.fuerza, mine: m.mine, myFuerza: m.myFuerza } : null; }
      if (r.on) counted("alentador");
    } catch (e) { poner(...antes); sonar("error"); toast(e?.status === 429 ? "Demasiados intentos. Esperá un momento." : "No se pudo completar. Intentá de nuevo."); }
    finally { gustando.delete(k.id); }
  }
  /** Anima el dibujo del botón y, si la publicación tiene portada, lo muestra en grande. */
  function celebrate(sel, kind, hero = true) {
    vibrar(14); sonar("like");
    root.querySelectorAll(`${sel} [data-act="fuerza"]`).forEach((b) => {
      const ic = b.querySelector(".cm-rx"); if (!ic || ic.dataset.vivo) return;
      ic.dataset.vivo = "1"; ic.replaceChildren(); const m = montarReaccion(ic, kind, { chica: true, automatico: false }); b.classList.add("pop"); m.elegida();
      setTimeout(() => { m.destroy(); if (ic.isConnected) { ic.innerHTML = rxSvg(kind); delete ic.dataset.vivo; } }, 1500);
    });
    const place = hero && root.querySelector(`${sel} [data-hero]`); if (place) estallar(place, kind);
  }
  /** La reacción en grande, encima de lo que se está mirando. */
  let gesto = 0; // cada reacción en grande muestra un gesto distinto
  function estallar(place, kind) {
    place.querySelector(".cm-burst")?.remove(); const x = document.createElement("span"); x.className = "cm-burst"; x.setAttribute("aria-hidden", "true"); place.append(x);
    x.innerHTML = pose(kind, gesto++); setTimeout(() => x.remove(), 1700);
  }
  const burst = (id, kind = "fuerza") => celebrate(`.cm-post[data-id="${CSS.escape(id)}"]`, kind);
  const put = (x, r) => { x.fuerza = r.fuerza; x.myFuerza = r.on; x.myReaction = r.reaction ?? (r.on ? "fuerza" : null); x.reactions = r.reactions || x.reactions; };
  const previo = (x) => ({ on: !!(x.myReaction || x.myFuerza), reaction: x.myReaction || (x.myFuerza ? "fuerza" : null), fuerza: x.fuerza || 0, reactions: { ...x.reactions } });
  /** Muestra el cambio antes de que conteste el servidor. Tocar la misma la saca. */
  function adelantar(x, was, kind) {
    const on = was.reaction !== kind, reactions = { ...was.reactions };
    if (was.reaction) reactions[was.reaction] = Math.max(0, (reactions[was.reaction] || 0) - 1);
    if (on) reactions[kind] = (reactions[kind] || 0) + 1;
    put(x, { on, reaction: on ? kind : null, fuerza: Math.max(0, was.fuerza + (on ? 1 : 0) - (was.on ? 1 : 0)), reactions }); return on;
  }
  /** Reacciona al instante y, si el servicio falla, vuelve atrás. */
  function react(x, kind, channel, from) {
    return guard(async () => {
      const was = previo(x), on = adelantar(x, was, kind); repaint(x);
      const sel = channel ? `[data-mid="${CSS.escape(x.id)}"]` : `.cm-post[data-id="${CSS.escape(x.id)}"]`;
      if (on) volarReaccion(kind, from, root.querySelector(`${sel} .cm-rx`), () => { if (live()) celebrate(sel, kind); });
      const body = on ? { on, kind } : { on }, shown = JSON.stringify([x.fuerza, x.myReaction, x.reactions]);
      try {
        put(x, await (channel ? api("channel/react", { query: { message: x.id }, body }) : api("fuerza", { query: { post: x.id }, body })));
        // Si el servidor confirma lo mismo no se vuelve a dibujar: cortaría la animación.
        if (JSON.stringify([x.fuerza, x.myReaction, x.reactions]) !== shown) repaint(x);
        if (on && !was.on && !channel) counted("alentador");
      }
      catch (e) { put(x, was); repaint(x); throw e; }
    });
  }
  const target = (bar) => findMessage(bar) || findPost(bar);
  const mineOf = (x) => x.myReaction || (x.myFuerza ? "fuerza" : null);
  const tray = bandejaDeReacciones({ root, tipos: REACCIONES, onPick(bar, kind, from) {
    const x = target(bar); if (x && mineOf(x) !== kind) void react(x, kind, !!findMessage(bar), from);
  } });
  let tapAt = 0, tapId = "";
  root.addEventListener("click", (e) => {
    const hero = e.target.closest("[data-hero]"); if (!hero || e.target.closest("button")) return;
    const p = findPost(hero), now = Date.now(), twice = p && tapId === p.id && now - tapAt < 320;
    tapAt = twice ? 0 : now; tapId = p?.id || "";
    if (!twice || p.mine) return;
    if (p.myReaction || p.myFuerza) burst(p.id, p.myReaction || "fuerza"); else void react(p, "fuerza");
  });
  function postDe(id) { return st.posts.find((x) => x.id === id) || layers.flatMap((l) => l.data?.posts || []).find((x) => x.id === id) || st.chispas.flatMap((g) => g.items).find((x) => x.id === id); }
  const findPost = (el) => postDe(el.closest(".cm-post,.cm-panel,[data-act=tile]")?.dataset.id);
  const findMessage = (el) => st.channel.find((x) => x.id === el.closest("[data-mid]")?.dataset.mid);
  const findComment = (p, el) => { const id = el.closest("[data-cid]")?.dataset.cid; return (st.comments.get(p.id) || []).find((k) => k.id === id) || (id && p.top?.id === id ? p.top : null); };
  // Doble toque sobre un comentario: me gusta.
  let tocadoEn = 0, tocado = "";
  host.addEventListener("click", (e) => {
    const c = !e.target.closest("button,input,form,a") && e.target.closest(".cm-c"); if (!c) return;
    const ahora = Date.now(), doble = tocado === c.dataset.cid && ahora - tocadoEn < 320; tocadoEn = doble ? 0 : ahora; tocado = c.dataset.cid; if (!doble) return;
    const p = findPost(c), k = p && findComment(p, c); if (!k || k.mine) return;
    if (k.myFuerza) { const b = c.querySelector(".cm-cor"); if (b) chispear(b); } else void gustar(p, k);
  });
  const resetDraft = () => { soltarFoto(st.draft.photo); st.draft = { text: "", share: null, color: null, audience: st.draft.audience, photo: null, chispa: false }; };

  const enfocar = (q) => capa("publicar")?.el.querySelector(q)?.focus({ preventScroll: true });
  /** Encuadra y achica recién al publicar, con el botón girando. */
  async function conFoto(body, foto, esChispa, guardar) {
    if (!foto) return body;
    // Reusar los mismos bytes en caso de perder la respuesta del Worker.
    let blob; try { blob = foto.jpeg || await compressImage(await foto.base, foto.armada ? { max: 1920, quality: 0.9 } : foto.modo === "llenar" ? { razon: esChispa ? 9 / 16 : 4 / 5, marco: foto.marco } : {}); }
    catch { throw Object.assign(new Error("foto"), { texto: "No se pudo usar esa foto. Probá con otra." }); }
    if (foto.plantilla) foto.jpeg = blob;
    guardar(blob); return { ...body, photo: toBase64(new Uint8Array(await blob.arrayBuffer())) };
  }

  const onClick = async (e) => {
    const t = e.target.closest("button"), held = tray.consumir();
    if (held && t?.matches("[data-hold]")) return;
    if (t?.matches(".cm-rxb")) { tray.clic(t); return; }
    if (!t?.matches("[data-act=pick]")) tray.cerrar();
    if (!t?.closest(".cm-menu")) for (const x of [root, host]) x.querySelectorAll(".cm-menu").forEach((m) => { m.parentElement.querySelector(".cm-more,.mas")?.setAttribute("aria-expanded", "false"); m.remove(); });
    if (!t) return;
    if (t.dataset.tab) { st.tab = t.dataset.tab; paint(); return; }
    if (t.dataset.aud) { t.parentElement.querySelectorAll("[data-aud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.igv) { t.parentElement.querySelectorAll("[data-igv]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.act === "vitrina") { const pest = capa("persona").el.querySelector('.cm-tabs [data-pf="ins"]'); pest.click(); pest.scrollIntoView({ block: "start" }); pest.focus({ preventScroll: true }); return; }
    if (t.dataset.pf) { const l = capa("persona"); if (l.tab === t.dataset.pf) return; l.tab = t.dataset.pf; l.el.querySelectorAll(".cm-tabs [data-pf]").forEach((b) => b.setAttribute("aria-selected", String(b === t))); l.el.querySelector(".cm-pp").innerHTML = panelPerfil(l, l.data || conocida(l.who)); hydratePhotos(); return; }
    if (st.busy && st.draft.photo?.plantilla && t.closest(".pu")) return;
    if (t.dataset.paud) { st.draft.audience = t.dataset.paud; t.parentElement.querySelectorAll("[data-paud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.share !== undefined) { const d = st.draft, o = (d.share = t.dataset.share || null, elegida(d)); d.menu = d.chispa && !!o && ((!!detalleDe(o, d) && o.conPesos !== o.detalle) || (!d.photo && nuevo())); dibujar(capa("publicar")); enfocar("[data-act=tarjetas]"); return; }

    if (t.dataset.act === "sinplantilla") {
      const chispa = st.draft.chispa;
      resetDraft(); st.draft.chispa = chispa; dibujar(capa("publicar")); return;
    }
    if (t.dataset.donde && st.draft.photo?.plantilla) return;
    if (t.dataset.donde) { st.draft.chispa = t.dataset.donde === "chispa"; st.draft.menu = st.draft.escribe = false; dibujar(capa("publicar")); return; }
    if (t.dataset.act === "audiencia") { const d = st.draft, antes = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad"); d.audience = antes === "amigos" ? "comunidad" : "amigos"; dibujar(capa("publicar")); enfocar("[data-act=audiencia]"); return; }
    if (t.dataset.act === "tarjetas") { const d = st.draft; d.menu = !d.menu; d.escribe = false; dibujar(capa("publicar")); enfocar("[data-act=tarjetas]"); return; }
    if (t.dataset.act === "escribir") { const d = st.draft; d.escribe = !d.escribe; d.menu = false; dibujar(capa("publicar")); enfocar(d.escribe ? "#cm-text" : "[data-act=escribir]"); return; }
    if (t.dataset.act === "encuadre") { const f = st.draft.photo; f.modo = f.modo === "llenar" ? "original" : "llenar"; dibujar(capa("publicar")); enfocar("[data-act=encuadre]"); return; }
    if (t.dataset.chispa !== undefined) { verChispas(+t.dataset.chispa); return; }
    if (t.dataset.act === "antes") return verAnteriores(t);
    if (t.dataset.act === "antes-persona") return verMasDePersona(t, capa("persona"));
    if (t.dataset.rea) return reaccionarChispa(t.dataset.rea);
    if (t.dataset.color) { st.draft.color = t.dataset.color; dibujar(capa("publicar")); return; }
    if (t.dataset.pj) return cambiarAspecto({ avatar: t.dataset.pj });
    if (t.dataset.fondo) return cambiarAspecto({ color: t.dataset.fondo });
    if (t.dataset.mas) { const id = t.dataset.mas; if (!st.abiertos.delete(id)) st.abiertos.add(id); paintSheet(capa("comentarios")); return; }
    if (t.id === "cm-save") {
      const form = t.closest(".cm-join"), eraMiembro = !!st.profile?.consent, displayName = form.querySelector("#cm-name").value.trim();
      const audience = form.querySelector('.cm-aud [aria-checked="true"]')?.dataset.aud || "comunidad";
      if (displayName.length < 2) { toast("Escribí el nombre que querés mostrar."); return; }
      const bio = form.querySelector("#cm-bio"), instagram = usuarioDeInstagram(form.querySelector("#cm-ig")?.value);
      if (instagram && !IG_OK.test(instagram)) { toast("Escribí solo tu usuario de Instagram, por ejemplo tu.usuario."); return; }
      const intro = bio ? { bio: bio.value.trim(), instagram, instagramViewers: form.querySelector('.cm-igv [aria-checked="true"]')?.dataset.igv || "amigos" } : {};
      return guard(async () => { st.profile = await conBoton(t, () => api("profile", { body: { consent: true, displayName, audience, ...intro, ...(!eraMiembro && nuevo() && cara.look() ? { look: { avatar: cara.look().avatar, color: cara.look().color } } : {}) } })); cara.nombre?.(displayName); if (!eraMiembro) st.tab = "muro"; cerrarCapa("ajustes"); await load(); const l = capa("persona"); if (l && mia(l.who)) void traerPersona(l); if (!eraMiembro && live() && nuevo() && !st.profile.look) abrir("personaje", "Elegí tu personaje"); }, eraMiembro ? "Cambios guardados." : "Listo, ya sos parte de la comunidad.", "Revisá el texto: no se permiten enlaces, teléfonos ni correos.");
    }
    if (t.id === "cm-leave") {
      if (!confirm(readOnly ? "¿Salir de la comunidad? Lo que publicaste deja de verse ya y en 30 días se borra para siempre. Como tu edición terminó, no vas a poder volver a entrar, salvo que te sumes a otra antes." : "¿Salir de la comunidad? Lo que publicaste deja de verse ya. Si no volvés en 30 días, se borra para siempre (publicaciones, fotos, comentarios y a quiénes seguís).")) return;
      return siempre(async () => { await api("profile", { body: { consent: false } }); st.tab = "muro"; if (layers.length) history.go(-layers.length); st.profile = { consent: false }; limpiarMuro(); paint(); await load(); }, readOnly ? "Saliste. En 30 días se borra para siempre." : "Saliste. Si volvés antes de 30 días, recuperás todo; después se borra para siempre.");
    }
    if (t.dataset.act === "compose" || t.dataset.act === "mas" || t.dataset.act === "chispa") {
      if (!st.draft.photo?.plantilla) st.draft.chispa = t.dataset.act === "chispa"; // arranca limpio: entreno, racha o insignia se suman solo si la persona quiere
      abrir("publicar", "Compartir"); return;
    }
    if (t.dataset.act === "gesto") { const n = Number(t.dataset.n || 0); t.dataset.n = n + 1; t.innerHTML = pose(t.dataset.k, n); return; }
    if (t.dataset.act === "pesos") { st.draft.pesos = !st.draft.pesos; dibujar(capa("publicar")); capa("publicar").el.querySelector("[data-act=pesos]")?.focus({ preventScroll: true }); return; }
    if (t.dataset.act === "ejercicios") { const ab = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", String(ab)); t.nextElementSibling.hidden = !ab; t.textContent = ab ? "Ocultar los ejercicios" : t.dataset.t; return; }
    if (t.dataset.act === "destapar") { st.destapadas.add(t.dataset.foto); for (const f of document.querySelectorAll(`[data-photo="${CSS.escape(t.dataset.foto)}"]`)) { f.classList.remove("tapada"); f.querySelector("img").alt = "Foto"; f.querySelector("button")?.remove(); } return; }
    if (t.dataset.act === "gente") return abrirGente(t.dataset.gente);
    if (t.dataset.gtab) { const g = st.gente; g.tab = t.dataset.gtab; dibujar(capa("gente")); if (g.tab === "buscar" && !g.lista) void buscarGente(); return; }
    if (t.dataset.act === "mas-gente") return buscarGente(true);
    if (t.dataset.act === "yo") { openPerson(st.profile?.handle); return; }
    if (t.dataset.act === "mifoto") { cara.elegir?.(); return; }
    if (t.dataset.act === "sinfoto") return cambiarAspecto({});
    if (t.dataset.act === "usarfoto") { cara.compartir?.(); return guard(async () => subirFoto()); }
    if (t.dataset.act === "personaje") { abrir("personaje", "Tu foto o personaje"); return; }
    if (t.dataset.act === "ajustes") { abrir("ajustes", "Editar perfil"); return; }
    if (t.dataset.act === "disenar") { const f = st.draft.photo; abrirDiseno(f?.armada ? null : f?.file, f?.diseno || undefined); return; }
    if (t.dataset.act === "unphoto") { soltarFoto(st.draft.photo); st.draft.photo = null; dibujar(capa("publicar")); return; }
    if (t.id === "cm-pub") {
      const d = st.draft, text = d.text.trim();
      const plantilla = d.photo?.plantilla;
      const base = plantilla ? null : elegida(d)?.body;
      if (d.chispa && !base && !d.photo) { toast("Elegí una foto o sumá tu entreno, racha o insignia."); return; }
      if (!base && !text && !d.photo) { toast("Escribí un mensaje, sumá una foto o elegí un logro."); return; }
      if (d.chispa && [...text].length > 120) { toast("En una chispa entran hasta 120 letras."); return; }
      const audience = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad");
      if (plantilla) {
        if (!admite(plantilla) || plantilla.chispa !== d.chispa) return toast("Volvé a abrir la plantilla para esta edición.");
        if (/[<>]/.test(text.normalize("NFKC"))) return toast("Usá texto simple, sin etiquetas.");
        const destino = d.chispa ? "una Chispa de 24 h" : "el muro";
        const quien = audience === "amigos" ? "solo para amigos" : "para toda la comunidad";
        if (st.busy || !confirm(`¿Publicar en ${destino}, ${quien}? La imagen pasa por moderación.`)) return;
      }
      const body = plantilla ? {
        kind:"mensaje", audience, ...(text ? { text } : {}), ...(d.chispa ? { chispa:true } : {}),
        templateId:plantilla.templateId, templateVersion:1, templateEdition:plantilla.templateEdition,
        requestId:plantilla.requestId
      } : { ...(base || { kind: "mensaje" }), ...(text ? { text } : {}), audience, ...(base && d.color && !d.photo && nuevo() ? { color: d.color } : {}), ...(detalleDe(elegida(d), d) ? { detail: detalleDe(elegida(d), d), ...numerosDe(elegida(d), d) } : {}), ...(d.chispa ? { chispa: true } : {}) };
      const f0 = d.photo, hadPhoto = Boolean(f0), esChispa = !!d.chispa; let lista = null;
      return guard(async () => {
        const r = await conBoton(t, () => conFoto(body, f0, esChispa, (b) => { lista = b; }).then((b) => {
          if (plantilla && (!live() || st.draft !== d || !capa("publicar") || d.photo !== f0 || !admite(plantilla))) throw new Error("Borrador cerrado");
          return api("post", { body: b });
        }).catch((e) => {
          if (plantilla && e?.status === 409) throw Object.assign(e, {
            texto:"Revisá tus publicaciones antes de crear otro borrador. El reintento debe conservar la misma audiencia y el mismo texto."
          });
          throw esChispa && e?.status === 429 ? Object.assign(e, { texto: "Ya tenés varias chispas prendidas. Esperá a que se apague una o borrala." }) : e?.status === 422 ? Object.assign(e, { texto: "Esa foto no se puede publicar: el control automático detectó desnudez o violencia. Probá con otra." }) : e; }));
        if (plantilla && (!live() || st.draft !== d || d.photo !== f0)) throw new Error("Borrador cerrado");
        if (plantilla && (!r.ok || !r.post?.mine || r.post.templateId !== plantilla.templateId ||
            r.post.templateVersion !== 1 || r.post.edition !== plantilla.templateEdition ||
            !!r.post.chispa !== esChispa || r.post.audience !== audience)) throw new Error("Falta confirmación");
        const f = hadPhoto && r.post.photoStatus === "aprobada" ? (r.post.tapada ? "Publicado. La foto sale tapada y se toca para verla." : esChispa ? "Listo. Tu chispa se ve por 24 horas." : "Publicado.") : "";
        if (hadPhoto && r.post.photoStatus !== "rechazada") {
          const anterior = st.photos.get(r.post.id);
          if (anterior?.startsWith("blob:")) URL.revokeObjectURL(anterior);
          st.photos.set(r.post.id, URL.createObjectURL(lista));
        }
        resetDraft();
        if (plantilla && r.post.photoStatus === "rechazada") {
          cerrarCapa("publicar"); return "La imagen fue rechazada. No se publicó.";
        }
        if (esChispa) { sonar("chispa"); const g = st.chispas.find((x) => x.mine); if (g) { if (!g.items.some(p=>p.id===r.post.id)) g.items.push(r.post); } else st.chispas.unshift({ ...yo(), mine: true, relation: null, items: [r.post] }); cerrarCapa("publicar"); paint(); scrollTo({ top: 0 }); return f; }
        if (!st.posts.some(p=>p.id===r.post.id)) st.posts.unshift(r.post); st.tab = "muro"; cerrarCapa("publicar"); paint(); scrollTo({ top: 0 }); counted("primera"); return f;
      }, esChispa ? (hadPhoto ? "Listo. Tu chispa se va a ver cuando ELESFIT apruebe la foto." : "Listo. Tu chispa se ve por 24 horas.") : hadPhoto ? "Publicado. Tu foto se va a ver cuando ELESFIT la apruebe." : "Publicado.", hadPhoto ? "No se pudo usar esa foto o el texto tiene enlaces, teléfonos o correos." : undefined);
    }
    const p = findPost(t), act = t.dataset.act, v = deChispa();
    if (act === "verresp" && v) return void verComentarios(v.item);
    if (act === "vermenu" && v) { t.after(document.createRange().createContextualFragment(`<div class="cm-menu" role="menu"><button type="button" role="menuitem" data-act="${v.grupo.mine ? "verdel" : "verrep"}">${v.grupo.mine ? "Borrar chispa" : "Reportar"}</button></div>`)); t.setAttribute("aria-expanded", "true"); return; }
    if (act === "verdel" && v) { if (!confirm("¿Borrar esta chispa?")) return; return siempre(async () => { await api("post/delete", { query: { post: v.item.id }, body: {} }); sacarChispa(v); }, "Chispa borrada."); }
    if (act === "verrep" && v) { if (!confirm("¿Reportar esta chispa? Leandro la va a revisar.")) return; return siempre(async () => { const r = await api("report", { body: { post: v.item.id } }); if (r.hidden) sacarChispa(v); }, "Gracias. Lo vamos a revisar."); }
    if (act === "cmenu" && p) { const k = findComment(p, t); if (!k) return; t.closest(".cm-c").append(document.createRange().createContextualFragment(menuComentario(p, k))); t.setAttribute("aria-expanded", "true"); return; }
    if (act === "menu" && p) { const m = document.createRange().createContextualFragment(menu(p)); t.closest("header").append(m); t.setAttribute("aria-expanded", "true"); return; }
    const x = findMessage(t) || p;
    if (act === "pick" && x) { const bar = t.closest(".cm-react"); if (tray.abiertaEn(bar)) tray.cerrar(); else tray.abrir(bar, { mia: mineOf(x), teclado: e.detail === 0 }); return; }
    if (act === "fuerza" && x) return react(x, x.myReaction || "fuerza", x !== p);
    if (act === "closesheet") { history.back(); return; }
    if (act === "unreply") { st.reply = null; paintSheet(capa("comentarios")); return; }
    if (act === "person") { openPerson(t.closest("[data-who]")?.dataset.who); return; }
    if (act === "pmenu") { const l = capa("persona"), rel = (l.data || conocida(l.who)).relation; t.after(document.createRange().createContextualFragment(menu({ relation: rel, persona: true }))); t.setAttribute("aria-expanded", "true"); return; }
    if (act === "tile" && p) return verComentarios(p, true);
    if (act === "comments" && p) return verComentarios(p, false);
    if (act === "del" && p) { if (!confirm("¿Borrar esta publicación?")) return; return siempre(async () => { await api("post/delete", { query: { post: p.id }, body: {} }); st.posts = st.posts.filter((x) => x !== p); paint(); }, "Publicación borrada."); }
    if (act === "report" && p) { if (!confirm("¿Reportar esta publicación? Leandro la va a revisar.")) return; return siempre(async () => { const r = await api("report", { body: { post: p.id } }); if (r.hidden) { st.posts = st.posts.filter((x) => x !== p); paint(); } }, "Gracias. Lo vamos a revisar."); }
    const k = p ? findComment(p, t) : null;
    if (act === "clikemio") return toast("Acá ves los me gusta que recibe tu comentario.");
    if (act === "clike" && k) return gustar(p, k);
    if (act === "creply" && k) { st.reply = { id: k.id, name: k.name }; paintSheet(capa("comentarios")); capa("comentarios").el.querySelector(".cm-cform input")?.focus(); return; }
    if (act === "cedit" && k) { st.editing = { post: p.id, cid: k.id }; paintSheet(capa("comentarios")); capa("comentarios").el.querySelector(".cm-eform input")?.focus(); return; }
    if (act === "cancel") { st.editing = null; paintSheet(capa("comentarios")); return; }
    if (act === "cdel" && k) { if (!confirm("¿Borrar este comentario?")) return; return siempre(async () => { await api("comments/delete", { query: { post: p.id, comment: k.id }, body: {} }); st.comments.set(p.id, (st.comments.get(p.id) || []).filter((x) => x !== k).map((x) => x.reply?.id === k.id ? { ...x, reply: { gone: true } } : x)); if (st.reply?.id === k.id) st.reply = null; p.comments = Math.max(0, (p.comments || 1) - 1); if (p.top?.id === k.id) p.top = null; paintSheet(capa("comentarios")); }, "Comentario borrado."); }
    if (act === "crep" && k) { if (!confirm("¿Reportar este comentario?")) return; return siempre(async () => { await api("report", { body: { post: p.id, comment: k.id } }); }, "Gracias. Lo vamos a revisar."); }
    const who = t.closest("[data-who]")?.dataset.who;
    if (act === "prep" && who) { if (!confirm("¿Reportar este perfil? Leandro va a revisar el nombre y la presentación.")) return; return siempre(async () => { const r = await api("report", { body: { who } }); const l = capa("persona"); if (r.hidden && l) void traerPersona(l); }, "Gracias. Lo vamos a revisar."); }
    if (act === "respaldo") { addEventListener("popstate", () => setTimeout(() => { while (layers.length) closeSheet(); premios.activarRespaldo(); }), { once: true }); history.go(-layers.length); return; }
    if (act === "reintentar-gente") { st.gente.lista = null; st.gente.estado = ""; pintarGente(); return buscarGente(); }
    const rel = { seguir: "seguir", dejar: "dejar", quitar: "quitar-seguidor", block: "bloquear", unblock: "desbloquear" }[act];
    if (rel && who) {
      const antes = relacionCon(who), quien = nombreDe(who);
      if (rel === "bloquear" && !confirm("¿Bloquear a esta persona? No van a ver sus publicaciones entre ustedes ni van a poder seguirse.")) return;
      if (rel === "dejar" && antes === "amigo" && !confirm(`¿Dejar de seguir a ${quien}? Dejan de ser amigos y no vas a ver lo que publica para «Solo amigos».`)) return;
      if (rel === "quitar-seguidor" && !confirm(`¿Quitar a ${quien} de tus seguidores? No le avisamos.`)) return;
      return (rel === "seguir" ? guard : siempre)(async () => {
        const { state = null } = await api("relation", { body: { who, action: rel } });
        for (const p of [...st.posts, ...layers.flatMap((l) => l.data?.posts || [])]) if (p.who === who) p.relation = state;
        const x = st.people.find((y) => y.who === who) || st.gente.lista?.find((y) => y.who === who) || conocida(who);
        st.people = [...st.people.filter((y) => y.who !== who), ...(state ? [{ who, name: x.name, look: x.look, edition: x.edition || "", state }] : [])];
        for (const y of st.gente.lista || []) if (y.who === who) y.state = state;
        const l = capa("persona"); if (l?.who === who) { if (rel === "bloquear") history.back(); else if (l.data) l.data.relation = state; }
        // Al empezar o dejar de ser amigos, o al bloquear, cambia lo que se puede ver: ahí sí se vuelve a pedir todo.
        if (antes === "amigo" || state === "amigo" || /bloquear/.test(rel)) await load(); else { paint(); pintarGente(); }
        if (l && layers.includes(l) && l.who === who && rel !== "bloquear") { paintPerson(l); void traerPersona(l); }
        return { seguir: state === "amigo" ? `Se siguen los dos: ya son amigos.` : `Seguís a ${quien}.`, dejar: `Dejaste de seguir a ${quien}.`, "quitar-seguidor": `${quien} ya no te sigue.`, bloquear: "Persona bloqueada.", desbloquear: "Persona desbloqueada." }[rel];
      });
    }
  };
  const relacionCon = (who) => st.people.find((x) => x.who === who)?.state || layers.find((l) => l.who === who)?.data?.relation || st.posts.find((p) => p.who === who)?.relation || null;
  const nombreDe = (who) => [...st.people, ...(st.gente.lista || []), ...layers.map((l) => l.who === who && l.data).filter(Boolean), conocida(who)].find((x) => x.who === who && x.name)?.name || "esta persona";

  let esperaBusqueda = 0;
  const onInput = (e) => {
    if (e.target.id === "cm-q") { st.gente.q = e.target.value; clearTimeout(esperaBusqueda); esperaBusqueda = setTimeout(() => buscarGente(), 350); return; }
    if (e.target.id === "cm-bio") { host.querySelector("#cm-bio-n").textContent = [...e.target.value].length; return; }
    if (e.target.id !== "cm-text") return;
    st.draft.text = e.target.value;
    const n = host.querySelector("#cm-count"); if (n) n.textContent = `${[...e.target.value].length}/${st.draft.chispa ? 120 : 280}`;
  };
  const onChange = async (e) => {
    if (e.target.id !== "cm-file") return;
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    // Se ve al instante; achicarla corre aparte mientras la persona encuadra.
    let photo; const mal = () => { sonar("error"); toast("No se pudo usar esa foto. Probá con otra."); };
    try { photo = prepararFoto(file); } catch { mal(); return; }
    soltarFoto(st.draft.photo); st.draft.photo = photo; st.draft.menu = false; if (capa("publicar")) dibujar(capa("publicar"));
    try { await photo.base; if (disenar && live() && st.draft.photo === photo && st.draft.chispa && capa("publicar")) abrirDiseno(file); } catch { if (!live() || st.draft.photo !== photo) return; soltarFoto(photo); st.draft.photo = null; if (capa("publicar")) dibujar(capa("publicar")); mal(); }
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const edit = e.target.closest(".cm-eform");
    if (edit) {
      const p = findPost(edit), k = p && findComment(p, edit), text = edit.querySelector("input").value.trim();
      if (!p || !k || !text) return;
      return guard(async () => { await api("comments/edit", { query: { post: p.id, comment: k.id }, body: { text } }); k.text = text; k.edited = true; (st.comments.get(p.id) || []).forEach((x) => { if (x.reply?.id === k.id) x.reply = { ...x.reply, text: [...text].length > 90 ? [...text].slice(0, 90).join("") + "…" : text }; }); if (p.top?.id === k.id) p.top.text = text; st.editing = null; paintSheet(capa("comentarios")); }, "Comentario editado.");
    }
    const res = e.target.closest(".ver-res"), v = res && deChispa();
    if (v) {
      const campo = res.querySelector("input"), text = campo.value.trim(); if (!text) return;
      return guard(async () => { await api("comments", { query: { post: v.item.id }, body: { text } }); campo.value = ""; campo.blur(); sonar("like"); counted("voz"); }, `Se la mandamos a ${v.grupo.name}.`);
    }
    const f = e.target.closest(".cm-cform"); if (!f) return;
    const p = findPost(f), input = f.querySelector("input"), text = input.value.trim(); if (!p || !text) return;
    const reply = st.reply?.id;
    guard(async () => {
      const r = await api("comments", { query: { post: p.id }, body: { text, ...(reply ? { reply } : {}) } });
      st.comments.set(p.id, [...(st.comments.get(p.id) || []), r.comment]); p.comments = (p.comments || 0) + 1;
      if (input.value.trim() === text) input.value = ""; st.reply = null;
      const raiz = hilos(st.comments.get(p.id)).find(([, hijos]) => hijos.includes(r.comment))?.[0]; if (raiz) st.abiertos.add(raiz.id);
      const l = capa("comentarios"); if (l) { paintSheet(l); l.el.querySelector(`[data-cid="${CSS.escape(r.comment.id)}"]`)?.scrollIntoView({ block: "center" }); } if (!p.mine) counted("voz");
    });
  };
  document.body.append(host);
  // La foto vertical llena la pantalla o la tarjeta. Si es más ancha, se ve entera sobre la misma foto desenfocada, sin franjas negras.
  const alCargar = (e) => { const i = e.target, f = i.parentElement; if (!f?.matches?.("[data-photo]")) return; // Las armadas en las plantillas son las únicas que miden más de 1080 de alto: se ven enteras, sin recortarles el marco ni el texto.
    const armada = i.naturalHeight > 1080, ancha = armada || i.naturalWidth / i.naturalHeight > (f.closest(".ver") ? 0.62 : 1.05); f.classList.toggle("armada", armada); f.classList.toggle("ancha", ancha); if (ancha) f.style.setProperty("--foto", `url("${i.src}")`); };
  for (const x of [root, host]) x.addEventListener("load", alCargar, true);
  for (const x of [root, host]) { x.addEventListener("click", onClick); x.addEventListener("submit", onSubmit); x.addEventListener("input", onInput); x.addEventListener("change", onChange); }
  document.addEventListener("keydown", onKey); window.visualViewport?.addEventListener("resize", fitSheet); window.visualViewport?.addEventListener("scroll", fitSheet);

  const puedePublicar = () => !st.example && !readOnly && !!st.profile?.consent && conDetalle();
  function publicar(ref) { if (!puedePublicar()) return; if (st.draft.photo?.plantilla) resetDraft(); st.draft.share = `entreno|${ref}`; st.draft.pesos = false; st.draft.chispa = false; abrir("publicar", "Compartir"); }
  /** Una imagen ya armada en las plantillas: entra entera y no lleva otra tarjeta encima. */
  const conDiseno = (blob, diseno) => Object.assign(prepararFoto(blob), { armada: true, diseno, modo: st.draft.chispa ? "llenar" : "original", movida: true });
  function plantillas() {
    if (!pilotoLocal() || !live() || !puedePublicar() || st.profile.templateVersion !== 1 || !st.profile.templateEdition) return null;
    return { templateEdition:st.profile.templateEdition, permiteChispa:conChispas() };
  }
  function admite(meta) {
    const cap = plantillas();
    return !!cap && meta.templateEdition === cap.templateEdition && meta.templateVersion === 1 &&
      ["S01","R01","C01"].includes(meta.templateId) && (!meta.chispa || cap.permiteChispa);
  }
  function usarPlantilla(blob, meta) {
    if (!admite(meta) || st.busy) return false;
    const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,"0")).join("");
    const d = st.draft;
    soltarFoto(d.photo);
    Object.assign(d,{ text:"", share:null, pesos:false, color:null, chispa:meta.chispa, menu:false, escribe:false });
    d.photo = conDiseno(blob,null);
    d.photo.plantilla = { ...meta, requestId };
    return true;
  }
  function publicarImagen(blob, { chispa = false, plantilla = null } = {}) {
    if (!live() || !puedePublicar()) return;
    if (plantilla) {
      if (usarPlantilla(blob, plantilla)) abrir("publicar","Revisá antes de publicar");
      return;
    }
    const d = st.draft; soltarFoto(d.photo); d.share = null; d.pesos = false; d.chispa = chispa && conChispas(); d.photo = conDiseno(blob, null); abrir("publicar", "Compartir"); }
  function abrirDiseno(foto, inicial) {
    const d = st.draft, opcion = inicial?.opcion || elegida(d); d.menu = d.escribe = false;
    void disenar({ foto, inicial, opcion, plantillas:()=> {
      const cap=plantillas();
      return cap && { ...cap, chispa:d.chispa };
    }, listo: (blob, estado) => {
      if (!live() || st.draft !== d || !capa("publicar")) return;
      if (estado.plantilla) {
        if (!usarPlantilla(blob, estado.plantilla)) return;
      } else {
        soltarFoto(d.photo); d.share = null; d.photo = conDiseno(blob, { ...estado, opcion });
      }
      dibujar(capa("publicar")); enfocar("#cm-pub");
    } });
  }
  // Volver a la pestaña no vuelve a pedir todo: se refresca si pasó un minuto o si hay que abrir algo.
  const entrar = () => { if (st.openMe || Date.now() - cargadoEn > 60_000) void load(); else paint(); };
  const precargar = () => { if (live() && client?.community && !cargadoEn && box.getAttribute("aria-busy") !== "true") void load(); };
  return { refresh: load, entrar, precargar, avisoPremios, async premiosGuardados() { if (iguales(premios.leer(), st.profile?.premios)) return; await conPerfil(); if (live()) await emparejarPremios(); },
    /** Desde el ranking: abre el perfil de alguien y completa las fotos de esa tabla. */
    async verPersona(who) { if (await conPerfil()) openPerson(who); else if (live()) toast("No se pudo abrir el perfil. Probá de nuevo."); }, caras: hydratePhotos,
    /** La app avisa que cambió el personaje o la foto. */
    async aspecto(look) { if (await conPerfil()) { poner(conSusPremios(look)); try { await api("profile", { body: { consent: true, displayName: st.profile.displayName, audience: st.profile.audience === "amigos" ? "amigos" : "comunidad", look } }); } catch { toast("No se pudo cambiar en la comunidad."); } } },
    async foto() { return await conPerfil() ? subirFoto() : ""; },
    /** Un solo lugar para elegir foto o personaje, desde la app o desde la comunidad. */
    elegirCara() { if (!capa("personaje")) abrir("personaje", "Tu foto o personaje"); }, caraElegida() { if (layers.at(-1)?.kind === "personaje") cerrarCapa("personaje"); },
    /** Mi cuenta abre el mismo perfil que ve la comunidad, sin salir de la pantalla. */
    async miPerfil(editar = false) { if (!await conPerfil() || !live()) return false; openPerson(st.profile.handle); if (editar) abrir("ajustes", "Editar perfil"); return true; },
    async quienSoy() { return await conPerfil() && live() ? { nombre: st.profile.displayName || "" } : null; },
    plantillas, puedePublicar, publicar, publicarImagen, check: checkBadges, showBadges() { st.openMe = "ins"; }, repintarPersona() { const l = capa("persona"); if (l && mia(l.who)) { paintPerson(l); hydratePhotos(l.el); } }, perfil() { st.openMe = "pub"; }, canal() { st.tab = "canal"; }, closeSheet, dispose(){disposed=true;cerca?.disconnect();mas.remove();for(const l of layers)l.visor?.parar();tray.destruir();layers.length=0;host.remove();document.removeEventListener("keydown",onKey);window.visualViewport?.removeEventListener("resize",fitSheet);window.visualViewport?.removeEventListener("scroll",fitSheet);clearTimeout(toast.t);clearTimeout(esperaBusqueda);for(const url of st.photos.values())if(url.startsWith("blob:"))URL.revokeObjectURL(url);resetDraft();st.photos.clear();carasEnVuelo.clear();carasBlob.clear();quitarAviso(box);box.removeAttribute("aria-busy");box.replaceChildren();} };
}
