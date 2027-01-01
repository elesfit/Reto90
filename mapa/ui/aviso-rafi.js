/* Aviso corto con Rafi: una tarjeta oscura arriba, y su cara según lo que pasó. */
const CARAS = { logro: "risa", racha: "celebra", error: "triste", falta: "guino", info: "calma" };
const src = (c) => c === "celebra" ? "assets/rafi/celebra.webp" : `ui/rafaga/fijas/cara-${c}.webp`;
/** Qué tono lleva un texto si nadie lo indica. */
export function tonoAviso(texto) {
  const t = String(texto);
  if (/^(No (se )?pud|Sensor no|Ya hay|Esta edición)|no disponible|todavía no|ya cerró/i.test(t)) return "error";
  if (/^(Complet|Anotá|Marcá|Escribí tu|Se marca)/i.test(t) && !/complet[ao]!/i.test(t)) return "falta";
  if (/podio|racha|insignia|^Ganaste|^Abriste|complet[ao]!|Buenísimo/i.test(t)) return "racha";
  if (/^Listo|guardad[ao]|Copiado|copiado|recuperado|activ[ao]/i.test(t)) return "logro";
  return "info";
}
let reloj;
// Deslizar hacia arriba lo cierra antes.
function deslizable(caja) {
  if (caja.dataset.desliza) return; caja.dataset.desliza = "si"; let y0 = null;
  const soltar = (e) => { if (y0 === null) return; const sube = y0 - e.clientY; y0 = null; caja.style.transition = caja.style.transform = ""; if (sube > 18) { clearTimeout(reloj); caja.classList.remove("on"); } };
  caja.addEventListener("pointerdown", (e) => { y0 = e.clientY; caja.setPointerCapture?.(e.pointerId); });
  caja.addEventListener("pointermove", (e) => { if (y0 === null) return; caja.style.transition = "none"; caja.style.transform = `translate(-50%,${Math.min(0, e.clientY - y0)}px)`; });
  caja.addEventListener("pointerup", soltar); caja.addEventListener("pointercancel", soltar);
}
export function avisoRafi(caja, texto, tono = tonoAviso(texto)) {
  if (!caja) return; deslizable(caja);
  const img = document.createElement("img"), p = document.createElement("span");
  img.src = src(CARAS[tono] || CARAS.info); img.alt = ""; img.width = 44; img.height = 54; p.textContent = texto;
  caja.replaceChildren(img, p); caja.dataset.tono = tono;
  caja.classList.remove("on"); void caja.offsetWidth; caja.classList.add("on");
  // Los textos largos quedan más tiempo.
  clearTimeout(reloj); reloj = setTimeout(() => caja.classList.remove("on"), Math.min(5200, Math.max(2600, String(texto).length * 55)));
}
