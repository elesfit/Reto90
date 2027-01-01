/* Personajes de la comunidad: quién representa a cada persona y la tarjeta de cada logro.
   Los dibujos van como imagen y no incrustados: así dos copias nunca comparten degradados. */
import { REACCIONES } from "./reacciones.js";
import { etapaRafi, rafiFijaSrc } from "./rafi.js";
import { leerDetalle } from "../data/entreno-historial.js";
import { cuerpo, juntar, mejorVista } from "./cuerpo.js";

export const PERSONAJES = [["rafaga", "Rafi"], ["fuerza", "Fuerza"], ["fuego", "Cometa"], ["aplauso", "Aplauso"], ["crack", "Crack"], ["abrazo", "Abrazo"], ["risa", "Risa"]];
/** Fondos de tarjeta. Las claves quedaron de la paleta anterior: están guardadas y el servidor las valida. */
/** Los tres primeros también sirven de fondo del personaje. */
export const COLORES = [["hueso", "Negro"], ["rosa", "Rojo"], ["palo", "Grafito"], ["bordo", "Bordó"]];
export const INSIGNIA_COM = { primera: ["publicar", "Publicar"], voz: ["voz", "Voz del grupo"], alentador: ["alentador", "Alentador"], comentario: ["comentario", "Comentario destacado"], semana: ["semana", "Publicación de la semana"], conexion: ["conexion", "Conexión"], foto: ["foto", "Foto aprobada"] };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const tiene = (lista, id) => lista.some(([k]) => k === id);
const cache = {};
export const dibujo = (k) => (cache[k] ||= `data:image/svg+xml,${encodeURIComponent(REACCIONES[k])}`);

// Dónde está la figura dentro del cuadro de 480×600 de cada etapa en ui/rafi/fijas/: [top, bottom, cx, ancho].
const FIGURA = {
  0: [352, 508, 240, 131],
  1: [326, 508, 240, 145],
  7: [265, 508, 239, 176],
  14: [234, 508, 238, 191],
  30: [162, 508, 237, 226],
  60: [86, 508, 236, 243],
  90: [2, 509, 236, 377],
};
/** Rafi recortado a su figura desde ui/rafi/fijas/. De 40 px para abajo usa chico-*.webp. */
export function rafaga(dias, aire = 1.12, { chico = false } = {}) {
  if (chico) {
    return `<img src="${rafiFijaSrc({ cara: "calma", chico: true })}" alt="" decoding="async" style="width:100%;height:100%;left:0;top:0;object-fit:contain">`;
  }
  const dia = etapaRafi(dias), [top, bottom, cx, ancho] = FIGURA[dia];
  const lado = Math.max(bottom - top, ancho) * aire, n = (v) => (v * 100 / lado).toFixed(1);
  return `<img src="${rafiFijaSrc({ dia, base: "ui/rafaga/fijas/" })}" alt="" decoding="async" style="width:${n(480)}%;height:${n(600)}%;left:${n(lado / 2 - cx)}%;top:${n(lado / 2 - (top + bottom) / 2)}%">`;
}
export const figura = (k, dias = 14, aire, chico = false) => k === "rafaga" ? rafaga(dias, aire, { chico }) : `<img src="${dibujo(tiene(PERSONAJES, k) ? k : "fuerza")}" alt="" decoding="async">`;

/** Tres gestos por personaje, para lo que se ve grande. `n` elige cuál: el mismo número da siempre el mismo. */
export const POSES = { rafaga: ["corre", "salta", "sienta"], fuerza: ["rompe", "empuja", "descansa"], fuego: ["despega", "vuelta", "frena"], aplauso: ["salta", "festeja", "abrazo"], crack: ["senala", "guina", "cruza"], abrazo: ["levanta", "abre", "duermen"], risa: ["panza", "lagrima", "rueda"] };
export const poseSrc = (k, n = 0) => { const q = Object.hasOwn(POSES, k) ? k : "fuerza"; return `ui/poses/${q}-${POSES[q][Math.abs(Math.trunc(n)) % 3]}.svg`; };
export const pose = (k, n = 0) => `<img class="pose" src="${poseSrc(k, n)}" alt="" decoding="async">`;

