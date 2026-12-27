/* Comunidad ELESFIT: un muro para todas las ediciones, con fotos aprobadas,
   «fuerza» en publicaciones y comentarios, destacados e insignias.
   Toda la información pasa por el Worker (client.community). Si el servicio no
   está disponible, se muestra un ejemplo marcado como tal y no se envía nada. */

import { REACCIONES_CHICAS as DIBUJO_CHICO, montarReaccion } from "./reacciones.js";
import { bandejaDeReacciones, volarReaccion } from "./deslizar.js";
import { PERSONAJES, COLORES, INSIGNIA_COM, aspecto, avatar, dibujo, figura, insigniaDe, tarjeta, tarjetita } from "./personajes.js";
import { leerDetalle } from "../data/entreno-historial.js";
import { CREDITO } from "./cuerpo.js";

const ICON = {
  fuerza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  com: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8"/></svg>',
};
/** Reacciones: una por persona. El total es el mismo «fuerza» de siempre. */
export const REACCIONES = [["fuerza", "Fuerza"], ["fuego", "Fuego"], ["aplauso", "Aplauso"], ["crack", "Crack"], ["abrazo", "Abrazo"], ["risa", "Risa"]];
// Cada copia lleva identificadores propios: si no, dos dibujos iguales comparten degradados.
let copia = 0;
const rxSvg = (k) => DIBUJO_CHICO[k].replaceAll(`rx-${k}-`, `rx-s${++copia}-${k}-`);
const RX_NAME = Object.fromEntries(REACCIONES);
const smile = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 1-7-7.900M8.500 14a4 4 0 0 0 7 0M9 9.500v.1M15 9.500v.1M19 2v6M16 5h6"/></svg>';
/** Botón de reacción: un toque manda «Fuerza»; mantener apretado o el botón de al lado deja deslizar entre las seis.
    En las publicaciones (`conteo: false`) el total va en el renglón de abajo. */
export function reactionBar(x, { disabled = false, conteo = true, extra = "" } = {}) {
  const mine = x.myReaction || (x.myFuerza ? "fuerza" : null), k = RX_NAME[mine] ? mine : "fuerza";
  const others = REACCIONES.filter(([id]) => (x.reactions?.[id] || 0) > 0);
  const mix = others.length > 1 || (others.length === 1 && (!conteo || others[0][0] !== k));
  const top = [...others].sort((a, b) => x.reactions[b[0]] - x.reactions[a[0]]).slice(0, conteo ? 6 : 3);
  return `<div class="cm-react"><button type="button" class="cm-act${mine ? " on" : ""}" data-act="fuerza" data-hold data-mine="${mine ? k : ""}" aria-pressed="${mine ? "true" : "false"}"${disabled ? " disabled" : ""}><i class="cm-rx">${rxSvg(k)}</i><span>${RX_NAME[k]}</span>${conteo ? `<b>${Number(x.fuerza) || ""}</b>` : ""}</button>${disabled ? "" : `<button type="button" class="cm-act cm-pick" data-act="pick" aria-label="Elegir otra reacción" aria-expanded="false">${smile}</button>`}${extra}${mix ? `<span class="cm-mix" role="img" aria-label="${others.map(([id, n]) => `${n}: ${Number(x.reactions[id])}`).join(", ")}">${top.map(([id]) => `<i><img src="${dibujo(id)}" alt=""></i>`).join("")}</span>` : ""}</div>`;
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

/** Edición en la que estaba quien publicó: así quien llega después sabe de cuándo es. */
export function editionLabel(group) {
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

/**
 * Achica la foto en el teléfono (lado mayor 1280 px, hasta 300 KB) y la vuelve a
 * codificar como JPEG: así viaja liviana y sin los datos de ubicación de la cámara.
 */
export async function shrinkPhoto(file, { max = 1280, limit = 300 * 1024 } = {}) {
  if (!file || !/^image\//.test(file.type || "")) throw new Error("no es imagen");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  let side = max, quality = 0.82, blob = null;
  try {
    for (let i = 0; i < 8; i++) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width * k)); canvas.height = Math.max(1, Math.round(bmp.height * k));
      const ctx = canvas.getContext("2d"); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size <= limit) break;
      if (quality > 0.62) quality -= 0.1; else side = Math.round(side * 0.8);
    }
  } finally { bmp.close?.(); }
  if (!blob || blob.size > limit) throw new Error("foto grande");
  return { b64: toBase64(new Uint8Array(await blob.arrayBuffer())), url: URL.createObjectURL(blob) };
}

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

