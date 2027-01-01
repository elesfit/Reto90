/* Las escenas de la racha: un momento propio de Rafi para cada festejo.
   Se dibujan en vivo, así se ven nítidas en cualquier celular y no suman videos a la descarga.
   Cada escena recibe el lápiz `c` con el piso de Rafi en (0, 0), hacia arriba negativo, y la medida `U` (el ancho del aro).
   Para sumar una: agregarla a ESCENAS con el día, cuánto dura y cuándo aparece el número. */
import { motorRafi } from "./rafaga/rafi.js";
import { vibrar } from "./vibrar.js";

const TAU = Math.PI * 2, limitar = (x) => Math.min(1, Math.max(0, x));
const paso = (a, b, x) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const pulso = (a, b, d, x) => paso(a, b, x) * (1 - paso(b, d, x));
const mezcla = (a, b, u) => a + (b - a) * u;
/** Azar que siempre da lo mismo: la escena es igual en cada pasada. */
const azar = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

function luz(c, x, y, r, color, fuerza) {
  if (fuerza <= 0 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [p, a] of [[0, 1], [.25, .55], [.5, .22], [.75, .06], [1, 0]]) g.addColorStop(p, `rgba(${color},${a * fuerza})`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Chispas que salen de un punto y caen. `t`: segundos desde que saltaron. */
function chispas(c, U, t, { n = 40, x = 0, y = 0, fuerza = 1, semilla = 0, abre = TAU, hacia = -Math.PI / 2, dura = 1.1, colores = ["#fff1d6", "#ffb35c", "#ff5722", "#e6454d"] }) {
  if (t < 0 || t > dura) return;
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const s = semilla + i * 3, vida = dura * (.45 + .55 * azar(s)); if (t > vida) continue;
    const a = hacia + (azar(s + 1) - .5) * abre, v = U * fuerza * (.35 + 1.1 * azar(s + 2)), frena = (1 - Math.exp(-2.6 * t)) / 2.6, g = U * .9;
    const px = x + Math.cos(a) * v * frena, py = y + Math.sin(a) * v * frena + g * t * t * .5, vx = Math.cos(a) * v * Math.exp(-2.6 * t), vy = Math.sin(a) * v * Math.exp(-2.6 * t) + g * t;
    c.globalAlpha = (1 - t / vida) ** .7; c.strokeStyle = colores[i % colores.length]; c.lineWidth = U * (.006 + .008 * azar(s + 4));
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - vx * .035, py - vy * .035); c.stroke();
  }
  c.restore();
}
/** Onda de luz que corre por el piso. */
function onda(c, U, t, dura = .6, color = "255,138,60") {
  if (t < 0 || t > dura) return; const u = t / dura;
  c.save(); c.globalCompositeOperation = "lighter"; c.scale(1, .24);
  for (const [ancho, a] of [[.1, .18], [.05, .3], [.016, .8]]) { c.strokeStyle = `rgba(${color},${a * (1 - u) ** 1.6})`; c.lineWidth = U * ancho * (1 - u * .6); c.beginPath(); c.arc(0, 0, U * mezcla(.12, .62, 1 - (1 - u) ** 3), 0, TAU); c.stroke(); }
  c.restore();
}
const sombra = (c, U, alto, tam) => { const k = 1 - .55 * limitar(alto / (U * .5)); c.save(); c.scale(1, .2); luz(c, 0, 0, U * .34 * tam * k, "0,0,0", .75 * k); c.restore(); };
/** Cómo respira y festeja cuando la escena ya terminó: nunca queda duro. */
const vivo = (t) => { const k = t % 3.2, s = pulso(.28, .5, .74, k); return { sube: s * .09, alto: 1 - .1 * pulso(.08, .22, .34, k) + .05 * s - .07 * pulso(.68, .78, .92, k), ancho: 1 + .07 * pulso(.08, .22, .34, k) - .03 * s + .05 * pulso(.68, .78, .92, k) }; };

