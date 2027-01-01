// Rafi salta: sale al completar la semana y al llegar a la meta de pasos. Una vez y se va; no tapa ni frena nada.
export const SALTO = "assets/rafi/salto.webp";
const DURA = 3900;
let puesto = null;
export async function rafiSalta() {
  if (puesto || typeof document === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const img = puesto = new Image(); img.className = "rafi-salta"; img.alt = ""; img.setAttribute("aria-hidden", "true");
  let url = ""; const quitar = () => { img.remove(); if (url) URL.revokeObjectURL(url); puesto = null; };
  try {
    // Una dirección nueva por vez: si no, el navegador no vuelve a empezar la animación.
    const r = await fetch(SALTO); if (!r.ok) throw Error("sin dibujo");
    url = URL.createObjectURL(await r.blob()); img.src = url; await img.decode();
    document.body.append(img); setTimeout(quitar, DURA); return true;
  } catch { quitar(); return false; }
}