export function mountCommunity({ root, client, shareables = () => [], badgeName, readOnly = false, suggestedName = "", isCurrent = ()=>true, onBadges = () => {} }) {
  if (!root || root.dataset.cm) return { refresh() {}, puedePublicar: () => false, publicar() {}, check() {}, showBadges() {}, closeSheet: () => false };
  root.dataset.cm = "1";
  const box = root.querySelector("#cm-box");
  const st = { profile: null, channel: [], reply: null, visto: new Set(), abiertos: new Set(), openMe: false, posts: [], featured: null, people: [], tab: "muro", example: false, comments: new Map(),
    busy: false, photos: new Map(), editing: null, draft: { text: "", share: null, color: null, audience: null, photo: null } };
  let disposed=false;
  const live=()=>!disposed&&isCurrent();
  const api = (action, opts) => live()&&client && typeof client.community === "function" ? client.community(action, opts) : Promise.reject(new Error("sin servicio"));

  function toast(msg) {
    const n = (layers.length ? layers.at(-1).el : root).querySelector(".cm-status"); if (!n) return;
    n.textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(() => { n.textContent = ""; }, 4200);
  }

  function joinCard() {
    const p = st.profile || {};
    const aud = p.audience === "amigos" ? "amigos" : "comunidad";
    return `<div class="cm-join" id="cm-join">
      ${p.consent ? "" : `<div class="cm-join-hd f-rosa"><h3>Sumate a la comunidad</h3><p>Compartí tus entrenos, rachas y fotos, y alentá a los demás. Es voluntario y podés salir cuando quieras.</p><span class="per">${figura("abrazo")}</span></div>`}
      <label class="f" for="cm-name">Nombre que van a ver</label>
      <input class="inp" id="cm-name" maxlength="40" autocomplete="nickname" value="${esc(p.displayName || suggestedName)}" placeholder="Cómo querés aparecer">
      <label class="f">Quién ve lo que publicás (podés cambiarlo en cada publicación)</label>
      <div class="seg cm-aud" role="radiogroup">
        <button type="button" role="radio" data-aud="comunidad" aria-checked="${aud === "comunidad"}">Toda la comunidad</button>
        <button type="button" role="radio" data-aud="amigos" aria-checked="${aud === "amigos"}">Solo amigos</button>
      </div>
      <details class="cm-rules-fold"><summary>¿Quién ve lo que publico y cómo se moderan las fotos?</summary><p class="small cm-rules">Lo que publiques para «Toda la comunidad» lo ve cualquier persona de la comunidad ELESFIT, también quienes se sumen en próximas ediciones. Las fotos se ven recién cuando ELESFIT las aprueba. Sin enlaces, teléfonos ni correos. Si tres personas reportan algo, se oculta hasta que Leandro lo revise. Si alguien de la comunidad toca tu nombre, ve tu personaje, tus insignias de comunidad, cuántos amigos tenés y lo que publicaste para esa persona. Nunca tu peso, tus medidas ni tus controles.</p></details>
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
  const yo = () => ({ who: st.profile?.handle || "", name: st.profile?.displayName || suggestedName || "Vos", look: st.profile?.look || null });
  const mia = (who) => !!who && who === st.profile?.handle;

  /* ---------- Publicar ---------- */
  function opciones() {
    const ganadas = nuevo() && !st.example ? (st.profile?.badges || []).filter((b) => badgeLevel(b) && Object.hasOwn(INSIGNIA_COM, b.id)).map((b) => ({ label: `Insignia ${b.name}`, body: { kind: "insignia", badge: `com-${b.id}-${badgeLevel(b)}` } })) : [];
    return [...shareables(), ...ganadas];
  }
  const conDetalle = () => st.profile?.detail === true;
  // El detalle va solo si el servidor lo acepta; los pesos, solo si la persona los muestra.
  const detalleDe = (o, d) => (o?.detalle && conDetalle() ? (d.pesos ? o.conPesos : o.detalle) : "");
  const elegida = (d) => (d.share === null ? null : opciones().find((o) => `${o.body.kind}|${refDe(o.body)}` === d.share)) || null;
  function composer() {
    const opts = opciones(), d = st.draft, o = elegida(d), kind = o?.body.kind, member = !!st.profile?.consent;
    const aud = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad");
    const color = d.color || { racha: "hueso", entreno: "rosa", semana: "palo", insignia: "bordo" }[kind];
    return `<div class="cm-chips" role="group" aria-label="Qué compartís">${opts.map((x) => { const id = `${x.body.kind}|${refDe(x.body)}`; return `<button type="button" class="cm-chip" data-share="${esc(id)}" aria-pressed="${x === o || d.share === id}">${esc(x.label)}</button>`; }).join("")}<button type="button" class="cm-chip" data-share="" aria-pressed="${!o}">Solo texto</button></div>
      ${d.photo ? `<div class="cm-prev"><img src="${esc(d.photo.url)}" alt="Foto elegida">${o ? `<p>${esc(kindLine(kind, refDe(o.body), badgeName))}</p>` : ""}<button type="button" class="cm-x" data-act="unphoto" aria-label="Quitar foto">×</button></div><p class="small">Tu foto se va a ver cuando ELESFIT la apruebe.</p>`
        : o ? tarjeta({ kind, ref: refDe(o.body), color, detail: detalleDe(o, d) }) + (nuevo() ? `<div class="cm-colores" role="group" aria-label="Color de la tarjeta">${COLORES.map(([id, n]) => `<button type="button" class="f-${id}" data-color="${id}" aria-pressed="${color === id}" aria-label="${n}"></button>`).join("")}</div>` : "") : ""}
      ${o && detalleDe(o, d) && o.conPesos !== o.detalle ? `<button type="button" class="cm-tog" role="switch" aria-checked="${!!d.pesos}" data-act="pesos"><span>Mostrar mis pesos<small>Si no, se ven solo los ejercicios y las series.</small></span><i></i></button>` : ""}
      <textarea class="inp cm-text" id="cm-text" maxlength="280" rows="3" aria-label="Mensaje" placeholder="${o || d.photo ? "Contá algo, si querés" : "Contale algo a la comunidad"}">${esc(d.text)}</textarea>
      <div class="cm-compose-ft"><label class="cm-cam">${ICON.camera}<span>${d.photo ? "Cambiar foto" : "Sumar foto"}</span><input type="file" id="cm-file" accept="image/*" hidden></label><span class="small" id="cm-count">${[...d.text].length}/280</span></div>
      <div class="seg cm-paud" role="radiogroup" aria-label="Quién lo ve">
        <button type="button" role="radio" data-paud="comunidad" aria-checked="${aud === "comunidad"}">Toda la comunidad</button>
        <button type="button" role="radio" data-paud="amigos" aria-checked="${aud === "amigos"}">${ICON.lock}Solo amigos</button>
      </div>
      <button class="btn cm-pub${member ? "" : " ghost"}" type="button" id="cm-pub">Publicar</button>
      <p class="small cm-photo-rules">Fotos entrenando o de tu equipo. Sin terceros sin permiso, menores ni datos personales.</p>`;
  }

  /* ---------- Muro ---------- */
  const foto = (p) => p.photo ? (p.examplePhoto ? '<div class="cm-photo is-example"><span>FOTO DE EJEMPLO</span></div>'
    : `<div class="cm-photo" data-photo="${esc(p.id)}"><img alt="Foto de ${esc(p.name)}" loading="lazy"></div>`) : "";
  /** El logro es la imagen: tarjeta de color con personaje. Con foto, el texto va encima. */
  const portada = (p) => { const line = kindLine(p.kind, p.ref, badgeName);
    return p.photo ? `<div class="cm-hero has-photo" data-hero>${foto(p)}${line ? `<p class="cm-kind">${esc(line)}</p>` : ""}</div>` : tarjeta(p, { marco: "data-hero" }); };
  const ejercicios = (p) => { const l = p.kind === "entreno" && leerDetalle(p.detail); if (!l) return ""; const t = l.length === 1 ? "Ver el ejercicio" : `Ver los ${l.length} ejercicios`;
    return `<button type="button" class="cm-verej" data-act="ejercicios" data-t="${t}" aria-expanded="false">${t}</button><ul class="cm-ej" hidden>${l.map((x) => `<li><span>${esc(x.nombre)}</span>${x.record ? '<em class="exf-re">Récord</em>' : ""}<b>${x.series} ${x.series === 1 ? "serie" : "series"}${x.kg ? `<br>${esc(String(x.kg).replace(".", ","))} kg` : ""}</b></li>`).join("")}<li class="cr">${CREDITO}</li></ul>`; };
  const botonAmigo = (rel, largo) => rel === "amigo" ? (largo ? '<span class="cm-ya">Son amigos</span>' : "") : rel === "enviada" ? `<button type="button" class="cm-ami ya" data-act="unfriend" aria-label="Pedido enviado. Tocá para cancelarlo">Pedido enviado</button>`
    : rel === "recibida" ? '<button type="button" class="cm-ami" data-act="accept">Aceptar</button>' : `<button type="button" class="cm-ami" data-act="friend">${largo ? "Agregar a amigos" : "Agregar"}</button>`;
  const resumen = (p) => { const t = Number(p.fuerza) || 0, n = Number(p.comments) || 0;
    return `<button type="button" class="cm-resp" data-act="comments">${t ? `<b>${t} ${t === 1 ? "reacción" : "reacciones"}</b>` : ""}${t && n ? " y " : ""}${n ? `${n} ${n === 1 ? "comentario" : "comentarios"}` : ""}${t || n ? "" : p.mine ? "Todavía sin reacciones" : "Sé la primera persona en reaccionar"}</button>`; };
  const pieDe = (p) => reactionBar(p, { disabled: p.mine, conteo: false, extra: `<button type="button" class="cm-act cm-pick" data-act="comments" aria-haspopup="dialog" aria-label="Comentar">${ICON.com}</button>` });
  function postCard(p) {
    const feat = p.id === st.featured, hero = portada(p);
    const meta = [ago(p.createdAt), editionLabel(p.edition).replace(/^Edición (.)(..)\S*/, (_, a, b) => a.toUpperCase() + b), p.audience === "amigos" ? "solo amigos" : ""].filter(Boolean).join(" · ");
    return `<article class="cm-post${hero ? "" : " is-text"}${p.hidden ? " is-hidden" : ""}${feat ? " is-feat" : ""}" data-id="${esc(p.id)}" data-who="${esc(p.who)}">
      ${feat ? `<p class="cm-featlabel">${ICON.trophy}Destacada de la semana</p>` : ""}
      <header><button type="button" class="cm-quien" data-act="person">${avatar(p.look, p.who)}<span class="cm-who"><b>${esc(p.name)}</b><small>${esc(meta)}</small></span></button>
      ${p.mine || readOnly ? "" : botonAmigo(p.relation)}<button type="button" class="cm-more" data-act="menu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button></header>
      ${p.hidden ? '<p class="cm-flag">Oculta por reportes. Solo vos la ves hasta que Leandro la revise.</p>' : ""}
      ${p.photoStatus === "pendiente" ? '<p class="cm-flag soft">Foto en revisión: solo vos la ves hasta que ELESFIT la apruebe.</p>' : ""}
      ${p.photoStatus === "rechazada" ? `<p class="cm-flag">La foto no se aprobó${p.photoNote ? `: ${esc(p.photoNote)}` : ""}. Podés borrar la publicación y subir otra.</p>` : ""}
      ${hero}${ejercicios(p)}${p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}
      <footer>${pieDe(p)}</footer>${resumen(p)}
      ${p.top ? `<button type="button" class="cm-top" data-act="comments"><span><b>${esc(p.top.name)}</b> ${esc(p.top.text)}</span><small aria-label="Comentario destacado">${ICON.heart}${Number(p.top.fuerza) || ""}</small></button>` : ""}
    </article>`;
  }

  function commentRow(p, k) {
    const editing = st.editing && st.editing.post === p.id && st.editing.cid === k.id, n = Number(k.fuerza) || "";
    const like = k.mine ? (n ? `<span class="cm-cl">${ICON.heart}<b>${n}</b></span>` : "")
      : `<button type="button" class="cm-cl${k.myFuerza ? " on" : ""}" data-act="clike" aria-pressed="${k.myFuerza ? "true" : "false"}" aria-label="Me gusta este comentario">${ICON.heart}<b>${n}</b></button>`;
    const acts = [readOnly || k.hidden ? "" : '<button type="button" data-act="creply">Responder</button>', k.mine ? '<button type="button" data-act="cedit">Editar</button>' : "",
      k.mine || p.mine ? '<button type="button" data-act="cdel">Borrar</button>' : '<button type="button" data-act="crep">Reportar</button>'].join("");
    return `<div class="cm-c" data-cid="${esc(k.id)}" data-who="${esc(k.who)}"><button type="button" class="cm-cav" data-act="person" aria-label="Ver el perfil de ${esc(k.name)}">${avatar(k.look, k.who, "sm")}</button>
      <div class="cm-cb"><p class="cm-cn"><b>${esc(k.name)}</b> <small>${esc(ago(k.createdAt))}${k.edited ? " · editado" : ""}${k.hidden ? " · oculto por reportes" : ""}</small></p>${editing
        ? `<form class="cm-eform"><input class="inp" maxlength="280" value="${esc(k.text)}" aria-label="Editar comentario"><button class="btn" type="submit">Guardar</button><button class="btn ghost" type="button" data-act="cancel">Cancelar</button></form>`
        : `${k.featured ? `<i class="cm-tag">Comentario destacado</i>` : ""}${k.reply?.gone ? '<small class="cm-q">El comentario original ya no está.</small>' : ""}<p class="cm-ct">${k.reply && !k.reply.gone ? `<em>${esc(k.reply.name)}</em> ` : ""}${esc(k.text)}</p>`}
      <div class="cm-cacts">${like}${editing ? "" : acts}</div></div></div>`;
  }
  /** Un comentario y sus respuestas con sangría. Con varias, se ve la primera y el resto se abre. */
  function hilo(p, k, hijos) {
    const abierto = hijos.length < 2 || st.abiertos.has(k.id) || hijos.some((x) => x.id === st.editing?.cid), ver = abierto ? hijos : hijos.slice(0, 1), n = hijos.length - 1;
    return `<div class="cm-hilo">${commentRow(p, k)}${hijos.length ? `<div class="cm-hijos">${ver.map((x) => commentRow(p, x)).join("")}</div>${n ? `<button type="button" class="cm-vmas" data-mas="${esc(k.id)}" aria-expanded="${abierto}">${abierto ? "Ocultar respuestas" : `Ver ${n} ${n === 1 ? "respuesta" : "respuestas"} más`}</button>` : ""}` : ""}</div>`;
  }

  /* ---------- Capas: hojas y perfil encima del muro. El botón Atrás cierra la de arriba. ---------- */
  const host = document.createElement("div"); host.className = "cm-capas";
  const layers = [];
  const capa = (kind) => layers.findLast((x) => x.kind === kind);
  // Con el teclado abierto la hoja se acomoda arriba de él.
  const fitSheet = () => { const v = window.visualViewport; if (v) for (const l of layers) { l.el.style.height = `${v.height}px`; l.el.style.top = `${v.offsetTop}px`; } };
  function abrir(kind, titulo, data = {}) {
    const el = document.createElement("div"), l = { kind, titulo, el, back: document.activeElement, ...data }; tray.cerrar();
    if (kind === "persona") { el.className = "cm-sheet cm-pf"; el.innerHTML = `<section class="cm-perfil" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" tabindex="-1" data-who="${esc(l.who)}"></section><p class="small cm-status" role="status"></p>`; }
    else { el.className = "cm-sheet"; el.innerHTML = `<button type="button" class="cm-shade" data-act="closesheet" tabindex="-1" aria-label="Cerrar"></button>
      <section class="cm-panel${kind === "comentarios" ? " alta" : ""}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" tabindex="-1"${l.post ? ` data-id="${esc(l.post)}"` : ""}>
      <div class="cm-sheet-hd"><h3>${esc(titulo)}</h3><button type="button" data-act="closesheet" aria-label="Cerrar">×</button></div>
      <div class="${kind === "comentarios" ? "cm-comments" : "cm-des"}"></div><p class="small cm-status" role="status"></p>
      ${kind !== "comentarios" || readOnly ? "" : `<div class="cm-replying" hidden><span></span><button type="button" data-act="unreply">Quitar</button></div>
      <form class="cm-cform"><input class="inp" maxlength="280" autocomplete="off" placeholder="Escribí un comentario" aria-label="Comentario"><button class="btn" type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form>`}</section>`; }
    layers.push(l); host.append(el); dibujar(l); fitSheet(); el.querySelector("section").focus({ preventScroll: true });
    history.pushState({ ...(history.state || {}), comentarios: layers.length }, "");
    return l;
  }
  function dibujar(l) {
    const des = l.el.querySelector(".cm-des");
    if (l.kind === "comentarios") paintSheet(l);
    else if (l.kind === "persona") paintPerson(l);
    else if (des) des.innerHTML = { publicar: composer, amigos: friendsView, ajustes: joinCard, personaje: elegirPersonaje }[l.kind]();
    hydratePhotos();
  }
  function paintSheet(l) {
    const p = postDe(l.post), list = l.el.querySelector(".cm-comments"); if (!p || !list) return;
    const cs = st.comments.get(p.id);
    list.innerHTML = (l.portada ? `<div class="cm-vista">${portada(p)}${p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}</div>` : "")
      + (cs === undefined ? '<p class="small">Cargando…</p>' : cs.length ? hilos(cs).map(([k, hijos]) => hilo(p, k, hijos)).join("") : '<p class="cm-none">Todavía no hay comentarios. Escribí el primero.</p>');
    const bar = l.el.querySelector(".cm-replying"); if (!bar) return;
    bar.hidden = !st.reply; bar.querySelector("span").textContent = st.reply ? `Respondés a ${st.reply.name}` : "";
  }
  async function verComentarios(p, conPortada) {
    st.reply = null; const l = abrir("comentarios", "Comentarios", { post: p.id, portada: conPortada });
    if (st.example) { st.comments.set(p.id, p.id === "ejemplo-001" ? EXAMPLE.comments.map((k) => ({ ...k })) : []); paintSheet(l); return; }
    try { st.comments.set(p.id, (await api("comments", { query: { post: p.id } })).comments || []); } catch { st.comments.set(p.id, []); toast("No se pudieron cargar los comentarios."); }
    if (live() && layers.includes(l)) paintSheet(l);
  }
  function closeSheet() {
    const l = layers.pop(); if (!l) return false;
    if (l.kind === "comentarios") st.reply = st.editing = null;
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
    if (mia(who)) return { ...yo(), mine: true, edition: posts[0]?.edition || "", friends: st.people.filter((y) => y.state === "amigo").length, badges: st.profile?.badges || [], posts };
    return { who, name: x.name || "", look: x.look || null, edition: p?.edition || "", relation: f ? f.state : p?.relation || null, posts, badges: null, friends: null };
  }
  function openPerson(who) {
    if (!who || capa("persona")?.who === who) return;
    st.visto.add(who); const l = abrir("persona", "Perfil", { who }); void traerPersona(l);
  }
  async function traerPersona(l) {
    if (st.example || !nuevo()) return;
    try { const r = await api("person", { query: { who: l.who } }); l.data = mia(l.who) ? { ...r, badges: st.profile.badges || [] } : r; }
    catch (e) { if (e?.status === 404) l.gone = true; else if (layers.at(-1) === l) toast("No se pudo cargar todo el perfil."); }
    if (live() && layers.includes(l)) { paintPerson(l); hydratePhotos(); }
  }
  function paintPerson(l) {
    const x = l.data || conocida(l.who), box = l.el.querySelector(".cm-perfil"), a = aspecto(x.look, l.who), mine = mia(l.who), ganadas = (x.badges || []).filter((b) => badgeLevel(b));
    const posts = x.posts || [], num = (n, uno, varios) => n === null || n === undefined ? "" : `<div><b>${n}</b><span>${n === 1 ? uno : varios}</span></div>`;
    const tile = (p) => { const t = tarjetita(p); return `<button type="button" class="${p.photo ? "f-gris con-foto" : t.clase}" data-act="tile" data-id="${esc(p.id)}" aria-label="${esc(kindLine(p.kind, p.ref, badgeName) || p.text || "Foto")}">${p.photo ? foto(p) : t.html}</button>`; };
    box.innerHTML = `<div class="tapa f-${a.color}"><span class="per">${figura(a.avatar, 14, 1.7)}</span><button type="button" data-act="closesheet" aria-label="Volver">${ICON.back}</button>${mine || l.gone || st.example ? "" : `<button type="button" class="mas" data-act="pmenu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button>`}</div>
      <div class="cuerpo">${l.gone ? "<h2>Este perfil ya no está</h2><p>La persona salió de la comunidad o no podés verla.</p>" : `<h2>${esc(x.name)}</h2><p>${esc(editionLabel(x.edition) || "Comunidad ELESFIT")}</p>
      <div class="cm-bts">${mine ? `${nuevo() ? '<button type="button" class="cm-ami" data-act="personaje">Cambiar mi personaje</button>' : ""}<button type="button" class="cm-ami ya" data-act="ajustes">Mis datos</button>` : readOnly ? "" : botonAmigo(x.relation, true)}</div>
      <div class="cm-cif">${num(posts.length >= 30 ? "30+" : posts.length, "publicación", "publicaciones")}${num(x.friends, "amigo", "amigos")}${x.badges ? num(ganadas.length, "insignia", "insignias") : ""}</div>
      ${mine ? badgesView() : ganadas.length ? `<h3>Insignias</h3><div class="cm-ins">${ganadas.map((b) => `<div><img src="${badgeSrc(b)}" alt="" decoding="async"><b>${esc(b.name)}</b><small>${BADGE_TIER[badgeLevel(b)]}</small></div>`).join("")}</div>` : ""}
      ${posts.length ? `<h3>Lo que compartió</h3><div class="cm-gri">${posts.map(tile).join("")}</div>`.replace("compartió", mine ? "compartiste" : "compartió") : ""}
      <p class="small cm-nota">Solo se ve lo que cada persona publicó. El peso, las medidas y las fotos de control nunca aparecen acá.</p>`}</div>`;
  }
  function elegirPersonaje() {
    const a = aspecto(yo().look, yo().who);
    return `<p class="cm-ayuda">Te representa en el muro y en los comentarios.</p><div class="cm-eli">${PERSONAJES.map(([k, n]) => `<button type="button" data-pj="${k}" aria-pressed="${a.avatar === k}">${avatar({ avatar: k, color: a.color }, "", "gr")}<span>${n}</span></button>`).join("")}</div>
      <div class="cm-colores" role="group" aria-label="Color de fondo">${COLORES.slice(0, 3).map(([id, n]) => `<button type="button" class="f-${id}" data-fondo="${id}" aria-pressed="${a.color === id}" aria-label="${n}"></button>`).join("")}</div><button type="button" class="btn cm-pub" data-act="closesheet">Listo</button>`;
  }
  async function cambiarAspecto(cambio) {
    const a = { ...aspecto(yo().look, yo().who), ...cambio }, look = { avatar: a.avatar, color: a.color }, antes = st.profile.look;
    const poner = (v) => { st.profile.look = v; for (const p of st.posts) if (mia(p.who)) p.look = v; for (const cs of st.comments.values()) for (const k of cs) if (mia(k.who)) k.look = v; for (const l of layers) if (l.data?.mine) l.data.look = v; layers.forEach(dibujar); paint(); };
    if (st.example || readOnly) return guard(async () => {});
    if (st.busy) return; poner(look);
    return guard(async () => { try { await api("profile", { body: { consent: true, displayName: st.profile.displayName, audience: st.profile.audience === "amigos" ? "amigos" : "comunidad", look } }); } catch (e) { poner(antes); throw e; } }, "", "No se pudo guardar tu personaje.");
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
    const items = p.mine ? [["del", "Borrar publicación"]] : [
      p.relation === "amigo" ? ["unfriend", "Quitar de amigos"] : p.relation === "enviada" ? ["unfriend", "Cancelar solicitud"]
        : p.relation === "recibida" ? ["accept", "Aceptar solicitud"] : ["friend", "Agregar a amigos"],
      ...(p.persona ? [] : [["report", "Reportar"]]), ["block", "Bloquear"]];
    return `<div class="cm-menu" role="menu">${items.map(([a, t]) => `<button type="button" role="menuitem" data-act="${a}">${t}</button>`).join("")}</div>`;
  }

  function friendsView() {
    const g = (s) => st.people.filter((x) => x.state === s);
    const row = (x, acts) => `<div class="cm-person" data-who="${esc(x.who)}"><button type="button" class="cm-quien" data-act="person">${avatar(x.look, x.who)}<b>${esc(x.name)}</b></button><span class="cm-pacts">${acts}</span></div>`;
    const sec = (title, list, acts) => list.length ? `<h3>${title}</h3>${list.map((x) => row(x, acts)).join("")}` : "";
    const all = sec("Quieren sumarte", g("recibida"), '<button class="cm-ami" data-act="accept" type="button">Aceptar</button><button class="cm-ami ya" data-act="unfriend" type="button">Rechazar</button>')
      + sec("Tus amigos", g("amigo"), '<button class="cm-ami ya" data-act="unfriend" type="button">Quitar</button>')
      + sec("Pedidos que enviaste", g("enviada"), '<button class="cm-ami ya" data-act="unfriend" type="button">Cancelar</button>')
      + sec("Bloqueados", g("bloqueaste"), '<button class="cm-ami ya" data-act="unblock" type="button">Desbloquear</button>');
    return (all || '<p class="cm-ayuda">Todavía no tenés amigos en la comunidad. Tocá «Agregar» en una publicación o en el perfil de alguien.</p>') + '<button type="button" class="cm-ami ya cm-inv" data-invite>Invitar a alguien al reto</button>';
  }

  /** La destacada de la semana va primero; el resto, de la más nueva a la más vieja. */
  function ordered() {
    const f = st.posts.find((p) => p.id === st.featured);
    return f ? [f, ...st.posts.filter((p) => p !== f)] : st.posts;
  }

  /** Arriba del muro: publicar, amigos y quienes compartieron hace poco. El aro rojo es lo que todavía no abriste. */
  function gente() {
    const m = new Map(); for (const x of [...st.people.filter((y) => y.state === "recibida"), ...st.posts, ...st.people.filter((y) => y.state === "amigo")]) if (!mia(x.who) && !x.mine && x.state !== "bloqueaste" && !m.has(x.who)) m.set(x.who, x);
    const con = new Set(st.posts.map((p) => p.who));
    return `<div class="cm-gente" data-noswipe>${readOnly ? "" : `<button type="button" class="yo" data-act="compose"><span class="aro">${avatar(yo().look, yo().who)}<i>${ICON.plus}</i></span>Publicar</button>`}${[...m.values()].slice(0, 20).map((x) => `<button type="button" data-act="person" data-who="${esc(x.who)}"><span class="aro${con.has(x.who) && !st.visto.has(x.who) ? " nuevo" : ""}">${avatar(x.look, x.who)}</span><span class="nom">${esc(String(x.name).split(" ")[0])}</span></button>`).join("")}</div>`;
  }
  const vacio = (t, d, boton = "") => `<div class="cm-vacio f-palo"><h3>${t}</h3><p>${d}</p>${boton}<span class="per">${figura("abrazo")}</span></div>`;
  function paint() {
    if(!live())return;
    const member = !!st.profile?.consent, ver = member || st.example, pend = st.people.filter((x) => x.state === "recibida").length;
    const head = fresh(), lista = st.tab === "amigos" ? ordered().filter((p) => p.relation === "amigo") : ordered(), x = root.querySelector(".cm-gente")?.scrollLeft || 0;
    box.innerHTML = `<div class="cm-cab"><h1>Comunidad</h1>${ver ? `<button type="button" data-act="amigos" aria-label="Amigos y pedidos${pend ? `: ${pend} sin responder` : ""}">${ICON.people}${pend ? `<em>${pend}</em>` : ""}</button>` : ""}${member ? `<button type="button" class="yo" data-act="yo" aria-label="Tu perfil">${avatar(yo().look, yo().who)}</button>` : ""}</div>
      ${st.example ? '<p class="cm-example">EJEMPLO · Así se va a ver. La comunidad se activa cuando el servicio esté disponible; no se envía nada.</p>' : ""}
      ${ver ? "" : joinCard() + st.channel.slice(0, 3).map(channelCard).join("")}
      ${ver ? `${gente()}<div class="cm-sol" role="tablist">${[["muro", "Todos"], ["amigos", "Amigos"], ["canal", "Leandro"]].map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${st.tab === k}">${t}</button>`).join("")}</div>
      ${st.tab === "canal" ? channelView() : (st.tab === "muro" && head ? channelCard(head) : "") + (lista.length ? lista.map(postCard).join("") : st.tab === "amigos" ? vacio("Acá ves solo a tus amigos", "Tocá «Agregar» en una publicación o en el perfil de alguien.", '<button type="button" class="cm-ami" data-act="amigos">Ver mis pedidos</button>')
        : vacio("Todavía no hay publicaciones", "Compartí tu primer entreno y arrancá el muro.", readOnly ? "" : '<button type="button" class="cm-ami" data-act="compose">Publicar</button>'))}` : ""}
      <p class="small cm-status" id="cm-status" role="status"></p>`;
    const g = root.querySelector(".cm-gente"); if (g) g.scrollLeft = x;
    hydratePhotos(); tray.preparar(box);
  }
  /** Redibuja solo las reacciones: el resto de la pantalla no parpadea. */
  function repaint(x) {
    root.querySelectorAll(`.cm-post[data-id="${CSS.escape(x.id)}"]`).forEach((el) => { el.querySelector("footer").innerHTML = pieDe(x); el.querySelector(".cm-resp").outerHTML = resumen(x); });
    root.querySelectorAll(`[data-mid="${CSS.escape(x.id)}"] .cm-react`).forEach((el) => { el.outerHTML = reactionBar(x); });
    tray.preparar(box);
  }

  /** Las fotos se piden con la sesión y se muestran como imagen local; nunca hay una URL pública. */
  function hydratePhotos() {
    const todas = (q) => [root, host].flatMap((x) => [...x.querySelectorAll(q)]);
    for (const holder of todas("[data-photo]")) {
      const id = holder.dataset.photo, img = holder.querySelector("img"), have = st.photos.get(id);
      if (typeof have === "string" && have !== "cargando" && have !== "error") { img.src = have; continue; }
      if (have === "error") { holder.classList.add("is-error"); continue; }
      if (have === "cargando" || st.example) continue;
      st.photos.set(id, "cargando");
      api("photo", { query: { post: id } }).then(({ image }) => {
        if(!live())return;
        const url = URL.createObjectURL(new Blob([fromBase64(image)], { type: "image/jpeg" }));
        st.photos.set(id, url);
        for (const target of todas(`[data-photo="${CSS.escape(id)}"] img`)) target.src = url;
      }).catch(() => { st.photos.set(id, "error"); for (const x of todas(`[data-photo="${CSS.escape(id)}"]`)) x.classList.add("is-error"); });
    }
  }

  // Avisa las insignias ganadas. Quien monta la comunidad recuerda cuáles ya mostró.
  const tellBadges = () => { if (live() && !st.example && st.profile?.consent) onBadges(badgeWins(st.profile.badges)); };
  async function checkBadges() {
    if (!live()) return;
    try { const p = await api("profile"); if (!live()) return; st.profile = p; st.example = false; tellBadges(); } catch { /* se revisa al volver a entrar */ }
  }
  // Suma localmente y consulta el perfil solo cuando esa insignia puede haber subido.
  function counted(id) {
    const b = (st.profile?.badges || []).find((x) => x.id === id);
    if (!b || (badgeLevel(b) >= 4) || (b.earned && !b.tiers)) return;
    b.progress = (Number(b.progress) || 0) + 1;
    if (b.progress >= b.goal) void checkBadges();
  }

  async function load() {
    if(!live())return;
    try {
      st.profile = await api("profile");
      st.example = false;
      // El canal se lee aunque la persona no se haya sumado. Si falla, el muro sigue andando.
      st.channel = (await api("channel").catch(() => ({ messages: [] }))).messages || [];
      if (st.profile.consent) {
        const [feed, fr] = await Promise.all([api("feed"), api("friends")]);
        st.posts = feed.posts || []; st.featured = feed.featured || null; st.people = fr.people || [];
      }
    } catch {
      // Sin servicio (vista previa o app de prueba): ejemplo marcado, sin enviar nada.
      st.example = true; st.profile = { consent: false, badges: EXAMPLE.badges };
      st.posts = EXAMPLE.posts.map((x) => ({ ...x })); st.featured = EXAMPLE.featured; st.people = []; st.channel = EXAMPLE.channel.map((x) => ({ ...x }));
    }
    paint(); for (const l of layers) if (l.kind !== "publicar" && l.kind !== "ajustes") dibujar(l); tellBadges();
    // Desde el aviso de una insignia ganada: abre el perfil propio, donde están todas.
    if (st.openMe && live()) { st.openMe = false; if (st.profile?.handle && root.classList.contains("on")) { openPerson(st.profile.handle); capa("persona")?.el.querySelector(".cm-badges")?.scrollIntoView({ block: "start" }); } }
  }

  const guard = async (fn, ok, bad = "Revisá el texto: no se permiten enlaces, teléfonos ni correos.") => {
    if(!live())return;
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    if (readOnly) { toast("Esta edición está cerrada y no admite cambios."); return; }
    if (st.busy) return; st.busy = true;
    try { await fn(); if (ok) toast(ok); }
    catch (e) { toast(e?.status === 429 ? "Demasiados intentos. Esperá un momento." : e?.status === 400 ? bad : e?.status === 409 ? "Algo cambió mientras tanto. Probá de nuevo." : "No se pudo completar. Intentá de nuevo."); }
    finally { st.busy = false; }
  };
  /** Anima el dibujo del botón y, si la publicación tiene portada, lo muestra en grande. */
  function celebrate(sel, kind, hero = true) {
    try { navigator.vibrate?.(14); } catch { /* sin vibración */ }
    root.querySelectorAll(`${sel} [data-act="fuerza"]`).forEach((b) => {
      const ic = b.querySelector(".cm-rx"); if (!ic || ic.dataset.vivo) return;
      ic.dataset.vivo = "1"; ic.replaceChildren(); const m = montarReaccion(ic, kind, { chica: true, automatico: false }); b.classList.add("pop"); m.elegida();
      setTimeout(() => { m.destroy(); if (ic.isConnected) { ic.innerHTML = rxSvg(kind); delete ic.dataset.vivo; } }, 1500);
    });
    const place = hero && root.querySelector(`${sel} [data-hero]`); if (!place) return;
    place.querySelector(".cm-burst")?.remove(); const x = document.createElement("span"); x.className = "cm-burst"; x.setAttribute("aria-hidden", "true"); place.append(x);
    const m = montarReaccion(x, kind, { automatico: false }); setTimeout(m.elegida, 260); setTimeout(() => { m.destroy(); x.remove(); }, 1500);
  }
  const burst = (id, kind = "fuerza") => celebrate(`.cm-post[data-id="${CSS.escape(id)}"]`, kind);
  const put = (x, r) => { x.fuerza = r.fuerza; x.myFuerza = r.on; x.myReaction = r.reaction ?? (r.on ? "fuerza" : null); x.reactions = r.reactions || x.reactions; };
  /** Reacciona al instante y, si el servicio falla, vuelve atrás. */
  function react(x, kind, channel, from) {
    return guard(async () => {
      const was = { on: !!(x.myReaction || x.myFuerza), reaction: x.myReaction || (x.myFuerza ? "fuerza" : null), fuerza: x.fuerza || 0, reactions: { ...x.reactions } };
      const on = was.reaction !== kind, reactions = { ...was.reactions };
      if (was.reaction) reactions[was.reaction] = Math.max(0, (reactions[was.reaction] || 0) - 1);
      if (on) reactions[kind] = (reactions[kind] || 0) + 1;
      put(x, { on, reaction: on ? kind : null, fuerza: Math.max(0, was.fuerza + (on ? 1 : 0) - (was.on ? 1 : 0)), reactions }); repaint(x);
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
    const hero = e.target.closest("[data-hero]"); if (!hero) return;
    const p = findPost(hero), now = Date.now(), twice = p && tapId === p.id && now - tapAt < 320;
    tapAt = twice ? 0 : now; tapId = p?.id || "";
    if (!twice || p.mine) return;
    if (p.myReaction || p.myFuerza) burst(p.id, p.myReaction || "fuerza"); else void react(p, "fuerza");
  });
  function postDe(id) { return st.posts.find((x) => x.id === id) || layers.flatMap((l) => l.data?.posts || []).find((x) => x.id === id); }
  const findPost = (el) => postDe(el.closest(".cm-post,.cm-panel,[data-act=tile]")?.dataset.id);
  const findMessage = (el) => st.channel.find((x) => x.id === el.closest("[data-mid]")?.dataset.mid);
  const findComment = (p, el) => (st.comments.get(p.id) || []).find((k) => k.id === el.closest(".cm-c")?.dataset.cid);
  const resetDraft = () => { if (st.draft.photo) URL.revokeObjectURL(st.draft.photo.url); st.draft = { text: "", share: null, color: null, audience: st.draft.audience, photo: null }; };

  const onClick = async (e) => {
    const t = e.target.closest("button"), held = tray.consumir();
    if (held && t?.matches("[data-hold]")) return;
    if (t?.matches(".cm-rxb")) { tray.clic(t); return; }
    if (!t?.matches("[data-act=pick]")) tray.cerrar();
    if (!t) return;
    if (!t.closest(".cm-menu")) for (const x of [root, host]) x.querySelectorAll(".cm-menu").forEach((m) => { m.parentElement.querySelector("[aria-expanded]")?.setAttribute("aria-expanded", "false"); m.remove(); });
    if (t.dataset.tab) { st.tab = t.dataset.tab; paint(); return; }
    if (t.dataset.aud) { t.parentElement.querySelectorAll("[data-aud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.paud) { st.draft.audience = t.dataset.paud; t.parentElement.querySelectorAll("[data-paud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.share !== undefined) { st.draft.share = t.dataset.share || null; dibujar(capa("publicar")); return; }
    if (t.dataset.color) { st.draft.color = t.dataset.color; dibujar(capa("publicar")); return; }
    if (t.dataset.pj) return cambiarAspecto({ avatar: t.dataset.pj });
    if (t.dataset.fondo) return cambiarAspecto({ color: t.dataset.fondo });
    if (t.dataset.mas) { const id = t.dataset.mas; if (!st.abiertos.delete(id)) st.abiertos.add(id); paintSheet(capa("comentarios")); return; }
    if (t.id === "cm-save") {
      const form = t.closest(".cm-join"), eraMiembro = !!st.profile?.consent, displayName = form.querySelector("#cm-name").value.trim();
      const audience = form.querySelector('.cm-aud [aria-checked="true"]')?.dataset.aud || "comunidad";
      if (displayName.length < 2) { toast("Escribí el nombre que querés mostrar."); return; }
      return guard(async () => { st.profile = await api("profile", { body: { consent: true, displayName, audience } }); st.tab = "muro"; if (capa("ajustes")) history.back(); await load(); if (!eraMiembro && live() && nuevo() && !st.profile.look) abrir("personaje", "Elegí tu personaje"); }, eraMiembro ? "Cambios guardados." : "Listo, ya sos parte de la comunidad.");
    }
    if (t.id === "cm-leave") {
      if (!confirm("¿Salir de la comunidad? Lo que publicaste deja de verse ya. Si no volvés en 30 días, se borra para siempre (publicaciones, fotos, comentarios y amigos).")) return;
      return guard(async () => { await api("profile", { body: { consent: false } }); st.tab = "muro"; if (layers.length) history.go(-layers.length); while (closeSheet()); await load(); }, "Saliste. Si volvés antes de 30 días, recuperás todo; después se borra para siempre.");
    }
    if (t.dataset.act === "compose") {
      const d = st.draft; if (!d.text && !d.photo && d.share === null) { const o = opciones().find((x) => !st.posts.some((p) => p.mine && p.kind === x.body.kind && p.ref === refDe(x.body))); d.share = o ? `${o.body.kind}|${refDe(o.body)}` : null; }
      abrir("publicar", "Compartir"); return;
    }
    if (t.dataset.act === "pesos") { st.draft.pesos = !st.draft.pesos; dibujar(capa("publicar")); capa("publicar").el.querySelector("[data-act=pesos]")?.focus({ preventScroll: true }); return; }
    if (t.dataset.act === "ejercicios") { const ab = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", String(ab)); t.nextElementSibling.hidden = !ab; t.textContent = ab ? "Ocultar los ejercicios" : t.dataset.t; return; }
    if (t.dataset.act === "amigos") { abrir("amigos", "Amigos"); return; }
    if (t.dataset.act === "yo") { openPerson(st.profile?.handle); return; }
    if (t.dataset.act === "personaje") { abrir("personaje", "Tu personaje"); return; }
    if (t.dataset.act === "ajustes") { abrir("ajustes", "Mis datos en la comunidad"); return; }
    if (t.dataset.act === "unphoto") { URL.revokeObjectURL(st.draft.photo.url); st.draft.photo = null; dibujar(capa("publicar")); return; }
    if (t.id === "cm-pub") {
      const d = st.draft, text = d.text.trim();
      const base = elegida(d)?.body;
      if (!base && !text && !d.photo) { toast("Elegí qué compartir, escribí un mensaje o sumá una foto."); return; }
      const audience = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad");
      const body = { ...(base || { kind: "mensaje" }), ...(text ? { text } : {}), audience, ...(base && d.color && !d.photo && nuevo() ? { color: d.color } : {}), ...(detalleDe(elegida(d), d) ? { detail: detalleDe(elegida(d), d) } : {}), ...(d.photo ? { photo: d.photo.b64 } : {}) };
      const hadPhoto = Boolean(d.photo);
      return guard(async () => {
        const r = await api("post", { body });
        if (hadPhoto) { st.photos.set(r.post.id, d.photo.url); st.draft.photo = null; }
        resetDraft(); st.posts.unshift(r.post); st.tab = "muro"; if (capa("publicar")) history.back(); paint(); scrollTo({ top: 0 }); counted("primera");
      }, hadPhoto ? "Publicado. Tu foto se va a ver cuando ELESFIT la apruebe." : "Publicado.", hadPhoto ? "No se pudo usar esa foto o el texto tiene enlaces, teléfonos o correos." : undefined);
    }
    const p = findPost(t), act = t.dataset.act;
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
    if (act === "del" && p) { if (!confirm("¿Borrar esta publicación?")) return; return guard(async () => { await api("post/delete", { query: { post: p.id }, body: {} }); st.posts = st.posts.filter((x) => x !== p); paint(); }, "Publicación borrada."); }
    if (act === "report" && p) { if (!confirm("¿Reportar esta publicación? Leandro la va a revisar.")) return; return guard(async () => { const r = await api("report", { body: { post: p.id } }); if (r.hidden) { st.posts = st.posts.filter((x) => x !== p); paint(); } }, "Gracias. Lo vamos a revisar."); }
    const k = p ? findComment(p, t) : null;
    if (act === "clike" && k) return guard(async () => {
      const r = await api("fuerza", { query: { post: p.id }, body: { on: !k.myFuerza, comment: k.id } }); k.myFuerza = r.on; k.fuerza = r.fuerza;
      const list = st.comments.get(p.id) || [], top = list.filter((x) => !x.hidden && x.fuerza >= 2).sort((a, b) => b.fuerza - a.fuerza)[0];
      list.forEach((x) => { x.featured = x === top; }); if (top) { list.splice(list.indexOf(top), 1); list.unshift(top); }
      if (p.top?.id === k.id) p.top.fuerza = k.fuerza; paintSheet(capa("comentarios")); if (r.on) counted("alentador");
    });
    if (act === "creply" && k) { st.reply = { id: k.id, name: k.name }; paintSheet(capa("comentarios")); capa("comentarios").el.querySelector(".cm-cform input")?.focus(); return; }
    if (act === "cedit" && k) { st.editing = { post: p.id, cid: k.id }; paintSheet(capa("comentarios")); capa("comentarios").el.querySelector(".cm-eform input")?.focus(); return; }
    if (act === "cancel") { st.editing = null; paintSheet(capa("comentarios")); return; }
    if (act === "cdel" && k) { if (!confirm("¿Borrar este comentario?")) return; return guard(async () => { await api("comments/delete", { query: { post: p.id, comment: k.id }, body: {} }); st.comments.set(p.id, (st.comments.get(p.id) || []).filter((x) => x !== k).map((x) => x.reply?.id === k.id ? { ...x, reply: { gone: true } } : x)); if (st.reply?.id === k.id) st.reply = null; p.comments = Math.max(0, (p.comments || 1) - 1); if (p.top?.id === k.id) p.top = null; paintSheet(capa("comentarios")); }, "Comentario borrado."); }
    if (act === "crep" && k) { if (!confirm("¿Reportar este comentario?")) return; return guard(async () => { await api("report", { body: { post: p.id, comment: k.id } }); }, "Gracias. Lo vamos a revisar."); }
    const who = t.closest("[data-who]")?.dataset.who;
    const rel = { friend: "pedir", accept: "aceptar", unfriend: "quitar", block: "bloquear", unblock: "desbloquear" }[act];
    if (rel && who) {
      if (rel === "bloquear" && !confirm("¿Bloquear a esta persona? No van a ver sus publicaciones entre ustedes.")) return;
      const msg = { pedir: "Solicitud enviada.", aceptar: "Ahora son amigos.", quitar: "Listo.", bloquear: "Persona bloqueada.", desbloquear: "Persona desbloqueada." }[rel];
      return guard(async () => {
        const r = await api("relation", { body: { who, action: rel } });
        for (const p of [...st.posts, ...layers.flatMap((l) => l.data?.posts || [])]) if (p.who === who) p.relation = r.state ?? null;
        const l = capa("persona"); if (l?.who === who) { if (rel === "bloquear") history.back(); else if (l.data) l.data.relation = r.state ?? null; }
        await load(); if (l && layers.includes(l) && l.who === who) void traerPersona(l);
      }, msg);
    }
  };

  const onInput = (e) => {
    if (e.target.id !== "cm-text") return;
    st.draft.text = e.target.value;
    const n = host.querySelector("#cm-count"); if (n) n.textContent = `${[...e.target.value].length}/280`;
  };
  const onChange = async (e) => {
    if (e.target.id !== "cm-file") return;
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    toast("Preparando la foto…");
    try { const photo = await shrinkPhoto(file); if (st.draft.photo) URL.revokeObjectURL(st.draft.photo.url); st.draft.photo = photo; if (capa("publicar")) dibujar(capa("publicar")); }
    catch { toast("No se pudo usar esa foto. Probá con otra."); }
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const edit = e.target.closest(".cm-eform");
    if (edit) {
      const p = findPost(edit), k = p && findComment(p, edit), text = edit.querySelector("input").value.trim();
      if (!p || !k || !text) return;
      return guard(async () => { await api("comments/edit", { query: { post: p.id, comment: k.id }, body: { text } }); k.text = text; k.edited = true; (st.comments.get(p.id) || []).forEach((x) => { if (x.reply?.id === k.id) x.reply = { ...x.reply, text: [...text].length > 90 ? [...text].slice(0, 90).join("") + "…" : text }; }); if (p.top?.id === k.id) p.top.text = text; st.editing = null; paintSheet(capa("comentarios")); }, "Comentario editado.");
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
  for (const x of [root, host]) { x.addEventListener("click", onClick); x.addEventListener("submit", onSubmit); x.addEventListener("input", onInput); x.addEventListener("change", onChange); }
  document.addEventListener("keydown", onKey); window.visualViewport?.addEventListener("resize", fitSheet); window.visualViewport?.addEventListener("scroll", fitSheet);

  const puedePublicar = () => !st.example && !readOnly && !!st.profile?.consent && conDetalle();
  function publicar(ref) { if (!puedePublicar()) return; st.draft.share = `entreno|${ref}`; st.draft.pesos = false; abrir("publicar", "Compartir"); }
  return { refresh: load, puedePublicar, publicar, check: checkBadges, showBadges() { st.openMe = true; }, closeSheet, dispose(){disposed=true;tray.destruir();layers.length=0;host.remove();document.removeEventListener("keydown",onKey);window.visualViewport?.removeEventListener("resize",fitSheet);window.visualViewport?.removeEventListener("scroll",fitSheet);clearTimeout(toast.t);for(const url of st.photos.values())if(url.startsWith("blob:"))URL.revokeObjectURL(url);resetDraft();st.photos.clear();box.replaceChildren();} };
}