/* ---------- Día 1: la chispa ---------- */
function chispa({ c, U, t, rafi, golpe }) {
  const cae = 1.15, prende = 1.72;
  golpe(cae, 20); golpe(prende, [12, 30, 40]);
  const u = limitar((t - .35) / (cae - .35)), encendido = paso(prende, prende + .5, t);
  luz(c, 0, -U * .4, U * .75, "230,69,77", .32 * encendido);
  // Dormido y casi apagado; la chispa lo sacude y crece de golpe.
  const tiembla = pulso(cae, cae + .3, prende + .1, t) * Math.sin(t * 70) * .012, salta = pulso(prende, prende + .34, prende + .74, t), v = vivo(t - prende - 1.1), fin = t > prende + 1.1;
  const tam = mezcla(.55, 1.06, encendido) + .16 * pulso(prende + .05, prende + .24, prende + .6, t);
  const aplasta = .24 * pulso(cae - .02, cae + .07, cae + .3, t) + .2 * pulso(prende - .25, prende - .02, prende + .1, t) + .16 * pulso(prende + .66, prende + .78, prende + 1, t);
  const alto = fin ? v.sube : salta * .24;
  sombra(c, U, alto * U, tam);
  rafi({ x: tiembla * U, y: -alto * U, tam, sx: (1 + aplasta * .7) * (fin ? v.ancho : 1), sy: (1 - aplasta + (fin ? 0 : .12 * salta)) * (fin ? v.alto : 1), llama: mezcla(.42, .64, encendido) + .2 * salta, luz: mezcla(.34, 1, paso(cae, prende + .2, t)),
    cara: t < cae ? "cerrados" : t < prende ? "sorpresa" : "risa" });
  if (t > .35 && u < 1) {
    const x = (1 - u) * U * .2 * Math.sin(u * 5), y = mezcla(-U * 1.5, -U * .2, u * u);
    c.save(); c.globalCompositeOperation = "lighter";
    for (let i = 9; i >= 0; i--) { const q = Math.max(0, u - i * .022), yy = mezcla(-U * 1.5, -U * .2, q * q); luz(c, (1 - q) * U * .2 * Math.sin(q * 5), yy, U * (.05 - i * .003), "255,120,50", .5 - i * .045); }
    luz(c, x, y, U * .13, "255,150,70", .7); luz(c, x, y, U * .04, "255,250,235", 1); c.restore();
  }
  chispas(c, U, t - cae, { n: 26, y: -U * .22, fuerza: .8, semilla: 5, dura: .8 });
  c.save(); c.globalCompositeOperation = "lighter"; luz(c, 0, -U * .36, U * .7, "255,214,160", .75 * pulso(prende - .04, prende + .05, prende + .4, t)); c.restore();
  chispas(c, U, t - prende, { n: 70, y: -U * .26, fuerza: 1.7, semilla: 90, dura: 1.5 }); onda(c, U, t - prende - .68);
}

/* ---------- Día 3: la soga de fuego ---------- */
const VUELTAS = [.95, 1.72, 2.4, 2.98, 3.5]; // cuándo pasa la soga por abajo
const faseSoga = (t) => { // 0 abajo, .5 arriba
  if (t <= VUELTAS[0]) return 1 - (VUELTAS[0] - t) / .85; const i = VUELTAS.findIndex((v) => t < v); return i < 0 ? 1 : (t - VUELTAS[i - 1]) / (VUELTAS[i] - VUELTAS[i - 1]); };
