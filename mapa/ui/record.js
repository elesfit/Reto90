/* Aviso de récord en el momento. Va arriba para no tapar el descanso ni la serie que sigue. */
import { rafaga } from "./personajes.js";
import { sonar } from "./sonidos.js";
let el = null, t = 0;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function cerrarRecord() { clearTimeout(t); if (el) { el.classList.remove("on"); el.inert = true; } }
export function avisarRecord({ ejercicio, valor, unidad, antes, dias = 0 }) {
  if (!el) {
    el = document.createElement("div"); el.id = "record"; el.innerHTML = '<div role="status"></div><button type="button" aria-label="Cerrar el aviso de récord"></button>';
    document.body.append(el); el.lastChild.addEventListener("click", cerrarRecord);
  }
  clearTimeout(t); el.classList.remove("on"); el.inert = false;
  // La llama crece con la racha; de 14 para arriba se le ve bien la cara en este tamaño.
  el.firstChild.innerHTML = `<strong>¡Récord!</strong><b>${esc(valor)}<small>${esc(unidad)}</small></b><span>${esc(ejercicio)}. Antes, ${esc(antes)}</span><i aria-hidden="true">${rafaga(Math.max(14, dias), 1.5)}</i>`;
  void el.offsetWidth; el.classList.add("on"); sonar("record");
  try { navigator.vibrate?.([20, 50, 40]); } catch { /* sin vibración */ }
  t = setTimeout(cerrarRecord, 5000);
}
export const recordAbierto = () => !!el?.classList.contains("on");
