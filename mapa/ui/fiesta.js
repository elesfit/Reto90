/* Lo que da vida a los paneles de premio: brasas que suben, título por palabras, premio que sigue al dedo,
   números que corren y Rafi que salta al tocarlo. Sin librerías y quieto con movimiento reducido. */
import { avisoRafi } from "./aviso-rafi.js";
import { vibrar } from "./vibrar.js";
import { caraRafi } from "./vistas-racha.js";

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const FUEGO = ["#E6454D", "#FF5722", "#FFA726", "#ffffff"], ORO = ["#F59E0B", "#FFC65C"];

/** Un punto de luz por color: se apaga en varios pasos hasta cero, sin anillo. */
const PUNTOS = new Map();
function punto(color) {
  if (color.length === 4) color = color.replace(/[^#]/g, "$&$&");
  if (PUNTOS.has(color)) return PUNTOS.get(color);
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), l = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  [[0, 1], [.1, .92], [.2, .5], [.36, .2], [.56, .07], [.78, .015], [1, 0]].forEach(([p, a]) => l.addColorStop(p, color + Math.round(a * 255).toString(16).padStart(2, "0")));
  g.fillStyle = l; g.fillRect(0, 0, 64, 64); PUNTOS.set(color, c); return c;
}

/** Brasas en un lienzo detrás del contenido. Se apaga solo cuando el panel se va. */
function brasas(el, colores) {
  const c = document.createElement("canvas"), x = c.getContext("2d"); c.className = "fs-brasas"; c.setAttribute("aria-hidden", "true"); const fondo = el.querySelector(".rf-fondo"); if (fondo) fondo.after(c); else el.prepend(c);
  if (!x) return () => {};
  let w = 0, h = 0, antes = 0; const k = Math.min(2, devicePixelRatio || 1), P = [];
  const medir = () => { w = el.clientWidth; h = el.clientHeight; c.width = w * k; c.height = h * k; };
  const nacer = (p = {}) => Object.assign(p, { x: Math.random() * w, y: h + 12, vx: 0, vy: -(20 + Math.random() * 38), r: .8 + Math.random() * 2.6, f: Math.random() * 6.3, v: 1, baja: .07 + Math.random() * .06, c: Math.random() < .5 ? ORO[Math.floor(Math.random() * 2)] : colores[Math.floor(Math.random() * 2)], sube: true });
  medir(); for (let i = 0; i < 16; i++) { const p = nacer(); p.y = Math.random() * h; p.v = Math.random(); P.push(p); }
  function paso(t) {
    if (!el.isConnected) return; requestAnimationFrame(paso);
    const d = Math.min(.05, (t - antes) / 1000); antes = t; if (document.hidden || !(d > 0)) return;
    if (el.clientWidth !== w || el.clientHeight !== h) medir();
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.globalCompositeOperation = "lighter";
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.v -= p.baja * d; if (!p.sube) { p.vy += 210 * d; p.vx *= 1 - 1.3 * d; } p.x += (p.vx + Math.sin(t / 700 + p.f) * 12) * d; p.y += p.vy * d;
      if (p.v <= 0) { if (p.sube) nacer(p); else P.splice(i, 1); continue; }
      // Las que flotan aparecen y se van de a poco, y se apagan antes del tercio de arriba: ahí va el texto.
      const a = p.sube ? Math.min(1, (1 - p.v) * 9, p.v * 2.2) * Math.min(1, Math.max(0, (p.y / h - .33) * 5)) * .85 : Math.min(1, p.v * 1.5);
      const r = p.r * 4.6; x.globalAlpha = a; x.drawImage(punto(p.c), p.x - r, p.y - r, r * 2, r * 2);
    }
  }
  requestAnimationFrame((t) => { antes = t; paso(t); });
  return (ex, ey, n = 34) => { for (let i = 0; i < n && P.length < 190; i++) { const a = Math.random() * 6.3, v = 90 + Math.random() * 300; P.push({ x: ex, y: ey, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: 1.3 + Math.random() * 2.8, f: a, v: 1, baja: .55 + Math.random() * .5, c: colores[i % colores.length] }); } };
}

