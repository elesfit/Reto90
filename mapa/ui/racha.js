/* Ráfaga en la app. El dibujo y la animación viven en rafaga.js, que se reemplaza entero
   cuando hay una versión nueva; acá está solo lo que la conecta con la racha real. */
import "./rafaga.js";

// Día en que empieza cada etapa y alto del dibujo dentro de su cuadro de 520.
const ALTO = { 0: 143, 1: 108, 7: 151, 14: 198, 30: 264, 60: 339, 90: 433 };
export const etapa = (st) => Object.keys(ALTO).map(Number).filter((d) => d <= st).pop() ?? 0;
export const rafagaSrc = (st, chica = false) => `ui/rafaga/dia-${etapa(st)}${chica ? "-chica" : ""}.svg`;
/** Dibujo quieto para lugares chicos: no gasta batería. */
export const rafagaImg = (st) => `<img class="raf-img" src="${rafagaSrc(st, true)}" alt="" width="34" height="34" decoding="async">`;
/** Para la imagen de compartir. Las etapas chicas se agrandan hasta un límite. */
export const rafagaCard = (st) => ({ src: rafagaSrc(st), alto: Math.max(190, ALTO[etapa(st)]) });

let hero = null;
/** Ráfaga viva en «Mi racha». Se frena sola cuando no se ve. */
export function montarRafaga(el, st) { hero?.destroy(); hero = null; if (!el) return;
  // Las primeras etapas son chiquitas: se acercan para que se vea la cara.
  el.style.setProperty("--cerca", Math.min(1.7, Math.max(0.86, 230 / ALTO[etapa(st)])).toFixed(2)); hero = globalThis.mountRafaga(el, { dias: st }); }

/** Festejo a pantalla completa. Devuelve cómo cerrarlo, o null si el celular no lo soporta. */
export function festejarRafaga({ st, days, alCerrar, alCompartir }) {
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
  dialog.querySelector(".rf-semana").innerHTML = days.map((d) => `<span class="${d.done ? "hecho" : ""}">${d.label}</span>`).join("");
  const compartir = document.createElement("button");
  compartir.type = "button"; compartir.id = "sc-share"; compartir.className = "rf-compartir"; compartir.textContent = "Compartir mi racha";
  compartir.addEventListener("click", () => { if (!seguir.disabled && cerrar()) alCompartir(); });
  seguir.after(compartir);
  return cerrar;
}
