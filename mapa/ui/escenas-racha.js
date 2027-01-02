/* Las escenas de la racha: un momento propio de Rafi para cada festejo.
   Se dibujan en vivo, así se ven nítidas en cualquier celular y no suman videos a la descarga.
   Medidas: 1 es el ancho del cuadro de Rafi; (0, 0) es el piso donde se para Rafi, hacia arriba negativo.
   Toda escena tiene tres tiempos: calma, carga y estallido. Para sumar una, agregarla a ESCENAS. */
import { motorRafi } from "./rafaga/rafi.js";
import { crearEnergia, MODO } from "./efectos-energia.js";
import { vibrar } from "./vibrar.js";

const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor, exp } = Math;
const limitar = (x) => min(1, max(0, x));
const paso = (a, b, x) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const pulso = (a, b, d, x) => paso(a, b, x) * (1 - paso(b, d, x));
const mezcla = (a, b, u) => a + (b - a) * u;
/** Golpe seco que se apaga solo. */
const golpeDe = (t, t0, caida = 7) => t < t0 ? 0 : exp(-(t - t0) * caida);
/** Azar que siempre da lo mismo: la escena es igual en cada pasada. */
const azar = (n) => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
/** Cámara lenta: desde `a` y por `dura` segundos el reloj corre a `k`. */
const lento = (t, a, dura, k) => t < a ? t : t < a + dura ? a + (t - a) * k : t - dura * (1 - k);
const ROJO = [1, .17, .1], ORO = [1, .55, .12], FRIO = [.16, .5, .95], POLVO = [.3, .22, .2], VAPOR = [.78, .86, .92];
const BRASAS = ["#fff1d6", "#ffb35c", "#ff5722", "#e6454d"], DORADAS = ["#fffbe8", "#ffe08a", "#ffb72e", "#ff7a2e"], HELADAS = ["#fff", "#d8f2ff", "#9ad8f5"];