function soga({ c, U, t, rafi, golpe }) {
  const ultimo = VUELTAS.at(-1), cierra = ultimo + .12; VUELTAS.forEach((v) => golpe(v + .22, 12)); golpe(cierra, [15, 25, 45]);
  const suelta = paso(cierra, cierra + .3, t), aparece = paso(.1, .45, t);
  // Salta justo para que la soga pase por debajo; el último salto es el más alto.
  let sube = 0, aplasta = 0, estira = 0;
  VUELTAS.forEach((v, i) => { const gran = i === VUELTAS.length - 1, m = gran ? .36 : .2, k = (t - v) / m; if (Math.abs(k) < 1) { sube = Math.max(sube, (gran ? .3 : .17) * (1 - k * k)); estira = .1 * (1 - Math.abs(k)); } aplasta += (gran ? .26 : .17) * pulso(v + m - .02, v + m + .06, v + m + .24, t) + .12 * pulso(v - m - .16, v - m - .04, v - m + .03, t); });
  const reposo = ultimo + .75, v = vivo(t - reposo), fin = t > reposo; if (fin) sube = v.sube;
  luz(c, 0, -U * .42, U * .75, "230,69,77", .3 * aparece + .25 * pulso(cierra, cierra + .1, cierra + .6, t));
  const tramo = (fase, a, delante) => {
    const ang = fase * TAU, prof = Math.cos(ang - Math.PI / 2); if ((prof >= 0) !== delante) return;
    // Las puntas las sostienen dos brasas que giran con ella: Rafi no tiene manos.
    const medio = -U * .42, alto = U * .5 * Math.cos(ang), cx = U * (.36 + .07 * prof);
    c.globalAlpha = a; c.beginPath(); c.moveTo(-U * .5, medio); c.bezierCurveTo(-cx, medio + alto * 1.3, cx, medio + alto * 1.3, U * .5, medio);
    for (const [w, col] of [[.075, "rgba(230,69,77,.16)"], [.042, "rgba(255,87,34,.34)"], [.02, "rgba(255,138,60,.9)"], [.008, "rgba(255,241,214,1)"]]) { c.strokeStyle = col; c.lineWidth = U * w * (1 + .22 * prof); c.stroke(); }
  };
  const pintarSoga = (delante) => { if (suelta >= 1) return; c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (let i = 4; i >= 0; i--) tramo(faseSoga(t - i * .014), aparece * (1 - suelta) * (i ? .16 : 1), delante); c.restore(); };
  pintarSoga(false); sombra(c, U, sube * U, 1.06);
  rafi({ y: -sube * U, tam: 1.06 * (fin ? 1 : paso(0, .3, t)), sx: (1 + aplasta * .7 - estira * .4) * (fin ? v.ancho : 1), sy: (1 - aplasta + estira) * (fin ? v.alto : 1), llama: .64 + .24 * (fin ? 0 : sube * 2.6), luz: 1,
    cara: t > cierra ? "risa" : sube > .11 ? "risa" : "decidido" });
  pintarSoga(true);
  c.save(); c.globalCompositeOperation = "lighter"; for (const l of [-1, 1]) luz(c, l * U * .5, -U * .42, U * .09 * (1 + .15 * Math.sin(t * 19 + l)), "255,150,70", aparece * (1 - suelta)); c.restore();
  VUELTAS.forEach((w, i) => { const m = i === VUELTAS.length - 1 ? .36 : .2; chispas(c, U, t - w, { n: 9, y: 0, fuerza: .5, semilla: 40 * i, abre: 2.6, dura: .5 }); onda(c, U, t - w - m, .45); });
  for (const l of [-1, 1]) chispas(c, U, t - cierra, { n: 34, x: l * U * .4, y: -U * .5, fuerza: 1.5, semilla: 300 + l * 60, dura: 1.4 });
}

