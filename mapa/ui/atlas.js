/* Atlas muscular: el mismo cuerpo por capas de las rutinas y las tarjetas. Tocás un músculo y ves qué
   ejercicios del reto lo trabajan. Reemplaza al modelo 3D: abre al instante y no descarga nada pesado. */
import { RUTINA_MUSCULOS } from "../data/rutina-musculos.js";
import { MUSCULO, cuerpo, encender, nombres } from "./cuerpo.js";

export const ZONAS = [["Torso", ["chest", "shoulders", "biceps", "triceps", "forearms", "traps", "lats", "middle back", "neck"]], ["Zona media", ["abdominals", "lower back"]], ["Piernas", ["glutes", "quadriceps", "hamstrings", "adductors", "abductors", "calves"]]];
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ejercicios del reto que trabajan un músculo, sin repetir nombres: primero los que lo tienen como principal. */
export function ejerciciosDe(musculo, lugar = "gym") {
  const vistos = new Map();
  for (const rutina of Object.values(RUTINA_MUSCULOS)) for (const [nombre, a, b] of rutina[lugar] || []) {
    const directo = a.includes(musculo); if (!directo && !b.includes(musculo)) continue;
    if (!vistos.has(nombre) || (directo && !vistos.get(nombre).directo)) vistos.set(nombre, { nombre, a, b, directo });
  }
  return [...vistos.values()].sort((x, y) => y.directo - x.directo);
}
export const musculosDe = ({ routine, slot, context, label }) => { const x = RUTINA_MUSCULOS[routine]?.[context]?.[slot]; return x && (!label || x[0] === label) ? { nombre: x[0], a: x[1], b: x[2] } : null; };

/** Músculo → hace cuántos días lo trabajaste como principal. `sesiones`: [{ dias, rutina, lugar }], hasta 7 días atrás. */
export function trabajados(sesiones) {
  const m = {};
  for (const { dias, rutina, lugar } of sesiones) for (const [, a] of RUTINA_MUSCULOS[rutina]?.[lugar] || []) for (const g of a) if (dias >= 0 && dias <= 7 && !(m[g] <= dias)) m[g] = dias;
  return m;
}
export const haceCuanto = (d) => d === 0 ? "Hoy" : d === 1 ? "Ayer" : `Hace ${d} días`;

const W = 122, H = 238; // las capas en chico alcanzan para saber qué músculo se tocó
const alfas = new Map();
async function alfa(img) {
  if (!alfas.has(img.src)) alfas.set(img.src, (async () => { await img.decode(); const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; })());
  return alfas.get(img.src);
}
/** El músculo bajo el dedo; si cae al lado, el más cercano dentro de un margen chico. */
async function tocado(vista, ev) {
  const r = vista.getBoundingClientRect(), px = Math.round((ev.clientX - r.left) / r.width * W), py = Math.round((ev.clientY - r.top) / r.height * H);
  const capas = await Promise.all([...vista.querySelectorAll("[data-g]")].map(async (i) => [i.dataset.g, await alfa(i)]));
  for (let radio = 0; radio <= 9; radio += 1) for (let y = py - radio; y <= py + radio; y += 1) for (let x = px - radio; x <= px + radio; x += 1) {
    if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== radio || x < 0 || y < 0 || x >= W || y >= H) continue;
    const hit = capas.find(([, d]) => d[(y * W + x) * 4 + 3] > 60); if (hit) return hit[0];
  }
  return null;
}