/** El título entra palabra por palabra. El texto que se lee y se copia no cambia. */
export function titular(nodo, texto = nodo.textContent) {
  if (nodo.dataset.fs === texto) return; nodo.dataset.fs = texto; nodo.replaceChildren();
  texto.split(" ").forEach((p, i) => { if (i) nodo.append(" "); const s = document.createElement("span"); s.className = "fs-pal"; s.style.setProperty("--i", i); s.textContent = p; nodo.append(s); });
}
/** Un número corre hasta su valor. Respeta lo que lo rodea: «2 de 3» corre el 2. */
export function contar(nodo, { desde = 0, dura = 900, espera = 0, alLlegar } = {}) {
  const final = nodo.textContent, m = /^[\d.]+/.exec(final), hasta = m ? +m[0].replaceAll(".", "") : 0;
  if (!hasta || quieto()) { alLlegar?.(); return; }
  const resto = final.slice(m[0].length); let t0 = 0; nodo.setAttribute("aria-label", final);
  const poner = (n) => { nodo.textContent = Math.round(n).toLocaleString("es-AR") + resto; }; poner(desde);
  setTimeout(() => requestAnimationFrame(function paso(t) {
    if (!nodo.isConnected) return; t0 ||= t; const p = Math.min(1, (t - t0) / dura); poner(desde + (hasta - desde) * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(paso); else { nodo.textContent = final; nodo.removeAttribute("aria-label"); alLlegar?.(); }
  }), espera);
}

/**
 * Enciende un panel de premio. `escena` es lo que se puede tocar; `inclina`, el premio que sigue al dedo.
 * Devuelve `estallar()`, que tira brasas desde el centro de la escena.
 */
export function encender(el, { escena, inclina, colores = FUEGO } = {}) {
  if (!el || quieto()) return () => {};
  const tirar = brasas(el, colores), sitio = () => (typeof escena === "string" ? el.querySelector(escena) : escena) || el;
  const estallar = (x, y, n) => { const r = el.getBoundingClientRect(), s = sitio().getBoundingClientRect(); tirar(x ?? s.left + s.width / 2 - r.left, y ?? s.top + s.height / 2 - r.top, n); };
  el.addEventListener("click", (e) => {
    const s = sitio(); if (!s.contains(e.target) || e.target.closest("button,a")) return; const r = el.getBoundingClientRect();
    estallar(e.clientX - r.left, e.clientY - r.top, 20); vibrar(12); s.classList.remove("fs-salta"); void s.offsetWidth; s.classList.add("fs-salta");
  });
  el.addEventListener("pointermove", (e) => {
    const p = inclina && el.querySelector(inclina); if (!p) return;
    p.style.setProperty("--ry", `${((e.clientX / innerWidth - .5) * 34).toFixed(1)}deg`); p.style.setProperty("--rx", `${((.5 - e.clientY / innerHeight) * 24).toFixed(1)}deg`);
  }, { passive: true });
  return estallar;
}

/** Panel de logro suelto, con Rafi y lo que lleve puesto. Devuelve cómo cerrarlo, o null sin ventanas nativas. */
export function logro({ titulo, bajada = "", arte = "", cara = "risa", puesto = null, boton = "Continuar", alCerrar = () => {} }) {
  if (typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return null;
  const el = document.createElement("dialog"); el.className = "rg-ap salta fs-logro"; el.setAttribute("aria-label", titulo);
  el.innerHTML = `<div class="rg-in"><h2></h2><p class="rg-sub"></p><div class="rg-esc"><i class="rg-luz"></i><span class="fs-premio fs-arte"></span><span class="fs-rafi">${caraRafi(cara, puesto)}</span></div><div class="rg-acts"><button type="button" class="sc-go"></button></div></div>`;
  el.querySelector(".rg-sub").textContent = bajada; el.querySelector(".sc-go").textContent = boton; if (arte) { const i = new Image(); i.alt = ""; i.src = arte; el.querySelector(".fs-arte").append(i); } else el.classList.add("solo-rafi");
  let cerrado = false; const cerrar = () => { if (cerrado) return; cerrado = true; if (el.open) el.close(); el.remove(); alCerrar(); };
  document.body.append(el); titular(el.querySelector("h2"), titulo); const estallar = encender(el, { escena: ".rg-esc", inclina: ".fs-arte" });
  el.querySelector(".sc-go").addEventListener("click", cerrar); el.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });
  el.showModal(); vibrar([30, 50, 40]); setTimeout(estallar, 420); return cerrar;
}

/** Para usar desde cualquier archivo, también los que no son módulos. */
globalThis.ElesfitMotion = Object.freeze({
  haptic: (ms = 15) => vibrar(ms),
  toast: ({ title = "", message = "", type } = {}) => avisoRafi(document.querySelector("#toast"), [title, message].filter(Boolean).join(". "), { success: "logro", streak: "racha", warning: "error", info: "info" }[type]),
  achievement: ({ title, subtitle, image, outfit, onClose } = {}) => logro({ titulo: title, bajada: subtitle, arte: image, puesto: outfit, alCerrar: onClose }),
  animateNumber: (nodo, desde, hasta, dura) => { nodo.textContent = Number(hasta).toLocaleString("es-AR"); contar(nodo, { desde, dura }); },
});
