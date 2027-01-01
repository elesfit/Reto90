/* Textos propios sobre la imagen de una historia: varios, con letra, fondo, color, tamaño y giro.
   Se dibujan siempre con `pintarTexto`, también mientras se escribe: lo que se ve es lo que se guarda. */
const W = 1080, H = 1920, ANCHO = 900, ALTO_LINEA = 1.24;
export const COLORES_TEXTO = [["#FFFFFF", "Blanco"], ["#121212", "Negro"], ["#E53935", "Rojo"], ["#F59E0B", "Dorado"], ["#A3A3A8", "Gris humo"], ["#39FF14", "Verde neón"]];
export const FUENTES = [
  { id: "moderna", nombre: "Moderna", familia: "Poppins", peso: 700, k: .86 },
  { id: "editorial", nombre: "Editorial", familia: "Playfair Display", peso: 700, k: .94, resto: "serif" },
  { id: "tecnica", nombre: "Técnica", familia: "Space Mono", peso: 700, k: .76, resto: "monospace" },
  { id: "deportiva", nombre: "Deportiva", familia: "Oswald", peso: 700, k: 1, mayus: true },
];
export const ESTILOS = ["Sin fondo", "Negro", "Etiqueta", "Fuego"], LADOS = ["center", "left", "right"];
export const LARGO_TEXTO = 120, MAX_TEXTOS = 12, TAM_MIN = 60, TAM_MAX = 260;

export const nuevoTexto = (n = 0) => ({ t: "", x: W / 2, y: 860 + (n % 4) * 90, tam: 104, estilo: 0, color: 0, fuente: 0, lado: 0, giro: 0 });
const entre = (n, a, b) => Math.min(b, Math.max(a, n));
/** Mueve, agranda y gira sin que el texto se pierda fuera de la imagen. Cerca de derecho, queda derecho. */
export function mover(x, { dx = 0, dy = 0, z = 1, giro = 0 }) {
  x.tam = entre(x.tam * z, TAM_MIN, TAM_MAX); x.x = entre(x.x + dx, 40, W - 40); x.y = entre(x.y + dy, 70, H - 70);
  if (giro) { x.libre = (x.libre ?? x.giro) + giro; const vuelta = Math.round(x.libre / (Math.PI / 2)) * Math.PI / 2; x.giro = Math.abs(x.libre - vuelta) < .06 ? vuelta : x.libre; }
}
export const fuenteDe = (x) => FUENTES[x.fuente] || FUENTES[0];
export const letra = (x, px = x.tam) => { const f = fuenteDe(x); return `${f.peso} ${px * f.k}px "${f.familia}", ${f.resto || "sans-serif"}`; };
export const cargarFuentes = () => Promise.all(FUENTES.map((f) => document.fonts?.load(`${f.peso} 40px "${f.familia}"`).catch(() => null)));

export function cortar(medir, t, ancho) {
  const out = []; for (const parrafo of t.split("\n")) { let l = ""; for (let p of parrafo.split(" ")) { while (medir(p) > ancho) { let n = p.length; while (n > 1 && medir(p.slice(0, n)) > ancho) n--; if (l) { out.push(l); l = ""; } out.push(p.slice(0, n)); p = p.slice(n); } const q = l ? l + " " + p : p; if (medir(q) > ancho && l) { out.push(l); l = p; } else l = q; } out.push(l); }
  return out;
}
/** Negro o blanco, lo que mejor se lea sobre ese color. */
const sobre = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150 ? "#121212" : "#fff"; };

