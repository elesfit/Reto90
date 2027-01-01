/* Editor de imágenes para compartir (1080 × 1920, formato historia).
   Todo se dibuja en el celular: la foto elegida vive solo en memoria, no se sube ni se guarda. */
import { capasCuerpo, mejorVista } from "./cuerpo.js";
import { EDITOR, MAX_TEXTOS, TACHO, TAMANO, cargarFuentes, editorTexto, mover, nuevoTexto, pintarTexto, toca } from "./texto-historia.js";
import { vibrar } from "./vibrar.js";
const W = 1080, H = 1920, M = 72, IN = W - M * 2;
const RED = "#E6454D", DEEP = "#A13036", GREY = "#8C8C8C", SOFT = "#C9C9C9";
export const HANDLE = "@elesfit.ar";
const BASE = "../assets/v/app/";
export const FONDOS = [["fase", "Tu fase"], ["luz", "Obsidiana"], ["gym", "Gimnasio", BASE + "training.webp"], ["cima", "Montaña", BASE + "route-mountains.webp"]];
// Diseños por tipo de logro. El primero es el que se ve al abrir.
// Las tres plantillas van primero en todos; después, lo propio de cada logro.
export const PLANTILLAS = ["glass", "editorial", "neon"];
export const DISENOS = {
  entreno: [...PLANTILLAS, "kilos", "boleta"],
  racha: [...PLANTILLAS, "anillo"],
  progreso: [...PLANTILLAS, "anillo", "mapa"],
  insignia: [...PLANTILLAS],
  semana: [...PLANTILLAS, "anillo"],
  fase: ["jefe", ...PLANTILLAS],
  graduacion: ["diploma", ...PLANTILLAS, "anillo"],
};
const NOMBRE = { glass: "Vidrio", editorial: "Editorial", neon: "Fuego", diploma: "Diploma", kilos: "Músculos", anillo: "90 días", jefe: "Fase", boleta: "Boleta", mapa: "Mapa" };

