/* Lo que comparten las escenas de la racha: tiempos, luces, puntitos, el actor y el momento grande de cada semana. */
import { COLOR, rafiPlano } from "./rafi-plano.js";
import { bulto, liso } from "./relieve.js";
import { pieza } from "./objetos-3d.js";

export const TAU = Math.PI * 2, { sin, cos, max, min, exp, PI } = Math;
export const limitar = (x) => min(1, max(0, x));
export const paso = (a, b, x) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const pulso = (a, b, d, x) => paso(a, b, x) * (1 - paso(b, d, x));
export const mezcla = (a, b, u) => a + (b - a) * u;
export const TAM = .46;

/** Resorte: llega, se pasa un poco y se acomoda. */
export const resorte = (t, rapidez = 15, freno = 7) => t <= 0 ? 0 : 1 - exp(-freno * t) * cos(rapidez * t);
/** Reposo tranquilo: respira, mira a un costado y parpadea. */
export const reposo = (t) => { const k = t % 4.2, b = sin(t * 2.4); return { sx: 1 - .012 * b, sy: 1 + .018 * b, mira: [.45 * pulso(1.5, 1.68, 2.5, k), 0], parpadea: k > 3.3 && k < 3.42 }; };

/* ---------- Piezas planas que comparten las escenas ---------- */
/** La luz de Rafi en el piso: se apaga hacia los bordes y se achica cuando sube. */
export const sombra = (...n) => liso(() => sombra_(...n));
function sombra_(c, ancho, alto, color = COLOR.rojo) { const k = max(.25, 1 - alto * 1.1) * ancho; c.save(); c.globalAlpha *= color === COLOR.gris ? .035 : .05; c.fillStyle = color; for (let i = 0; i < 9; i++) { const q = 1.25 - i * .11; c.beginPath(); c.ellipse(0, .012, .25 * k * q, .034 * k * q, 0, 0, TAU); c.fill(); } c.restore(); }
/** Puntitos que salen, frenan y se achican hasta desaparecer. */
export const chispas = (...n) => liso(() => chispas_(...n));
function chispas_(c, q, y, n = 9, lejos = .42, colores = COLOR.chispas) {
  if (q <= 0 || q >= .75) return;
  for (let i = 0; i < n; i++) { const a = TAU * (i + .35 * (i % 2)) / n - .4, r = mezcla(.16, lejos * (.8 + .1 * (i % 4)), 1 - (1 - limitar(q / .6)) ** 3), k = (.011 + .004 * (i % 3)) * (1 - paso(.2, .72, q)); c.fillStyle = colores[i % colores.length]; c.beginPath(); c.arc(cos(a) * r, y + sin(a) * r + .25 * q * q, k, 0, TAU); c.fill(); }
}
/** Las brasas del Rafi original: un punto claro con su halo, que sube de la punta mientras descansa. */
export const brasas = (...n) => liso(() => brasas_(...n));
function brasas_(c, t, desde, alto) { for (let i = 0; i < 3; i++) { const q = t - desde - i * .7; if (q < 0) continue; const u = (q % 2.1) / 2.1, k = sin(PI * u), x = [.05, -.06, .11][i] + .02 * sin(u * 7 + i), y = -alto - .2 * u; c.save(); for (let j = 0; j < 6; j++) { c.globalAlpha = .026 * (j + 1) * k; c.fillStyle = COLOR.brasa; c.beginPath(); c.ellipse(x, y, .006 + .004 * (6 - j), .008 + .006 * (6 - j), 0, 0, TAU); c.fill(); } c.globalAlpha = .9 * k; c.fillStyle = COLOR.chispa; c.beginPath(); c.ellipse(x, y, .004, .006, 0, 0, TAU); c.fill(); c.restore(); } }
/** Lo que tienen en común todas: se aplasta hasta ser pastilla, cambia de color ahí y sale disparado. */
export const LATE = (t, junta, sale) => ({ u: paso(junta, junta + .16, t) * (1 - paso(sale, sale + .07, t)), prende: t >= sale - .1 ? 1 : 0 });
/** Al caer: se aplasta, rebota y queda quieto, respirando. */
export function alPiso(t, cae, fuerza = .24) { const q = t - cae, r = reposo(max(0, q - 1)); if (q < 0) return { sx: 1, sy: 1, mira: [0, 0], cara: null }; const a = fuerza * (pulso(-.01, .06, .22, q) - .45 * pulso(.16, .28, .44, q)); return { sx: (1 + a * .7) * (q > 1 ? r.sx : 1), sy: (1 - a) * (q > 1 ? r.sy : 1), mira: q > 1 ? r.mira : [0, 0], cara: q > 1 && r.parpadea ? "cerrados" : q < 2.4 ? "risa" : "calma" }; }
/** El color llena la pantalla desde Rafi y después vuelve a él. Solo en semanas completas. */
export const inunda = (...n) => liso(() => inunda_(...n));
function inunda_({ c, t, ancho, arriba, abajo }, centro, abre, baja, cae) { const k = paso(abre, abre + .3, t) * (1 - paso(baja - .1, cae, t)); if (k <= 0) return; c.fillStyle = COLOR.fondo; c.beginPath(); c.arc(0, centro, (Math.hypot(ancho / 2, max(arriba, abajo) + .4) + .1) * k, 0, TAU); c.fill(); }
/** En pantallas bajas sube y se estira menos, así la punta no se corta. */
export const tope = (arriba) => limitar((arriba - .58) / .62);
export const altura = (t, a, b, h) => { const u = (t - a) / (b - a); return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };
export const estrella = (...n) => liso(() => estrella_(...n));
function estrella_(c, x, y, r, giro, luz) {
  if (r <= 0 || pieza(c, "estrella", { x, y, k: r, rz: -giro, color: luz ? "#FFC22E" : "#45454E", quieta: true, claro: .8, halo: luz ? .6 : 0 })) return; c.save(); c.translate(x, y); c.rotate(giro); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .52 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath();
  c.fillStyle = c.strokeStyle = luz ? "#FFC53D" : "#33333A"; c.lineWidth = r * .32; c.stroke(); c.fill(); c.fillStyle = luz ? "rgba(190,96,0,.34)" : "rgba(0,0,0,.28)"; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * TAU / 5, b = a + PI / 5; c.moveTo(0, 0); c.lineTo(cos(a) * r * 1.06, sin(a) * r * 1.06); c.lineTo(cos(b) * r * .6, sin(b) * r * .6); c.closePath(); } c.fill(); if (luz) { c.fillStyle = "#FFF0B8"; c.beginPath(); c.arc(-r * .22, -r * .2, r * .16, 0, TAU); c.fill(); } c.restore();
}
/** Un fuego artificial liso: rayas que se abren y se apagan. */
export const fuego = (...n) => liso(() => fuego_(...n));
function fuego_(c, x, y, q, r, color) { if (q <= 0 || q >= .8) return; const u = 1 - (1 - q / .8) ** 3, k = 1 - paso(.35, .8, q); c.strokeStyle = color; c.lineCap = "round"; c.lineWidth = .016 * k + .001; c.beginPath(); for (let i = 0; i < 10; i++) { const a = TAU * i / 10 + .2, d = r * (.3 + .7 * u), l = r * .34 * k; c.moveTo(x + cos(a) * max(.02, d - l), y + sin(a) * max(.02, d - l) + .12 * q * q); c.lineTo(x + cos(a) * d, y + sin(a) * d + .12 * q * q); } c.stroke(); }

