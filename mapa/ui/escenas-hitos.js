/* Las escenas más importantes de la racha: el hielo (día 7) y los días que estrenan color (30, 60 y 90). Mismas medidas que `escenas-racha.js`.
   El color nuevo nunca aparece de golpe: a Rafi lo cargan, le sube desde abajo, se aplasta y estalla (Leandro, 2/1/2027). */
import { COLOR, rafiPlano, tenir } from "./rafi-plano.js";
import { liso } from "./relieve.js";
import { pieza } from "./objetos-3d.js";
import { hielo } from "./hielo-3d.js";
import { TAU, PI, TAM, sin, cos, max, min, exp, limitar, paso, pulso, mezcla, resorte, sombra, brasas, alPiso, tope, altura, velo, en, linea, disco, caja, poligono } from "./racha-piezas.js";
const ROJO = "#E53935", FIERRO = "#6A6A72", ORO = "#FFC53D"; export const azar = (n) => Math.abs(sin(n) * 43758.5) % 1;
/** La pantalla llena de un color, más claro detrás de Rafi. `r`: hasta dónde llegó. */
export const llena = (e, claro, hondo, r = 9) => liso(() => { const { c, ancho, arriba, abajo } = e, todo = Math.hypot(ancho / 2, max(arriba, abajo) + .4); if (r <= 0) return; const g = c.createRadialGradient(0, -.42, .05, 0, -.42, 1.2); g.addColorStop(0, claro); g.addColorStop(1, hondo); c.fillStyle = g; c.beginPath(); c.arc(0, -.35, min(r, 1) * todo, 0, TAU); c.fill(); });
/** Un Rafi del color que se pida; `chica`, una llamita sin cara. */
export const de = (c, color, o) => { tenir(color === "gris" ? "" : color); rafiPlano(c, { prende: color === "gris" ? 0 : 1, vivo: color === "gris" ? .35 : 1, ...o, tam: TAM * (o.tam || 1) }); };
const chica = (c, color, x, y, tam, o) => { if (tam > .01) de(c, color, { x, y, tam, gira: PI, fino: 1, ...o }); };
const astilla = (c, color, x, y, k, giro) => { if (k > 0) en(c, x, y, giro, () => liso(() => poligono(c, color, [-k, -k * .5], [k * .5, -k], [k, k * .6], [-k * .4, k]))); };