/** Personaje elegido; si todavía no eligió, uno fijo que sale de su identificador, igual para todos. */
export function aspecto(look, who = "") {
  if (tiene(PERSONAJES, look?.avatar) && tiene(COLORES, look?.color)) return { avatar: look.avatar, color: look.color };
  let h = 7; for (const c of String(who)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { avatar: PERSONAJES[h % PERSONAJES.length][0], color: COLORES[(h >>> 5) % 3][0] };
}
export function avatar(look, who, clase = "") {
  const a = aspecto(look, who), k = look?.foto && who ? `${who}|${look.foto}` : "", url = look?.url || caras.get(k);
  const chico = /\bsm\b/.test(clase), aro = [7, 30, 60, 90].includes(look?.marco) ? ` aro-${look.marco}` : "";
  return `<span class="cm-av${aro} f-${a.color}${clase ? ` ${clase}` : ""}" aria-hidden="true"><span>${figura(a.avatar, 14, 1.12, chico)}</span>${url ? `<img class="cara" src="${esc(url)}" alt="">` : k ? `<img class="cara" data-cara="${esc(k)}" alt="" hidden>` : ""}</span>`;
}
/** Fotos de perfil ya traídas en esta visita: «persona|versión» → imagen local. Mientras tanto se ve el personaje. */
export const caras = new Map();
/** Para elegir personaje y color; lo usan la bienvenida, «Mi cuenta» y la comunidad. */
export const selector = (a) => `<div class="cm-eli">${PERSONAJES.map(([k, n]) => `<button type="button" data-pj="${k}" aria-pressed="${!a.foto && a.avatar === k}">${avatar({ avatar: k, color: a.color }, "", "gr")}<span>${n}</span></button>`).join("")}</div>
  <div class="cm-colores"${a.foto ? " hidden" : ""} role="group" aria-label="Color de fondo">${COLORES.slice(0, 3).map(([id, n]) => `<button type="button" class="f-${id}" data-fondo="${id}" aria-pressed="${a.color === id}" aria-label="${n}"></button>`).join("")}</div>`;

const TILDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 4.500 4.500L19 7"/></svg>';
const PROPIO = { racha: "hueso", entreno: "palo", semana: "rosa", insignia: "bordo" };
export function insigniaDe(ref) {
  const m = /^com-([a-z]+)-([1-4])$/.exec(ref || ""), x = m && Object.hasOwn(INSIGNIA_COM, m[1]) ? INSIGNIA_COM[m[1]] : null;
  return x ? { nombre: x[1], nivel: ["Bronce", "Plata", "Oro", "Rubí"][m[2] - 1], src: `../assets/v/insignias/comunidad/insignia-${x[0]}-${m[2]}.webp` } : null;
}
/** Tarjeta grande de un logro. Devuelve "" si no hay nada que dibujar. */
export function tarjeta({ kind, ref, color, detail }, { marco = "" } = {}) {
  const f = tiene(COLORES, color) ? color : PROPIO[kind], abre = (c) => `<div class="cm-tar t-${c} f-${f}" ${marco}>`; let m;
  if (kind === "racha" && (m = /^R(\d+)$/.exec(ref || ""))) return `${abre("racha")}${f === "hueso" ? `<img class="arte" src="assets/banners/fase-${Math.min(4, Math.ceil(m[1] / 28)) || 1}.webp" alt="" loading="lazy" decoding="async">` : ""}<span class="num">${m[1]}</span><h3>${m[1] === "1" ? "día" : "días"} de racha</h3><span class="per">${rafaga(+m[1], 1.9)}</span></div>`;
  const l = kind === "entreno" ? leerDetalle(detail) : null;
  if (l && (m = /^S(\d+)-E(\d+)$/.exec(ref || ""))) {
    const g = juntar(l), rec = l.filter((x) => x.record).sort((x, y) => y.kg - x.kg), r = rec[0], series = l.reduce((n, x) => n + x.series, 0), n = (v, a, b) => `${v} ${v === 1 ? a : b}`;
    return `${abre("cuerpo")}<h3>Entreno ${m[2]} hecho</h3><p>Semana ${m[1]} de 13</p>${cuerpo(mejorVista(g), g)}<div class="cm-dat">${!r ? `<div><b>${series}</b><span>${series === 1 ? "serie hecha" : "series hechas"}</span></div>`
      : r.kg ? `<div><b>${String(r.kg).replace(".", ",")} kg</b><span>Récord en ${esc(r.nombre.charAt(0).toLowerCase() + r.nombre.slice(1))}</span></div>` : `<div><b>${rec.length}</b><span>${rec.length === 1 ? `récord, en ${esc(r.nombre.charAt(0).toLowerCase() + r.nombre.slice(1))}` : "récords"}</span></div>`}<span class="ch">${n(l.length, "ejercicio", "ejercicios")}${r ? `, ${n(series, "serie", "series")}` : ""}</span></div></div>`;
  }
  if (kind === "entreno" && (m = /^S(\d+)-E(\d+)$/.exec(ref || ""))) return `${abre("entreno")}<h3>Entreno ${m[2]} hecho</h3><span class="per">${pose("fuerza", m[1] * 3 + +m[2])}</span><div class="pie"><b>Semana ${m[1]} de 13</b><div class="cm-13" aria-hidden="true">${Array.from({ length: 13 }, (_, i) => `<i${i < m[1] - 1 ? ' class="ya"' : i === m[1] - 1 ? ' class="hoy"' : ""}></i>`).join("")}</div></div></div>`;
  if (kind === "semana" && (m = /^S(\d+)$/.exec(ref || ""))) return `${abre("semana")}<span class="cifra" aria-hidden="true">${m[1]}</span><h3>Semana ${m[1]} completa</h3><span class="per">${pose("aplauso", +m[1])}</span><div class="pie cm-7" aria-hidden="true">${`<i>${TILDE}</i>`.repeat(7)}</div></div>`;
  if (kind === "insignia") { const b = insigniaDe(ref); return `${abre("insignia")}<h3>${esc(b?.nombre || "Insignia nueva")}</h3>${b ? `<p>Insignia de ${b.nivel.toLowerCase()}</p>` : ""}<span class="per"><img src="${b?.src || "../assets/v/insignias/insignia-total.webp"}" alt="" decoding="async"></span></div>`; }
  return "";
}
/** Versión chica, para la grilla del perfil. */
export function tarjetita({ kind, ref, color, text }) {
  const f = tiene(COLORES, color) ? color : PROPIO[kind] || "hueso", n = /(\d+)$/.exec(ref || "")?.[1];
  const [t, d] = kind === "racha" ? [`${n} ${n === "1" ? "día" : "días"}`, rafaga(+n, 1.5)] : kind === "entreno" ? [`Entreno ${n}`, figura("fuerza")] : kind === "semana" ? [`Semana ${n}`, figura("aplauso")]
    : kind === "insignia" ? [insigniaDe(ref)?.nombre || "Insignia", `<img src="${insigniaDe(ref)?.src || "../assets/v/insignias/insignia-total.webp"}" alt="" loading="lazy">`] : ["", ""];
  return { clase: `f-${t ? f : "gris"}`, html: t ? `<b>${esc(t)}</b><span class="per">${d}</span>` : `<q>${esc(text)}</q>` };
}