/* ---------- Para las semanas 6 a 13 ---------- */
/** Dibuja algo con transparencia, sin dejar nada cambiado. */
export function velo(c, k, pinta) { if (k <= 0) return; c.save(); c.globalAlpha *= min(1, k); pinta(); c.restore(); }
/** Dibuja algo corrido y girado. */
export function en(c, x, y, giro, pinta) { c.save(); c.translate(x, y); if (giro) c.rotate(giro); pinta(); c.restore(); }
export function linea(c, color, ancho, ...p) { c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = c.lineJoin = "round"; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
export function disco(c, color, x, y, r) { c.fillStyle = color; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.fill(); }
/** Rectángulo de puntas redondas. */
export function caja(c, color, x, y, w, h, r = .02) { c.fillStyle = color; c.beginPath(); c.arc(x + r, y + r, r, PI, PI * 1.5); c.arc(x + w - r, y + r, r, PI * 1.5, TAU); c.arc(x + w - r, y + h - r, r, 0, PI / 2); c.arc(x + r, y + h - r, r, PI / 2, PI); c.closePath(); c.fill(); }
export function poligono(c, color, ...p) { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }
/** Nubecitas de humo que se abren y se achican. */
export function humo(c, q, x, y, r = .12, color = "#6A6A74") {
  if (q <= 0 || q >= .6) return; const u = q / .6, lejos = 1 - (1 - u) ** 2, k = .05 * (1 - u) ** .8;
  bulto(c, color, { "#6A6A74": "#44444C", "#8C8C8C": "#5E5E66" }[color] || "#E0A640", k * .5, () => { for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + .5, X = x + cos(a) * r * lejos, Y = y + sin(a) * r * .6 * lejos, g = k * (i % 2 ? .78 : 1); c.moveTo(X + g, Y); c.arc(X, Y, g, 0, TAU); } });
}
/** Las bolitas que deja atrás cuando corre: lisas, sin brillo. */
export const estela = (...n) => liso(() => disco(...n));
/** Lo de siempre al caer: Rafi se aplasta, rebota, suelta puntitos y respira. Antes de eso manda la escena con `o`. */
export function actor(e, cae, o) {
  const { c, t, golpe } = e, ya = t >= cae, x = ya ? 0 : o.x || 0, y = o.y || 0, p = alPiso(t, cae, o.fuerza); golpe(cae, o.fuerza ? [24, 30, 28] : [22, 30, 24]);
  if (!o.sinSombra) en(c, x, 0, 0, () => sombra(c, o.sombra ?? 1, y, o.prende ? COLOR.rojo : COLOR.gris));
  en(c, 0, -y, 0, () => chispas(c, t - cae, -.24, 12, .5));
  rafiPlano(c, { x, y: -y, t, tam: TAM * (ya ? o.fin || 1 : o.tam ?? 1), giro: ya ? 0 : o.giro || 0, forma: ya && o.queda && t > cae + .7 ? ["llama", "gota", o.queda * paso(cae + .7, cae + 1.3, t)] : ya ? [o.llega || "gota", "llama", resorte(t - cae + .03)] : o.forma || "llama", prende: o.prende ? 1 : 0, nivel: ya ? 1 : o.nivel ?? 1, vivo: o.prende ? 1 : .35, sx: ya ? p.sx : o.sx || 1, sy: ya ? p.sy : o.sy || 1, cara: ya ? p.cara : o.cara || "calma", mira: ya ? p.mira : o.mira || [0, 0] });
  if (ya) en(c, 0, -y, 0, () => brasas(c, t, cae + .5, .5 * (o.fin || 1)));
}
/** El momento grande de cada semana completa: pastilla, sale, el color llena la pantalla y vuelve. Devuelve lo que hace Rafi desde `junta`. */
export function cielo(e, T, chico = .66, fin = 1, hasta = 0) {
  const { c, t, arriba, golpe } = e, { junta, sale, abre, baja, cae } = T, k = tope(arriba), vuelo = max(hasta, .35 * k); golpe(sale, 12); golpe(abre, [30, 24, 20]);
  const y = t < sale ? 0 : t < baja ? vuelo * sin(limitar((t - sale) / (abre - sale)) * PI / 2) : mezcla(vuelo, hasta, limitar((t - baja) / (cae - baja)) ** 2), centro = -y - .22;
  inunda(e, centro, abre, baja, cae);
  const u = paso(junta, junta + .15, t) * (1 - paso(sale, sale + .08, t)), crece = 1 + .1 * pulso(abre - .04, abre + .1, abre + .4, t);
  return { y, centro, fin, fuerza: .3, prende: 1, nivel: t < sale - .1 ? undefined : 1, llega: "pastilla", sombra: t < sale ? .7 : 1.1, tam: (t < sale ? chico : mezcla(chico, fin, resorte(t - sale))) * crece, cara: t < sale ? "cerrados" : t < abre ? "sorpresa" : t < baja ? "risa" : "sorpresa", forma: t < sale ? ["llama", "pastilla", u] : t < abre ? ["pastilla", "gota", paso(sale, sale + .1, t)] : t < baja ? ["gota", "alta", limitar(resorte(t - abre) * .42 * k)] : ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] };
}
/** Rayos anchos que giran adentro del color de la pantalla llena. */
export const rayos = (...n) => liso(() => rayos_(...n));
function rayos_(e, T, centro, n, color = COLOR.rayo) { const { c, t, ancho, arriba, abajo } = e, r = (Math.hypot(ancho / 2, max(arriba, abajo) + .4) + .1) * paso(T.abre, T.abre + .3, t) * (1 - paso(T.baja - .1, T.cae, t)); if (r <= .01) return; c.fillStyle = color; c.beginPath(); for (let i = 0; i < n; i++) { const a = TAU * i / n + t * .5, d = PI / n / 2; c.moveTo(0, centro); c.arc(0, centro, r, a - d, a + d); } c.fill(); }
/** Cosas que salen de Rafi hacia todos lados mientras la pantalla está llena. */
export function salen(q, n, lejos, dibuja, dura = .95) { if (q <= 0 || q >= dura) return; for (let i = 0; i < n; i++) { const a = TAU * (i + .5) / n - PI / 2, d = mezcla(.2, lejos, 1 - (1 - q / dura) ** 3) * (n < 9 ? 1 : .66 + .5 * ((i * .618) % 1)); // desparejas, para que no formen un aro
    dibuja(cos(a) * d, sin(a) * d + .15 * q * q, 1 - paso(.5, 1, q / dura), i, a); } }
