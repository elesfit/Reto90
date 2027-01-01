// La campanita y la pantalla de avisos. Cada aviso sale de algo que pasó: un mensaje de Leandro, un premio, un pedido para seguirte.
import { sonar } from "./sonidos.js";
import { HORAS, OPCIONES, leerAjustes } from "../data/recordatorios.js";

const TOPE = 40, arte = (x) => `assets/${x}.webp`;
export const TIPOS = Object.freeze({
  leandro: { foto: arte("avisos/sobre"), ir: "canal" }, regalo: { foto: arte("regalos/regalo-cerrado"), ir: "racha" }, cofre: { foto: arte("habitos/logros"), ir: "racha" },
  insignia: { foto: arte("habitos/logros"), ir: "insignias" }, racha: { foto: arte("medallas/escudo"), ir: "racha" }, podio: { foto: arte("medallas/copa"), ir: "ranking" },
  semana: { foto: arte("habitos/todo"), ir: "mapa" }, comunidad: { foto: arte("habitos/comunidad"), ir: "comunidad" },
});
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const texto = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Lo guardado en este celular, sin valores raros, del más nuevo al más viejo. */
export function limpiar(g) {
  const ids = new Set(), lista = (Array.isArray(g?.lista) ? g.lista : []).filter((a) => a && typeof a.id === "string" && Object.hasOwn(TIPOS, a.tipo) && Number.isFinite(a.t) && typeof a.titulo === "string" && !ids.has(a.id) && ids.add(a.id));
  return { lista: lista.sort((a, b) => b.t - a.t).slice(0, TOPE), ajustes: leerAjustes(g?.ajustes), pidio: g?.pidio === true };
}
/** Suma avisos sin repetir. Un `id` ya conocido queda como estaba. */
export function sumar(g, nuevos, ahora) {
  const hay = new Set(g.lista.map((a) => a.id)), entran = nuevos.filter((a) => a?.id && Object.hasOwn(TIPOS, a.tipo) && !hay.has(a.id) && hay.add(a.id))
    .map((a) => ({ id: a.id, tipo: a.tipo, titulo: texto(a.titulo, 80), texto: texto(a.texto, 160), t: Number.isFinite(a.t) ? a.t : ahora, leido: a.leido === true }));
  g.lista = [...g.lista, ...entran].sort((a, b) => b.t - a.t).slice(0, TOPE); return entran.length;
}
export const sinLeer = (g) => g.lista.filter((a) => !a.leido).length;
export function cuando(t, ahora) {
  const d = (x) => Math.floor((x - 3 * 36e5) / 864e5), n = d(ahora) - d(t), min = Math.floor((ahora - t) / 6e4);
  return n <= 0 ? min < 2 ? "Recién" : min < 60 ? `Hace ${min} min` : `Hace ${Math.floor(min / 60)} h` : n === 1 ? "Ayer" : n < 7 ? `Hace ${n} días` : new Date(t).toLocaleDateString("es-AR", { day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
}

export function montarAvisos({ boton, caja, guardado, guardar, ahora, ir, plugin = null, alCambiar = () => {}, aviso = () => {} }) {
  let g = limpiar(guardado), vivo = true, permiso = null, hay = !!plugin, nota = "";
  const campana = () => {
    const n = sinLeer(g); if (!boton) return;
    boton.dataset.hay = n ? "1" : ""; boton.setAttribute("aria-label", n ? `Avisos: ${n} sin leer` : "Avisos");
  };
  const fila = (a) => `<button type="button" class="av-f${a.leido ? "" : " nuevo"}" data-av="${esc(a.id)}"><img src="${TIPOS[a.tipo].foto}" alt="" width="44" height="44" loading="lazy"><span><b>${esc(a.titulo)}</b>${a.texto ? `<small>${esc(a.texto)}</small>` : ""}<em>${esc(cuando(a.t, ahora()))}</em></span></button>`;
  const llave = (k, t, s, on) => `<button type="button" class="cm-tog" role="switch" data-avq="${k}" aria-checked="${on}"><span>${t}<small>${s}</small></span><i></i></button>`;
  const ajustes = () => {
    if (!hay) return `<p class="av-nota">${esc(nota || "Los avisos con la app cerrada están en la app de Android. Acá los ves al entrar.")}</p>`;
    const a = g.ajustes, on = a.activo && permiso !== false;
    return `<div class="av-aj">${llave("activo", "Avisarme con la app cerrada", on ? "Podés elegir cuáles" : permiso === false && a.activo ? "El celular los tiene bloqueados. Tocá para permitirlos" : "Te recuerdo el entreno y tu racha", on)}
      ${on ? OPCIONES.map(([k, t, s]) => llave(k, t, s, a[k])).join("") + (a.entreno ? `<label class="av-hora"><img src="${arte("avisos/despertador")}" alt="" width="44" height="44"><span>Hora del aviso de entreno</span><select class="inp" data-avh>${HORAS.map((h) => `<option value="${h}"${h === a.hora ? " selected" : ""}>${h} h</option>`).join("")}</select></label>` : "") : ""}</div>`;
  };
  const pintar = () => {
    if (!caja) return; const n = sinLeer(g);
    caja.innerHTML = `${g.lista.length ? `<div class="av-l">${g.lista.map(fila).join("")}</div>` : `<div class="av-vacio"><img src="${arte("avisos/campana")}" alt="" width="96" height="96"><b>Todavía no hay avisos</b><p>Acá te dejo los mensajes de Leandro, tus premios y quién te quiere seguir.</p></div>`}<h2 class="av-t"><img src="${arte("avisos/celular")}" alt="" width="44" height="44">Con la app cerrada</h2>${ajustes()}`;
    caja.dataset.nuevos = n;
  };
  const cambio = () => { guardar(g); campana(); };
  const mirarPermiso = async () => { if (!plugin) return; try { const r = await plugin.estado(); if (!vivo) return; hay = r?.disponible !== false; nota = r?.nota || ""; permiso = r?.permiso === true; } catch { permiso = null; } };
  async function tocar(e) {
    const f = e.target.closest("[data-av]"), q = e.target.closest("[data-avq]");
    if (f) { const a = g.lista.find((x) => x.id === f.dataset.av); if (!a) return; a.leido = true; cambio(); ir(TIPOS[a.tipo].ir); return; }
    if (!q) return; const k = q.dataset.avq;
    if (k === "activo" && !(g.ajustes.activo && permiso !== false)) {
      g.ajustes.activo = true; try { const r = await plugin.pedir(); permiso = r?.permiso === true; if (!permiso && !r?.ajustes) g.ajustes.activo = false; if (r?.bloqueado) aviso("Permití los avisos de ELESFIT en los ajustes del celular"); } catch { g.ajustes.activo = false; aviso("No se pudo pedir el permiso"); }
      if (!vivo) return;
    } else g.ajustes[k] = !g.ajustes[k];
    cambio(); pintar(); caja.querySelector(`[data-avq="${k}"]`)?.focus({ preventScroll: true }); alCambiar();
  }
  const elegirHora = (e) => { const s = e.target.closest("[data-avh]"); if (!s) return; g.ajustes = leerAjustes({ ...g.ajustes, hora: Number(s.value) }); cambio(); alCambiar(); };
  caja?.addEventListener("click", tocar); caja?.addEventListener("change", elegirHora); campana();
  const listo = mirarPermiso();
  return {
    listo, ajustes: () => ({ ...g.ajustes, activo: hay && g.ajustes.activo && permiso !== false }), cantidad: () => sinLeer(g),
    // Los premios ya suenan en su festejo: la campana es para los mensajes y los pedidos.
    sumar(nuevos) { const ya = new Set(g.lista.map((a) => a.id)), n = sumar(g, nuevos, ahora()); if (n) { cambio(); if (boton) { if (g.lista.some((a) => !ya.has(a.id) && !a.leido && ["leandro", "comunidad"].includes(a.tipo) && !a.id.startsWith("insignia-"))) sonar("campana"); boton.classList.remove("suena"); void boton.offsetWidth; boton.classList.add("suena"); } } return n; },
    /** Al abrir la pantalla se ven cuáles eran nuevos; quedan leídos para la próxima. */
    async abrir() { await mirarPermiso(); if (!vivo) return; pintar(); if (sinLeer(g)) { g.lista.forEach((a) => { a.leido = true; }); cambio(); } alCambiar(); },
    async ofrecer() { if (!hay || g.pidio || g.ajustes.activo) return false; g.pidio = true; cambio(); return true; },
    quitar() { vivo = false; caja?.removeEventListener("click", tocar); caja?.removeEventListener("change", elegirHora); },
  };
}