export function montarAtlas(box, { lugar = "gym", desde = null, sesiones = null, alElegir = () => {} } = {}) {
  const todos = Object.keys(MUSCULO), ult = trabajados(sesiones || []); let lista = [];
  const cuando = (m) => !sesiones ? "" : `<p class="at-cu-do">${m in ult ? `Lo trabajaste ${haceCuanto(ult[m]).toLowerCase()}.` : "Sin trabajo directo en los últimos 7 días."}</p>`;
  box.innerHTML = `<h1 class="pf-title">Atlas muscular</h1>
    <div class="at-cu espera">${[["front", "Frente"], ["back", "Espalda"]].map(([v, n]) => `<figure data-vista="${v}">${cuerpo(v, {}, todos)}<figcaption>${n}</figcaption></figure>`).join("")}</div>
    <div class="at-zo" data-noswipe role="group" aria-label="Músculos">${ZONAS.flatMap(([, l]) => l).map((g) => `<button type="button" class="at-ch" data-m="${g}" aria-pressed="false">${mayus(MUSCULO[g])}</button>`).join("")}</div>
    <div class="at-in" role="status"></div>`;
  const info = box.querySelector(".at-in");
  // El cuerpo entra entero: los músculos no se ven antes que la silueta.
  const cu = box.querySelector(".at-cu"), listo = () => cu.classList.remove("espera");
  Promise.allSettled([...cu.querySelectorAll(".musc img:first-child")].map((i) => i.decode())).then(listo); setTimeout(listo, 1500);
  const marcar = (g, m = null) => { encender(box.querySelector(".at-cu"), g); box.querySelectorAll("[data-m]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === m)));
    // El nombre elegido queda a la vista en la fila, también cuando se tocó en el cuerpo.
    const fila = box.querySelector(".at-zo"), b = m && fila.querySelector(`[data-m="${m}"]`); if (b) fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
  function musculo(m) {
    lista = ejerciciosDe(m, lugar); marcar({ a: [m], b: [] }, m);
    const fila = (x, i) => `<button type="button" data-e="${i}">${x.nombre}</button>`, dir = lista.filter((x) => x.directo), ayuda = lista.filter((x) => !x.directo), grupo = (t, l) => l.length ? `<h3>${t}</h3><div class="at-ej">${l.map((x) => fila(x, lista.indexOf(x))).join("")}</div>` : "";
    info.innerHTML = `<h2>${mayus(MUSCULO[m])}</h2>${cuando(m)}${lista.length ? `${grupo("Lo trabajás con", dir)}${grupo(dir.length ? "También ayuda en" : "Ayuda en", ayuda)}` : "<p>En tu rutina no hay un ejercicio que lo tenga como objetivo.</p>"}`;
    alElegir(m);
  }
  function ejercicio(x) {
    marcar(x); info.innerHTML = `<h2>${x.nombre}</h2><p>Trabaja <b>${nombres(x.a)}</b>.${x.b.length ? ` ${x.b.length === 1 ? "Ayuda" : "Ayudan"} ${nombres(x.b)}.` : ""}</p>`;
  }
  box.onclick = async (e) => {
    const m = e.target.closest("[data-m]"), ej = e.target.closest("[data-e]"), v = e.target.closest("[data-vista]");
    if (m) musculo(m.dataset.m); else if (ej) { ejercicio(lista[+ej.dataset.e]); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
    else if (v) { const g = await tocado(v.querySelector(".musc"), e).catch(() => null); if (g) musculo(g); }
  };
  const x = desde && musculosDe(desde);
  const dias = [...new Set(Object.values(ult))].sort((p, q) => p - q);
  if (!desde && dias.length) {
    marcar({ a: todos.filter((g) => ult[g] === dias[0]), b: todos.filter((g) => g in ult && ult[g] !== dias[0]) });
    info.innerHTML = `<h2>Lo que trabajaste</h2><ul class="at-dias">${dias.map((d, i) => `<li><i class="${i ? "b" : "a"}"></i><span><b>${haceCuanto(d)}</b><small>${mayus(nombres(todos.filter((g) => ult[g] === d)))}</small></span></li>`).join("")}</ul><p>Según las sesiones que marcaste. Tocá un músculo para ver sus ejercicios.</p>`;
  } else if (x) ejercicio(x); else info.innerHTML = `<p>${desde ? "No tenemos los músculos de ese ejercicio. " : ""}Tocá un músculo en el cuerpo o elegí su nombre.</p>`;
}
