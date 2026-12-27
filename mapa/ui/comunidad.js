/* Comunidad ELESFIT: un muro para todas las ediciones, con fotos aprobadas,
   «fuerza» en publicaciones y comentarios, destacados e insignias.
   Toda la información pasa por el Worker (client.community). Si el servicio no
   está disponible, se muestra un ejemplo marcado como tal y no se envía nada. */

const ICON = {
  fuerza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  com: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8"/></svg>',
};
const BADGE_ICON = { primera: ICON.flag, voz: ICON.com, alentador: ICON.fuerza, comentario: ICON.star, semana: ICON.trophy, conexion: ICON.fuerza, foto: ICON.camera };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initial = (n) => esc((String(n || "?").trim()[0] || "?").toUpperCase());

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
  if (kind === "insignia") return `Ganó la insignia ${badgeName(ref) || ""}`.trim();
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
      { id: "ejemplo-001", who: "ejemploAAAAA", name: "Participante A", kind: "entreno", ref: "S3-E2", text: "Hoy costó, pero salió completo.", audience: "comunidad", edition: "ene27", createdAt: h(12), fuerza: 8, comments: 2, myFuerza: true, photo: true, examplePhoto: true,
        top: { id: "ejemplo-c1", who: "ejemploDDDDD", name: "Participante D", text: "¡Esa barra está pesada! Vamos que se puede.", fuerza: 4 } },
      { id: "ejemplo-002", who: "ejemploBBBBB", name: "Participante B", kind: "mensaje", ref: "", text: "Terminé el reto: 90 días, 39 entrenos y 2 kilos más en sentadilla de lo que pensaba. Gracias a todos por el aguante 💪", audience: "comunidad", edition: "ene27", createdAt: h(60 * 30), fuerza: 21, comments: 9, myFuerza: false },
      { id: "ejemplo-003", who: "ejemploCCCCC", name: "Participante C", kind: "racha", ref: "R15", text: "", audience: "comunidad", edition: "ene27", createdAt: h(95), fuerza: 5, comments: 0, myFuerza: false },
    ],
    comments: [
      { id: "ejemplo-c1", who: "ejemploDDDDD", name: "Participante D", text: "¡Esa barra está pesada! Vamos que se puede.", createdAt: h(9), fuerza: 4, featured: true },
      { id: "ejemplo-c2", who: "ejemploEEEEE", name: "Participante E", text: "Yo también entreno a la mañana.", createdAt: h(5), fuerza: 0, edited: true },
    ],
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
  if (!root || root.dataset.cm) return { refresh() {}, check() {}, showBadges() {} };
  root.dataset.cm = "1";
  const box = root.querySelector("#cm-box");
  const st = { profile: null, posts: [], featured: null, people: [], tab: "muro", example: false, open: new Set(), comments: new Map(),
    busy: false, composing: false, photos: new Map(), editing: null, draft: { text: "", share: -1, audience: null, photo: null } };
  let disposed=false;
  const live=()=>!disposed&&isCurrent();
  const api = (action, opts) => live()&&client && typeof client.community === "function" ? client.community(action, opts) : Promise.reject(new Error("sin servicio"));

  function toast(msg) {
    const n = root.querySelector("#cm-status"); if (!n) return;
    n.textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(() => { n.textContent = ""; }, 4200);
  }

  function joinCard() {
    const p = st.profile || {};
    const aud = p.audience === "amigos" ? "amigos" : "comunidad";
    return `<div class="card cm-join" id="cm-join">
      <div class="cm-join-hd"><span class="cm-ic">${ICON.people}</span><div><h3>${p.consent ? "Tu perfil en la" : "Sumate a la"} <em>comunidad</em></h3>
      <p>Compartí tus entrenos, rachas, insignias y fotos, y alentá a los demás. Es voluntario y podés salir cuando quieras.</p></div></div>
      <label class="f" for="cm-name">Nombre que van a ver</label>
      <input class="inp" id="cm-name" maxlength="40" autocomplete="nickname" value="${esc(p.displayName || suggestedName)}" placeholder="Cómo querés aparecer">
      <label class="f">Quién ve lo que publicás (podés cambiarlo en cada publicación)</label>
      <div class="seg cm-aud" role="radiogroup">
        <button type="button" role="radio" data-aud="comunidad" aria-checked="${aud === "comunidad"}">Toda la comunidad</button>
        <button type="button" role="radio" data-aud="amigos" aria-checked="${aud === "amigos"}">Solo amigos</button>
      </div>
      <details class="cm-rules-fold"><summary>¿Quién ve lo que publico y cómo se moderan las fotos?</summary><p class="small cm-rules">Lo que publiques para «Toda la comunidad» lo ve cualquier persona de la comunidad ELESFIT, también quienes se sumen en próximas ediciones. Las fotos se ven recién cuando ELESFIT las aprueba. Sin enlaces, teléfonos ni correos. Si tres personas reportan algo, se oculta hasta que Leandro lo revise.</p></details>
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

  function composer() {
    if (!st.composing && !st.draft.text && !st.draft.photo && st.draft.share < 0) return `<button type="button" class="cm-new" data-act="compose"><span>Contá cómo te fue hoy</span><i aria-hidden="true">+</i></button>`;
    const opts = shareables(), d = st.draft, member = !!(st.profile && st.profile.consent);
    const aud = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad");
    return `<div class="card cm-compose">
      <div class="cm-compose-hd"><b>Nueva publicación</b><button type="button" data-act="uncompose" aria-label="Cancelar publicación">×</button></div>
      <div class="cm-share">${opts.map((o, i) => `<button type="button" class="cm-chip" data-share="${i}" aria-pressed="${d.share === i}">${esc(o.label)}</button>`).join("")}</div>
      <textarea class="inp cm-text" id="cm-text" maxlength="280" rows="2" placeholder="${opts.length ? "Sumá un mensaje o una foto (opcional)" : "Contale algo a la comunidad"}">${esc(d.text)}</textarea>
      ${d.photo ? `<div class="cm-prev"><img src="${esc(d.photo.url)}" alt="Foto elegida"><button type="button" class="cm-x" data-act="unphoto" aria-label="Quitar foto">×</button><p class="small">Se va a ver cuando ELESFIT la apruebe.</p></div>` : ""}
      <div class="seg cm-paud" role="radiogroup" aria-label="Quién lo ve">
        <button type="button" role="radio" data-paud="comunidad" aria-checked="${aud === "comunidad"}">Toda la comunidad</button>
        <button type="button" role="radio" data-paud="amigos" aria-checked="${aud === "amigos"}">${ICON.lock}Solo amigos</button>
      </div>
      <div class="cm-compose-ft"><label class="cm-cam" aria-label="Agregar foto">${ICON.camera}<span>Foto</span><input type="file" id="cm-file" accept="image/*" hidden></label>
      <span class="small" id="cm-count">${[...d.text].length}/280</span>
      <button class="btn${member ? "" : " ghost"} cm-pub" type="button" id="cm-pub">Publicar</button></div>
      <p class="small cm-photo-rules">Fotos entrenando o de tu equipo. Sin terceros sin permiso, menores ni datos personales.</p></div>`;
  }

  function commentRow(p, k) {
    const editing = st.editing && st.editing.post === p.id && st.editing.cid === k.id;
    const like = k.mine ? `<span class="cm-cl">${ICON.fuerza}<b>${k.fuerza || ""}</b></span>`
      : `<button type="button" class="cm-cl${k.myFuerza ? " on" : ""}" data-act="clike" aria-pressed="${k.myFuerza ? "true" : "false"}" aria-label="Fuerza al comentario">${ICON.fuerza}<b>${k.fuerza || ""}</b></button>`;
    const acts = [k.mine ? '<button type="button" data-act="cedit">Editar</button>' : "",
      k.mine || p.mine ? '<button type="button" data-act="cdel">Borrar</button>' : '<button type="button" data-act="crep">Reportar</button>'].join("");
    return `<div class="cm-c${k.featured ? " is-top" : ""}" data-cid="${esc(k.id)}" data-who="${esc(k.who)}"><span class="cm-av sm" aria-hidden="true">${initial(k.name)}</span>
      <div class="cm-cb">${editing
        ? `<form class="cm-eform"><input class="inp" maxlength="280" value="${esc(k.text)}" aria-label="Editar comentario"><button class="btn" type="submit">Guardar</button><button class="btn ghost" type="button" data-act="cancel">Cancelar</button></form>`
        : `<p>${k.featured ? `<i class="cm-tag">${ICON.star}Comentario destacado</i>` : ""}<b>${esc(k.name)}</b> ${esc(k.text)}<small>${esc(ago(k.createdAt))}${k.edited ? " · editado" : ""}${k.hidden ? " · oculto por reportes" : ""}</small></p>`}
      <div class="cm-cacts">${like}${editing ? "" : acts}</div></div></div>`;
  }

  function postCard(p) {
    const line = kindLine(p.kind, p.ref, badgeName);
    const open = st.open.has(p.id), cs = st.comments.get(p.id);
    const rel = p.relation, feat = p.id === st.featured;
    const meta = [ago(p.createdAt), editionLabel(p.edition), p.audience === "amigos" ? "solo amigos" : "", rel === "amigo" ? "amigo" : ""].filter(Boolean).join(" · ");
    const photo = p.photo ? (p.examplePhoto ? '<div class="cm-photo is-example"><span>FOTO DE EJEMPLO</span></div>'
      : `<div class="cm-photo" data-photo="${esc(p.id)}"><img alt="Foto de ${esc(p.name)}" loading="lazy"></div>`) : "";
    // El logro es la imagen: racha con número gigante; con foto, el texto va encima.
    const racha = p.kind === "racha" && /^R(\d+)$/.exec(p.ref || "");
    const hero = photo || line ? `<div class="cm-hero${photo ? " has-photo" : racha ? " is-racha" : " is-logro"}" data-hero>${racha && !photo ? `<i aria-hidden="true">${racha[1]}</i>` : ""}${photo}${line ? `<p class="cm-kind">${esc(line)}</p>` : ""}</div>` : "";
    return `<article class="cm-post${hero ? "" : " is-text"}${p.hidden ? " is-hidden" : ""}${feat ? " is-feat" : ""}" data-id="${esc(p.id)}" data-who="${esc(p.who)}">
      ${feat ? `<p class="cm-featlabel">${ICON.trophy}Destacada de la semana</p>` : ""}
      <header><span class="cm-av" aria-hidden="true">${initial(p.name)}</span>
      <div class="cm-who"><b>${esc(p.name)}</b><small>${esc(meta)}</small></div>
      <button type="button" class="cm-more" data-act="menu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button></header>
      ${p.hidden ? '<p class="cm-flag">Oculta por reportes. Solo vos la ves hasta que Leandro la revise.</p>' : ""}
      ${p.photoStatus === "pendiente" ? '<p class="cm-flag soft">Foto en revisión: solo vos la ves hasta que ELESFIT la apruebe.</p>' : ""}
      ${p.photoStatus === "rechazada" ? `<p class="cm-flag">La foto no se aprobó${p.photoNote ? `: ${esc(p.photoNote)}` : ""}. Podés borrar la publicación y subir otra.</p>` : ""}
      ${hero}
      ${p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}
      <footer><button type="button" class="cm-act${p.myFuerza ? " on" : ""}" data-act="fuerza" aria-pressed="${p.myFuerza ? "true" : "false"}"${p.mine ? " disabled" : ""}>${ICON.fuerza}<span>Fuerza</span><b>${p.fuerza || ""}</b></button>
      <button type="button" class="cm-act" data-act="comments" aria-expanded="${open}">${ICON.com}<span>Comentar</span><b>${p.comments || ""}</b></button></footer>
      ${!open && p.top ? `<button type="button" class="cm-top" data-act="comments"><i class="cm-tag">${ICON.star}Comentario destacado</i><span><b>${esc(p.top.name)}</b> ${esc(p.top.text)}</span><small>${ICON.fuerza}${p.top.fuerza}</small></button>` : ""}
      ${open ? `<div class="cm-comments">${cs === undefined ? '<p class="small">Cargando…</p>' : cs.map((k) => commentRow(p, k)).join("")}
        <form class="cm-cform"><input class="inp" maxlength="280" placeholder="Escribí un comentario" aria-label="Comentario"><button class="btn" type="submit">Enviar</button></form></div>` : ""}
    </article>`;
  }

  function menu(p) {
    const items = p.mine ? [["del", "Borrar publicación"]] : [
      p.relation === "amigo" ? ["unfriend", "Quitar de amigos"] : p.relation === "enviada" ? ["unfriend", "Cancelar solicitud"]
        : p.relation === "recibida" ? ["accept", "Aceptar solicitud"] : ["friend", "Agregar a amigos"],
      ["report", "Reportar"], ["block", "Bloquear"]];
    return `<div class="cm-menu" role="menu">${items.map(([a, t]) => `<button type="button" role="menuitem" data-act="${a}">${t}</button>`).join("")}</div>`;
  }

  function friendsView() {
    const g = (s) => st.people.filter((x) => x.state === s);
    const row = (x, acts) => `<div class="cm-person" data-who="${esc(x.who)}"><span class="cm-av" aria-hidden="true">${initial(x.name)}</span><b>${esc(x.name)}</b><span class="cm-pacts">${acts}</span></div>`;
    const sec = (title, list, acts) => list.length ? `<h3 class="cm-h">${title}</h3>${list.map((x) => row(x, acts)).join("")}` : "";
    const all = sec("Solicitudes para vos", g("recibida"), '<button class="btn" data-act="accept" type="button">Aceptar</button><button class="btn ghost" data-act="unfriend" type="button">Rechazar</button>')
      + sec("Amigos", g("amigo"), '<button class="btn-text" data-act="unfriend" type="button">Quitar</button>')
      + sec("Enviadas", g("enviada"), '<button class="btn-text" data-act="unfriend" type="button">Cancelar</button>')
      + sec("Bloqueados", g("bloqueaste"), '<button class="btn ghost" data-act="unblock" type="button">Desbloquear</button>');
    return all || '<div class="pcard cm-empty"><b>Todavía no tenés amigos en la comunidad</b><p>Tocá los tres puntos de una publicación y elegí «Agregar a amigos».</p></div>';
  }

  /** La destacada de la semana va primero; el resto, de la más nueva a la más vieja. */
  function ordered() {
    const f = st.posts.find((p) => p.id === st.featured);
    return f ? [f, ...st.posts.filter((p) => p !== f)] : st.posts;
  }

  function paint() {
    if(!live())return;
    const p = st.profile;
    const member = p && p.consent;
    const pend = st.people.filter((x) => x.state === "recibida").length;
    box.innerHTML = `${st.example ? '<p class="cm-example">EJEMPLO · Así se va a ver. La comunidad se activa cuando el servicio esté disponible; no se envía nada.</p>' : ""}
      ${!member ? joinCard() : ""}
      ${member || st.example ? `<div class="seg cm-tabs" role="tablist"><button role="tab" data-tab="muro" aria-selected="${st.tab === "muro"}">Todos</button><button role="tab" data-tab="amigos" aria-selected="${st.tab === "amigos"}">Amigos${pend ? ` <i class="cm-badge">${pend}</i>` : ""}</button>${member ? `<button role="tab" data-tab="ajustes" aria-selected="${st.tab === "ajustes"}">Ajustes</button>` : ""}</div>` : ""}
      ${st.tab === "muro" && (member || st.example) ? (!readOnly ? composer() : "") + (st.posts.length ? ordered().map(postCard).join("") : '<div class="pcard cm-empty"><b>Todavía no hay publicaciones</b><p>Compartí tu primer entreno o una foto y arrancá el muro.</p></div>') : ""}
      ${st.tab === "amigos" && (member || st.example) ? friendsView() : ""}
      ${st.tab === "ajustes" && member ? badgesView() + joinCard() : ""}
      <p class="small cm-status" id="cm-status" role="status"></p>`;
    hydratePhotos();
  }

  /** Las fotos se piden con la sesión y se muestran como imagen local; nunca hay una URL pública. */
  function hydratePhotos() {
    for (const holder of root.querySelectorAll("[data-photo]")) {
      const id = holder.dataset.photo, img = holder.querySelector("img"), have = st.photos.get(id);
      if (typeof have === "string" && have !== "cargando" && have !== "error") { img.src = have; continue; }
      if (have === "error") { holder.classList.add("is-error"); continue; }
      if (have === "cargando" || st.example) continue;
      st.photos.set(id, "cargando");
      api("photo", { query: { post: id } }).then(({ image }) => {
        if(!live())return;
        const url = URL.createObjectURL(new Blob([fromBase64(image)], { type: "image/jpeg" }));
        st.photos.set(id, url);
        const target = root.querySelector(`[data-photo="${CSS.escape(id)}"] img`); if (target) target.src = url;
      }).catch(() => { st.photos.set(id, "error"); root.querySelector(`[data-photo="${CSS.escape(id)}"]`)?.classList.add("is-error"); });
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
      if (st.profile.consent) {
        const [feed, fr] = await Promise.all([api("feed"), api("friends")]);
        st.posts = feed.posts || []; st.featured = feed.featured || null; st.people = fr.people || [];
      }
    } catch {
      // Sin servicio (vista previa o app de prueba): ejemplo marcado, sin enviar nada.
      st.example = true; st.profile = { consent: false, badges: EXAMPLE.badges };
      st.posts = EXAMPLE.posts.map((x) => ({ ...x })); st.featured = EXAMPLE.featured; st.people = [];
    }
    paint(); tellBadges();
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
  // Fuerza: responde al instante y, si el servicio falla, vuelve atrás.
  function burst(id) {
    const hero = root.querySelector(`.cm-post[data-id="${CSS.escape(id)}"] [data-hero]`), btn = root.querySelector(`.cm-post[data-id="${CSS.escape(id)}"] [data-act="fuerza"]`);
    btn?.classList.add("pop");
    try { navigator.vibrate?.(14); } catch { /* sin vibración */ }
    if (!hero) return;
    const x = document.createElement("span"); x.className = "cm-burst"; x.innerHTML = ICON.fuerza; hero.append(x); setTimeout(() => x.remove(), 850);
  }
  function giveFuerza(p) {
    return guard(async () => {
      const was = { on: p.myFuerza, n: p.fuerza || 0 };
      p.myFuerza = !was.on; p.fuerza = Math.max(0, was.n + (was.on ? -1 : 1)); paint(); if (p.myFuerza) burst(p.id);
      try {
        const r = await api("fuerza", { query: { post: p.id }, body: { on: !was.on } });
        if (r.on !== p.myFuerza || r.fuerza !== p.fuerza) { p.myFuerza = r.on; p.fuerza = r.fuerza; paint(); }
        if (r.on) counted("alentador");
      } catch (e) { p.myFuerza = was.on; p.fuerza = was.n; paint(); throw e; }
    });
  }
  let tapAt = 0, tapId = "";
  root.addEventListener("click", (e) => {
    const hero = e.target.closest("[data-hero]"); if (!hero) return;
    const p = findPost(hero), now = Date.now(), twice = p && tapId === p.id && now - tapAt < 320;
    tapAt = twice ? 0 : now; tapId = p?.id || "";
    if (!twice || p.mine) return;
    if (p.myFuerza) burst(p.id); else void giveFuerza(p);
  });
  const findPost = (el) => st.posts.find((x) => x.id === el.closest(".cm-post")?.dataset.id);
  const findComment = (p, el) => (st.comments.get(p.id) || []).find((k) => k.id === el.closest(".cm-c")?.dataset.cid);
  const resetDraft = () => { if (st.draft.photo) URL.revokeObjectURL(st.draft.photo.url); st.draft = { text: "", share: -1, audience: st.draft.audience, photo: null }; };

  root.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
    if (!t.closest(".cm-menu")) root.querySelectorAll(".cm-menu").forEach((m) => m.remove());
    if (t.dataset.tab) { st.tab = t.dataset.tab; paint(); return; }
    if (t.dataset.aud) { root.querySelectorAll(".cm-aud [data-aud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.paud) { st.draft.audience = t.dataset.paud; root.querySelectorAll(".cm-paud [data-paud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.share !== undefined) { const i = +t.dataset.share; st.draft.share = st.draft.share === i ? -1 : i; root.querySelectorAll(".cm-chip").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.share === st.draft.share))); return; }
    if (t.id === "cm-save") {
      const displayName = root.querySelector("#cm-name")?.value.trim() || "";
      const audience = root.querySelector('.cm-aud [aria-checked="true"]')?.dataset.aud || "comunidad";
      if (displayName.length < 2) { toast("Escribí el nombre que querés mostrar."); return; }
      return guard(async () => { st.profile = await api("profile", { body: { consent: true, displayName, audience } }); st.tab = "muro"; await load(); }, "Listo, ya sos parte de la comunidad.");
    }
    if (t.id === "cm-leave") {
      if (!confirm("¿Salir de la comunidad? Lo que publicaste deja de verse ya. Si no volvés en 30 días, se borra para siempre (publicaciones, fotos, comentarios y amigos).")) return;
      return guard(async () => { await api("profile", { body: { consent: false } }); st.tab = "muro"; await load(); }, "Saliste. Si volvés antes de 30 días, recuperás todo; después se borra para siempre.");
    }
    if (t.dataset.act === "compose") { st.composing = true; paint(); root.querySelector("#cm-text")?.focus({ preventScroll: true }); return; }
    if (t.dataset.act === "uncompose") { resetDraft(); st.composing = false; paint(); return; }
    if (t.dataset.act === "unphoto") { URL.revokeObjectURL(st.draft.photo.url); st.draft.photo = null; paint(); return; }
    if (t.id === "cm-pub") {
      const d = st.draft, text = d.text.trim();
      const base = d.share >= 0 ? shareables()[d.share]?.body : null;
      if (!base && !text && !d.photo) { toast("Elegí qué compartir, escribí un mensaje o sumá una foto."); return; }
      const audience = d.audience || (st.profile?.audience === "amigos" ? "amigos" : "comunidad");
      const body = { ...(base || { kind: "mensaje" }), ...(text ? { text } : {}), audience, ...(d.photo ? { photo: d.photo.b64 } : {}) };
      const hadPhoto = Boolean(d.photo);
      return guard(async () => {
        const r = await api("post", { body });
        if (hadPhoto) { st.photos.set(r.post.id, d.photo.url); st.draft.photo = null; }
        resetDraft(); st.composing = false; st.posts.unshift(r.post); paint(); counted("primera");
      }, hadPhoto ? "Publicado. Tu foto se va a ver cuando ELESFIT la apruebe." : "Publicado.", hadPhoto ? "No se pudo usar esa foto o el texto tiene enlaces, teléfonos o correos." : undefined);
    }
    const p = findPost(t), act = t.dataset.act;
    if (act === "menu" && p) { const m = document.createRange().createContextualFragment(menu(p)); t.closest("header").append(m); t.setAttribute("aria-expanded", "true"); return; }
    if (act === "fuerza" && p) return giveFuerza(p);
    if (act === "comments" && p) {
      if (st.open.has(p.id)) { st.open.delete(p.id); paint(); return; }
      st.open.add(p.id); paint();
      if (st.example) { st.comments.set(p.id, p.id === "ejemplo-001" ? EXAMPLE.comments.map((k) => ({ ...k })) : []); paint(); return; }
      try { st.comments.set(p.id, (await api("comments", { query: { post: p.id } })).comments || []); } catch { st.comments.set(p.id, []); toast("No se pudieron cargar los comentarios."); }
      paint(); return;
    }
    if (act === "del" && p) { if (!confirm("¿Borrar esta publicación?")) return; return guard(async () => { await api("post/delete", { query: { post: p.id }, body: {} }); st.posts = st.posts.filter((x) => x !== p); paint(); }, "Publicación borrada."); }
    if (act === "report" && p) { if (!confirm("¿Reportar esta publicación? Leandro la va a revisar.")) return; return guard(async () => { const r = await api("report", { body: { post: p.id } }); if (r.hidden) { st.posts = st.posts.filter((x) => x !== p); paint(); } }, "Gracias. Lo vamos a revisar."); }
    const k = p ? findComment(p, t) : null;
    if (act === "clike" && k) return guard(async () => {
      const r = await api("fuerza", { query: { post: p.id }, body: { on: !k.myFuerza, comment: k.id } }); k.myFuerza = r.on; k.fuerza = r.fuerza;
      const list = st.comments.get(p.id) || [], top = list.filter((x) => !x.hidden && x.fuerza >= 2).sort((a, b) => b.fuerza - a.fuerza)[0];
      list.forEach((x) => { x.featured = x === top; }); if (top) { list.splice(list.indexOf(top), 1); list.unshift(top); }
      paint(); if (r.on) counted("alentador");
    });
    if (act === "cedit" && k) { st.editing = { post: p.id, cid: k.id }; paint(); root.querySelector(".cm-eform input")?.focus(); return; }
    if (act === "cancel") { st.editing = null; paint(); return; }
    if (act === "cdel" && k) { if (!confirm("¿Borrar este comentario?")) return; return guard(async () => { await api("comments/delete", { query: { post: p.id, comment: k.id }, body: {} }); st.comments.set(p.id, (st.comments.get(p.id) || []).filter((x) => x !== k)); p.comments = Math.max(0, (p.comments || 1) - 1); if (p.top?.id === k.id) p.top = null; paint(); }, "Comentario borrado."); }
    if (act === "crep" && k) { if (!confirm("¿Reportar este comentario?")) return; return guard(async () => { await api("report", { body: { post: p.id, comment: k.id } }); }, "Gracias. Lo vamos a revisar."); }
    const who = t.closest("[data-who]")?.dataset.who;
    const rel = { friend: "pedir", accept: "aceptar", unfriend: "quitar", block: "bloquear", unblock: "desbloquear" }[act];
    if (rel && who) {
      if (rel === "bloquear" && !confirm("¿Bloquear a esta persona? No van a ver sus publicaciones entre ustedes.")) return;
      const msg = { pedir: "Solicitud enviada.", aceptar: "Ahora son amigos.", quitar: "Listo.", bloquear: "Persona bloqueada.", desbloquear: "Persona desbloqueada." }[rel];
      return guard(async () => { await api("relation", { body: { who, action: rel } }); await load(); }, msg);
    }
  });

  root.addEventListener("input", (e) => {
    if (e.target.id !== "cm-text") return;
    st.draft.text = e.target.value;
    const n = root.querySelector("#cm-count"); if (n) n.textContent = `${[...e.target.value].length}/280`;
  });
  root.addEventListener("change", async (e) => {
    if (e.target.id !== "cm-file") return;
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    toast("Preparando la foto…");
    try { const photo = await shrinkPhoto(file); if (st.draft.photo) URL.revokeObjectURL(st.draft.photo.url); st.draft.photo = photo; paint(); }
    catch { toast("No se pudo usar esa foto. Probá con otra."); }
  });
  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const edit = e.target.closest(".cm-eform");
    if (edit) {
      const p = findPost(edit), k = p && findComment(p, edit), text = edit.querySelector("input").value.trim();
      if (!p || !k || !text) return;
      return guard(async () => { await api("comments/edit", { query: { post: p.id, comment: k.id }, body: { text } }); k.text = text; k.edited = true; if (p.top?.id === k.id) p.top.text = text; st.editing = null; paint(); }, "Comentario editado.");
    }
    const f = e.target.closest(".cm-cform"); if (!f) return;
    const p = findPost(f), input = f.querySelector("input"), text = input.value.trim(); if (!p || !text) return;
    guard(async () => { const r = await api("comments", { query: { post: p.id }, body: { text } }); st.comments.set(p.id, [...(st.comments.get(p.id) || []), r.comment]); p.comments = (p.comments || 0) + 1; paint(); if (!p.mine) counted("voz"); });
  });

  return { refresh: load, check: checkBadges, showBadges() { st.tab = "ajustes"; }, dispose(){disposed=true;clearTimeout(toast.t);for(const url of st.photos.values())if(url.startsWith("blob:"))URL.revokeObjectURL(url);resetDraft();st.photos.clear();box.replaceChildren();} };
}