function luz(c, x, y, r, color, fuerza) {
  if (fuerza <= .003 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [p, a] of [[0, 1], [.25, .55], [.5, .22], [.75, .06], [1, 0]]) g.addColorStop(p, `rgba(${color},${a * min(1, fuerza)})`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
const suma = (c, hacer) => { c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = c.lineJoin = "round"; hacer(); c.restore(); };
/** Chispas que saltan de un punto y caen, con cola según la velocidad. */
function chispas(c, t, { n = 40, x = 0, y = 0, fuerza = 1, semilla = 0, abre = TAU, hacia = -Math.PI / 2, dura = 1.1, peso = .9, r0 = .16, colores = BRASAS }) {
  if (t < 0 || t > dura) return;
  suma(c, () => { for (let i = 0; i < n; i++) {
    const s = semilla + i * 3, vida = dura * (.45 + .55 * azar(s)); if (t > vida) continue;
    const a = hacia + (azar(s + 1) - .5) * abre, v = fuerza * (.3 + 1.2 * azar(s + 2) ** 1.4), e = exp(-2.6 * t), fr = (1 - e) / 2.6;
    const px = x + cos(a) * (v * fr + r0), py = y + sin(a) * (v * fr + r0) + peso * t * t * .5, vx = cos(a) * v * e, vy = sin(a) * v * e + peso * t;
    c.globalAlpha = (1 - t / vida) ** .7; c.strokeStyle = colores[i % colores.length]; c.lineWidth = .003 + .007 * azar(s + 4);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - vx * .05, py - vy * .05); c.stroke();
  } });
}
/** Energía que viene de todos lados y entra en Rafi. `u`: cuánto se cargó. */
function absorbe(c, t, u, { y = -.28, n = 60, colores = BRASAS } = {}) {
  if (u <= 0) return;
  suma(c, () => { for (let i = 0; i < n * u; i++) {
    const vel = .8 + 1.3 * u + azar(i) * .6, k = (t * vel + azar(i + 50)) % 1, v = floor(t * vel + azar(i + 50)), a = azar(i * 7 + v) * TAU, r = mezcla(.95, .08, k * k), r2 = mezcla(.95, .08, max(0, k - .07 - .05 * u) ** 2), g = a + k * 1.1, g2 = a + (k - .07) * 1.1;
    c.globalAlpha = paso(0, .25, k) * (1 - paso(.9, 1, k)) * (.35 + .65 * u); c.strokeStyle = colores[i % colores.length]; c.lineWidth = .003 + .006 * azar(i + 9);
    c.beginPath(); c.moveTo(cos(g) * r, y + sin(g) * r); c.lineTo(cos(g2) * r2, y + sin(g2) * r2); c.stroke();
  } });
}
/** Un rayo con ramas. Cambia de forma con la semilla. */
function rayo(c, x0, y0, x1, y1, semilla, { ancho = 1, fuerza = 1, color = "255,120,60", ramas = 3 } = {}) {
  if (fuerza <= .01) return;
  const largo = Math.hypot(x1 - x0, y1 - y0); let pts = [[x0, y0], [x1, y1]];
  for (let k = 0, d = largo * .2; k < 5; k++, d *= .52) { const q = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], o = (azar(semilla * 13.7 + k * 31 + i * 3.1) - .5) * 2 * d, l = Math.hypot(bx - ax, by - ay) || 1; q.push([(ax + bx) / 2 - (by - ay) / l * o, (ay + by) / 2 + (bx - ax) / l * o], pts[i]); } pts = q; }
  const traza = () => { c.beginPath(); pts.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](a, b)); };
  suma(c, () => { for (const [w, col, a] of [[.05, color, .1], [.024, color, .28], [.01, color, .9], [.0045, "255,250,240", 1]]) { traza(); c.strokeStyle = `rgba(${col},${a * fuerza})`; c.lineWidth = w * ancho; c.stroke(); } });
  for (let r = 0; r < ramas; r++) { const i = 5 + floor(azar(semilla + r * 5) * 20), [bx, by] = pts[i], a = Math.atan2(y1 - y0, x1 - x0) + (azar(semilla + r) - .5) * 2, l = largo * (.14 + .22 * azar(semilla + r * 2)); rayo(c, bx, by, bx + cos(a) * l, by + sin(a) * l, semilla * 1.7 + r + 3, { ancho: ancho * .55, fuerza: fuerza * .75, color, ramas: 0 }); }
}
/** Onda de choque que corre por el piso. */
function onda(c, t, { dura = .7, color = "255,138,60", ancho = 1.1, y = 0, chata = .24 } = {}) {
  if (t < 0 || t > dura) return; const u = t / dura;
  suma(c, () => { c.translate(0, y); c.scale(1, chata); for (const [w, a] of [[.14, .14], [.07, .28], [.02, .9]]) { c.strokeStyle = `rgba(${color},${a * (1 - u) ** 1.5})`; c.lineWidth = w * (1 - u * .6); c.beginPath(); c.arc(0, 0, mezcla(.1, ancho, 1 - (1 - u) ** 3), 0, TAU); c.stroke(); } });
}
const PISO = Array.from({ length: 11 }, (_, i) => { let a = i / 11 * TAU + azar(i) * .4, x = 0, y = 0; const p = [[0, 0]], n = 5 + floor(azar(i + 3) * 3); for (let k = 0; k < n; k++) { a += (azar(i * 9 + k) - .5) * 1.1; const l = .07 + .1 * azar(i * 5 + k); x += cos(a) * l; y += sin(a) * l; p.push([x, y]); } return p; });
/** El piso se parte y deja ver la brasa. */
function grietas(c, crece, brillo, color = "255,100,35") {
  if (crece <= 0) return;
  c.save(); c.scale(1, .26); c.lineCap = c.lineJoin = "round";
  for (const [w, col, mezclaModo] of [[.05, `rgba(0,0,0,${.75 * limitar(brillo * 2 - .2)})`, "source-over"], [.075, `rgba(${color},${.16 * brillo})`, "lighter"], [.026, `rgba(${color},${.75 * brillo})`, "lighter"], [.01, `rgba(255,240,205,${brillo})`, "lighter"]]) {
    c.globalCompositeOperation = mezclaModo; c.strokeStyle = col; c.lineWidth = w;
    for (const p of PISO) { c.beginPath(); c.moveTo(0, 0); for (let k = 1; k < p.length; k++) { const q = limitar(crece * 7 - k + 1); if (!q) break; c.lineTo(mezcla(p[k - 1][0], p[k][0], q), mezcla(p[k - 1][1], p[k][1], q)); } c.stroke(); }
  }
  c.restore();
}
function piedra(c, x, y, r, giro, s, calor) {
  const p = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * TAU, rr = r * (.68 + .45 * azar(s + k)); return [cos(a) * rr, sin(a) * rr]; }), ruta = (q) => { c.beginPath(); q.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](a, b)); c.closePath(); };
  c.save(); c.translate(x, y); c.rotate(giro); ruta(p); c.fillStyle = "#2a1c1b"; c.fill(); ruta([p[3], p[4], p[5], [0, 0]]); c.fillStyle = "#4b3431"; c.fill(); ruta([p[5], p[6], p[0], [0, 0]]); c.fillStyle = "#3a2726"; c.fill();
  c.rotate(-giro); c.globalCompositeOperation = "source-atop"; c.restore();
  if (calor > 0) suma(c, () => luz(c, x, y + r * .7, r * 1.5, "255,95,35", .6 * calor));
}
/** Papelitos que caen girando. */
function papelitos(c, t, { n = 60, colores = ["#e6454d", "#ffb72e", "#fff", "#a13036"], semilla = 0, y = -.5 } = {}) {
  if (t < 0 || t > 3.4) return;
  c.save(); for (let i = 0; i < n; i++) {
    const s = semilla + i * 5, a = -Math.PI / 2 + (azar(s) - .5) * 2.6, v = .9 + 1.7 * azar(s + 1), fr = (1 - exp(-2.3 * t)) / 2.3, px = cos(a) * v * fr + sin(t * 3 + i) * .03, py = y + sin(a) * v * fr + .2 * t * t, g = t * (4 + 6 * azar(s + 2)) + i;
    c.save(); c.globalAlpha = 1 - paso(2.1, 3.3, t); c.translate(px, py); c.rotate(g * .6); c.scale(1, cos(g)); c.fillStyle = colores[i % colores.length]; c.fillRect(-.011, -.006, .022, .012); c.restore();
  } c.restore();
}
/** Brasas lentas que suben: el aire sigue vivo cuando todo terminó. */
function brasas(c, t, fuerza, arriba) {
  if (fuerza <= 0) return;
  suma(c, () => { for (let i = 0; i < 26; i++) { const k = (t * (.1 + .14 * azar(i)) + azar(i + 4)) % 1, x = (azar(i * 3) - .5) * 1.25 + sin(t * 1.4 + i) * .03, r = .004 + .007 * azar(i + 8); luz(c, x, .1 - k * (arriba * .9), r * 3, i % 3 ? "255,120,50" : "255,210,140", fuerza * sin(k * Math.PI) * .9); } });
}
const sombra = (c, alto, tam) => { const k = 1 - .55 * limitar(alto / .5); c.save(); c.scale(1, .2); luz(c, 0, 0, .36 * tam * k, "0,0,0", .85 * k); c.restore(); };
/** Foco de escenario. */
function foco(c, fuerza, arriba, color = "255,214,170") {
  if (fuerza <= 0) return;
  suma(c, () => { const g = c.createLinearGradient(0, -arriba, 0, 0); g.addColorStop(0, `rgba(${color},${.024 * fuerza})`); g.addColorStop(.7, `rgba(${color},${.012 * fuerza})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; for (let i = 0; i < 9; i++) { const k = 1.15 - i * .11; c.beginPath(); c.moveTo(-.07 * k, -arriba); c.lineTo(.07 * k, -arriba); c.lineTo(.52 * k, 0); c.lineTo(-.52 * k, 0); c.fill(); } c.scale(1, .2); luz(c, 0, 0, .6, color, .3 * fuerza); });
}
const fogonazo = (c, e, f) => { if (f > .004) suma(c, () => { luz(c, 0, -.34, 1.7, "255,110,50", .8 * f); if (f > .45) { c.fillStyle = `rgba(255,226,196,${min(.8, (f - .45) * 1.4)})`; c.fillRect(-e.ancho, -e.arriba * 1.5, e.ancho * 2, (e.arriba + e.abajo) * 2); } }); };
const oscuro = (c, e, f) => { if (f > 0) { c.fillStyle = `rgba(4,2,4,${f})`; c.fillRect(-e.ancho, -e.arriba * 1.5, e.ancho * 2, (e.arriba + e.abajo) * 2); } };
/** La cámara se acerca, se aleja y tiembla. */
function camara(c, t, { zoom = 1, tiembla = 0, x = 0, y = 0 }) {
  const a = floor(t * 50); c.translate((azar(a) - .5) * tiembla + x, -.3 + (azar(a + 99) - .5) * tiembla + y); c.rotate((azar(a + 7) - .5) * tiembla * .35); c.scale(zoom, zoom); c.translate(0, .3);
}
/** Cómo respira y festeja cuando la escena ya terminó: nunca queda duro. */
const vivo = (t) => { const k = t % 3.2, s = pulso(.28, .5, .74, k); return { sube: s * .08, sy: 1 - .1 * pulso(.08, .22, .34, k) + .05 * s - .07 * pulso(.68, .78, .92, k), sx: 1 + .07 * pulso(.08, .22, .34, k) - .03 * s + .05 * pulso(.68, .78, .92, k) }; };
/** El salto del final, común a todas: sale disparado, cuelga un instante y cae con peso. */
function salto(t, sale, cae, alto) {
  const u = (t - sale) / (cae - sale), sube = u > 0 && u < 1 ? alto * (1 - abs(2 * u - 1) ** 2.6) : 0, ap = .3 * pulso(cae - .02, cae + .07, cae + .32, t) - .1 * pulso(cae + .2, cae + .36, cae + .55, t), es = .22 * pulso(sale, sale + .1, sale + .4, t);
  return { sube, sx: 1 + ap * .75 - es * .45, sy: 1 - ap + es };
}

/* ---------- Día 1: el despertar ---------- */
function despertar(e) {
  const { c, t, rafi, golpe, fx } = e, cae = 1.05, calla = 2.95, estalla = 3.08, baja = 3.95;
  golpe(cae, [25, 30, 15]); golpe(2, 12); golpe(2.5, 15); golpe(estalla, [40, 20, 70]); golpe(baja, 30);
  const carga = paso(1.5, calla, t), silencio = paso(calla - .08, calla, t) * (1 - paso(estalla, estalla + .01, t)), roto = t >= estalla, q = t - estalla;
  camara(c, t, { zoom: roto ? 1.3 - .36 * paso(0, .18, q) + .02 * paso(.3, 1.1, q) : 1 + .3 * carga, tiembla: .05 * golpeDe(t, cae) + .012 * carga * (1 - silencio) * !roto + .09 * golpeDe(t, estalla, 4) + .03 * golpeDe(t, baja) });
  oscuro(c, e, .55 * paso(0, .3, t) * (1 - paso(estalla, estalla + .1, t))); foco(c, paso(baja - .2, baja + .5, t), e.arriba);
  sombra(c, 0, 1); grietas(c, paso(cae, cae + .25, t) * .55 + .45 * paso(1.6, estalla, t), roto ? mezcla(1, .1, paso(.5, 1.6, q)) : .35 + .65 * carga * (.8 + .2 * sin(t * 30)));
  if (roto) { // todo lo que juntó sale de golpe
    fx(MODO.estallido, 0, -.3, 2.9, 3.1, t, { fuerza: .8 * (1 - paso(.3, 1.2, q)), forma: paso(0, .3, q), color: ROJO });
    fx(MODO.columna, 0, -e.arriba * .625 + .05, 1.5, e.arriba * 1.25, t, { fuerza: .8 * paso(0, .05, q) * (1 - paso(.35, .9, q)), forma: mezcla(.25, .55, paso(0, .15, q)) * (1 - .6 * paso(.4, .95, q)), color: ROJO });
  }
  const fin = t > baja + .6, v = vivo(t - baja - .6), s = salto(t, estalla, baja, .3), crece = paso(1.2, calla, t);
  const tam = roto ? 1.26 + .18 * golpeDe(t, estalla, 5) : mezcla(.56, .84, crece) * (1 - .22 * silencio), alto = fin ? v.sube : s.sube;
  fx(MODO.aura, 0, mezcla(-.2, -.43, roto ? 1 : carga) * tam - alto, 1.15 * tam, mezcla(.5, 1.12, roto ? 1 : carga) * tam, t, { fuerza: roto ? mezcla(.9, .42, paso(.6, 2, q)) : .8 * paso(1.6, 2.3, t) * (1 - silencio), forma: roto ? 1 + .25 * golpeDe(t, estalla, 2) : .5 + .45 * carga });
  
  const ap = .28 * pulso(cae - .01, cae + .06, cae + .34, t) + .2 * silencio, tie = (crece * .014 + .02 * pulso(cae, cae + .1, cae + .4, t)) * !roto * (1 - silencio);
fogonazo(c, e, .55 * golpeDe(t, cae, 14) + 1.1 * golpeDe(t, estalla, 8));
    rafi({ x: sin(t * 71) * tie, y: -alto, tam, sx: (1 + ap * .7) * s.sx * (fin ? v.sx : 1), sy: (1 - ap) * s.sy * (fin ? v.sy : 1), llama: roto ? .72 + .28 * golpeDe(t, estalla, 2) : .42 + .25 * carga, luz: roto ? 1 : mezcla(.3, 1, paso(cae, 2.2, t)), blanco: .5 * golpeDe(t, estalla, 7) + .35 * silencio + .2 * carga * !roto * (.5 + .5 * sin(t * 40)),
    cara: t < cae ? "cerrados" : t < 1.75 ? "sorpresa" : !roto ? "decidido" : "risa" });
  for (let i = 0; i < 12; i++) { // piedras: saltan con el golpe, flotan con la carga y vuelan con el estallido
    const a = azar(i * 3) * TAU, d = .24 + .34 * azar(i + 20), r = .014 + .032 * azar(i + 40), flota = paso(1.5 + .5 * azar(i), 2.7, t); if (t < cae) break;
    const x = cos(a) * d, y = sin(a) * d * .2 - flota * (.12 + .5 * azar(i + 60)) + sin(t * 3 + i) * .012 * flota - .09 * pulso(cae, cae + .14, cae + .34, t), v2 = 1.5 + 1.6 * azar(i + 70), fr = roto ? (1 - exp(-2 * q)) / 2 * v2 : 0; if (roto && q > 1.3) continue;
    c.globalAlpha = roto ? 1 - paso(.7, 1.3, q) : 1; piedra(c, x + cos(a) * fr, y - fr * .7 * azar(i + 5) + (roto ? 1.3 * q * q : 0), r, t * (azar(i) - .5) * (roto ? 12 : 2) * (roto || flota), i * 11, max(carga, +roto)); c.globalAlpha = 1;
  }
  if (t > .4 && t < cae) { const u = (t - .4) / (cae - .4), k = u * u, x = (1 - k) * .62, y = mezcla(-e.arriba * 1.05, -.3, k); suma(c, () => { for (let i = 26; i >= 0; i--) { const z = max(0, u - i * .016) ** 2, f = 1 - i / 27; luz(c, (1 - z) * .62 + (azar(i + floor(t * 40)) - .5) * .02 * i / 9, mezcla(-e.arriba * 1.05, -.3, z), .035 + .05 * f, i > 12 ? "230,69,40" : "255,140,55", .55 * f); } luz(c, x, y, .3, "255,120,50", .7); luz(c, x, y, .07, "255,252,240", 1); }); }
  absorbe(c, t, carga * (1 - silencio) * !roto);
  const chasquido = floor(t * 16); if (!roto && !silencio) for (let i = 0; i < 4; i++) if (azar(chasquido * 3 + i) < carga * .75) { const l = i % 2 ? 1 : -1, r = azar(chasquido + i); rayo(c, l * (.34 + .3 * azar(chasquido + i * 9)), .03, l * .24, -.3 - r * .45, chasquido + i * 17, { ancho: .7, fuerza: .5 + .5 * carga }); }
  if (roto && q < .75) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + azar(chasquido) * .6; rayo(c, cos(a) * .34, -.35 + sin(a) * .34, cos(a) * 1.05, -.35 + sin(a) * 1.1, chasquido + i * 7, { ancho: 1.3, fuerza: 1 - paso(.3, .75, q) }); }
  for (const [t0, k] of [[cae, .7], [estalla, 1.25], [baja, .9]]) if (t > t0 && t < t0 + 1.4) { const z = t - t0; fx(MODO.humo, 0, -.02, (.7 + 1.1 * (1 - exp(-3 * z))) * k, (.28 + .34 * z) * k, z + 3, { fuerza: .6 * (1 - paso(.3, 1.4, z)), forma: limitar(z), color: POLVO, suma: false }); }
  chispas(c, t - cae, { n: 46, y: -.16, r0: .2, fuerza: 1.5, semilla: 5 }); chispas(c, q, { n: 130, y: -.35, r0: .36, fuerza: 3.6, semilla: 90, dura: 1.8 }); chispas(c, t - baja, { n: 30, fuerza: 1.2, abre: 2.8, semilla: 400, dura: .8 });
  onda(c, t - cae, { ancho: .7 }); onda(c, q, { ancho: 1.5, dura: .8 }); onda(c, q - .05, { ancho: 1.2, y: -.35, chata: 1, dura: .6 }); onda(c, t - baja);
  brasas(c, t, paso(estalla, 4.4, t), e.arriba);
}

/* ---------- Día 3: los tres portales ---------- */
const CRUCES = [1.15, 2.05, 2.85];
function portales(e) {
  const { c, t, rafi, golpe, fx } = e, frena = 3.35, sale = 3.7, cae = 4.45; CRUCES.forEach((x, i) => golpe(x, 15 + i * 12)); golpe(frena, 10); golpe(cae, [45, 20, 70]);
  const corre = 1 - paso(frena - .05, frena + .3, t), nivel = CRUCES.reduce((s, x) => s + paso(x, x + .12, t), 0), choque = CRUCES.reduce((s, x) => s + golpeDe(t, x, 6), 0), roto = t >= cae, q = t - cae;
  const concentra = pulso(sale - .3, sale - .04, sale + .04, t);
  camara(c, t, { zoom: 1 + .03 * nivel * (1 - paso(frena, sale, t)) + .07 * choque + .12 * paso(sale, sale + .4, t) * (1 - paso(cae, cae + .15, t)) + .12 * golpeDe(t, cae, 4), tiembla: .035 * choque + .08 * golpeDe(t, cae, 5), y: .12 * pulso(sale, sale + .4, cae, t) });
  foco(c, paso(cae, cae + .6, t), e.arriba);
  // Todo el fondo corre hacia atrás: cada portal lo acelera.
  if (corre > 0) suma(c, () => { for (let i = 0; i < 46; i++) { const v = (1.6 + 1.8 * azar(i) + nivel * .8), largo = (.1 + .2 * azar(i + 3)) * (.6 + nivel * .35), k = (azar(i + 9) * 3 + t * v) % 2.6, x = 1.3 - k, piso = i % 2, y = piso ? .01 + .17 * azar(i + 14) : -azar(i + 14) * 1.15; c.globalAlpha = corre * paso(0, .3, t) * (piso ? .6 : .4); c.strokeStyle = ["#7a2226", "#e6454d", "#ff8a3c", "#ffd9a0"][min(3, floor(azar(i + 5) * (1.6 + nivel)))]; c.lineWidth = .003 + .007 * azar(i + 30) * (piso ? 1.4 : 1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + largo, y); c.stroke(); } });
  sombra(c, 0, 1); grietas(c, paso(cae, cae + .16, t), mezcla(1, .1, paso(.5, 1.6, q)));
  CRUCES.forEach((x, i) => { const z = t - x; if (z < 0 || z > .8) return; c.save(); c.globalAlpha = .5 * (1 - paso(.2, .8, z)); c.translate(-.16 * z, -.42); const k = (.9 + .5 * (1 - exp(-6 * z))) / 100; c.scale(k, k); c.font = "700 100px Teko, Oswald, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = ["#e6454d", "#ff7a3c", "#ffc24a"][i]; c.fillText(String(i + 1), 0, 8); c.restore(); });
  const anillo = (i, delante) => { // se ve de costado: una mitad pasa por detrás de Rafi y la otra por delante
    const x = (CRUCES[i] - t) * (1.7 + .35 * i), r = .5 + .05 * i, z = t - CRUCES[i]; if (abs(x) > 1.2) return; const abre = 1 + .5 * paso(0, .5, z), f = paso(1.2, .7, x) * (1 - paso(.12, .55, z));
    c.save(); c.beginPath(); if (delante) c.rect(x - 1, -2, 1, 3); else c.rect(x, -2, 1, 3); c.clip(); fx(MODO.portal, x, -.36, r * 1.05 * abre, r * 2.9 * abre, t + i * 7, { fuerza: 1.15 * f, forma: .58, color: [ROJO, [1, .3, .08], ORO][i] }); c.restore(); };
  for (let i = 0; i < 3; i++) anillo(i, false);
  if (roto) { fx(MODO.estallido, 0, -.25, 2.9, 3, t, { fuerza: .8 * (1 - paso(.3, 1.1, q)), forma: paso(0, .28, q), color: [1, .28, .08] }); fx(MODO.columna, 0, -e.arriba * .625 + .05, 1.3, e.arriba * 1.25, t, { fuerza: .7 * paso(0, .05, q) * (1 - paso(.3, .75, q)), forma: .48 * (1 - .6 * paso(.3, .75, q)), color: [1, .25, .08] }); }
  const fin = t > cae + .6, v = vivo(t - cae - .6), u = (t - sale) / (cae - sale), vuelo = u > 0 && u < 1 ? .52 * (u < .55 ? 1 - (1 - u / .55) ** 2.6 : 1 - ((u - .55) / .45) ** 3) : 0;
  const trote = abs(sin(t * (8 + nivel * 1.6))), alto = fin ? v.sube : vuelo + .055 * trote * corre, entra = mezcla(-1.1, 0, 1 - (1 - limitar(t / .6)) ** 3), tam = 1 + .05 * nivel + .12 * paso(cae, cae + .2, t) + .1 * golpeDe(t, cae, 4);
  const inclina = (.2 + .05 * nivel) * corre * paso(0, .2, t) - .24 * pulso(frena, frena + .14, frena + .4, t) + (u > 0 && u < 1 ? TAU * paso(.05, .75, u) : 0), ap = .3 * concentra + .34 * pulso(cae - .01, cae + .06, cae + .34, t) + .08 * (1 - trote) * corre, es = .2 * pulso(.55, .85, 1.02, u);
  // La estela de fuego crece con cada portal.
  if (corre > 0 && t > .2) { c.save(); c.translate(entra - .1, -.26 - alto); c.rotate(-Math.PI / 2); fx(MODO.aura, 0, -.34 - .08 * nivel, .5 + .1 * nivel, .8 + .28 * nivel, t * 1.7, { fuerza: corre * (.5 + .2 * nivel), forma: 1, color: nivel > 2 ? [1, .34, .08] : ROJO }); c.restore(); }
  fx(MODO.aura, 0, -.43 * tam - alto, 1.15 * tam, 1.12 * tam, t, { fuerza: (1 - corre) * (t < cae ? .6 + .4 * concentra : mezcla(.9, .42, paso(.6, 2, q))), forma: 1 + .25 * golpeDe(t, cae, 2), color: [1, .26, .09] });
  
fogonazo(c, e, .22 * choque + golpeDe(t, cae, 8));
    rafi({ x: entra, y: -alto, tam, giro: inclina, sx: (1 + ap * .7 - es * .4) * (fin ? v.sx : 1), sy: (1 - ap + es) * (fin ? v.sy : 1), llama: .62 + .1 * nivel * (1 - paso(5, 6, t)), blanco: .25 * choque + .45 * golpeDe(t, cae, 7), estela: corre * (.5 + .16 * nivel), cara: t < frena ? (choque > .35 ? "risa" : "decidido") : t < cae ? "decidido" : "risa" });
  for (let i = 0; i < 3; i++) anillo(i, true);
  absorbe(c, t, concentra, { n: 50 });
  CRUCES.forEach((x, i) => { chispas(c, t - x, { n: 50 + i * 20, y: -.35, r0: .32, fuerza: 1.9 + i * .5, hacia: Math.PI, abre: 4.2, semilla: 60 * i, dura: 1, colores: i === 2 ? DORADAS : BRASAS }); const s = floor(t * 16); if (t > x && t < x + .32) for (let k = 0; k <= i; k++) rayo(c, -.26, -.35, -.6 - .5 * azar(s + k), -1 + 1.1 * azar(s + k * 3), s + k * 11 + i, { ancho: .9, fuerza: 1 - (t - x) / .32 }); });
  if (t > frena && t < frena + 1) { const z = t - frena; fx(MODO.humo, .16 + z * .22, -.05, .5 + .6 * z, .22 + .2 * z, z + 1, { fuerza: .6 * (1 - paso(.2, 1, z)), forma: limitar(z), color: POLVO, suma: false }); chispas(c, z, { n: 30, x: .1, fuerza: 1.2, hacia: -.5, abre: .9, semilla: 222, dura: .7 }); }
  if (roto && q < 1.4) fx(MODO.humo, 0, -.02, 1 + 1.2 * (1 - exp(-3 * q)), .34 + .4 * q, q + 3, { fuerza: .6 * (1 - paso(.3, 1.4, q)), forma: limitar(q), color: POLVO, suma: false });
  if (roto && q < .6) { const s = floor(t * 16); for (let i = 0; i < 5; i++) { const a = -Math.PI * (i + .5) / 5; rayo(c, cos(a) * .36, -.05 + sin(a) * .5, cos(a) * 1.05, sin(a) * 1, s + i * 7, { ancho: 1.2, fuerza: 1 - paso(.2, .6, q) }); } }
  chispas(c, q, { n: 120, y: -.1, r0: .36, fuerza: 3.4, semilla: 800, dura: 1.7, abre: 3.6, colores: DORADAS }); onda(c, q, { ancho: 1.5, dura: .8 }); onda(c, q - .1, { ancho: 1.1 }); papelitos(c, q - .05, { n: 44 });
  brasas(c, t, paso(cae, cae + .8, t), e.arriba);
}

/* ---------- Día 7: rompe el hielo ---------- */
const BLOQUE = [[-.33, -.02], [-.38, -.3], [-.35, -.6], [-.2, -.76], [.05, -.8], [.27, -.71], [.38, -.5], [.36, -.2], [.31, -.01], [0, .025]];
const RAJAS = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU + .3, p = [[.02, -.34]]; for (let k = 1; k <= 6; k++) p.push([.02 + cos(a + (azar(i * 9 + k) - .5) * .75) * k * .075, -.34 + sin(a + (azar(i * 7 + k) - .5) * .75) * k * .085]); return p; });
const GOLPES = [1.05, 1.65, 2.15];
/** Un pedazo de hielo con caras, filo y brillo. */
function vidrio(c, x, y, r, giro, s, alfa) {
  const n = 4 + floor(azar(s) * 2), p = Array.from({ length: n }, (_, k) => { const a = k / n * TAU, rr = r * (.5 + .6 * azar(s + 10 + k)); return [cos(a) * rr, sin(a) * rr * 1.25]; }), g = c.createLinearGradient(-r, -r, r, r), ruta = () => { c.beginPath(); p.forEach(([a, b], k) => c[k ? "lineTo" : "moveTo"](a, b)); c.closePath(); };
  g.addColorStop(0, "rgba(246,253,255,.95)"); g.addColorStop(.45, "rgba(120,196,232,.5)"); g.addColorStop(.55, "rgba(214,243,255,.85)"); g.addColorStop(1, "rgba(66,140,190,.6)");
  c.save(); c.globalAlpha = alfa; c.translate(x, y); c.rotate(giro); ruta(); c.fillStyle = g; c.fill(); c.beginPath(); c.moveTo(...p[0]); c.lineTo(r * .1, 0); c.lineTo(...p[2]); c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = r * .035; c.stroke(); ruta(); c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = r * .07; c.stroke(); c.restore();
}
function hielo(e) {
  const { c, t, rafi, golpe, fx } = e, calla = 2.95, rompe = 3.1, real = lento(t, rompe + .12, .55, .22), cae = rompe + 1.45; GOLPES.forEach((g, i) => golpe(g, 18 + i * 10)); golpe(rompe, [50, 20, 80]); golpe(cae, 35);
  const roto = t >= rompe, q = t - rompe, z = real - rompe, fuerza = GOLPES.reduce((s, g) => s + pulso(g, g + .05, g + .3, t), 0), calor = paso(1, calla, t), silencio = paso(calla - .06, calla, t) * !roto, frio = 1 - paso(rompe, rompe + .15, t);
  camara(c, t, { zoom: roto ? 1.3 - .32 * paso(0, .16, q) : 1 + .1 * paso(0, 1, t) + .18 * calor + .04 * fuerza, tiembla: .04 * fuerza + .014 * paso(2.3, calla, t) * !roto * (1 - silencio) + .09 * golpeDe(t, rompe, 4) + .035 * golpeDe(t, cae) });
  luz(c, 0, -.4, 1.1, "70,150,215", .32 * paso(0, .4, t) * frio); foco(c, .7 * frio * (1 - calor), e.arriba, "150,210,255"); foco(c, paso(cae - .2, cae + .5, t), e.arriba, "255,205,120");
  c.save(); c.scale(1, .22); luz(c, 0, 0, .75, "150,215,250", .5 * frio); c.restore();
  sombra(c, 0, 1.15); grietas(c, paso(rompe, rompe + .2, t), mezcla(1, .1, paso(1, 2.4, q)));
  if (frio > 0) for (let i = 0; i < 2; i++) fx(MODO.humo, (i ? .32 : -.35) + sin(t * .7 + i * 2) * .1, .0, 1.3, .36, t * 1.4 + i * 9, { fuerza: .34 * frio * paso(0, .5, t) * (1 - .4 * calor), forma: 1, color: [.5, .7, .84], suma: false });
  if (roto) {
    fx(MODO.estallido, 0, -.36, 3, 3.2, real, { fuerza: .8 * (1 - paso(.45, 1.5, q)), forma: paso(0, .35, q), color: [1, .26, .09] });
    fx(MODO.columna, 0, -e.arriba * .625 + .05, 1.5, e.arriba * 1.25, t, { fuerza: .75 * paso(0, .06, q) * (1 - paso(.5, 1.15, q)), forma: .52 * (1 - .6 * paso(.7, 1.3, q)), color: ROJO });
    const oro = paso(cae - .1, cae + .4, t); if (oro) { c.save(); c.translate(0, -.36); c.rotate(t * .12); fx(MODO.estallido, 0, 0, 2.1, 2.1, t * .6, { fuerza: .32 * oro, forma: .9, color: ORO }); c.restore(); }
  }
  const fin = t > cae + .6, v = vivo(t - cae - .6), s = salto(t, rompe, cae, .34), alto = fin ? v.sube : s.sube, x = roto ? 0 : fuerza * sin(t * 90) * .016 + .008 * sin(t * 77) * paso(2.3, calla, t) * (1 - silencio), tam = roto ? 1.24 + .2 * golpeDe(t, rompe, 3) : .92 - .08 * silencio;
  fx(MODO.aura, x, -.43 * tam - alto, 1.15 * tam, 1.15 * tam, t, { fuerza: roto ? mezcla(.9, .42, paso(1, 2.4, q)) : .5 * calor, forma: roto ? 1.05 + .25 * golpeDe(t, rompe, 1.5) : .7 });
  
fogonazo(c, e, .15 * fuerza + 1.15 * golpeDe(t, rompe, 7));
    rafi({ x, y: -alto - (roto ? 0 : .05), tam, sx: (roto ? s.sx : 1 + .07 * fuerza) * (fin ? v.sx : 1), sy: (roto ? s.sy : 1 - .07 * fuerza) * (fin ? v.sy : 1), llama: roto ? .76 + .24 * golpeDe(t, rompe, 1.2) : .44 + .2 * calor, luz: roto ? 1 : .6 + .4 * calor, blanco: .5 * golpeDe(t, rompe, 7) + .5 * silencio, cara: roto ? "risa" : t < .7 ? "cerrados" : t < .95 ? "medio" : "decidido" });
  if (!roto) {
    const ruta = () => { c.beginPath(); BLOQUE.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](a, b)); c.closePath(); };
    c.save(); c.translate(x, 0); c.lineJoin = c.lineCap = "round"; ruta(); c.save(); c.clip();
    fx(MODO.hielo, 0, -.39, .8, .86, 1, { fuerza: .5 - .12 * calor, suma: false });
    const g = c.createLinearGradient(-.35, -.8, .3, 0); g.addColorStop(0, "rgba(255,255,255,.4)"); g.addColorStop(.35, "rgba(120,200,240,.06)"); g.addColorStop(.7, "rgba(60,140,200,.14)"); g.addColorStop(1, "rgba(210,242,255,.35)"); c.fillStyle = g; c.fillRect(-.5, -1, 1, 1.1);
    const b = mezcla(-.9, 1.1, (t * .6) % 1); c.fillStyle = "rgba(255,255,255,.26)"; for (const [o, w] of [[0, .1], [.14, .03]]) { c.beginPath(); c.moveTo(b + o, -.95); c.lineTo(b + o + w, -.95); c.lineTo(b + o + w - .32, .05); c.lineTo(b + o - .32, .05); c.fill(); }
    suma(c, () => { luz(c, 0, -.3, .5, "255,84,30", .75 * calor); const crece = GOLPES.reduce((a, h) => a + paso(h, h + .08, t), 0) * 2; for (const [w, col] of [[.045, `rgba(255,80,25,${.22 * calor})`], [.013, `rgba(255,120,45,${.25 + .6 * calor})`], [.005, "rgba(255,250,235,1)"]]) { c.strokeStyle = col; c.lineWidth = w; for (const p of RAJAS) { c.beginPath(); c.moveTo(...p[0]); for (let k = 1; k <= 6; k++) { const u = limitar(crece - k + 1); if (!u) break; c.lineTo(mezcla(p[k - 1][0], p[k][0], u), mezcla(p[k - 1][1], p[k][1], u)); } c.stroke(); } } });
    c.restore(); ruta(); c.strokeStyle = "rgba(190,232,250,.35)"; c.lineWidth = .035; c.stroke(); ruta(); c.strokeStyle = "rgba(244,253,255,.95)"; c.lineWidth = .009; c.stroke(); c.restore();
    const ch = floor(t * 16); for (let i = 0; i < 3; i++) if (azar(ch + i * 5) < paso(1.7, calla, t) * .8 * (1 - silencio)) { const a = azar(ch * 2 + i) * TAU; rayo(c, cos(a) * .3, -.38 + sin(a) * .34, cos(a) * .85, -.38 + sin(a) * .9, ch + i * 13, { ancho: .8, fuerza: .9 }); }
    GOLPES.forEach((h, i) => { chispas(c, t - h, { n: 34, y: -.34, fuerza: 2, semilla: 20 * i, dura: .8, colores: HELADAS }); if (t > h && t < h + .9) fx(MODO.humo, 0, -.55 - (t - h) * .3, .7, .5, t + i * 5, { fuerza: .3 * (1 - (t - h) / .9), forma: .8, color: VAPOR, suma: false }); });
    c.save(); c.strokeStyle = "#dff4ff"; c.lineCap = "round"; for (let i = 0; i < 44; i++) { const k = (t * (.9 + azar(i)) + azar(i + 7) * 3) % 2.2, px = 1.1 - k, py = -azar(i + 3) * 1.3 + k * .24; c.globalAlpha = (.25 + .5 * azar(i + 1)) * (1 - .8 * calor) * paso(0, .3, t); c.lineWidth = .004 + .006 * azar(i + 2); c.beginPath(); c.moveTo(px, py); c.lineTo(px + .03, py - .007); c.stroke(); } c.restore(); // ventisca
    absorbe(c, t, paso(2.2, calla, t) * (1 - silencio), { y: -.38, n: 40 });
  } else {
    if (q < 1.9) { fx(MODO.humo, 0, -.25, 1 + 1.6 * (1 - exp(-2 * z)), .8 + 1.1 * z, z + 2, { fuerza: .42 * (1 - paso(.2, 1.5, z)), forma: limitar(z + .3), color: VAPOR, suma: false }); }
    for (let i = 0; i < 46; i++) { // los pedazos vuelan; algunos pasan pegados a la cámara
      const k = 500 + i * 7, a = i / 46 * TAU * 3 + azar(k), vel = .9 + 1.7 * azar(k + 1), fr = (1 - exp(-1.5 * z)) / 1.5, vida = 1 + .5 * azar(k + 2); if (z > vida) continue; const cerca = i % 9 === 0 ? 1 + 5 * z : 1;
      vidrio(c, cos(a) * (.22 + vel * fr) * mezcla(1, 1.25, cerca > 1), -.38 + sin(a) * (.26 + vel * fr) - .2 * z + 1.1 * z * z, (.02 + .07 * azar(k + 3) ** 1.6) * min(3.2, cerca), a + z * (azar(k + 4) - .5) * 13, k, (1 - paso(vida * .6, vida, z)) * (cerca > 1 ? .8 : 1));
    }
    const ch = floor(t * 16); if (q < .9) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + azar(ch) * .5; rayo(c, cos(a) * .34, -.36 + sin(a) * .34, cos(a) * 1.1, -.36 + sin(a) * 1.2, ch + i * 7, { ancho: 1.3, fuerza: 1 - paso(.4, .9, q) }); }
    chispas(c, z, { n: 110, y: -.38, r0: .36, fuerza: 3.6, semilla: 700, dura: 1.7 }); chispas(c, z, { n: 50, y: -.38, r0: .36, fuerza: 2.6, semilla: 950, dura: 1.4, colores: HELADAS });
    onda(c, q, { ancho: 1.6, dura: .9, color: "190,232,255" }); onda(c, q - .05, { ancho: 1.3, y: -.36, chata: 1, dura: .7 }); onda(c, t - cae, { ancho: 1.2, color: "255,196,90" }); chispas(c, t - cae, { n: 44, fuerza: 1.6, abre: 2.8, semilla: 400, dura: 1, colores: DORADAS }); papelitos(c, t - cae, { n: 64, y: -.3 });
    // Siete fuegos, uno por cada día de la semana.
    for (let i = 0; i < 7; i++) { const sale = cae + .12 + i * .09; if (t < sale) break; const a = Math.PI * (1.12 + .76 * i / 6), k = paso(sale, sale + .18, t) + .6 * golpeDe(t, sale, 9), fx0 = cos(a) * .47, fy = -.4 + sin(a) * .52; suma(c, () => { luz(c, fx0, fy, .1 * k, "255,150,50", .8); luz(c, fx0, fy, .03 * k, "255,250,225", 1); }); fx(MODO.aura, fx0, fy - .045 * k, .17 * k, .2 * k, t + i * 3, { fuerza: 1, forma: 1.05, color: ORO }); }
  }
  brasas(c, t, paso(rompe, cae, t), e.arriba);
}

/** `numero`: cuándo cambia el número; `dura`: cuándo aparecen los botones. Después Rafi sigue vivo. */
export const ESCENAS = Object.freeze({
  1: { nombre: "El despertar", pinta: despertar, numero: 3.2, dura: 4.6 },
  3: { nombre: "Los tres portales", pinta: portales, numero: 4.5, dura: 5.5 },
  7: { nombre: "Rompe el hielo", pinta: hielo, numero: 3.5, dura: 5.6 },
});

/** Monta la escena del día sobre la ventana del festejo. `null` si ese día no tiene o el celular no puede dibujarla. */
export function montarEscena(dias, caja, aire) {
  const escena = ESCENAS[dias], lienzo = document.createElement("canvas"), c = escena && lienzo.getContext("2d"); if (!c) return null;
  lienzo.className = "rf-escena"; lienzo.setAttribute("aria-hidden", "true"); aire.before(lienzo);
  const figura = document.createElement("canvas"), f = figura.getContext("2d"); figura.width = 480; figura.height = 600;
  let motor = null, energia = null, estado = "espera", vivoAun = true, W = 0, H = 0, U = 0, piso = 0, ms = 0, cuadros = 0, suma20 = 0, nitidez = 2, dibujado = true;
  const foto = new Image(); foto.src = "ui/rafaga/fijas/cuerpo.webp";
  motorRafi(480, () => !vivoAun, foto).then((m) => { if (!vivoAun) m?.liberar(); else { motor = m; if (m) energia = crearEnergia(); estado = m ? "listo" : "falla"; } }, () => { estado = "falla"; });
  function medir() {
    const r = aire.getBoundingClientRect(), d = min(nitidez, devicePixelRatio || 1); if (r.width === U && innerWidth === W && innerHeight === H && lienzo.width === Math.round(W * d)) return;
    U = r.width; W = innerWidth; piso = r.top + r.height * .8865; H = innerHeight; lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); lienzo.style.cssText = `width:${W}px;height:${H}px`; c.setTransform(d, 0, 0, d, 0, 0);
  }
  const hechos = new Set();
  function pinta(t) {
    if (!motor) return false; medir(); dibujado = true;
    c.save(); c.clearRect(0, 0, W, H); c.translate(W / 2, piso); c.scale(U, U);
    const rafi = ({ x = 0, y = 0, tam = 1, sx = 1, sy = 1, giro = 0, llama = .7, luz: brillo = 1, blanco = 0, estela = 0, cara = "calma" }) => {
      f.globalCompositeOperation = "source-over"; f.globalAlpha = 1; f.clearRect(0, 0, 480, 600);
      if (!motor.pintar(f, t + 8 / 24, { cara, llama: min(1, llama) })) { dibujado = false; return; }
      f.globalCompositeOperation = "source-atop";
      if (brillo < 1) { f.fillStyle = `rgba(6,3,5,${.72 * (1 - brillo)})`; f.fillRect(0, 0, 480, 600); }
      if (blanco > .01) { f.fillStyle = `rgba(255,240,220,${min(.95, blanco)})`; f.fillRect(0, 0, 480, 600); }
      const k = tam * .8 / 480, uno = (dx, a) => { c.save(); c.globalAlpha = a; c.translate(x + dx, y - .26 * tam); c.rotate(giro); c.translate(0, .26 * tam); c.scale(k * sx, k * sy); c.drawImage(figura, -240, -514); c.restore(); };
      if (estela > .02) for (let i = 4; i > 0; i--) uno(-.055 * i * estela, .13 * estela * (1.2 - i * .2)); uno(0, 1);
    };
    escena.pinta({ c, t, rafi, ancho: W / U, arriba: piso / U, abajo: (H - piso) / U, fx: (...a) => energia.pintar(c, ...a), golpe: (q, p) => { if (t >= q && !hechos.has(q)) { hechos.add(q); if (t < q + .2) vibrar(p); } } }); c.restore();
    // Si el celular no llega, todo se dibuja más liviano: primero el fuego y la nitidez, después Rafi.
    const ya = performance.now(); if (ms && ya - ms < 400) { suma20 += ya - ms; if (++cuadros === 12) { if (suma20 / 12 > 38) { if (nitidez > 1.25) { nitidez = 1.25; energia.reducir(); } else motor.reducir(); } cuadros = suma20 = 0; } } ms = ya;
    return dibujado;
  }
  return { ...escena, lienzo, pinta, get estado() { return estado; }, soltar() { vivoAun = false; motor?.liberar(); energia?.liberar(); motor = energia = null; lienzo.remove(); } };
}