/* ---------- Día 7: rompe el hielo ---------- */
const BLOQUE = [[-.33, -.02], [-.38, -.3], [-.35, -.64], [-.2, -.82], [.05, -.86], [.27, -.77], [.38, -.55], [.36, -.22], [.31, -.01], [0, .02]];
const CENTRO = [.02, -.42];
const GRIETAS = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + .3, p = [[CENTRO[0], CENTRO[1] + .05]]; for (let k = 1; k <= 5; k++) p.push([CENTRO[0] + Math.cos(a + (azar(i * 9 + k) - .5) * .7) * k * .085, CENTRO[1] + Math.sin(a + (azar(i * 7 + k) - .5) * .7) * k * .095]); return p; });
const GOLPES = [.75, 1.3, 1.8], ROMPE = 2.25;
function hielo({ c, U, t, rafi, golpe }) {
  GOLPES.forEach((g) => golpe(g, 18)); golpe(ROMPE, [25, 20, 60]);
  const roto = t >= ROMPE, e = t - ROMPE, fuerza = GOLPES.reduce((s, g) => s + pulso(g, g + .05, g + .3, t), 0), entra = paso(0, .3, t);
  const salto = roto ? Math.max(0, 1 - ((e - .42) / .42) ** 2) * .28 : 0, reposo = ROMPE + 1.25, v = vivo(t - reposo), fin = t > reposo;
  const aplasta = .28 * pulso(ROMPE + .82, ROMPE + .9, ROMPE + 1.15, t), calor = paso(.5, ROMPE, t), x = roto ? 0 : fuerza * Math.sin(t * 90) * .014;
  luz(c, 0, -U * .42, U * .8, "110,190,235", .3 * entra * (1 - paso(ROMPE, ROMPE + .2, t))); luz(c, 0, -U * .42, U * .85, "230,69,77", roto ? .42 : .22 * calor);
  const alto = fin ? v.sube : salto; sombra(c, U, alto * U, 1.15);
  rafi({ x: x * U, y: -alto * U - (roto ? 0 : U * .05), tam: roto ? 1.1 + .1 * pulso(ROMPE, ROMPE + .2, ROMPE + .7, t) : .92 * entra, sx: (roto ? 1 + aplasta * .7 - .08 * salto : 1 + .05 * fuerza) * (fin ? v.ancho : 1), sy: (roto ? 1 - aplasta + .3 * salto : 1 - .05 * fuerza) * (fin ? v.alto : 1),
    llama: roto ? .74 + .26 * paso(ROMPE, ROMPE + .2, t) * (1 - paso(ROMPE + .8, ROMPE + 1.4, t)) : .44 + .1 * calor, luz: roto ? 1 : .62 + .38 * calor, cara: roto ? "risa" : t < GOLPES[0] - .12 ? "cerrados" : "decidido" });
  if (!roto) {
    c.save(); c.translate(x * U, 0); c.scale(U * entra, U * entra); c.lineJoin = "round"; c.lineCap = "round";
    const forma = () => { c.beginPath(); BLOQUE.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](a, b)); c.closePath(); };
    const g = c.createLinearGradient(-.3, -.85, .3, 0); g.addColorStop(0, "rgba(214,243,255,.62)"); g.addColorStop(.38, "rgba(120,196,236,.26)"); g.addColorStop(.7, "rgba(84,160,214,.3)"); g.addColorStop(1, "rgba(190,234,255,.55)");
    forma(); c.fillStyle = g; c.fill(); c.save(); forma(); c.clip();
    // Caras talladas y un brillo que lo cruza.
    for (const [pts, a] of [[[[-.38, -.3], [-.35, -.64], [-.2, -.82], [-.22, -.56], [-.25, -.24]], .2], [[[-.2, -.82], [.05, -.86], [.27, -.77], [.16, -.66], [-.1, -.68]], .3], [[[.27, -.77], [.38, -.55], [.36, -.22], [.25, -.28], [.24, -.58]], .14], [[[-.33, -.02], [-.25, -.24], [.25, -.28], [.31, -.01], [0, .02]], .1]]) { c.beginPath(); pts.forEach(([p, q], i) => c[i ? "lineTo" : "moveTo"](p, q)); c.closePath(); c.fillStyle = `rgba(255,255,255,${a})`; c.fill(); c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = .006; c.stroke(); }
    const b = mezcla(-.9, .9, (t * .55) % 1); c.fillStyle = "rgba(255,255,255,.2)"; c.beginPath(); c.moveTo(b, -.95); c.lineTo(b + .12, -.95); c.lineTo(b - .2, .05); c.lineTo(b - .32, .05); c.fill();
    const crece = GOLPES.reduce((s, q) => s + paso(q, q + .09, t), 0) / 3 * 5;
    for (const [w, col] of [[.03, `rgba(255,87,34,${.3 * calor})`], [.009, "rgba(255,255,255,.95)"]]) { c.strokeStyle = col; c.lineWidth = w; for (const p of GRIETAS) { c.beginPath(); c.moveTo(...p[0]); for (let k = 1; k <= 5; k++) { const q = limitar(crece - k + 1); if (!q) break; c.lineTo(mezcla(p[k - 1][0], p[k][0], q), mezcla(p[k - 1][1], p[k][1], q)); } c.stroke(); } }
    c.restore(); forma(); c.strokeStyle = "rgba(232,249,255,.9)"; c.lineWidth = .013; c.stroke(); c.restore();
    GOLPES.forEach((q, i) => chispas(c, U, t - q, { n: 14, y: -U * .45, fuerza: 1, semilla: 20 * i, dura: .7, colores: ["#fff", "#cdeeff", "#8fd0f0"] }));
    return;
  }
  // Los pedazos salen girando, caen y se derriten.
  c.save();
  for (let i = 0; i < 30; i++) {
    const s = 500 + i * 5, a = i / 30 * TAU + azar(s), vel = U * (.75 + 1.1 * azar(s + 1)), fr = (1 - Math.exp(-1.7 * e)) / 1.7, vida = 1.15 + .55 * azar(s + 2); if (e > vida) continue;
    const px = Math.cos(a) * (U * .24 + vel * fr), py = -U * .42 + Math.sin(a) * (U * .28 + vel * fr) - U * .25 * e + U * 1.15 * e * e, r = U * (.03 + .075 * azar(s + 3));
    c.save(); c.globalAlpha = 1 - paso(vida * .55, vida, e); c.translate(px, py); c.rotate(a + e * (azar(s + 4) - .5) * 14); c.beginPath(); for (let k = 0; k < 4; k++) { const q = k / 4 * TAU, rr = r * (.55 + .6 * azar(s + 10 + k)); c[k ? "lineTo" : "moveTo"](Math.cos(q) * rr, Math.sin(q) * rr); } c.closePath();
    c.fillStyle = i % 3 ? "rgba(150,212,242,.6)" : "rgba(226,246,255,.85)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = U * .004; c.stroke(); c.restore();
  }
  c.globalCompositeOperation = "lighter"; luz(c, 0, -U * .42, U * 1.1, "255,236,214", .95 * (1 - paso(0, .32, e))); c.restore();
  chispas(c, U, e, { n: 90, y: -U * .42, fuerza: 2.2, semilla: 700, dura: 1.6 }); onda(c, U, e, .7, "190,232,255"); onda(c, U, e - .84);
}