/** Dibuja un texto y devuelve la caja que ocupa, sin girar: `{w, h}` alrededor de su centro. */
export function pintarTexto(g, x, t = x?.t.trim()) {
  if (!t) return null; const f = fuenteDe(x), px = x.tam, alto = px * f.k * ALTO_LINEA; g.save(); g.font = letra(x); g.textBaseline = "alphabetic"; g.textAlign = "left";
  const ancho = (s) => g.measureText(s).width, l = cortar(ancho, f.mayus ? t.toUpperCase() : t, ANCHO), anchos = l.map(ancho), w = Math.max(...anchos), h = alto * l.length, lado = LADOS[x.lado] || "center";
  const m = g.measureText("H"), sube = m.fontBoundingBoxAscent ?? px * f.k, baja = m.fontBoundingBoxDescent ?? px * f.k * .25, base = (alto - sube - baja) / 2 + sube;
  const color = (COLORES_TEXTO[x.color] || COLORES_TEXTO[0])[0], desde = (i) => lado === "left" ? -w / 2 : lado === "right" ? w / 2 - anchos[i] : -anchos[i] / 2;
  g.translate(x.x, x.y); g.rotate(x.giro || 0);
  const px2 = alto * .22, py = alto * .06, lleva = x.estilo === 1 || x.estilo === 2;
  if (lleva) { // Una caja por línea, todas en el mismo trazo: donde se tocan no se oscurece.
    g.beginPath(); l.forEach((s, i) => { if (s.trim()) g.roundRect(desde(i) - px2, -h / 2 + alto * i - py, anchos[i] + px2 * 2, alto + py * 2, alto * .26); });
    g.fillStyle = x.estilo === 1 ? "rgba(12,12,16,.74)" : color === "#121212" ? "#fff" : color; g.fill();
  }
  const tinta = x.estilo === 1 ? (x.color === 1 ? "#fff" : color) : x.estilo === 2 ? (color === "#121212" ? color : sobre(color)) : x.estilo === 3 ? "#fff" : color;
  const escribir = () => l.forEach((s, i) => g.fillText(s, desde(i), -h / 2 + alto * i + base)); g.fillStyle = tinta;
  // La sombra del lienzo no sigue la escala: se corrige para que la vista previa y la imagen final salgan iguales.
  const a = g.getTransform(), k = Math.hypot(a.a, a.b), brillo = (c, n, y = 0) => { g.shadowColor = c; g.shadowBlur = n * k; g.shadowOffsetY = y * k; escribir(); };
  if (x.estilo === 3) { const luz = x.color > 2 ? color : "#EF233C"; brillo(luz, px * .62); brillo(luz, px * .34); brillo(luz, px * .12); }
  else if (x.estilo === 0) brillo(x.color === 1 ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.72)", 24, 5);
  else escribir();
  g.restore(); return { w: w + px2 * 2, h: h + py * 2 };
}
/** ¿Ese punto de la imagen cae sobre el texto? Tiene en cuenta el giro y deja un margen para el dedo. */
export function toca(x, caja, px, py, margen = 34) {
  if (!caja) return false; const a = -(x.giro || 0), dx = px - x.x, dy = py - x.y, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a);
  return Math.abs(u) < caja.w / 2 + margen && Math.abs(v) < caja.h / 2 + margen;
}

const ICO = {
  fondo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="15" height="15" rx="4"/><path d="m7.500 16 3-7.500 3 7.500M8.500 13.500h4"/><path class="lleno" d="m19.500 1 .9 2.600L23 4.500l-2.600.9-.9 2.600-.9-2.600L16 4.500l2.600-.9z"/></svg>',
  center: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M5 18h14"/></svg>', left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h14"/></svg>', right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M10 12h10M6 18h14"/></svg>',
  tacho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>',
};
export const TACHO = `<div class="cs-tacho" aria-hidden="true">${ICO.tacho}</div>`;
export const TAMANO = (id) => `<label class="cs-tam" data-tam="${id}"><input type="range" min="${TAM_MIN}" max="${TAM_MAX}" step="2" aria-label="Tamaño del texto"></label>`;
export const EDITOR = `<div class="cs-edit" hidden role="group" aria-label="Escribir sobre la imagen">
  <div class="cs-ops"><button type="button" class="cs-op" data-cs="borrar" aria-label="Borrar este texto">${ICO.tacho}</button><i></i><button type="button" class="cs-op" data-cs="lado"></button><button type="button" class="cs-op" data-cs="estilo" aria-label="Cambiar fondo">${ICO.fondo}</button><i></i><button type="button" class="cs-listo" data-cs="texto-ok">Listo</button></div>
  <div class="cs-campo">${TAMANO("editar")}<div class="cs-hoja"><canvas aria-hidden="true"></canvas><textarea maxlength="${LARGO_TEXTO}" rows="1" aria-label="Texto sobre la imagen" placeholder="Escribí algo" autocomplete="off" spellcheck="false"></textarea></div></div>
  <div class="cs-letras" role="group" aria-label="Tipo de letra">${FUENTES.map((f, i) => `<button type="button" class="cs-chip" data-fuente="${i}" style='font-family:"${f.familia}"'>${f.nombre}</button>`).join("")}</div>
  <div class="cs-colores" role="group" aria-label="Color">${COLORES_TEXTO.map(([c, n], i) => `<button type="button" class="cs-color" data-color="${i}" style="--c:${c}" aria-label="${n}"></button>`).join("")}</div></div>`;

