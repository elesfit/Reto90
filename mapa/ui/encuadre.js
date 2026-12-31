/* Fotos antes de subirlas: se ven al instante, se encuadran con el dedo y viajan livianas.
   Sin red ni guardado: eso lo hace comunidad.js. */

const LADO_BASE = 2160, entre = (n, a, b) => Math.min(b, Math.max(a, n));
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** Qué parte de la foto entra en un marco de esa proporción. `x` e `y` van de 0 a 1 y `z` es cuánto se acercó. */
export function region(ancho, alto, razon, { x = 0.5, y = 0.5, z = 1 } = {}) {
  const w = Math.min(ancho, alto * razon) / z, h = w / razon;
  return { x: (ancho - w) * x, y: (alto - h) * y, w, h };
}

/** Lee el archivo una sola vez y lo deja chico en memoria: la foto original de la cámara no se vuelve a abrir. */
async function reducir(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
  try {
    const k = Math.min(1, LADO_BASE / Math.max(bmp.width, bmp.height)), c = lienzo(bmp.width * k, bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); return c;
  } finally { bmp.close?.(); }
}

/** Lo que guarda el borrador. La vista previa sale del archivo elegido; la reducción corre aparte. */
export function prepararFoto(file) {
  if (!file || !/^image\//.test(file.type || "")) throw new Error("no es imagen");
  const foto = { file, url: "", modo: "llenar", marco: { x: 0.5, y: 0.5, z: 1 }, base: reducir(file) };
  foto.base.catch(() => {}); return foto;
}
export const verFoto = (foto) => (foto.url ||= URL.createObjectURL(foto.file));
export function soltarFoto(foto) { if (foto?.url) { URL.revokeObjectURL(foto.url); foto.url = ""; } }

/**
 * Achica la imagen (lado mayor 1080 px, calidad 0,82) y la vuelve a codificar, sin los datos de ubicación de la cámara.
 * Sale en JPEG y no en WebP porque el servidor y su control de fotos aceptan solo JPEG, hasta 350 KB.
 */
export async function compressImage(origen, { max = 1080, limit = 300 * 1024, quality = 0.82, razon = 0, marco } = {}) {
  const c = origen instanceof Blob ? await reducir(origen) : origen;
  const r = razon ? region(c.width, c.height, razon, marco) : { x: 0, y: 0, w: c.width, h: c.height };
  let lado = max, q = quality;
  for (let i = 0; i < 8; i++) {
    const k = Math.min(1, lado / Math.max(r.w, r.h)), s = lienzo(r.w * k, r.h * k), g = s.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = "high"; g.drawImage(c, r.x, r.y, r.w, r.h, 0, 0, s.width, s.height);
    const blob = await new Promise((ok) => s.toBlob(ok, "image/jpeg", q));
    if (blob && blob.size <= limit) return blob;
    if (q > 0.62) q -= 0.1; else lado = Math.round(lado * 0.8);
  }
  throw new Error("foto grande");
}

/** Mueve y acerca la foto dentro del marco: un dedo arrastra, dos acercan; con teclado, flechas y + o −. */
export function montarEncuadre(caja, img, foto) {
  const dedos = new Map(), m = foto.marco; let s = 1;
  const pinta = () => {
    const W = caja.clientWidth, H = caja.clientHeight, n = img.naturalWidth; if (!n || !H) return;
    const r = region(n, img.naturalHeight, W / H, m); s = W / r.w;
    img.style.width = `${n * s}px`; img.style.height = `${img.naturalHeight * s}px`; img.style.transform = `translate(${-r.x * s}px,${-r.y * s}px)`;
  };
  const mover = (dx, dy) => {
    const sx = img.naturalWidth * s - caja.clientWidth, sy = img.naturalHeight * s - caja.clientHeight;
    if (sx > 1) m.x = entre(m.x - dx / sx, 0, 1); if (sy > 1) m.y = entre(m.y - dy / sy, 0, 1); pinta();
  };
  const acercar = (k) => { m.z = entre(m.z * k, 1, 3); pinta(); };
  const distancia = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  caja.addEventListener("pointerdown", (e) => { if (e.target.closest("button,label,textarea,.pu-menu")) return; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { caja.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ } });
  caja.addEventListener("pointermove", (e) => {
    const p = dedos.get(e.pointerId); if (!p) return;
    const antes = dedos.size > 1 ? distancia() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (dedos.size > 1) acercar(distancia() / (antes || 1)); else mover(dx, dy);
  });
  for (const n of ["pointerup", "pointercancel"]) caja.addEventListener(n, (e) => dedos.delete(e.pointerId));
  caja.addEventListener("wheel", (e) => { e.preventDefault(); acercar(e.deltaY < 0 ? 1.08 : 1 / 1.08); }, { passive: false });
  caja.addEventListener("keydown", (e) => {
    if (e.target !== caja) return; const f = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[e.key];
    if (f) { e.preventDefault(); mover(...f); } else if (e.key === "+" || e.key === "-") { e.preventDefault(); acercar(e.key === "+" ? 1.15 : 1 / 1.15); }
  });
  if (img.complete) pinta(); img.addEventListener("load", pinta); new ResizeObserver(pinta).observe(caja);
}
