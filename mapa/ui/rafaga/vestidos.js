// Viste los dibujos quietos de Rafi: el `<canvas data-puesto>` que va después de una `<img>` la reemplaza con la ropa puesta.
// Si el celular puede leer la animación cuadro por cuadro, la llama sigue viva. Si no, queda un cuadro quieto bien vestido.
import { PUESTOS, atrasSrc, dibujarVestido, puestaSrc } from "./puestos.js";

const artes = new Map(), peliculas = new Map(), vivos = new Map();
const imagen = (src) => { const im = new Image(); im.decoding = "async"; im.src = src; return im; };
/** Las dos capas de una prenda, o nada si no existe. */
export function arteDe(id) {
  if (typeof id !== "string" || !Object.hasOwn(PUESTOS, id)) return null;
  if (!artes.has(id)) { const atras = atrasSrc(id); artes.set(id, { frente: imagen(puestaSrc(id)), atras: atras ? imagen(atras) : null }); }
  return artes.get(id);
}
const lista = (arte) => Promise.all([arte.frente.decode(), arte.atras?.decode()]);

// Los 72 cuadros de un dibujo animado. Los chicos quedan guardados; los grandes se leen sobre la marcha.
function pelicula(nombre) {
  if (!peliculas.has(nombre)) peliculas.set(nombre, (async () => {
    if (typeof ImageDecoder === "undefined") return null;
    const r = await fetch(`ui/rafaga/vivas/${nombre}.webp`); if (!r.ok) return null;
    const lector = new ImageDecoder({ data: await r.arrayBuffer(), type: "image/webp" }); await lector.tracks.ready;
    const guardados = [], chico = nombre.startsWith("chico-");
    return { async cuadro(i) { if (guardados[i]) return guardados[i]; const { image } = await lector.decode({ frameIndex: i }); const mapa = await createImageBitmap(image); image.close(); if (chico) guardados[i] = mapa; return mapa; }, suelta(b) { if (!chico) b.close(); } };
  })().catch(() => { peliculas.delete(nombre); return null; }));
  return peliculas.get(nombre);
}

let reloj = 0;
function latir(ms) {
  reloj = 0; const i = Math.floor(ms / 1000 * 24) % 72;
  for (const [c, v] of vivos) {
    if (!c.isConnected) { vivos.delete(c); continue; }
    if (v.ocupado || v.ultimo === i || document.hidden) continue; v.ocupado = true;
    v.peli.cuadro(i).then((b) => { v.pintar(b, i); v.peli.suelta(b); v.ultimo = i; v.ocupado = false; }, () => vivos.delete(c));
  }
  if (vivos.size) reloj = requestAnimationFrame(latir);
}

/** Empieza a vestir todo lo que aparezca en la página. */
export function vigilarVestidos(doc = document) {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)"), sinDatos = () => quieto.matches || navigator.connection?.saveData;
  async function vestir(c) {
    const { puesto: id, dibujo: nombre } = c.dataset, foto = c.previousElementSibling, arte = arteDe(id); if (!arte || foto?.localName !== "img") return;
    foto.dataset.quieta = ""; const ctx = c.getContext("2d"), e = nombre.startsWith("chico-") ? 2 : 1.5; if (!ctx) return;
    const pintar = (de, i) => {
      const W = c.width / 1.5, H = c.height / 1.5; if (!dibujarVestido(ctx, arte, id, nombre, i, (x, px, py, k) => x.drawImage(de, px, py, W / e * k, H / e * k), { margen: [W * .25, H * .3], esc: e })) return;
      foto.style.visibility = "hidden"; c.dataset.listo = "";
    };
    // La foto fija es el cuadro 8 del ciclo.
    const base = imagen(`${/^(alerta|celebra|enfocado)$/.test(nombre) ? "assets/rafi" : "ui/rafaga/fijas"}/${nombre}.webp`);
    try { await Promise.all([lista(arte), base.decode()]); } catch { return; } if (!c.isConnected) return; pintar(base, 8);
    if (sinDatos()) return; const peli = await pelicula(nombre); if (!peli || !c.isConnected || !c.hasAttribute("data-a-la-vista")) { c.dataset.espera = ""; return; }
    vivos.set(c, { peli, pintar, ultimo: -1, ocupado: false }); reloj ||= requestAnimationFrame(latir);
  }
  const vista = new IntersectionObserver((es) => { for (const { target: c, isIntersecting } of es) { c.toggleAttribute("data-a-la-vista", isIntersecting); if (!isIntersecting) vivos.delete(c); else if (!vivos.has(c)) vestir(c); } }, { rootMargin: "60px" });
  const revisar = (n) => { if (n.nodeType !== 1) return; if (n.matches("canvas[data-puesto]")) vista.observe(n); else n.querySelectorAll("canvas[data-puesto]").forEach((c) => vista.observe(c)); };
  new MutationObserver((cs) => { for (const c of cs) c.addedNodes.forEach(revisar); }).observe(doc.body, { childList: true, subtree: true }); revisar(doc.body);
}