/** El panel para escribir. `abrir(texto, alCerrar)` trabaja sobre una copia; al cerrar entrega el texto o null si quedó vacío. */
export function editorTexto(el) {
  const caja = el.querySelector(".cs-edit"), hoja = caja.querySelector(".cs-hoja"), area = caja.querySelector("textarea"), cv = hoja.querySelector("canvas"), barra = caja.querySelector(".cs-tam input"), vista = window.visualViewport;
  let x = null, alCerrar = null; const AIRE = 44;
  function pintar() {
    if (!x) return; const k = hoja.clientWidth / ANCHO, f = fuenteDe(x), alto = x.tam * f.k * ALTO_LINEA * k, d = Math.min(3, devicePixelRatio || 1); if (!(k > 0)) return;
    Object.assign(area.style, { font: letra(x, x.tam * k), lineHeight: `${alto}px`, textAlign: LADOS[x.lado], textTransform: f.mayus ? "uppercase" : "none" });
    const g = cv.getContext("2d"); g.font = letra(x); const lineas = cortar((s) => g.measureText(s).width, f.mayus ? area.value.toUpperCase() : area.value, ANCHO), h = Math.max(1, lineas.length) * alto;
    area.style.height = `${h}px`; cv.width = Math.round((hoja.clientWidth + AIRE * 2) * d); cv.height = Math.round((h + AIRE * 2) * d); cv.style.width = `${hoja.clientWidth + AIRE * 2}px`; cv.style.height = `${h + AIRE * 2}px`;
    // El bloque va centrado por dentro; a la izquierda y a la derecha se apoya en el borde del campo, como el cursor.
    g.font = letra(x); const real = Math.max(0, ...lineas.map((s) => g.measureText(s).width)), corre = [0, -1, 1][x.lado] * (ANCHO - real) / 2;
    g.setTransform(k * d, 0, 0, k * d, 0, 0); if (area.value.trim()) pintarTexto(g, { ...x, x: ANCHO / 2 + AIRE / k + corre, y: (h / 2 + AIRE) / k, giro: 0 }, area.value);
    barra.value = String(x.tam); caja.querySelector('[data-cs="lado"]').innerHTML = ICO[LADOS[x.lado]]; caja.querySelector('[data-cs="lado"]').setAttribute("aria-label", `Alinear. Ahora, ${["al centro", "a la izquierda", "a la derecha"][x.lado]}`);
    caja.querySelector('[data-cs="estilo"]').setAttribute("aria-label", `Cambiar fondo. Ahora, ${ESTILOS[x.estilo].toLowerCase()}`);
    caja.querySelectorAll("[data-color]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.color === x.color))); caja.querySelectorAll("[data-fuente]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.fuente === x.fuente)));
  }
  // Los controles quedan justo arriba del teclado.
  const acomodar = () => { if (!x) return; const r = el.getBoundingClientRect(); caja.style.top = `${vista ? Math.max(0, vista.offsetTop - r.top) : 0}px`; caja.style.height = `${vista ? Math.min(r.height, vista.height) : r.height}px`; pintar(); };
  vista?.addEventListener("resize", acomodar); vista?.addEventListener("scroll", acomodar); addEventListener("resize", acomodar);
  area.addEventListener("input", pintar); barra.addEventListener("input", () => { if (x) { x.tam = +barra.value; pintar(); } });
  // Tocar un control no baja el teclado. Tocar el fondo termina, como en Instagram.
  caja.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) e.preventDefault(); });
  caja.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) { if (e.target.closest(".cs-campo") && !e.target.closest(".cs-hoja,.cs-tam")) cerrar(true); return; }
    if (b.dataset.color) x.color = +b.dataset.color; else if (b.dataset.fuente) x.fuente = +b.dataset.fuente;
    else if (b.dataset.cs === "estilo") x.estilo = (x.estilo + 1) % ESTILOS.length; else if (b.dataset.cs === "lado") x.lado = (x.lado + 1) % LADOS.length;
    else if (b.dataset.cs === "borrar") { area.value = ""; cerrar(true); return; } else if (b.dataset.cs === "texto-ok") { cerrar(true); return; }
    pintar();
  });
  function cerrar(guardar) { if (!x) return; const hecho = { ...x, t: area.value.trim() }; x = null; caja.hidden = true; area.blur(); alCerrar(guardar, guardar && hecho.t ? hecho : null); }
  return {
    abierto: () => !!x, cerrar,
    abrir(texto, fin) { x = { ...texto }; alCerrar = fin; area.value = x.t; caja.hidden = false; area.focus(); area.setSelectionRange(area.value.length, area.value.length); acomodar(); void cargarFuentes().then(pintar); },
    quitar() { vista?.removeEventListener("resize", acomodar); vista?.removeEventListener("scroll", acomodar); removeEventListener("resize", acomodar); },
  };
}