const font = (g, w, px, f = "Oswald") => { g.font = `${w} ${px}px ${f}, sans-serif`; };
const put = (g, t, x, y, color = "#fff", align = "left") => { g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
/** Tamaño de letra para que un texto ocupe un ancho, con techo. */
export function fitSize(measure, width, max) { const at100 = measure(100); return at100 > 0 ? Math.min(max, Math.floor(width / at100 * 100)) : max; }
const fit = (g, t, width, max, w = 700, f) => { const px = fitSize((s) => { font(g, w, s, f); return g.measureText(t).width; }, width, max); font(g, w, px, f); return px; };
const cut = (g, t, width) => { if (g.measureText(t).width <= width) return t; while (t.length > 3 && g.measureText(t + "…").width > width) t = t.slice(0, -1); return t.trim() + "…"; };

/** Encuadre de la foto: cubre siempre todo el fondo, aunque se la arrastre de más. */
export function frame(iw, ih, { zoom = 1, x = 0, y = 0 } = {}, w = W, h = H) {
  const z = Math.min(4, Math.max(1, zoom)), k = Math.max(w / iw, h / ih) * z, dw = iw * k, dh = ih * k;
  const lx = (dw - w) / 2, ly = (dh - h) / 2, cx = Math.min(lx, Math.max(-lx, x)), cy = Math.min(ly, Math.max(-ly, y));
  return { zoom: z, x: cx || 0, y: cy || 0, dx: (w - dw) / 2 + cx, dy: (h - dh) / 2 + cy, dw, dh };
}

function shade(g, y0, a0, y1, a1) { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(0,0,0,${a0})`); q.addColorStop(1, `rgba(0,0,0,${a1})`); g.fillStyle = q; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }
function glow(g, x, y, r, a) { const q = g.createRadialGradient(x, y, 10, x, y, r); q.addColorStop(0, `rgba(230,69,77,${a})`); q.addColorStop(1, "rgba(230,69,77,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H); }

/** Obsidiana: base casi negra, foco suave desde arriba, resplandor carmesí y dorado, y brasas quietas lejos del texto. */
function atmosfera(g) {
  const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, "#0B0B10"); base.addColorStop(.55, "#09090D"); base.addColorStop(1, "#12080B"); g.fillStyle = base; g.fillRect(0, 0, W, H);
  halo(g, W / 2, -60, 900, 1150, "255,240,226", .13); halo(g, W / 2, 1000, 900, 900, "220,38,38", .3); halo(g, W / 2, 1060, 520, 520, "245,158,11", .12);
  brasas(g, 16, 700, 1860);
}
function halo(g, x, y, rx, ry, rgb, a) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [k, v] of [[0, 1], [.25, .72], [.5, .36], [.75, .1], [.9, .02], [1, 0]]) q.addColorStop(k, `rgba(${rgb},${a * v})`);
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
}
// Siempre en el mismo lugar: lo que se ve es lo que se guarda.
function brasas(g, n, y0, y1) {
  for (let i = 0; i < n; i++) { const y = y0 + (i * 617 + 90) % (y1 - y0), x = y > 1280 && y < 1690 ? (i % 2 ? 1046 : 30) : (i * 397 + 130) % 1000 + 40, r = 3 + i * 7 % 6, c = i % 2 ? "245,158,11" : "239,68,68"; halo(g, x, y, r * 5, r * 5, c, .4); g.fillStyle = `rgba(${i % 2 ? "255,214,130" : "255,140,120"},.9)`; g.beginPath(); g.arc(x, y, r * .7, 0, 7); g.fill(); }
}
// El anillo va sobre la atmósfera: el paisaje le saca lectura.
const EN_NEGRO = ["anillo"];
function background(g, s, design) {
  g.fillStyle = "#09090D"; g.fillRect(0, 0, W, H);
  const im = s.photo || (s.back && !(s.deFase && EN_NEGRO.includes(design)) ? s.back : null);
  if (!im) { atmosfera(g); return; }
  const f = s.photo ? frame(im.width, im.height, s.view) : frame(im.naturalWidth, im.naturalHeight); g.drawImage(im, f.dx, f.dy, f.dw, f.dh);
  const q = g.createLinearGradient(0, 0, 0, H); for (const [k, a] of [[0, .62], [.14, .3], [.28, .05], [.5, .05], [.68, .42], [.84, .78], [1, .9]]) q.addColorStop(k, `rgba(5,5,8,${a})`); g.fillStyle = q; g.fillRect(0, 0, W, H);
}
let logo = null;
function brand(g, y = 292) { if (logo) g.drawImage(logo, M, y - 46, 119, 58); else { font(g, 700, 44); put(g, "ELESFIT", M, y); } font(g, 500, 34, "Poppins"); put(g, HANDLE, W - M, y - 6, "#fff", "right"); }
/** Un renglón centrado o a la izquierda que se achica para entrar. */
const linea = (g, t, y, { px = 100, w = 600, color = "#fff", f, x = M, align = "left", ancho = IN } = {}) => { fit(g, t, ancho, px, w, f); put(g, t, x, y, color, align); };
const texto = (g, t, y, o = {}) => { font(g, 400, 38, "Poppins"); put(g, cut(g, t, IN), o.x ?? M, y, SOFT, o.align || "left"); };
const COLOR_DIA = { ok: "#fff", hoy: "#FF303B", part: GREY, miss: "rgba(140,140,140,.42)", fut: "rgba(140,140,140,.26)" };
function stats(g, list, y, { x = M, w = IN } = {}) {
  const cw = w / list.length;
  list.forEach(([v, l], i) => { const px = x + i * cw; if (i) { g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(px, y - 74, 2, 118); }
    const at = px + (i ? 30 : 0); font(g, 700, 76); put(g, String(v), at, y); font(g, 400, 29, "Poppins"); put(g, cut(g, l, cw - 36), at, y + 44, SOFT); });
}

const draw = {
  // Minimalista: la foto manda y los datos van en un vidrio abajo.
  glass(g, d, s) {
    marca(g, d); const sueltos = datosDe(d), x = M - 16, w = IN + 32, p = 52, y1 = 1640, h = 452, y = y1 - h;
    protagonistaDe(g, d, s, 800, 560);
    vidrio(g, x, y, w, h, 56);
    font(g, 500, 34, "Poppins"); put(g, cut(g, d.sub || d.kicker, w - p * 2), x + p, y + 68, SOFT);
    linea(g, d.title, y + 186, { px: 102, w: 700, x: x + p, ancho: w - p * 2 });
    g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x + p, y + 222, w - p * 2, 2);
    stats(g, sueltos, y + 318, { x: x + p, w: w - p * 2 }); pieDe(g, d, y1 - 34, x + p, x + w - p);
  },
  // Revista: una cifra o un nombre enorme, una línea de datos y el sello de Rafi.
  editorial(g, d, s) {
    marca(g, d, false); const grande = d.big && /^[\d.]+$/.test(d.big), base = 1420;
    if (!s.photo) protagonistaDe(g, d, s, 660, 430);
    if (!grande) {
      const filas = renglones(d.title), alto = filas.length === 1 ? 330 : filas.length === 2 ? 270 : 200; let y = base;
      for (const f of [...filas].reverse()) { const px = fit(g, f, IN, alto); conSombra(g, () => put(g, f, M - px * .03, y)); y -= px * 1.02; }
      linea(g, d.sub, base + 84, { px: 58, color: "#FF5A62" });
    } else {
      const px = fit(g, d.big, IN - (d.big.length < 3 ? 250 : 0), 640); conSombra(g, () => put(g, d.big, M - px * .04, base - 10)); linea(g, d.unit, base + 112, { px: 116, color: "#FF5A62" });
    }
    if (s.flame && (s.photo || d.badge)) sello(g, s.flame, W - M - 96, 470);
    g.fillStyle = "#E53935"; g.fillRect(M, base + 140, 120, 8);
    const fila = datosDe(d).filter(([v]) => !grande || String(v) !== d.big).map(([v, l]) => `${v} ${l}`).join("  ·  "); font(g, 500, 36, "Poppins"); fit(g, fila, IN, 36, 500, "Poppins"); put(g, fila, M, base + 206);
    if (d.fecha) { g.save(); g.translate(W - 34, base - 20); g.rotate(-Math.PI / 2); font(g, 500, 28, "Poppins"); put(g, d.fecha, 0, 0, "rgba(255,255,255,.8)"); g.restore(); }
  },
  // Marco encendido de carmesí a dorado, con brasas al pie.
  neon(g, d, s) {
    halo(g, W / 2, 1900, 900, 560, "220,38,38", .5); halo(g, W / 2, 1940, 620, 360, "245,158,11", .34); brasas(g, 18, 1180, 1880);
    const q = g.createLinearGradient(0, 40, 0, H - 40); q.addColorStop(0, "#F59E0B"); q.addColorStop(.35, "#EF4444"); q.addColorStop(.75, "#DC2626"); q.addColorStop(1, "#FFB84D");
    g.save(); g.lineJoin = "round"; const marco = () => { g.beginPath(); g.roundRect(44, 44, W - 88, H - 88, 76); g.stroke(); }; g.strokeStyle = q;
    // Capas de luz a mano: el desenfoque de sombras cambia con la escala y se vería distinto al guardar.
    for (const [an, a] of [[64, .05], [44, .08], [28, .13], [16, .25]]) { g.lineWidth = an; g.globalAlpha = a; marco(); } g.globalAlpha = 1; g.lineWidth = 7; marco(); g.strokeStyle = "rgba(255,244,230,.85)"; g.lineWidth = 2.5; marco(); g.restore();
    marca(g, d); const c = { x: W / 2, align: "center", ancho: IN - 40 };
    if (s.photo) { if (s.flame) flame(g, s.flame, W / 2, 1210, 250); } else protagonistaDe(g, d, s, 810, 600);
    const grande = d.big && /^[\d.]+$/.test(d.big); conSombra(g, () => linea(g, grande ? `${d.big} ${d.unit}` : d.title, 1372, { ...c, px: 142, w: 700 }), "rgba(220,38,38,.95)", 46);
    font(g, 500, 36, "Poppins"); put(g, cut(g, d.sub || d.kicker, IN - 40), W / 2, 1436, "#fff", "center");
    const l = datosDe(d), cw = (IN - 40) / l.length; l.forEach(([v, e], i) => { const x = M + 20 + cw * (i + .5); if (i) { g.fillStyle = "rgba(255,190,130,.4)"; g.fillRect(x - cw / 2, 1490, 2, 104); } font(g, 700, 74); put(g, String(v), x, 1556, "#fff", "center"); font(g, 400, 29, "Poppins"); put(g, cut(g, e, cw - 24), x, 1598, SOFT, "center"); });
    pieDe(g, d, 1668, M + 20, W - M - 20);
  },
  // 90 marcas reales, una por día, con Rafi en el centro.
  anillo(g, d, s) {
    shade(g, 0, .55, 460, 0); if (s.photo || s.back) { g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, 0, W, H); } brand(g);
    const cx = W / 2, cy = 870; g.save(); g.translate(cx, cy); g.lineCap = "round"; g.lineWidth = 13;
    d.days.forEach((v, j) => { g.save(); g.rotate((j / 90) * Math.PI * 2); g.strokeStyle = COLOR_DIA[v] || COLOR_DIA.fut; g.beginPath(); g.moveTo(0, -(v === "ok" || v === "hoy" ? 350 : 382)); g.lineTo(0, -440); g.stroke(); g.restore(); }); g.restore();
    if (s.flame) flame(g, s.flame, cx, cy + 170, 400);
    linea(g, d.llenos, 1470, { x: cx, align: "center" }); texto(g, "Cada marca es un día del reto.", 1530, { x: cx, align: "center" });
  },
  // Nombre y totales. No es el resultado del reto: no lleva puesto ni puntaje.
  diploma(g, d, s) {
    g.fillStyle = s.photo ? "rgba(0,0,0,.66)" : "rgba(0,0,0,.5)"; g.fillRect(0, 0, W, H); brand(g);
    g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.roundRect(M, 350, IN, 1240, 56); g.stroke();
    if (s.flame) flame(g, s.flame, W / 2, 770, 340);
    const c = { x: W / 2, align: "center", ancho: IN - 110 };
    linea(g, "Diploma", 880, { ...c, px: 58, color: SOFT }); linea(g, d.nombre, 990, { ...c, px: 116, w: 700 });
    font(g, 400, 36, "Poppins"); put(g, "Completó los 90 días del Reto ELESFIT 90", W / 2, 1052, "#fff", "center");
    d.filas.forEach(([v, l], i) => { const y = 1160 + i * 88; g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(M + 56, y - 60, IN - 112, 2); font(g, 400, 34, "Poppins"); put(g, l, M + 56, y, SOFT); font(g, 700, 56); put(g, v, W - M - 56, y + 4, "#fff", "right"); });
  },
  // La foto arriba; abajo lo que levantó y qué hizo.
  kilos(g, d, s) {
    shade(g, 0, .6, 430, 0); shade(g, 1230, .9, 620, 0); shade(g, H, .97, 1230, .9); brand(g);
    const rows = d.lines.slice(0, 5), y = 1560 - rows.length * 62, [u, ...r] = d.unit.split(" "); let px = fit(g, d.big, 700, 300); put(g, d.big, M, y - 130); const w = g.measureText(d.big).width; font(g, 600, Math.max(64, px * .34)); put(g, u, M + w + 24, y - 130);
    // Los músculos que trabajó y Rafi festejando, en el lugar libre de arriba.
    const alto = Math.min(620, y - 130 - px * .8 - 400), dos = alto > 300;
    if (s.cuerpo) (dos && !s.photo ? ["front", "back"] : [s.cuerpo.mejor]).forEach((v, i) => { const im = s.cuerpo[v], w = alto * im.width / im.height; g.drawImage(im, s.photo ? W - M - w : M + i * (w + 34), 360, w, alto); });
    if (s.flame && dos) { const cx = s.photo ? M + 130 : 830; flame(g, s.flame, cx, 360 + alto - 64, s.photo ? 210 : 330); font(g, 600, 34, "Poppins"); put(g, `${d.stats[1][0]} ${d.stats[1][1]}`, cx, 360 + alto, "#fff", "center"); }
    texto(g, [r.join(" "), d.sub].filter(Boolean).join(" · "), y - 66); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(M, y - 28, IN, 2);
    rows.forEach(([a, b], i) => { const at = y + 34 + i * 62; font(g, 600, 32, "Poppins"); const bw = g.measureText(b).width; put(g, b, W - M, at, "#fff", "right"); font(g, 400, 32, "Poppins"); put(g, cut(g, a, IN - bw - 40), M, at); });
  },
  jefe(g, d, s) {
    shade(g, 0, .6, 460, 0); shade(g, 1640, .95, 900, 0); shade(g, H, .97, 1640, .95); foco(g, W / 2, 1180); brand(g);
    if (s.badge) { badge(g, s.badge, W / 2, 780, 600); }
    const oro = g.createLinearGradient(0, 1130, 0, 1260); oro.addColorStop(0, "#fff0b8"); oro.addColorStop(.55, "#f2b632"); oro.addColorStop(1, "#c98a1c");
    linea(g, "¡JEFE DERROTADO!", 1250, { px: 132, w: 700, x: W / 2, align: "center", color: oro }); linea(g, d.sub, 1335, { px: 60, x: W / 2, align: "center" }); texto(g, d.title, 1400, { x: W / 2, align: "center" });
    if (d.stats) stats(g, d.stats, 1560);
  },
  // Los 90 días reales de la persona, sobre vidrio oscuro.
  mapa(g, d, s) {
    shade(g, 0, .6, 460, 0); shade(g, H, .95, 700, 0); brand(g);
    const px = 850, gap = 12, c = (IN - 88 - gap * 12) / 13, h = c * 7 + gap * 6;
    font(g, 700, 230); put(g, d.day[0], M, px - 80); const w = g.measureText(d.day[0]).width; font(g, 600, 62); put(g, d.day[1], M + w + 28, px - 80, RED);
    g.fillStyle = "rgba(0,0,0,.62)"; g.beginPath(); g.roundRect(M, px, IN, h + 88, 44); g.fill(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2; g.stroke();
    d.days.forEach((v, j) => { const x = M + 44 + Math.floor(j / 7) * (c + gap), y = px + 44 + j % 7 * (c + gap); g.save();
      g.fillStyle = v === "hoy" ? RED : v === "ok" ? "#fff" : v === "part" ? GREY : v === "miss" ? "rgba(140,140,140,.4)" : "rgba(140,140,140,.17)";
      if (v === "hoy") { g.shadowColor = RED; g.shadowBlur = 40; } g.beginPath(); g.roundRect(x, y, c, c, 13); g.fill(); g.restore(); });
    stats(g, d.stats, px + h + 212);
  },
  // Ticket con lo que hizo. El dibujo de barras son sus 90 días.
  boleta(g, d, s) {
    if (!s.photo) glow(g, W / 2, 900, 900, .35); else { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, W, H); }
    const rows = d.lines.slice(0, 7), w = 760, h = 760 + rows.length * 58, x = -w / 2, p = 54;
    g.save(); g.translate(W / 2, 930); g.rotate(-.045); g.translate(0, -h / 2);
    g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 70; g.shadowOffsetY = 34; g.fillStyle = "#F4F4F4"; g.beginPath(); g.moveTo(x, 0); const n = 20, z = w / n;
    for (let i = 0; i < n; i++) { g.lineTo(x + z * (i + .5), 16); g.lineTo(x + z * (i + 1), 0); } for (let i = n; i > 0; i--) { g.lineTo(x + z * i, h); g.lineTo(x + z * (i - .5), h - 16); } g.lineTo(x, h); g.fill(); g.restore();
    const L = x + p, R = -x - p, ink = "#121212", mut = "#555", rule = (y) => { g.save(); g.strokeStyle = "#999"; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.restore(); };
    font(g, 700, 60); put(g, "RETO ELESFIT 90", 0, 116, ink, "center"); font(g, 500, 29, "Poppins"); put(g, cut(g, d.kicker, w - p * 2), 0, 166, mut, "center"); put(g, cut(g, d.sub, w - p * 2), 0, 206, mut, "center"); rule(240);
    let y = 296; for (const [a, b] of rows) { font(g, 600, 29, "Poppins"); const bw = g.measureText(b).width; put(g, b, R, y, ink, "right"); font(g, 400, 29, "Poppins"); put(g, cut(g, a, w - p * 2 - bw - 28), L, y, ink); y += 58; }
    rule(y - 14); y += 62; font(g, 700, 50); put(g, "TOTAL", L, y, ink); put(g, `${d.big} ${d.unit}`, R, y, DEEP, "right"); y += 56;
    for (const [v, l] of d.stats.slice(1)) { font(g, 400, 29, "Poppins"); put(g, l, L, y, mut); font(g, 600, 29, "Poppins"); put(g, String(v), R, y, ink, "right"); y += 46; }
    y += 6; const bw = (w - p * 2) / 90; d.days.forEach((v, j) => { g.fillStyle = v === "hoy" ? RED : v === "ok" ? ink : v === "part" ? "#8C8C8C" : "#D2D2D2"; g.fillRect(L + j * bw, y, bw * .62, 92); });
    font(g, 500, 27, "Poppins"); put(g, `${d.day[0]} ${d.day[1]}`, L, y + 136, mut); put(g, HANDLE, R, y + 136, ink, "right"); g.restore();
  },
};
// Luz de reflector que baja hasta el piso.
function foco(g, cx, piso) { for (let i = 0; i < 12; i++) { const a = 30 + i * 9, b = 120 + i * 32, q = g.createLinearGradient(0, 0, 0, piso); q.addColorStop(0, "rgba(255,210,200,.006)"); q.addColorStop(.7, "rgba(230,69,77,.042)"); q.addColorStop(1, "rgba(230,69,77,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(cx - a, 0); g.lineTo(cx + a, 0); g.lineTo(cx + b, piso); g.lineTo(cx - b, piso); g.fill(); } }
function badge(g, im, cx, cy, size) { const k = size / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 50; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore(); }
const datosDe = (d) => (d.stats || d.filas || []).slice(0, 3);
/** Parte un nombre en hasta tres renglones parejos. */
export function renglones(t) { const p = t.split(" "), n = Math.min(3, p.length, Math.ceil(t.length / 9)), out = []; for (let i = n; i > 0; i--) { const meta = p.join(" ").length / i; let l = p.shift(); while (p.length > i - 1 && (l + " " + p[0]).length <= meta + 2) l += " " + p.shift(); out.push(l); } if (p.length) out[out.length - 1] += " " + p.join(" "); return out; }
function conSombra(g, pintar, color = "rgba(0,0,0,.55)", blur = 34) { const k = g.getTransform().a; g.save(); g.shadowColor = color; g.shadowBlur = blur * k; g.shadowOffsetY = color.startsWith("rgba(0") ? 8 * k : 0; pintar(); g.restore(); }
/** Arriba: marca y racha de hoy. La racha sale solo si hay. */
function marca(g, d, conHandle) {
  if (logo) g.drawImage(logo, M, 236, 119, 58); else { font(g, 700, 44); put(g, "ELESFIT", M, 284); }
  if (d.st > 0 && conHandle !== false) { const t = `${d.st} ${d.st === 1 ? "día" : "días"} de racha`; font(g, 600, 32, "Poppins"); const w = g.measureText(t).width + 102; vidrio(g, W - M - w, 228, w, 74, 37); g.fillStyle = "#FF6A3D"; g.save(); g.translate(W - M - w + 42, 265); llamita(g); g.restore(); font(g, 600, 32, "Poppins"); put(g, t, W - M - 30, 276, "#fff", "right"); }
  else { font(g, 500, 34, "Poppins"); put(g, HANDLE, W - M, 278, "#fff", "right"); }
}
const llamita = (g) => { g.beginPath(); g.moveTo(2, -24); g.bezierCurveTo(6, -10, 20, -4, 18, 10); g.bezierCurveTo(16, 26, -16, 26, -18, 10); g.bezierCurveTo(-19, 0, -10, -2, -10, -12); g.bezierCurveTo(-4, -8, 2, -14, 2, -24); g.fill(); };
function pieDe(g, d, y, x0, x1) { font(g, 400, 28, "Poppins"); if (d.fecha) put(g, d.fecha, x0, y, SOFT); put(g, HANDLE, x1, y, "#fff", d.fecha ? "right" : "right"); }
/** Sin foto, el lugar del medio es de la insignia o de Rafi. */
function protagonistaDe(g, d, s, cy, alto) { if (s.photo) return; if (d.badge && s.badge) badge(g, s.badge, W / 2, cy, alto); else if (s.flame) flame(g, s.flame, W / 2, cy + alto * .5, alto); }
function sello(g, f, x, y) { vidrio(g, x - 96, y - 96, 192, 192, 96); g.save(); g.strokeStyle = "#E53935"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 96, 0, 7); g.stroke(); g.restore(); flame(g, f, x, y + 66, 138); }
/** Vidrio: lo que hay detrás se achica y se vuelve a agrandar. Así se ve igual en todos los teléfonos y a cualquier escala. */
function vidrio(g, x, y, w, h, r) {
  const k = g.getTransform().a, b = lienzoDe(w / 30, h / 30), c = lienzoDe(w / 12, h / 12);
  for (const q of [b, c]) { const e = q.getContext("2d"); e.imageSmoothingQuality = "high"; if (q === b) e.drawImage(g.canvas, x * k, y * k, w * k, h * k, 0, 0, b.width, b.height); else e.drawImage(b, 0, 0, c.width, c.height); }
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(c, x, y, w, h); g.fillStyle = "rgba(15,15,20,.45)"; g.fillRect(x, y, w, h);
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, "rgba(255,255,255,.09)"); q.addColorStop(.5, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x, y, w, h); g.restore();
  g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke();
}
const lienzoDe = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(2, Math.round(w)), height: Math.max(2, Math.round(h)) });

// Rafi en la etapa de la persona, apoyada en `bottom` y con alto `h`.
function flame(g, { im, alto }, cx, bottom, h) { const k = h / alto; g.drawImage(im, cx - 240 * k, bottom - 508 * k, 480 * k, 600 * k); }

/** Lo que ocupa cada texto, medido al dibujarlo. */
const cajas = new WeakMap();
export function paintCard(canvas, design, data, scene, scale = 1) {
  const w = Math.round(W * scale), h = Math.round((scene.piloto?.alto ?? H) * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const g = canvas.getContext("2d"); g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingQuality = "high"; g.textBaseline = "alphabetic";
  if (scene.piloto) return scene.piloto.pintar(g, design, data, scene);
  background(g, scene, design); draw[design](g, data, scene);
  for (const x of scene.textos || []) cajas.set(x, pintarTexto(g, x));
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
/** El cuerpo base en gris grafito (#27272a de promedio), igual que el Atlas y las tarjetas de la comunidad. */
function grafito(g, w, h) {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, ((p[i] * .213 + p[i + 1] * .715 + p[i + 2] * .072) * .36 - 128) * 1.35 + 128); p[i] = p[i + 1] = v; p[i + 2] = v + 3; }
  g.putImageData(d, 0, 0);
}
/** Frente y espalda con los músculos trabajados encendidos. */
async function dibujarCuerpo(m) {
  if (!m.a.length) return null;
  const vista = async (v) => { const capas = capasCuerpo(v, m), ims = await Promise.all(capas.map((c) => load(c.src))), c = document.createElement("canvas"); c.width = ims[0].naturalWidth; c.height = ims[0].naturalHeight; const g = c.getContext("2d"); ims.forEach((im, i) => { g.globalAlpha = capas[i].luz; g.drawImage(im, 0, 0); if (!i) grafito(g, c.width, c.height); }); return c; };
  const [front, back] = await Promise.all([vista("front"), vista("back")]); return { front, back, mejor: mejorVista(m) };
}
let current = null, lastBack = "fase";
export const pilotoLocal = () => typeof location !== "undefined" &&
  ["localhost","127.0.0.1","[::1]"].includes(location.hostname) &&
  new URLSearchParams(location.search).get("plantillas") === "1";

export const studioOpen = () => !!current;
export function closeStudio() { if (!current) return false; current(); return true; }

const ICO = { chispa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/><path d="M12 8v8M8 12h8"/></svg>', muro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v11H5zM5 19h14"/></svg>' };
/** `publicar(blob, {chispa})` aparece solo si la persona puede publicar. `listo(blob, estado)` cambia el botón por «Usar esta imagen»: lo pide la comunidad,
   que después puede volver a abrir el mismo diseño pasando ese `estado` en `inicial`. */
/** `make({kilos})` devuelve los datos; así «Mostrar kilos» rehace la imagen sin duplicar cuentas. */
export function openStudio({ type, make, share, plantillas = null, publicar = null, listo = null, inicial = {}, toast = () => {} }) {
  closeStudio();
  const back = document.activeElement, el = document.createElement("div"), list = DISENOS[type];
  let design = list.includes(inicial.design) ? inicial.design : list[0], kilos = true, data = make({ kilos }), raf = 0, dead = false;
  const scene = { photo: null, back: null, deFase: false, fase: null, badge: null, flame: null, cuerpo: null, view: { zoom: 1, x: 0, y: 0 }, textos: (inicial.textos || []).map((x) => ({ ...x })) }; let archivo = inicial.foto || null;
  el.className = "cs"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Compartir"); el.tabIndex = -1;
  el.innerHTML = `<header class="cs-top"><h2>Compartir</h2><button type="button" class="cs-x" data-cs="close" aria-label="Cerrar">×</button></header>
    <div class="cs-stage"><canvas class="cs-cv" role="img" aria-label="Vista previa de la imagen" tabindex="0"></canvas><button type="button" class="cs-aa" data-cs="texto" aria-label="Agregar texto sobre la imagen">Aa</button><i class="cs-marco" hidden></i>${TAMANO("elegido")}${TACHO}<p class="cs-tip">Tocá para cambiar el estilo</p></div>
    <div class="cs-zoom" hidden><label for="cs-z">Acercar foto</label><input type="range" id="cs-z" min="1" max="4" step="0.02" value="1"></div>
    <div class="cs-row cs-designs" role="group" aria-label="Diseño">${list.map((k) => `<button type="button" data-design="${k}" aria-pressed="${k === design}"><canvas></canvas><span>${NOMBRE[k]}</span></button>`).join("")}</div>
    <div class="cs-row cs-backs" role="group" aria-label="Fondo"><label class="cs-chip cs-mine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg><span>Usar mi foto</span><input type="file" accept="image/*" class="cs-file"></label>${FONDOS.map(([k, t]) => `<button type="button" class="cs-chip" data-back="${k}" aria-pressed="false">${t}</button>`).join("")}${data.kilos ? '<button type="button" class="cs-chip" data-cs="kilos" aria-pressed="true">Mostrar kilos</button>' : ""}</div>
    <div class="cs-end"><div class="cs-ir"><button type="button" class="sc-go" data-cs="share">${listo ? "Usar esta imagen" : "Compartir"}</button>${publicar && !listo ? `<button type="button" class="cs-pub" data-cs="chispa">${ICO.chispa}Chispa</button><button type="button" class="cs-pub" data-cs="muro">${ICO.muro}Muro</button>` : ""}</div><p class="cs-tag">Mencioná a <b>${HANDLE}</b> así la vemos.<button type="button" data-cs="copy">Copiar</button></p></div>
    ${EDITOR}`;
  if (pilotoLocal() &&
      ["entreno", "racha", "semana"].includes(type)) {
    const prueba = document.createElement("button");
    prueba.type = "button";
    prueba.className = "cs-chip";
    prueba.textContent = "Piloto PNG";
    el.querySelector(".cs-designs").append(prueba);
    prueba.style.minHeight = prueba.style.minWidth = "44px";
    const disponible = () => {
      if (type === "entreno") return true;
      const datos = make({ kilos:false, piloto:true });
      return type === "racha" ? datos.st > 0 : datos.sesiones?.length > 0;
    };
    prueba.disabled = !disponible();
    prueba.onclick = async () => {
      prueba.disabled = true;
      try {
        const { abrirPiloto } = await import("./piloto-plantillas.js");
        const permiso = plantillas?.();
        const destinos = permiso && (listo || publicar) ? {
          ...permiso,
          async continuar(blob, seleccion) {
            if (!el.isConnected) return;
            const meta = { ...seleccion, templateEdition: permiso.templateEdition };
            await volver();
            if (listo) listo(blob, { plantilla: meta });
            else publicar(blob, { chispa: meta.chispa, plantilla: meta });
          }
        } : null;
        if (el.isConnected) abrirPiloto(el, type, make, paintCard, false, destinos);
      } catch { toast("No se pudo abrir el piloto local."); }
      finally { prueba.disabled = !disponible(); }
    };
  }
  document.body.append(el);
  const cv = el.querySelector(".cs-cv"), zoom = el.querySelector(".cs-zoom"), range = el.querySelector("#cs-z"), chips = () => el.querySelectorAll("[data-back]");
  const paint = (thumbs = true) => { if (dead) return; paintCard(cv, design, data, scene, .5); marcar(); if (thumbs) el.querySelectorAll("[data-design] canvas").forEach((c) => paintCard(c, c.parentElement.dataset.design, data, scene, .16)); };
  const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => paint(false)); };
  const mark = (k) => { chips().forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.back === k))); el.querySelector(".cs-mine").classList.toggle("on", k === "foto"); el.querySelector(".cs-mine span").textContent = k === "foto" ? "Cambiar foto" : "Usar mi foto"; zoom.hidden = k !== "foto"; cv.classList.toggle("move", k === "foto" || !!scene.textos.length); };
  const dropPhoto = () => { scene.photo?.close?.(); scene.photo = null; };
  async function setBack(k) {
    const src = FONDOS.find((x) => x[0] === k)?.[2]; let im = k === "fase" ? scene.fase : null;
    if (src) { try { im = await load(src); } catch { toast("Ese fondo no se pudo cargar."); return; } }
    if (dead) return; dropPhoto(); archivo = null; scene.back = im; scene.deFase = k === "fase"; lastBack = k; mark(k); paint();
  }
  async function setPhoto(file, view) {
    if (!file) return false;
    try {
      let bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
      const k = 2400 / Math.max(bmp.width, bmp.height);
      if (k < 1) { const small = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: "high" }); bmp.close(); bmp = small; }
      if (dead) { bmp.close(); return; }
      dropPhoto(); scene.photo = bmp; archivo = file; scene.view = view || { zoom: 1, x: 0, y: 0 }; range.value = String(scene.view.zoom); mark("foto"); paint(); return true;
    } catch { toast("No se pudo abrir esa foto. Probá con otra."); return false; }
  }
  const setView = (v) => { const f = frame(scene.photo.width, scene.photo.height, v); scene.view = { zoom: f.zoom, x: f.x, y: f.y }; range.value = String(f.zoom); soon(); };
  // Un dedo mueve la foto o un texto, dos lo agrandan y lo giran, y un toque cambia el estilo (o abre el texto si se lo toca).
  const fingers = new Map(); let gap = 0, giro = 0, sobre = null, corrido = 0, elegido = null, soltar = false, tocado = null;
  const par = () => { const [a, b] = [...fingers.values()]; return { largo: Math.hypot(a.x - b.x, a.y - b.y), angulo: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const punto = (e) => { const b = cv.getBoundingClientRect(), k = W / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
  const enTexto = (e) => { const [x, y] = punto(e); return scene.textos.findLast((t) => toca(t, cajas.get(t), x, y)) || null; };
  const entre = (n, a, b) => Math.min(b, Math.max(a, n));
  const marco = el.querySelector(".cs-marco"), tacho = el.querySelector(".cs-tacho"), tam = el.querySelector('[data-tam="elegido"]'), tamano = tam.querySelector("input");
  /** Un borde fino alrededor del texto elegido. Va aparte del lienzo: no sale en la imagen. */
  function marcar() {
    if (elegido && !scene.textos.includes(elegido)) elegido = null; const c = elegido && cajas.get(elegido), k = cv.clientWidth / W; marco.hidden = tam.hidden = !c; if (!c) return;
    Object.assign(marco.style, { width: `${c.w * k + 12}px`, height: `${c.h * k + 8}px`, left: `${cv.offsetLeft + elegido.x * k}px`, top: `${cv.offsetTop + elegido.y * k}px`, transform: `translate(-50%,-50%) rotate(${elegido.giro || 0}rad)` }); tamano.value = String(elegido.tam);
  }
  const sacar = (x) => { scene.textos = scene.textos.filter((t) => t !== x); if (elegido === x) elegido = null; cv.classList.toggle("move", !!scene.photo || !!scene.textos.length); paint(); };
  const cercaDelTacho = (e) => { const b = tacho.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < 46; };
  tamano.addEventListener("input", () => { if (elegido) { elegido.tam = +tamano.value; soon(); } }); tamano.addEventListener("change", () => paint());
  const siguiente = (d = 1) => { design = list[(list.indexOf(design) + d + list.length) % list.length]; elegir(); };
  const elegir = () => { el.querySelectorAll("[data-design]").forEach((x) => { const on = x.dataset.design === design; x.setAttribute("aria-pressed", String(on)); if (on) { const f = x.parentElement; f.scrollLeft = x.offsetLeft - f.clientWidth / 2 + x.offsetWidth / 2; } }); paint(false); };
  cv.addEventListener("pointerdown", (e) => {
    if (!fingers.size) { sobre = enTexto(e); corrido = 0; tocado = null; } else if (!sobre) sobre = enTexto(e);
    try { cv.setPointerCapture(e.pointerId); } catch { /* el dedo ya se levantó */ } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) { const p = par(); gap = p.largo; giro = p.angulo; corrido = 99; if (sobre) delete sobre.libre; }
  });
  cv.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f) return; const k = W / cv.clientWidth, n = fingers.size, dx = (e.clientX - f.x) * k / n, dy = (e.clientY - f.y) * k / n; corrido += Math.hypot(e.clientX - f.x, e.clientY - f.y); f.x = e.clientX; f.y = e.clientY;
    let z = 1, gira = 0; if (n === 2) { const p = par(); z = gap > 0 ? p.largo / gap : 1; gap = p.largo; gira = Math.atan2(Math.sin(p.angulo - giro), Math.cos(p.angulo - giro)); giro = p.angulo; }
    if (corrido < 7) return;
    if (sobre) {
      if (elegido !== sobre || scene.textos.at(-1) !== sobre) { elegido = sobre; scene.textos = [...scene.textos.filter((t) => t !== sobre), sobre]; } // el que se toca pasa adelante
      mover(sobre, { dx, dy, z, giro: gira }); tacho.classList.toggle("on", n === 1); const va = n === 1 && cercaDelTacho(e); if (va && !soltar) vibrar(20); soltar = va; tacho.classList.toggle("listo", va); marco.classList.toggle("sobre", va); soon(); return;
    }
    if (!scene.photo) return; const v = { ...scene.view }; v.x += dx; v.y += dy; const nz = entre(v.zoom * z, 1, 4), r = nz / v.zoom; v.x *= r; v.y *= r; v.zoom = nz; setView(v);
  });
  const lift = (e) => {
    if (fingers.delete(e.pointerId) && !fingers.size) {
      const borra = soltar && e.type === "pointerup"; soltar = false; tacho.classList.remove("on", "listo"); marco.classList.remove("sobre");
      if (e.type === "pointerup" && corrido < 7) { el.querySelector(".cs-tip")?.remove(); if (sobre) tocado = sobre; else if (elegido) { elegido = null; marcar(); } else siguiente(); }
      else if (borra && sobre) sacar(sobre); else paint();
    }
    if (fingers.size === 2) { const p = par(); gap = p.largo; giro = p.angulo; } else gap = 0;
  };
  // Se abre con el clic, que llega último: así el mismo toque no cae sobre el panel y el teclado sube.
  cv.addEventListener("click", () => { const x = tocado; tocado = null; if (x) escribir(x); });
  cv.addEventListener("pointerup", lift); cv.addEventListener("pointercancel", lift);
  cv.addEventListener("keydown", (e) => {
    const f = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key], x = elegido || scene.textos.at(-1);
    if (f && x) { e.preventDefault(); elegido = x; mover(x, { dx: f[0], dy: f[1] }); soon(); } else if ((e.key === "Delete" || e.key === "Backspace") && elegido) { e.preventDefault(); sacar(elegido); } else if (e.key === "Enter") { e.preventDefault(); if (elegido) escribir(elegido); else siguiente(); }
  });
  const editor = editorTexto(el);
  function escribir(x = null) {
    el.querySelector(".cs-tip")?.remove();
    if (!x && scene.textos.length >= MAX_TEXTOS) { toast(`Podés poner hasta ${MAX_TEXTOS} textos.`); return; }
    const antes = scene.textos; scene.textos = antes.filter((t) => t !== x); elegido = null; paint(false); el.classList.add("escribiendo"); // mientras se edita no se ve dos veces
    editor.abrir(x || nuevoTexto(antes.length), (guardar, hecho) => {
      el.classList.remove("escribiendo"); scene.textos = !guardar ? antes : hecho ? [...scene.textos, hecho] : scene.textos; elegido = guardar ? hecho : x;
      cv.classList.toggle("move", !!scene.photo || !!scene.textos.length); paint(); el.querySelector(".cs-aa").focus({ preventScroll: true });
    });
  }
  async function imagen(tipo) { const full = document.createElement("canvas"); paintCard(full, design, data, scene, 1); const blob = await new Promise((r) => full.toBlob(r, tipo, .92)); full.width = full.height = 0; if (!blob) throw new Error("sin imagen"); return blob; }
  const volver = () => new Promise((r) => { addEventListener("popstate", () => setTimeout(r, 30), { once: true }); history.back(); });
  range.addEventListener("input", () => { const z = +range.value, r = z / scene.view.zoom; setView({ zoom: z, x: scene.view.x * r, y: scene.view.y * r }); });
  range.addEventListener("change", () => paint());
  el.querySelector(".cs-file").addEventListener("change", (e) => { const f = e.target.files?.[0]; e.target.value = ""; void setPhoto(f); });
  el.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.design) { design = b.dataset.design; elegir(); return; }
    if (b.dataset.back) { void setBack(b.dataset.back); return; }
    const act = b.dataset.cs;
    if (act === "texto") escribir();
    if ((act === "chispa" || act === "muro" || (act === "share" && listo)) && !b.disabled) {
      b.disabled = true;
      try { const blob = await imagen("image/jpeg"), estado = { design, view: { ...scene.view }, textos: scene.textos.map((x) => ({ ...x })), foto: archivo }; await volver(); if (listo && act === "share") listo(blob, estado); else publicar(blob, { chispa: act === "chispa" }); }
      catch { b.disabled = false; toast("No se pudo preparar la imagen. Probá de nuevo."); } return;
    }
    if (act === "close") history.back();
    if (act === "kilos") { kilos = !kilos; b.setAttribute("aria-pressed", String(kilos)); data = make({ kilos }); paint(); }
    if (act === "copy") { try { await navigator.clipboard.writeText(HANDLE); b.textContent = "Copiado"; setTimeout(() => { b.textContent = "Copiar"; }, 1800); } catch { toast(`Escribí ${HANDLE} en tu historia.`); } }
    if (act === "share" && !b.disabled) {
      b.disabled = true; b.textContent = "Preparando imagen…";
      try { const blob = await imagen("image/png"); await share(blob, `elesfit90-${type}.png`, `${data.text} ${HANDLE}`); }
      catch { toast("No se pudo preparar la imagen. Probá de nuevo."); } finally { b.disabled = false; b.textContent = "Compartir"; }
    }
  });
  const key = (e) => { if (e.key === "Escape" && editor.abierto()) { e.stopPropagation(); editor.cerrar(false); return; } if (e.key === "Escape" && !document.querySelector("#share-dlg.on")) history.back(); };
  document.addEventListener("keydown", key); addEventListener("resize", marcar);
  current = () => { dead = true; current = null; cancelAnimationFrame(raf); document.removeEventListener("keydown", key); removeEventListener("resize", marcar); editor.quitar(); dropPhoto(); el.remove(); back?.isConnected && back.focus?.({ preventScroll: true }); };
  history.pushState({ ...(history.state || {}), compartir: 1 }, ""); el.focus();
  return (async () => { try { await document.fonts?.ready; await cargarFuentes(); } catch { /* sigue con la letra del sistema */ } if (data.fase) { try { scene.fase = await load(data.fase); } catch { /* queda sobre negro */ } } if (!logo) { try { logo = await load("../assets/logo-elesfit.png"); } catch { /* sale el nombre */ } } if (data.badge) { try { scene.badge = await load(data.badge); } catch { /* sin dibujo */ } } if (data.flame) { try { scene.flame = { im: await load(data.flame.src), alto: data.flame.alto }; } catch { /* sin dibujo */ } } if (data.musculos) { try { scene.cuerpo = await dibujarCuerpo(data.musculos); } catch { /* sin dibujo */ } } if (dead) return; if (!archivo || !(await setPhoto(archivo, inicial.view))) await setBack(lastBack); setTimeout(() => el.querySelector(".cs-tip")?.remove(), 4000); })();
}