/** `numero`: cuándo cambia el número; `dura`: cuándo aparecen los botones. Después Rafi sigue vivo. */
export const ESCENAS = Object.freeze({
  1: { nombre: "La chispa", pinta: chispa, numero: 1.85, dura: 3.1 },
  3: { nombre: "La soga de fuego", pinta: soga, numero: 3.7, dura: 4.7 },
  7: { nombre: "Rompe el hielo", pinta: hielo, numero: 2.5, dura: 3.9 },
});

/** Monta la escena del día sobre la ventana del festejo. `null` si ese día no tiene o el celular no puede dibujarla. */
export function montarEscena(dias, caja, aire) {
  const escena = ESCENAS[dias], lienzo = document.createElement("canvas"), c = escena && lienzo.getContext("2d"); if (!c) return null;
  lienzo.className = "rf-escena"; lienzo.setAttribute("aria-hidden", "true"); aire.before(lienzo);
  let motor = null, estado = "espera", vivoAun = true, W = 0, H = 0, U = 0, piso = 0, ms = 0, cuadros = 0;
  const foto = new Image(); foto.src = "ui/rafaga/fijas/cuerpo.webp";
  motorRafi(480, () => !vivoAun, foto).then((m) => { if (!vivoAun) m?.liberar(); else { motor = m; estado = m ? "listo" : "falla"; } }, () => { estado = "falla"; });
  function medir() {
    const r = aire.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); if (r.width === U && innerWidth === W && innerHeight === H) return;
    U = r.width; W = innerWidth; piso = r.top + r.height * .8865; H = innerHeight; lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); lienzo.style.cssText = `width:${W}px;height:${H}px`; c.setTransform(d, 0, 0, d, 0, 0);
  }
  const hechos = new Set(), golpe = (cuando, patron, t) => { if (t >= cuando && !hechos.has(cuando)) { hechos.add(cuando); if (t < cuando + .2) vibrar(patron); } };
  let dibujado = true;
  function pinta(t) {
    if (!motor) return false; medir(); dibujado = true;
    c.save(); c.clearRect(0, 0, W, H); c.translate(W / 2, piso);
    const rafi = ({ x = 0, y = 0, tam = 1, sx = 1, sy = 1, llama = .7, luz: brillo = 1, cara = "calma" }) => {
      const k = U * tam * .8 / 480; if (k <= 0) return; c.save(); c.translate(x, y); c.scale(k * sx, k * sy); c.translate(-240, -514); if (brillo < 1) c.globalAlpha = mezcla(.35, 1, brillo);
      if (!motor.pintar(c, t + 8 / 24, { cara, llama })) dibujado = false; c.restore();
    };
    escena.pinta({ c, U, t, rafi, golpe: (q, p) => golpe(q, p, t) }); c.restore();
    // Si el celular no llega, Rafi se dibuja más liviano.
    const ya = performance.now(); if (ms && ya - ms < 400 && ++cuadros >= 1) { suma += ya - ms; if (cuadros === 20) { if (suma / 20 > 42) motor.reducir(); cuadros = suma = 0; } } ms = ya;
    return dibujado;
  }
  let suma = 0;
  return { ...escena, lienzo, pinta, get estado() { return estado; }, soltar() { vivoAun = false; motor?.liberar(); motor = null; lienzo.remove(); } };
}
