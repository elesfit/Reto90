/* Lo que va encima de una foto: el entreno dibujado (músculos del día y sus números) y las Chispas,
   que son publicaciones de 24 horas a pantalla completa. Sin red ni guardado: eso lo hace comunidad.js. */
import { leerDetalle } from "../data/entreno-historial.js";
import { cuerpo, juntar, mejorVista } from "./cuerpo.js";
import { insigniaDe, tarjeta } from "./personajes.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const coma = (n) => String(n).replace(".", ","), miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ".");
const minuscula = (s) => s.charAt(0).toLowerCase() + s.slice(1), DURA = 5000;

/** Los números del entreno. Los kilos llegan solo si la persona eligió mostrarlos, y los minutos si se pudieron medir. */
export function numeros({ detail, minutes, volume }) {
  const l = leerDetalle(detail) || [], series = l.reduce((n, x) => n + x.series, 0), uno = (n, a, b) => [miles(n), n === 1 ? a : b];
  const out = [...(minutes > 0 ? [uno(minutes, "minuto", "minutos")] : []), ...(series ? [uno(series, "serie", "series")] : []), ...(volume > 0 ? [uno(volume, "kg movido", "kg movidos")] : [])];
  if (l.length && out.length < 3) out.splice(minutes > 0 ? 1 : 0, 0, uno(l.length, "ejercicio", "ejercicios"));
  return out;
}
/** Una chispa de récord lleva un solo ejercicio, el del récord. */
export const recordDe = (p) => { const l = p.chispa && p.kind === "entreno" ? leerDetalle(p.detail) : null; return l?.length === 1 && l[0].record ? l[0] : null; };
/** El entreno encima de la foto. Devuelve "" si no hay ejercicios para dibujar. */
export function silueta(p) {
  const m = /^S(\d+)-E(\d+)$/.exec(p.kind === "entreno" ? p.ref || "" : ""), l = m && leerDetalle(p.detail); if (!l) return "";
  const g = juntar(l);
  return `<div class="sil"><p class="sil-t">Entreno ${m[2]}<small>Semana ${m[1]} de 13</small></p>${cuerpo(mejorVista(g), g)}<div class="sil-n">${numeros(p).map(([n, t]) => `<p><b>${n}</b>${t}</p>`).join("")}</div></div>`;
}
/** La frase grande de una chispa con foto que no es un entreno completo. */
function frase(p) {
  const r = recordDe(p), n = /(\d+)$/.exec(p.ref || "")?.[1];
  if (r) return [r.kg ? `${coma(r.kg)} kg` : "Récord", r.kg ? `Récord en ${minuscula(r.nombre)}` : `En ${minuscula(r.nombre)}`];
  if (p.kind === "racha") return [`${n} ${n === "1" ? "día" : "días"}`, "de racha"];
  if (p.kind === "semana") return [`Semana ${n}`, "completa"];
  if (p.kind === "insignia") return [insigniaDe(p.ref)?.nombre || "Insignia nueva", "Insignia ganada"];
  return null;
}
/** Todo lo que se ve de una chispa, con foto o sin foto. `foto` es el marco que comunidad.js llena con la sesión. */
export function escena(p, foto) {
  const r = recordDe(p), dicho = p.text ? `<p class="ver-tx">${esc(p.text)}</p>` : "";
  // Sin foto, la tarjeta de siempre con su color de punta a punta.
  if (!p.photo) { const t = tarjeta(p), color = /\bf-(\w+)/.exec(t)?.[1] || "bordo"; return `<div class="ver-f sin-foto f-${color}">${t}</div>${dicho ? `<div class="ver-c">${dicho}</div>` : ""}`; }
  const f = frase(p), g = r && juntar([r]);
  return `<div class="ver-f">${foto}</div><div class="ver-som"></div>${r ? `<div class="sil">${cuerpo(mejorVista(g), g)}</div>` : f ? "" : silueta(p)}<div class="ver-c">${f ? `<b>${esc(f[0])}</b><span>${esc(f[1])}</span>` : ""}${dicho}</div>`;
}
/** Cuánto le queda, para quien la subió. */
export function queda(until, now = Date.now()) {
  const min = Math.max(0, Math.ceil((Date.parse(until || "") - now) / 60000)); if (!min) return "Ya venció";
  return min >= 60 ? `Se apaga en ${Math.floor(min / 60)} h` : `Se apaga en ${min} min`;
}

/**
 * Avance del visor. `en` dice cuál se ve y `mover(±1)` cambia; al terminar la última llama a `fin`.
 * Se frena mientras se mantiene apretado, mientras carga la foto o si hay algo encima.
 * Con movimiento reducido no avanza sola: se pasa tocando.
 */
export function visor({ grupos, desde, vista, mostrar, listo, fin }) {
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let g = desde, i = 0, p = 0, antes = 0, apretado = 0, cuadro = 0, vivo = true;
  const arranque = () => { const n = grupos[g].items.findIndex((x) => !vista(x.id)); return n < 0 ? 0 : n; };
  const pinta = () => { p = 0; mostrar(grupos[g], i); };
  function mover(d) {
    if (d > 0) { if (i < grupos[g].items.length - 1) i++; else if (g < grupos.length - 1) { g++; i = arranque(); } else return fin(); }
    else if (i) i--; else if (g) { g--; i = grupos[g].items.length - 1; }
    pinta();
  }
  const paso = (t) => {
    if (!vivo) return; const dt = Math.min(100, t - (antes || t)); antes = t;
    if (!apretado && !document.hidden && listo()) { p += dt / DURA; mostrar.avance(Math.min(1, p)); if (p >= 1) mover(1); }
    if (vivo) cuadro = requestAnimationFrame(paso);
  };
  i = arranque();
  return {
    empezar() { pinta(); if (!quieto) cuadro = requestAnimationFrame(paso); }, mover, pinta,
    get en() { return { grupo: grupos[g], i, item: grupos[g]?.items[i] }; },
    apretar(si) { apretado = si ? Date.now() : 0; }, get apretado() { return apretado; },
    /** Saca la que se está viendo. Devuelve false si ya no queda ninguna. */
    sacar() { grupos[g].items.splice(i, 1); if (!grupos[g].items.length) { grupos.splice(g, 1); i = 0; } if (!grupos.length) return false; g = Math.min(g, grupos.length - 1); i = Math.min(i, grupos[g].items.length - 1); pinta(); return true; },
    parar() { vivo = false; cancelAnimationFrame(cuadro); },
  };
}
