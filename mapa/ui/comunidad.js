/* Comunidad del reto: muro, comentarios, «fuerza» y amigos.
   Toda la información pasa por el Worker (client.community). Si el servicio no
   está disponible, se muestra un ejemplo marcado como tal y no se envía nada. */

const ICON = {
  fuerza: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  com: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg>',
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initial = (n) => esc((String(n || "?").trim()[0] || "?").toUpperCase());

export function kindLine(kind, ref, badgeName = (id) => "") {
  let m;
  if (kind === "entreno" && (m = /^S(\d+)-E(\d+)$/.exec(ref))) return `Completó el entreno ${m[2]} de la semana ${m[1]}`;
  if (kind === "semana" && (m = /^S(\d+)$/.exec(ref))) return `Cerró la semana ${m[1]} completa`;
  if (kind === "racha" && (m = /^R(\d+)$/.exec(ref))) return `Lleva ${m[1]} ${m[1] === "1" ? "día" : "días"} de racha`;
  if (kind === "insignia") return `Ganó la insignia ${badgeName(ref) || ""}`.trim();
  return "";
}

export function ago(iso, now = Date.now()) {
  const t = Date.parse(iso || ""); if (!Number.isFinite(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "recién";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "ayer" : d < 7 ? `hace ${d} días` : new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

// Datos de ejemplo: solo para mostrar cómo se ve cuando no hay servicio. Nunca se envían.
const EXAMPLE = (() => {
  const h = (min) => new Date(Date.now() - min * 60000).toISOString();
  return [
    { id: "ejemplo-001", who: "ejemploAAAAA", name: "Participante A", kind: "entreno", ref: "S3-E2", text: "Hoy costó, pero salió completo.", audience: "edicion", createdAt: h(12), fuerza: 8, comments: 2, myFuerza: true },
    { id: "ejemplo-002", who: "ejemploBBBBB", name: "Participante B", kind: "racha", ref: "R15", text: "", audience: "edicion", createdAt: h(95), fuerza: 14, comments: 0, myFuerza: false },
    { id: "ejemplo-003", who: "ejemploCCCCC", name: "Participante C", kind: "mensaje", ref: "", text: "¿Alguien más entrena a la mañana temprano? Busco compañía para no aflojar.", audience: "edicion", createdAt: h(60 * 26), fuerza: 5, comments: 4, myFuerza: false },
  ];
})();

export function mountCommunity({ root, client, shareables = () => [], badgeName, readOnly = false, suggestedName = "" }) {
  if (!root || root.dataset.cm) return { refresh() {} };
  root.dataset.cm = "1";
  const box = root.querySelector("#cm-box");
  const st = { profile: null, posts: [], people: [], tab: "muro", example: false, open: new Set(), comments: new Map(), busy: false };
  const api = (action, opts) => client && typeof client.community === "function" ? client.community(action, opts) : Promise.reject(new Error("sin servicio"));

  function toast(msg) {
    const n = root.querySelector("#cm-status"); if (!n) return;
    n.textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(() => { n.textContent = ""; }, 4200);
  }

  function joinCard() {
    const p = st.profile || {};
    const aud = p.audience || "edicion";
    return `<div class="card cm-join" id="cm-join">
      <div class="cm-join-hd"><span class="cm-ic">${ICON.people}</span><div><h3>${p.consent ? "Tu perfil en la" : "Sumate a la"} <em>comunidad</em></h3>
      <p>Compartí tus entrenos, rachas e insignias y alentá a los demás. Es voluntario y podés salir cuando quieras.</p></div></div>
      <label class="f" for="cm-name">Nombre que van a ver</label>
      <input class="inp" id="cm-name" maxlength="40" autocomplete="nickname" value="${esc(p.displayName || suggestedName)}" placeholder="Cómo querés aparecer">
      <label class="f">Quién ve lo que publicás</label>
      <div class="seg cm-aud" role="radiogroup">
        <button type="button" role="radio" data-aud="edicion" aria-checked="${aud === "edicion"}">Mi edición</button>
        <button type="button" role="radio" data-aud="amigos" aria-checked="${aud === "amigos"}">Solo amigos</button>
      </div>
      <p class="small cm-rules">Sin enlaces, teléfonos ni correos. Si tres personas reportan algo, se oculta hasta que Leandro lo revise.</p>
      <div class="stack"><button class="btn" type="button" id="cm-save">${p.consent ? "Guardar cambios" : "Unirme a la comunidad"}</button>
      ${p.consent ? '<button class="btn ghost" type="button" id="cm-leave">Salir de la comunidad</button>' : ""}</div></div>`;
  }

  function composer() {
    const opts = shareables();
    return `<div class="card cm-compose">
      <div class="cm-share">${opts.map((o, i) => `<button type="button" class="cm-chip" data-share="${i}" aria-pressed="false">${esc(o.label)}</button>`).join("")}</div>
      <textarea class="inp cm-text" id="cm-text" maxlength="280" rows="2" placeholder="${opts.length ? "Sumá un mensaje (opcional)" : "Escribí algo para tu edición"}"></textarea>
      <div class="cm-compose-ft"><span class="small" id="cm-count">0/280</span>
      <span class="cm-aud-note">${ICON.lock}${st.profile?.audience === "amigos" ? "Solo amigos" : "Tu edición"}</span>
      <button class="btn cm-pub" type="button" id="cm-pub">Publicar</button></div></div>`;
  }

  function postCard(p) {
    const line = kindLine(p.kind, p.ref, badgeName);
    const open = st.open.has(p.id), cs = st.comments.get(p.id);
    const rel = p.relation;
    return `<article class="cm-post${p.hidden ? " is-hidden" : ""}" data-id="${esc(p.id)}" data-who="${esc(p.who)}">
      <header><span class="cm-av" aria-hidden="true">${initial(p.name)}</span>
      <div class="cm-who"><b>${esc(p.name)}</b><small>${esc(ago(p.createdAt))}${p.audience === "amigos" ? " · solo amigos" : ""}${rel === "amigo" ? " · amigo" : ""}</small></div>
      <button type="button" class="cm-more" data-act="menu" aria-label="Más opciones" aria-expanded="false">${ICON.more}</button></header>
      ${p.hidden ? '<p class="cm-flag">Oculta por reportes. Solo vos la ves hasta que Leandro la revise.</p>' : ""}
      ${line ? `<p class="cm-kind">${esc(line)}</p>` : ""}
      ${p.text ? `<p class="cm-txt">${esc(p.text)}</p>` : ""}
      <footer><button type="button" class="cm-act${p.myFuerza ? " on" : ""}" data-act="fuerza" aria-pressed="${p.myFuerza ? "true" : "false"}">${ICON.fuerza}<span>Fuerza</span><b>${p.fuerza || ""}</b></button>
      <button type="button" class="cm-act" data-act="comments" aria-expanded="${open}">${ICON.com}<span>Comentar</span><b>${p.comments || ""}</b></button></footer>
      ${open ? `<div class="cm-comments">${cs === undefined ? '<p class="small">Cargando…</p>' : cs.map((k) => `<div class="cm-c" data-cid="${esc(k.id)}" data-who="${esc(k.who)}"><span class="cm-av sm" aria-hidden="true">${initial(k.name)}</span><p><b>${esc(k.name)}</b> ${esc(k.text)}<small>${esc(ago(k.createdAt))}${k.hidden ? " · oculto por reportes" : ""}</small></p>${k.mine || p.mine ? '<button type="button" class="cm-x" data-act="cdel" aria-label="Borrar comentario">×</button>' : '<button type="button" class="cm-x" data-act="crep" aria-label="Reportar comentario">!</button>'}</div>`).join("")}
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
      + sec("Amigos", g("amigo"), '<button class="btn ghost" data-act="unfriend" type="button">Quitar</button>')
      + sec("Enviadas", g("enviada"), '<button class="btn ghost" data-act="unfriend" type="button">Cancelar</button>')
      + sec("Bloqueados", g("bloqueaste"), '<button class="btn ghost" data-act="unblock" type="button">Desbloquear</button>');
    return all || '<div class="pcard cm-empty"><b>Todavía no tenés amigos en la comunidad</b><p>Tocá los tres puntos de una publicación y elegí «Agregar a amigos».</p></div>';
  }

  function paint() {
    const p = st.profile;
    const member = p && p.consent;
    const pend = st.people.filter((x) => x.state === "recibida").length;
    box.innerHTML = `${st.example ? '<p class="cm-example">EJEMPLO · Así se va a ver. La comunidad se activa cuando el servicio esté disponible; no se envía nada.</p>' : ""}
      ${!member ? joinCard() : ""}
      ${member || st.example ? `<div class="seg cm-tabs" role="tablist"><button role="tab" data-tab="muro" aria-selected="${st.tab === "muro"}">Muro</button><button role="tab" data-tab="amigos" aria-selected="${st.tab === "amigos"}">Amigos${pend ? ` <i class="cm-badge">${pend}</i>` : ""}</button>${member ? `<button role="tab" data-tab="ajustes" aria-selected="${st.tab === "ajustes"}">Ajustes</button>` : ""}</div>` : ""}
      ${st.tab === "muro" && (member || st.example) ? ((member || st.example) && !readOnly ? composer() : "") + (st.posts.length ? st.posts.map(postCard).join("") : '<div class="pcard cm-empty"><b>Todavía no hay publicaciones</b><p>Compartí tu primer entreno y arrancá el muro de tu edición.</p></div>') : ""}
      ${st.tab === "amigos" && (member || st.example) ? friendsView() : ""}
      ${st.tab === "ajustes" && member ? joinCard() : ""}
      <p class="small cm-status" id="cm-status" role="status"></p>`;
  }

  async function load() {
    try {
      st.profile = await api("profile");
      st.example = false;
      if (st.profile.consent) {
        const [feed, fr] = await Promise.all([api("feed"), api("friends")]);
        st.posts = feed.posts || []; st.people = fr.people || [];
      }
    } catch {
      // Sin servicio (vista previa o app de prueba): ejemplo marcado, sin enviar nada.
      st.example = true; st.profile = { consent: false }; st.posts = EXAMPLE.map((x) => ({ ...x })); st.people = [];
    }
    paint();
  }

  const guard = async (fn, ok) => {
    if (st.example) { toast("Es un ejemplo: la comunidad todavía no está conectada."); return; }
    if (readOnly) { toast("Esta edición está cerrada y no admite cambios."); return; }
    if (st.busy) return; st.busy = true;
    try { await fn(); if (ok) toast(ok); }
    catch (e) { toast(e?.status === 429 ? "Demasiados intentos. Esperá un momento." : e?.status === 400 ? "Revisá el texto: no se permiten enlaces, teléfonos ni correos." : "No se pudo completar. Intentá de nuevo."); }
    finally { st.busy = false; }
  };
  const findPost = (el) => st.posts.find((x) => x.id === el.closest(".cm-post")?.dataset.id);

  root.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
    if (!t.closest(".cm-menu")) root.querySelectorAll(".cm-menu").forEach((m) => m.remove());
    if (t.dataset.tab) { st.tab = t.dataset.tab; paint(); return; }
    if (t.dataset.aud) { root.querySelectorAll(".cm-aud [data-aud]").forEach((b) => b.setAttribute("aria-checked", String(b === t))); return; }
    if (t.dataset.share !== undefined) { const on = t.getAttribute("aria-pressed") !== "true"; root.querySelectorAll(".cm-chip").forEach((b) => b.setAttribute("aria-pressed", "false")); t.setAttribute("aria-pressed", String(on)); return; }
    if (t.id === "cm-save") {
      const displayName = root.querySelector("#cm-name")?.value.trim() || "";
      const audience = root.querySelector('.cm-aud [aria-checked="true"]')?.dataset.aud || "edicion";
      if (displayName.length < 2) { toast("Escribí el nombre que querés mostrar."); return; }
      return guard(async () => { st.profile = await api("profile", { body: { consent: true, displayName, audience } }); st.tab = "muro"; await load(); }, "Listo, ya sos parte de la comunidad.");
    }
    if (t.id === "cm-leave") return guard(async () => { await api("profile", { body: { consent: false } }); st.tab = "muro"; await load(); }, "Saliste de la comunidad. Tus publicaciones dejaron de verse.");
    if (t.id === "cm-pub") {
      const text = root.querySelector("#cm-text")?.value.trim() || "";
      const pick = root.querySelector('.cm-chip[aria-pressed="true"]');
      const base = pick ? shareables()[+pick.dataset.share]?.body : null;
      if (!base && !text) { toast("Elegí qué compartir o escribí un mensaje."); return; }
      const body = base ? { ...base, ...(text ? { text } : {}) } : { kind: "mensaje", text };
      return guard(async () => { const r = await api("post", { body }); st.posts.unshift(r.post); paint(); }, "Publicado.");
    }
    const p = findPost(t), act = t.dataset.act;
    if (act === "menu" && p) { const m = document.createRange().createContextualFragment(menu(p)); t.closest("header").append(m); t.setAttribute("aria-expanded", "true"); return; }
    if (act === "fuerza" && p) return guard(async () => { const r = await api("fuerza", { query: { post: p.id }, body: { on: !p.myFuerza } }); p.myFuerza = r.on; p.fuerza = r.fuerza; paint(); });
    if (act === "comments" && p) {
      if (st.open.has(p.id)) { st.open.delete(p.id); paint(); return; }
      st.open.add(p.id); paint();
      if (st.example) { st.comments.set(p.id, []); paint(); return; }
      try { st.comments.set(p.id, (await api("comments", { query: { post: p.id } })).comments || []); } catch { st.comments.set(p.id, []); toast("No se pudieron cargar los comentarios."); }
      paint(); return;
    }
    if (act === "del" && p) { if (!confirm("¿Borrar esta publicación?")) return; return guard(async () => { await api("post/delete", { query: { post: p.id }, body: {} }); st.posts = st.posts.filter((x) => x !== p); paint(); }, "Publicación borrada."); }
    if (act === "report" && p) { if (!confirm("¿Reportar esta publicación? Leandro la va a revisar.")) return; return guard(async () => { const r = await api("report", { body: { post: p.id } }); if (r.hidden) { st.posts = st.posts.filter((x) => x !== p); paint(); } }, "Gracias. Lo vamos a revisar."); }
    if (act === "cdel" && p) { const cid = t.closest(".cm-c")?.dataset.cid; return guard(async () => { await api("comments/delete", { query: { post: p.id, comment: cid }, body: {} }); st.comments.set(p.id, (st.comments.get(p.id) || []).filter((k) => k.id !== cid)); p.comments = Math.max(0, (p.comments || 1) - 1); paint(); }, "Comentario borrado."); }
    if (act === "crep" && p) { const cid = t.closest(".cm-c")?.dataset.cid; if (!confirm("¿Reportar este comentario?")) return; return guard(async () => { await api("report", { body: { post: p.id, comment: cid } }); }, "Gracias. Lo vamos a revisar."); }
    const who = t.closest("[data-who]")?.dataset.who;
    const rel = { friend: "pedir", accept: "aceptar", unfriend: "quitar", block: "bloquear", unblock: "desbloquear" }[act];
    if (rel && who) {
      if (rel === "bloquear" && !confirm("¿Bloquear a esta persona? No van a ver sus publicaciones entre ustedes.")) return;
      const msg = { pedir: "Solicitud enviada.", aceptar: "Ahora son amigos.", quitar: "Listo.", bloquear: "Persona bloqueada.", desbloquear: "Persona desbloqueada." }[rel];
      return guard(async () => { await api("relation", { body: { who, action: rel } }); await load(); }, msg);
    }
  });

  root.addEventListener("input", (e) => { if (e.target.id === "cm-text") { const n = root.querySelector("#cm-count"); if (n) n.textContent = `${[...e.target.value].length}/280`; } });
  root.addEventListener("submit", (e) => {
    const f = e.target.closest(".cm-cform"); if (!f) return; e.preventDefault();
    const p = findPost(f), input = f.querySelector("input"), text = input.value.trim(); if (!p || !text) return;
    guard(async () => { const r = await api("comments", { query: { post: p.id }, body: { text } }); st.comments.set(p.id, [...(st.comments.get(p.id) || []), r.comment]); p.comments = (p.comments || 0) + 1; paint(); });
  });

  return { refresh: load };
}