/* ---------- Día 7: el hielo. Está congelado con su propia forma; tres golpes lo parten y salta en pedazos. ---------- */
const GOLPES = [.7, 1.35, 2], ROMPE = 2.75;
export function descongelarse(e) {
  const { c, t, golpe, arriba } = e, E = ROMPE, cae = 3.98, K = 1.08 * TAM, q = t - E, alto = tope(arriba); GOLPES.forEach((x, i) => golpe(x, [10, 14, 18][i])); golpe(E, [30, 20, 24]); golpe(cae, [22, 30, 24]);
  const arde = paso(1.5, 2.4, t); if (q < .3) llena(e, "#2C8BE8", "#123C9C"); llena(e, "#E0252E", "#5A0A10", 1.1 * paso(E, E + .28, t) * (1 - paso(3.55, 3.95, t)));
  if (q < 0) {
    let giro = .014 * sin(t * 75) * paso(2.1, E, t), p = 0; for (const x of GOLPES) if (t > x) { giro += .085 * exp(-(t - x) * 7) * sin((t - x) * 34); p += pulso(x, x + .05, x + .2, t); }
    const dentro = (l) => { const v = (o) => rafiPlano(l, { t: t * arde, vivo: .25 + .75 * arde, ...o }); if (arde < 1) v({ hielo: 1, cara: t < GOLPES[0] ? "cerrados" : t < GOLPES[1] ? "calma" : "sorpresa" }); if (arde > 0) { l.globalAlpha = arde; v({ cara: t < GOLPES[2] ? "sorpresa" : "fuerza" }); l.globalAlpha = 1; } };
    const pose = (k) => { let f = 0, o = 0; GOLPES.forEach((x, i) => { const llega = x + k.lejos * .13; if (k.lejos < [.42, .72, 2][i] && t > llega) { f = 1; o = max(o, [.008, .017, .03][i] * paso(llega, llega + .07, t)); } }); o += .03 * paso(2.3, E, t) * f; const a = Math.atan2(k.c[1] + .45, k.c[0]); return { q: f, x: cos(a) * o, y: sin(a) * o, z: o * 1.2 * k.r, a: (k.r - .5) * o * 7, b: ((k.r * 7) % 1 - .5) * o * 7 }; };
    sombra(c, 1.2, 0, COLOR.hielo); en(c, 0, -.02, giro, () => { c.scale(K * (1 + .03 * p), K * (1 - .03 * p)); velo(c, arde, () => rafiPlano(c, { tam: 1.02, t })); if (!hielo(c, dentro, pose, arde)) dentro(c); });
    for (const x of GOLPES) { const s = t - x; if (s > 0 && s < .6) for (let i = 0; i < 9; i++) { const a = i * 2.4; astilla(c, i % 2 ? "#E8F8FF" : "#9ADCFA", .07 * TAM + cos(a) * .75 * s, -.62 * TAM + sin(a) * .5 * s + 1.1 * s * s, .012 * (1 - s / .6) * (1 + (i % 3) * .5), i + s * 9); } } return;
  }
  const aire = paso(E, E + .2, t) * (1 - paso(3.62, cae, t)) * alto, p = alPiso(t, cae, .3); velo(c, paso(3.4, 3.9, t), () => sombra(c, 1, 0));
  rafiPlano(c, { t, y: -.16 * aire, tam: TAM * (1 + .25 * aire), sx: p.sx, sy: p.sy, mira: p.mira, forma: ["llama", "alta", .55 * aire], cara: p.cara || "risa" });
  if (q < 1.3) en(c, 0, -.02, 0, () => { c.scale(K, K); hielo(c, q < .14 ? (l) => rafiPlano(l, { t, cara: "risa" }) : null, (k) => { const a = Math.atan2(k.c[1] + .45, k.c[0] + .001), s = max(0, q - k.lejos * .02), f = (1 - exp(-s * 3.2)) * (.75 + .5 * k.r), w = (k.r - .5) * 2, m = ((k.r * 7) % 1 - .5) * 2; return { q: 1, x: cos(a) * (.05 + f), y: sin(a) * (.05 + f * .9) - .25 * s + 1.5 * s * s, z: .04 + f * .5 * (k.r - .1), a: w * (6 * s + .2), b: m * 7 * s, g: w * 3 * s, al: 1 - paso(.8, 1.15, s) }; }, 1 - paso(0, .4, q), .55); });
  for (let i = 0; i < 30; i++) { const a = TAU * azar(i * 127.1), f = (.4 + .8 * azar(i * 311.7)) * (1 - exp(-q * 3.5)) * .8; astilla(c, ["#E8F8FF", "#8FD6F8", "#FF9A6A"][i % 3], cos(a) * f, -.25 + sin(a) * f + .7 * q * q, (.006 + .011 * ((i * .37) % 1)) * (1 - paso(.5, 1.1, q)), i + q * 6); }
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 30: el primer mes. Treinta llamitas, una por día, se prenden, se le meten adentro y lo vuelven azul. ---------- */
const PRENDE = (i) => .35 + i * .043, VUELA = (i) => 1.95 + ((i * .618) % 1) * .75;
function elMes(e) {
  const { c, t, golpe, arriba } = e, E = 3.3, cae = 4.72, alto = tope(arriba), fila = min(.115, (arriba - .42) / 5), G = (i) => [-.3 + (i % 6) * .12, -.37 - fila * (4 - Math.floor(i / 6))]; for (let f = 0; f < 5; f++) golpe(PRENDE(f * 6), 7 + f); golpe(2.5, 10); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  llena(e, "#1457B8", "#08316E", min(paso(E, E + .4, t), 1 - paso(4.3, 4.65, t)) * 1.1);
  let come = 0; for (let i = 0; i < 30; i++) {
    const L = PRENDE(i), [x, y] = G(i), v = VUELA(i), u = limitar((t - v) / .42); come += pulso(v + .36, v + .42, v + .56, t); if (u >= 1) continue; const w = u * u, lado = sin(u * PI) * (i % 2 ? .12 : -.12);
    velo(c, paso(.02 + i * .006, .14 + i * .006, t), () => chica(c, t > L ? "" : "gris", mezcla(x, 0, w) + lado, mezcla(y, -.14, w), (.17 + .1 * pulso(L, L + .07, L + .22, t)) * (1 - .35 * w) * min(1, fila / .1), { giro: u > 0 ? (Math.atan2(-.14 - y, -x) - PI / 2) * min(1, u * 5) : 0, forma: ["llama", "gota", min(1, u * 4)], t: t + i }));
  }
  // Salen a festejar con él, ya azules.
  const sale = paso(4.25, 4.75, t); if (t > E && sale < 1) velo(c, 1 - sale, () => { for (let i = 0; i < 30; i++) { const a = TAU * i / 15 + (i % 2) * .2 + t * .15, d = (i < 15 ? .37 : .47) * resorte(t - E - .05 - (i % 5) * .03); chica(c, "azul", cos(a) * d, -.2 + sin(a) * d * 1.2 - sale * .2, .13 + .03 * sin(t * 6 + i), { t: t + i }); } });
  const nivel = paso(.35, 1.65, t), aire = paso(E, E + .2, t) * (1 - paso(4.45, cae, t)) * alto, p = alPiso(t, cae, .3); come = min(1, come);
  tenir("", "azul", .55 * paso(2.15, 3, t) + .45 * paso(3.1, 3.3, t)); sombra(c, 1, .16 * aire, nivel > 0 ? t < 2.6 ? ROJO : COLOR.halo : COLOR.gris);
  rafiPlano(c, { t, y: -.16 * aire - .03 * come, tam: TAM * (mezcla(.8, 1.02, paso(2, 2.9, t)) + .2 * aire), prende: nivel > 0 ? 1 : 0, vivo: nivel > 0 ? 1 : .35, nivel: max(.02, nivel), sx: p.sx * (1 + .07 * come), sy: p.sy * (1 - .05 * come), forma: t < E ? ["llama", "pastilla", pulso(3.02, 3.2, 3.34, t)] : ["llama", "alta", .5 * alto * pulso(E, E + .18, 4.4, t)], cara: p.cara || (t < 1.7 ? "sorpresa" : t < 2 ? "risa" : t < E ? "sorpresa" : "risa"), mira: t < cae ? [0, -.9 * (1 - paso(1.8, 2.1, t))] : p.mira });
  if (t > cae) brasas(c, t, cae + .5, .52);
}

/* ---------- Día 60: dos meses. Viaja azul en el cohete, baja en el planeta violeta y el planeta lo carga. ---------- */
const nave = (c, o) => { if (pieza(c, "cohete", o)) return; c.save(); c.translate(o.x || 0, o.y || 0); c.rotate(-(o.rz || 0)); c.scale(o.k, o.k);
  for (const l of [-1, 1]) { c.fillStyle = ROJO; c.beginPath(); c.moveTo(l * .13, -.2); c.quadraticCurveTo(l * .25, -.12, l * .24, .03); c.lineTo(l * .12, -.02); c.closePath(); c.fill(); }
  c.fillStyle = "#F2F2F4"; c.beginPath(); c.moveTo(-.11, 0); c.bezierCurveTo(-.2, -.2, -.16, -.42, 0, -.6); c.bezierCurveTo(.16, -.42, .2, -.2, .11, 0); c.closePath(); c.fill(); c.fillStyle = ROJO; c.beginPath(); c.moveTo(-.108, -.452); c.quadraticCurveTo(-.065, -.53, 0, -.6); c.quadraticCurveTo(.065, -.53, .108, -.452); c.quadraticCurveTo(0, -.425, -.108, -.452); c.fill(); caja(c, FIERRO, -.11, -.015, .22, .03, .01); disco(c, "#8C8C8C", 0, -.26, .128); disco(c, "#0C0C0F", 0, -.26, .112); linea(c, ROJO, .012, [-.125, -.075], [.125, -.075]); c.restore(); };
const chorro = (c, k) => en(c, 0, -.02, PI, () => de(c, "azul", { y: .05, tam: k, forma: "gota", gira: PI }));
const asomado = (c, color, k, cara, t) => de(c, color, { y: -.175 * k, tam: .43 * k, cara, t });
// En teléfonos altos el planeta es más grande, para que no se le vea el borde de abajo.
const planeta = (c, abajo) => liso(() => { const r = max(.62, abajo / 2 + .16), halo = c.createRadialGradient(0, r, r - .02, 0, r, r + .2); [[0, "99"], [.25, "4D"], [.55, "1F"], [.8, "08"], [1, "00"]].forEach(([q, a]) => halo.addColorStop(q, `#8420F0${a}`)); disco(c, halo, 0, r, r + .2); const g = c.createRadialGradient(0, r, r - .32, 0, r, r); [[0, "#160438"], [.45, "#2A0A60"], [.78, "#7024BE"], [.95, "#AD48FD"], [1, "#CA7AFF"]].forEach((q) => g.addColorStop(...q)); disco(c, g, 0, r, r); });
function cohete(e) {
  const { c, t, golpe, ancho, arriba } = e, baja = 4.62, E = 6.45, cae = 7.15, alto = tope(arriba), esp = paso(2.2, 2.6, t); golpe(1.05, 10); golpe(1.3, 14); golpe(1.75, [40, 20, 40]); golpe(baja, [22, 30, 24]); for (let i = 0; i < 4; i++) golpe(5.15 + i * .28, 7 + i * 2); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  velo(c, esp, () => { llena(e, "#173A8C", "#060A22"); llena(e, "#4A1E96", "#14062E", 1.1 * paso(E, E + .5, t)); liso(() => { for (let i = 0; i < 50; i++) disco(c, i % 2 ? "#D69BFF" : "#FFFFFF", (azar(i * 127.1) - .5) * ancho, -arriba + azar(i * 311.7) * (arriba + .5) + min(t - 2, 6) * .05, .0015 + .003 * ((i * .71) % 1)); }); });
  if (t < 2.5) {
    const sube = t > 1.75 ? 2.6 * (t - 1.75) ** 1.7 : 0, entra = paso(.7, 1.1, t);
    velo(c, paso(0, .2, t), () => en(c, .006 * sin(t * 90) * paso(1.25, 1.7, t), -.05 - sube, 0, () => { const q = paso(1.3, 1.7, t); if (q > 0) chorro(c, .55 * q * (1 + .1 * sin(t * 40))); nave(c, { ry: -.95 * (1 - paso(.1, .8, t)), k: 1.05 }); if (t > 1.05) asomado(c, t > 1.15 ? "azul" : "gris", 1.05, t < 1.35 ? "calma" : "risa", t); }));
    if (t <= 1.05) de(c, "gris", { x: mezcla(-.34, 0, entra), y: -.236 * entra + -altura(t, .7, 1.1, .2), tam: mezcla(.55, .45, entra), cara: "sorpresa", mira: [.8, -.5], t });
    for (let i = 0; i < 9; i++) { const q = paso(1.35 + (i % 3) * .05, 1.6, t) * (1 - paso(2.1, 2.4, t)); chica(c, "azul", (i - 4) * (.05 + .05 * q), .02 - .02 * (i % 2), (.13 + .05 * (i % 3)) * q, { t: t * 1.5 + i }); }
  }
  velo(c, esp * (1 - paso(3.9, 4.2, t)), () => { for (const [x, y, k, v, w] of [[-.3, -.66, .07, .05, .12], [.34, .02, .045, .1, .22]]) { const X = x - (t - 3) * v, Y = y + (t - 3) * w; if (!pieza(c, "pelota", { x: X, y: Y, k })) disco(c, "#B9B9C8", X, Y, k); } });
  if (t > 2.35 && t < 4.2) { const u = (t - 2.35) / 1.75, w = u < .5 ? .5 * (1 - (1 - 2 * u) ** 2.2) : .5 + .5 * (2 * u - 1) ** 2.2; en(c, mezcla(-.85, .9, w), mezcla(.75, -1.25, w), .62 + .05 * sin(t * 5), () => { c.translate(0, .26); chorro(c, .62 * (1 + .08 * sin(t * 40))); nave(c, { k: 1, ry: .25 * sin(t * 3) }); asomado(c, "azul", 1, "risa", t); }); }
  const llega = paso(3.75, 4.3, t); if (llega <= 0) return;
  const nivel = .74 * limitar((t - 5.15) / 1) + .26 * paso(6.15, 6.3, t), aire = paso(E, E + .2, t) * (1 - paso(6.9, cae, t)) * alto, p = alPiso(t, t < 6 ? baja : cae, .3), a = t * .8 - 1, y = t < baja ? -1.5 * (1 - limitar((t - 4.15) / (baja - 4.15)) ** 1.8) : 0; let come = 0;
  en(c, 0, (e.abajo + .1) * (1 - llega) + .05 * (1 - p.sy), 0, () => {
    const k = .2 * paso(7.1, 7.4, t); if (k > 0) nave(c, { x: .4 * cos(a), y: -.66 * mezcla(.8, 1, alto) + .06 * sin(a), k, rz: -1.2 }); planeta(c, e.abajo);
    for (let i = 0; i < 14; i++) { const L = 4.75 + i * .075, u = limitar((t - L) / .5), x = ((i * .618) % 1 - .5) * .74; come += pulso(L + .42, L + .5, L + .66, t); if (u <= 0 || u >= 1) continue; const w = u * u; velo(c, paso(0, .2, u), () => chica(c, "violeta", mezcla(x, 0, w), mezcla(.4 - .1 * Math.abs(x), .03, w), .17 * (1 - .35 * w), { giro: -x * 1.2 * u, forma: ["llama", "gota", min(1, u * 3)], t: t + i })); }
    if (t <= 4.15) return; come = min(1, come); tenir("azul", "violeta", nivel); const carga = t > 4.85 && t < E;
    rafiPlano(c, { t, y: y - .16 * aire, tam: TAM * (1.1 + .06 * nivel * (1 - aire) + .2 * aire), sx: p.sx * (1 + .05 * come), sy: p.sy * (1 - .04 * come), forma: t < baja + .1 ? ["gota", "llama", paso(baja - .05, baja + .1, t)] : t < E ? ["llama", "pastilla", pulso(6.15, 6.36, E + .04, t)] : ["llama", "alta", .5 * alto * pulso(E, E + .18, 6.9, t)], cara: carga ? "sorpresa" : t < cae ? "risa" : p.cara, mira: carga ? [0, .8 * paso(4.85, 5, t) * (1 - paso(5.9, 6.1, t))] : t < cae ? [0, 0] : p.mira });
    if (t > cae) brasas(c, t, cae + .5, .56);
  });
}

/* ---------- Día 90: el final. Vuelven la roja, la azul y la violeta, se funden con la dorada y nace la de todos los colores. ---------- */
function copa(c, k, adelante) { // el pebetero, liso y dorado
  if (k <= 0 || pieza(c, "copa", { rx: .22, k, corte: adelante ? 1 : -1, luz: .6, desde: [0, 1] })) return; c.save(); c.scale(k, k); if (!adelante) { c.fillStyle = "#8A5A10"; c.beginPath(); c.ellipse(0, -.2, .25, .035, 0, 0, TAU); c.fill(); c.restore(); return; }
  caja(c, "#B8791A", -.13, -.022, .26, .034, .012); poligono(c, "#E29A1F", [-.035, -.08], [.035, -.08], [.075, -.018], [-.075, -.018]); c.fillStyle = ORO; c.beginPath(); c.moveTo(-.25, -.2); c.quadraticCurveTo(0, -.13, .25, -.2); c.bezierCurveTo(.23, -.11, .12, -.068, 0, -.068); c.bezierCurveTo(-.12, -.068, -.23, -.11, -.25, -.2); c.fill(); c.restore();
}
const LLAMAS = ["", "azul", "violeta", "dorado"], ANGULO = [PI, -PI / 2, 0, PI / 2], TONO = ["#FF2A33", "#26A2FA", "#AD48FD", "#FDB626"];
function elFinal(e) {
  const { c, t, golpe, arriba } = e, E = 3.05, cae = 5, alto = tope(arriba); for (let j = 0; j < 3; j++) golpe(.35 + j * .28, 8 + j * 2); golpe(1.85, 12); golpe(E, [40, 24, 30]); golpe(cae, [24, 30, 28]);
  llena(e, "#6A34D0", "#26105C", min(paso(E, E + .4, t), 1 - paso(4.5, 4.9, t)) * 1.1);
  if (t < E + .06) {
    const u = paso(1.75, 2, t), v = limitar((t - 1.8) / (E - 1.8)), P = (j, w) => { const a = ANGULO[j] + 9 * w ** 2, d = .34 * (1 - w ** 3) * (j === 3 ? paso(0, .25, w) : 1); return [cos(a) * d, -.2 + sin(a) * d * 1.1]; };
    if (v > 0) liso(() => { c.save(); c.globalCompositeOperation = "lighter"; const g = c.globalAlpha; for (let j = 0; j < 4; j++) for (let i = 30; i > 0; i--) { const w = v - i * .007; if (w < 0) continue; c.globalAlpha = g * .1 * (1 - i / 31); disco(c, TONO[j], ...P(j, w), .07 * (1 - i / 31) + .004); } c.restore(); });
    for (let j = 3; j >= 0; j--) { const k = j === 3 ? 1 : resorte(t - .35 - j * .28); if (k <= 0) continue; const [x, y] = P(j, v), T = j === 3 ? mezcla(.9, .5, u) : .48 * k; de(c, LLAMAS[j], { t: t + j, x, y: (j === 3 && v <= 0 ? 0 : y + .09) - altura(t, 1.35, 1.65, .07), tam: T * (1 - .3 * v ** 3), gira: u > .5 ? PI : 0, forma: ["llama", "bola", u], cara: j === 3 && t < 1.25 ? "sorpresa" : "risa", mira: j === 3 ? [[-.9, 0], [0, -.9], [.9, 0]][min(2, max(0, Math.floor((t - .3) / .28)))] : [0, 0] }); } return;
  }
  const aire = 1 - paso(4.7, cae, t), q = t - E, p = alPiso(t, cae), taza = resorte(t - 4.6);
  if (q < 1.6) liso(() => { for (let i = 0; i < 26; i++) { const a = TAU * azar(i * 127.1), d = (.2 + .5 * azar(i * 311.7)) * (1 - exp(-q * 4)); disco(c, ["#FF6FCB", "#3FA9FF", "#FFB04A", "#FFFFFF"][i % 4], cos(a) * d, -.3 + sin(a) * d * 1.2 + .25 * q * q, (.007 + .01 * ((i * .37) % 1)) * (1 - q / 1.6)); } });
  en(c, 0, .015, 0, () => { tenir("galaxia"); copa(c, 1.05 * taza, false); rafiPlano(c, { t, y: -.12 - .1 * aire, tam: TAM * (1 + .3 * alto * aire * paso(E, E + .25, t)), sx: p.sx, sy: p.sy, mira: p.mira, forma: ["llama", "alta", .7 * alto * pulso(E, E + .22, 4.3, t)], cara: p.cara || (q < .9 ? "sorpresa" : "risa") }); copa(c, 1.05 * taza, true); });
  [[-.38, .05, .22, 0], [.38, .05, .22, 1], [-.29, .08, .17, 2], [.29, .08, .17, 3]].forEach(([x, y, k, j], i) => { const s = resorte(t - 5.35 - i * .12); if (s > 0) de(c, LLAMAS[j], { t: t + i, x, y: y - altura(t, 5.4 + i * .12, 5.75 + i * .12, .06), tam: k * s, cara: "risa", fino: 1 }); }); tenir("galaxia");
}

export const HITOS = {
  7: { nombre: "Rompe el hielo", pinta: descongelarse, numero: 4.03, dura: 4.9, antes: "#CFEBFB" },
  30: { nombre: "El primer mes", pinta: elMes, cambia: 2.9, numero: 4.77, dura: 5.8 },
  60: { nombre: "Dos meses", pinta: cohete, cambia: 5.6, numero: 7.18, dura: 8 },
  90: { nombre: "Los noventa", pinta: elFinal, cambia: 3.05, numero: 5.05, dura: 6.6 },
};
