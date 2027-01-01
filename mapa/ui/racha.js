import "./rafaga.js";
import { etapa, etapas, fija as rafagaSrc, nivelDe } from "./rafaga/rafi.js";

export { etapa, nivelDe, rafagaSrc };
export const rafagaImg = (st, chica = true) => `<img class="raf-img" src="${rafagaSrc(st, chica)}" alt="" width="34" height="34" decoding="async">`;
const ALTO = { 0: 244, 1: 247, 3: 250, 7: 262, 14: 268, 21: 276, 30: 290, 60: 306, 75: 320, 90: 336 };
export const rafagaCard = st => ({ src: rafagaSrc(st), alto: ALTO[etapa(st)] });

/** Los diez niveles de Rafi: los que ya viste, el de hoy y los que faltan. */
export function nivelesRafi(racha, mejor) {
  const hoy = nivelDe(racha), tope = nivelDe(Math.max(racha, mejor));
  return `<ol class="rk-niv">${etapas.map((d, i) => { const n = i + 1, visto = n <= tope;
    return `<li class="${n === hoy ? "hoy" : visto ? "" : "falta"}"${n === hoy ? ' aria-current="true"' : ""}><img src="${rafagaSrc(d, true)}" alt="" width="48" height="52" loading="lazy" style="--k:${(.46 + i * .06).toFixed(2)}"><b>${n}</b><small>${d ? `${d} ${d === 1 ? "día" : "días"}` : "Inicio"}</small></li>`; }).join("")}</ol>`;
}

/** Cómo está la racha hoy. `cuentaDesde(j)`: si algún día después de j ya sumó. En peligro: a la tarde y sin entrenar un día de entreno. */
export function estadoRacha({ racha, reservas, extras = [], pos, cuentaDesde, hoyFalta, hora }) {
  if (!racha) return { estado: "apagada" };
  const cuidada = [...reservas.filter((j) => j !== null), ...extras].sort((a, b) => a - b).pop();
  if (cuidada !== undefined && pos - cuidada <= 3 && !cuentaDesde(cuidada)) return { estado: "escudo", dia: cuidada };
  return { estado: hoyFalta && hora >= 18 ? "peligro" : "encendida" };
}

let hero = null;
export function montarRafaga(el, st) {
  hero?.destroy();
  hero = el ? globalThis.mountRafaga(el, { dias: st }) : null;
}

/** Festejo a pantalla completa. Devuelve cómo cerrarlo, o null si el celular no lo soporta. */
export function festejarRafaga({ st, days, regalo = null, alCerrar, alCompartir }) {
  if (!globalThis.HTMLDialogElement?.prototype.showModal) return null;
  const desde = Math.max(0, st - 1), raf = globalThis.mountRafaga(document.createElement("div"), { dias: desde });
  raf.celebrar(desde);
  const dialog = document.querySelector("dialog.rf-fiesta[open]"), seguir = dialog?.querySelector(".rf-fin button");
  if (!seguir) { raf.destroy(); return null; }
  let abierto = true;
  const cerrar = () => { if (!abierto) return false; abierto = false; raf.destroy(); return true; };
  // «Seguir», Escape y el botón Atrás del celular terminan en este evento.
  dialog.addEventListener("close", () => { if (cerrar()) alCerrar(); });
  seguir.id = "sc-continue";
  // Los días salen de la racha real: puede haber descansos en el medio.
  dialog.querySelector(".rf-semana").innerHTML = days.map((d) => `<span class="${d.done ? "hecho" : ""}">${d.label}</span>`).join("") + (regalo ? `<span class="rf-regalo">${regalo.texto}<img src="${regalo.src}" alt="Regalo de la semana"></span>` : "");
  const compartir = document.createElement("button");
  compartir.type = "button"; compartir.id = "sc-share"; compartir.className = "rf-compartir"; compartir.textContent = "Compartir mi racha";
  compartir.addEventListener("click", () => { if (!seguir.disabled && cerrar()) alCompartir(); });
  seguir.after(compartir);
  return cerrar;
}
