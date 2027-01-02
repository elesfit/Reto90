/* Las escenas de la racha: un momento propio de Rafi para cada festejo, al estilo de Duolingo.
   Fondo liso, una sola idea y Rafi bien actuado: se aplasta antes de moverse, se estira al salir y se acomoda con un resorte.
   Se dibujan en vivo, así se ven nítidas en cualquier celular y no suman videos a la descarga.
   Medidas: 1 es el ancho del cuadro de Rafi; (0, 0) es el piso donde se para Rafi, hacia arriba negativo.
   Para sumar una, agregarla a ESCENAS. */
import { motorRafi } from "./rafaga/rafi.js";
import { vibrar } from "./vibrar.js";

const TAU = Math.PI * 2, { sin, cos, max, min, exp } = Math;
const limitar = (x) => min(1, max(0, x));
const paso = (a, b, x) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const pulso = (a, b, d, x) => paso(a, b, x) * (1 - paso(b, d, x));
const mezcla = (a, b, u) => a + (b - a) * u;

function luz(c, x, y, r, color, fuerza) {
  if (fuerza <= .003 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [p, a] of [[0, 1], [.25, .55], [.5, .22], [.75, .06], [1, 0]]) g.addColorStop(p, `rgba(${color},${a * min(1, fuerza)})`);
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Resorte: llega, se pasa un poco y se acomoda. */
const resorte = (t, rapidez = 15, freno = 7) => t <= 0 ? 0 : 1 - exp(-freno * t) * cos(rapidez * t);
/** Reposo tranquilo: respira, mira a un costado y parpadea. */
const reposo = (t) => { const k = t % 4.2, b = sin(t * 2.4); return { sx: 1 - .012 * b, sy: 1 + .018 * b, mira: [.45 * pulso(1.5, 1.68, 2.5, k), 0], parpadea: k > 3.3 && k < 3.42 }; };

/* ---------- Día 1: el despertar. Una sola idea: la llamita se despierta. ---------- */
function despertar(e) {
  const { c, t, rafi, golpe } = e, abre = .6, mira = .92, toma = 1.5, crece = 1.78, q = t - crece; golpe(abre, 8); golpe(crece, [18, 30, 28]);
  const sube = resorte(q), toma1 = paso(toma, toma + .16, t) * (1 - paso(crece - .02, crece + .05, t)), fin = t > crece + 1, r = reposo(max(0, t - crece - 1));
  const tam = mezcla(.74, 1.2, sube), dormido = 1 - paso(abre, abre + .25, t), aire = sin(t * 4.2 - .6);
  luz(c, 0, -.32 * tam, mezcla(.34, .78, sube), "229,57,53", mezcla(.05, .2, sube) * paso(0, .4, t));
  // Estira cuando crece, se aplasta al tomar impulso; dormido respira hondo.
  const es = .2 * pulso(crece - .01, crece + .08, crece + .26, t), sy = (1 + .035 * aire * dormido) * (1 - .2 * toma1 + es), sx = (1 - .02 * aire * dormido) * (1 + .13 * toma1 - es * .5);
  // Abre un ojo, después los dos, mira para cada lado, junta fuerza y sonríe.
  const cierra = (a) => t > a && t < a + .07, lado = - pulso(mira + .06, mira + .16, mira + .3, t) + pulso(mira + .28, mira + .4, toma + .04, t);
  const cara = t < abre ? "cerrados" : cierra(mira - .05) ? "cerrados" : t < mira ? "guino" : t < toma ? "calma" : t < crece ? "cerrados" : fin && r.parpadea ? "cerrados" : t < crece + 1.9 ? "risa" : "calma";
  c.save(); c.globalAlpha = paso(0, .25, t);
  rafi({ y: -.07 * pulso(crece, crece + .16, crece + .36, t), tam, sx: sx * (fin ? r.sx : 1), sy: sy * (fin ? r.sy : 1), giro: .05 * sin((t - toma) * 42) * toma1, llama: mezcla(.3, .72, sube), luz: mezcla(.62, 1, paso(abre - .05, crece + .1, t)), mira: fin ? r.mira : [lado, 0], cara }); c.restore();
}

/* ---------- Día 3: tres saltitos, cada uno más alto. Cada caída enciende un día. ---------- */
const CAE = [.8, 1.45, 2.3], SALE = [.45, 1.02, 1.72], ALTO = [.13, .25, .5];
function saltitos(e) {
  const { c, t, rafi, golpe } = e, llega = CAE[2], fin = t > llega + 1, r = reposo(max(0, t - llega - 1)); CAE.forEach((x, i) => golpe(x, [10, 14, [18, 30, 28]][i]));
  let alto = 0, junta = 0, cae = 0, estira = 0, sube = 0;
  CAE.forEach((x, i) => {
    const u = (t - SALE[i]) / (x - SALE[i]); if (u > 0 && u < 1) { alto = ALTO[i] * 4 * u * (1 - u); estira = (.1 + .05 * i) * (2 * u - 1) ** 2; sube = 1 - 2 * u; }
    junta += (.14 + .06 * i) * paso(SALE[i] - .2, SALE[i] - .05, t) * (1 - paso(SALE[i] - .03, SALE[i] + .03, t)); cae += (.16 + .07 * i) * pulso(x - .01, x + .06, x + .24, t);
  });
  const tam = .78 + .1 * resorte(t - CAE[0]) + .1 * resorte(t - CAE[1]) + .22 * resorte(t - llega), ap = junta + cae, vuela = alto > .01;
  luz(c, 0, -.3 * tam - alto * .7, mezcla(.4, .78, (tam - .78) / .42), "229,57,53", mezcla(.08, .2, (tam - .78) / .42) * paso(0, .3, t));
  c.save(); c.scale(1, .16); luz(c, 0, 0, .3 * tam * (1 - alto * .7), "229,57,53", .4 * (1 - alto * 1.4) * paso(0, .3, t)); c.restore();
  const cara = vuela ? "risa" : t < SALE[0] - .2 ? "calma" : t < SALE[0] ? "decidido" : t < SALE[2] - .22 ? "calma" : t < SALE[2] ? "cerrados" : fin && r.parpadea ? "cerrados" : t < llega + 2 ? "risa" : "calma";
  c.save(); c.globalAlpha = paso(0, .25, t);
  rafi({ y: -alto, tam, sx: (1 + ap * .7 - estira * .55) * (fin ? r.sx : 1), sy: (1 - ap + estira) * (fin ? r.sy : 1), llama: mezcla(.45, .72, (tam - .78) / .42), mira: fin ? r.mira : [0, -.5 * sube * vuela], cara }); c.restore();
}

/* ---------- Día 7: sale del hielo. Tres golpecitos, el bloque se parte limpio y se sacude el frío. ---------- */
const TOCA = [.95, 1.4, 1.9], CAIDA = 2.2, HIELO = { w: 584, h: 820, x: .505, y: .498, ancho: .74, centro: -.5 };
/** Cómo se parte el bloque: cada pedazo es una porción del mismo dibujo, desde el centro hacia un borde. */
const CORTES = [-2.75, -1.95, -.95, -.1, .75, 1.6, 2.5], QUIEBRE = [.16, -.14, .12, -.15, .13, -.12, .15];
function hielo(e) {
  const { c, t, rafi, golpe, dibujos } = e, rompe = TOCA[2], q = t - rompe, roto = q >= 0, fin = t > CAIDA + 1.35, r = reposo(max(0, t - CAIDA - 1.35)); TOCA.forEach((x, i) => golpe(x, [8, 12, [25, 20, 20]][i])); golpe(CAIDA, 16);
  const toque = TOCA.reduce((s, x, i) => s + (i < 2 || !roto ? pulso(x - .07, x, x + .16, t) : 0), 0), junta = TOCA.reduce((s, x) => s + paso(x - .24, x - .1, t) * (1 - paso(x - .08, x - .01, t)), 0);
  const bajada = limitar(q / (CAIDA - rompe)) ** 2, cae = .26 * pulso(CAIDA - .01, CAIDA + .07, CAIDA + .28, t), crece = resorte(t - CAIDA - .04), sacude = paso(CAIDA + .42, CAIDA + .5, t) * (1 - paso(CAIDA + .74, CAIDA + .94, t)), vaiven = sin((t - CAIDA) * 46) * sacude;
  const tam = mezcla(.86, 1.2, crece), luzR = mezcla(.85, 1, paso(rompe - .05, CAIDA, t)), entra = paso(0, .3, t);
  luz(c, 0, mezcla(-.5, -.36, bajada), .7, roto ? "229,57,53" : "90,170,215", mezcla(.13, .2, crece) * entra);
  const cara = t < .5 ? "cerrados" : t < .56 ? "medio" : t < TOCA[0] - .2 ? "calma" : !roto ? "decidido" : t < CAIDA ? "sorpresa" : sacude > .1 || (fin && r.parpadea) ? "cerrados" : t < CAIDA + 2.4 ? "risa" : "calma";
  c.save(); c.globalAlpha = entra;
  rafi({ x: .012 * vaiven, y: mezcla(-.27, 0, bajada), tam, sx: (1 + .1 * junta + .05 * toque + cae * .7 - .07 * bajada * !crece) * (1 + .03 * vaiven) * (fin ? r.sx : 1), sy: (1 - .13 * junta + .1 * toque - cae + .1 * bajada * !crece) * (fin ? r.sy : 1), giro: .07 * vaiven, llama: mezcla(.34, .72, crece), luz: luzR, mira: fin ? r.mira : [.9 * pulso(.58, .64, .76, t) * (t < TOCA[0] - .2), 0], cara }); c.restore();
  if (q > .55) { escarcha(c, t - CAIDA - .45, tam); return; }
  const { w, h, x, y, ancho, centro } = HIELO, alto = ancho * h / w, rajado = t >= TOCA[1];
  const bloque = () => c.drawImage(dibujos.hielo, rajado ? w : 0, 0, w, h, -ancho * x, -alto * y, ancho, alto);
  if (!roto) { c.save(); c.globalAlpha = entra; c.translate(0, centro + alto * (1 - y)); c.rotate(.035 * toque * (t < TOCA[1] - .1 ? -1 : 1)); c.scale(1 + .015 * toque, 1 + .015 * toque); c.translate(0, -alto * (1 - y)); bloque(); c.restore(); return; }
  CORTES.forEach((a, i) => { // cada pedazo se abre hacia su lado, gira un poco y cae
    const b = CORTES[(i + 1) % CORTES.length] + (i === CORTES.length - 1 ? TAU : 0), m = (a + b) / 2, v = .55 + .12 * (i % 3), va = (1 - exp(-3 * q)) / 3 * 2.2 * v;
    c.save(); c.globalAlpha = 1 - paso(.25, .55, q); c.translate(cos(m) * va, centro + sin(m) * va * .8 + 1.5 * q * q); c.translate(cos(m) * .25, sin(m) * .35); c.rotate((cos(m) >= 0 ? 1 : -1) * q * (.5 + .25 * (i % 3))); const k = 1 - .6 * paso(.02, .5, q); c.scale(k, k); c.translate(-cos(m) * .25, -sin(m) * .35);
    const quiebra = (ang, k) => [cos(ang + QUIEBRE[k]) * .22, sin(ang + QUIEBRE[k]) * .3], j = (i + 1) % CORTES.length;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(...quiebra(a, i)); c.lineTo(cos(a) * 1.2, sin(a) * 1.2); c.lineTo(cos(m) * 1.6, sin(m) * 1.6); c.lineTo(cos(b) * 1.2, sin(b) * 1.2); c.lineTo(...quiebra(b, j)); c.closePath(); c.clip(); bloque(); c.restore();
  });
}
/** La poca escarcha que se saca de encima al sacudirse. */
function escarcha(c, t, tam) {
  if (t < 0 || t > .9) return;
  c.save(); c.fillStyle = "#dff3fb"; for (let i = 0; i < 9; i++) { const a = -Math.PI * (.08 + .84 * i / 8), v = .5 + .16 * ((i * 5) % 4), u = t - .02 * ((i * 3) % 5); if (u < 0) continue; c.globalAlpha = 1 - paso(.35, .8, u); c.beginPath(); c.arc(cos(a) * (.2 * tam + v * u), -.28 * tam + sin(a) * (.2 * tam + v * u) + .9 * u * u, .008 + .003 * (i % 3), 0, TAU); c.fill(); } c.restore();
}

/* ---------- Día 9: la barra. Lo aplasta, prueba una vez, junta fuerza y la levanta. ---------- */
function barra(e) {
  const { c, t, rafi, golpe, dibujos } = e, baja = .98, sube = 1.58, cae = 2.14, q = t - sube, fin = t > cae + .9, r = reposo(max(0, t - cae - .9)); golpe(baja, 10); golpe(sube, 14); golpe(cae, [22, 24, 22]);
  const arriba = resorte(q), entra = paso(0, .25, t), intento = paso(.5, .78, t) * (1 - paso(.86, baja, t)), junta = paso(1.28, 1.5, t) * (1 - paso(sube - .02, sube + .05, t)), rebote = pulso(baja - .01, baja + .06, baja + .26, t), peso = pulso(cae - .01, cae + .07, cae + .32, t);
  const tam = mezcla(1.02, 1.2, arriba), sy = (mezcla(.72, 1, arriba) + .17 * intento - .07 * rebote - .08 * junta + .1 * pulso(sube, sube + .09, sube + .28, t) - .2 * peso) * (fin ? r.sy : 1), sx = (1 + (1 - sy) * .55) * (fin ? r.sx : 1);
  const u = limitar(q / (cae - sube)), vuelo = .36 * 4 * u * (1 - u), esfuerzo = .012 * sin(t * 44) * paso(.6, .78, t) * (1 - paso(.86, .94, t));
  luz(c, 0, -.3 * tam, mezcla(.4, .78, arriba), "229,57,53", mezcla(.08, .2, arriba) * entra);
  const cara = t < .5 ? "cerrados" : t < .9 ? "decidido" : t < 1.28 ? "cerrados" : t < sube ? "decidido" : fin && r.parpadea ? "cerrados" : t < cae + 2 ? "risa" : "calma";
  c.save(); c.globalAlpha = entra; rafi({ x: esfuerzo, tam, sx, sy, llama: mezcla(.3, .62, arriba), mira: fin ? r.mira : [0, 0], cara });
  // La barra se apoya en la cabeza y se curva con el peso: cada mitad gira un poco desde el medio.
  const { width: w, height: h } = dibujos.barra, ancho = .98, alto = ancho * h / w, curva = .035 * (1 - paso(0, .1, q)) + .05 * rebote + .03 * intento + .09 * peso - .05 * pulso(sube + .02, sube + .14, cae, t);
  c.translate(esfuerzo, -.37 * tam * sy - vuelo); c.rotate(.5 * esfuerzo + .02 * sin(t * 1.7) * paso(cae + .3, cae + 1, t));
  for (const l of [-1, 1]) { c.save(); c.rotate(l * curva); c.drawImage(dibujos.barra, l < 0 ? 0 : w / 2 - 1, 0, w / 2 + 1, h, l < 0 ? -ancho / 2 : -ancho / w, -alto / 2, ancho / 2 + ancho / w, alto); c.restore(); }
  c.restore();
}

/* ---------- Día 11: la campana. La mira, salta y la hace sonar con la cabeza. ---------- */
function campana(e) {
  const { c, t, rafi, golpe, dibujos, arriba } = e, sale = 1.02, toca = 1.26, cae = 1.52, q = t - toca, fin = t > cae + .9, r = reposo(max(0, t - cae - .9)); golpe(toca, [26, 30, 16]); golpe(cae, 10);
  const { width: w, height: h } = dibujos.campana, ancho = .34, alto = ancho * h / w, techo = max(-1.3, -arriba + .1), entra = paso(0, .25, t), junta = paso(.72, .96, t) * (1 - paso(sale - .02, sale + .05, t)), peso = pulso(cae - .01, cae + .07, cae + .28, t);
  const tam = mezcla(.95, 1.08, resorte(t - cae)), llega = max(.08, -(techo + alto) - .33 * .95), u = (t - sale) / (cae - sale), y = u > 0 && u < 1 ? llega * 4 * u * (1 - u) : 0, estira = u > 0 && u < 1 ? .13 * (2 * u - 1) ** 2 : 0, choca = pulso(toca - .01, toca + .03, toca + .12, t);
  const sy = (1 - .22 * junta - .22 * peso + estira - .14 * choca) * (fin ? r.sy : 1), sx = (1 + .15 * junta + .15 * peso - estira * .5 + .08 * choca) * (fin ? r.sx : 1), suena = q > 0 ? exp(-2.6 * q) : 0;
  luz(c, 0, -.3 * tam - y * .7, mezcla(.5, .76, paso(toca, cae, t)), "229,57,53", mezcla(.1, .2, paso(toca, cae, t)) * entra);
  c.save(); c.globalAlpha = entra; c.save(); c.translate(0, techo - .03 * choca); c.rotate(.13 * sin(q * 15) * suena); c.drawImage(dibujos.campana, -ancho * .455, 0, ancho, alto); c.restore();
  // El sonido: dos pares de arcos cortos que se abren a los costados y se apagan.
  c.lineCap = "round"; c.strokeStyle = "#f2c25b";
  for (const d of [0, .13]) { const v = (q - d) / .5; if (v <= 0 || v >= 1) continue; c.globalAlpha = entra * (1 - v) * .9; c.lineWidth = .013 * (1 - .5 * v); for (const l of [0, Math.PI]) { c.beginPath(); c.arc(0, techo + alto * .38, .22 + .15 * (1 - (1 - v) ** 2), l - .42, l + .42); c.stroke(); } }
  c.globalAlpha = entra;
  const cara = t > .28 && t < .35 ? "cerrados" : t < .72 ? "calma" : t < sale ? "decidido" : t < toca ? "calma" : fin && r.parpadea ? "cerrados" : t < cae + 2 ? "risa" : "calma";
  rafi({ y: -y, tam, sx, sy, llama: mezcla(.4, .7, paso(cae, cae + .3, t)), mira: fin ? r.mira : [0, -.9 * paso(.35, .45, t)], cara }); c.restore();
}

/* ---------- Día 14: la corona. Le queda grande, le tapa los ojos, da un saltito y se la acomoda. ---------- */
function corona(e) {
  const { c, t, rafi, golpe, dibujos } = e, cae = 1.1, salta = 2.02, pone = 2.56, q = t - salta, fin = t > pone + 1, r = reposo(max(0, t - pone - 1)); golpe(cae, 16); golpe(pone, [18, 30, 28]);
  const crece = resorte(t - pone), tam = mezcla(1, 1.18, crece), entra = paso(0, .25, t), junta = paso(salta - .24, salta - .06, t) * (1 - paso(salta - .02, salta + .05, t)), peso = pulso(cae - .01, cae + .07, cae + .3, t), pisa = pulso(pone - .01, pone + .07, pone + .3, t);
  const u = limitar(q / .38), y = .17 * 4 * u * (1 - u), sy = (1 - .2 * junta - .2 * peso - .15 * pisa + .1 * pulso(salta, salta + .06, salta + .2, t)) * (fin ? r.sy : 1), sx = (1 + (1 - sy) * .6) * (fin ? r.sx : 1);
  const giro = .1 * (pulso(cae + .3, cae + .42, cae + .58, t) - pulso(cae + .5, cae + .62, cae + .78, t));
  luz(c, 0, -.32 * tam, mezcla(.5, .8, crece), t < pone ? "229,57,53" : "236,150,52", mezcla(.1, .18, crece) * entra);
  // La corona cae del cielo, queda sobre los ojos y vuelve a volar con el saltito hasta su lugar.
  const v = limitar(q / (pone - salta)), cabeza = mezcla(.115, .31, paso(.3, .8, v)) * tam * sy, libre = t < cae ? 1.5 * (1 - limitar((t - .62) / (cae - .62)) ** 2) : v < 1 ? .36 * 4 * v * (1 - v) : 0, ladeo = giro + (t < cae ? -.5 * (1 - limitar((t - .62) / (cae - .62))) : .07 * paso(.5, 1, v) + .1 * sin(v * Math.PI));
  const { width: w, height: h } = dibujos.corona, ancho = mezcla(.66, .54, paso(.3, .9, v)), alto = ancho * h / w, pon = (frente) => {
    if (t < .62) return; c.save(); c.translate(0, -.26 * tam); c.rotate(giro); c.translate(0, .26 * tam - max(v < 1 && t > salta ? 0 : y, 0) - cabeza - libre); c.rotate(ladeo - giro);
    // El borde de adelante va sobre Rafi; el hueco de abajo, detrás de la cabeza.
    if (frente) { c.beginPath(); c.moveTo(-ancho, -alto * 2); c.lineTo(ancho, -alto * 2); c.lineTo(ancho, .01); c.lineTo(ancho * .41, .01); c.quadraticCurveTo(0, -alto * .075, -ancho * .41, .01); c.lineTo(-ancho, .01); c.closePath(); c.clip(); }
    c.drawImage(dibujos.corona, -ancho / 2, -alto * .9, ancho, alto); c.restore();
  };
  const cara = t < .5 ? "calma" : t < cae + .28 ? "sorpresa" : t < salta - .24 ? "calma" : t < salta ? "cerrados" : t < pone ? "sorpresa" : fin && r.parpadea ? "cerrados" : t < pone + 2.1 ? "risa" : "calma";
  c.save(); c.globalAlpha = entra; pon(false);
  rafi({ y: -y, tam, sx, sy, giro, llama: mezcla(.4, .66, crece), mira: fin ? r.mira : [0, -paso(.45, .55, t) * (t < cae || t > salta)], cara }); pon(true); c.restore();
}

/** `numero`: cuándo cambia el número; `dura`: cuándo aparecen los botones; `enciende`: cuándo se prende cada uno de los últimos días. Después Rafi sigue vivo. */
export const ESCENAS = Object.freeze({
  1: { nombre: "El despertar", pinta: despertar, numero: 1.95, dura: 2.9 },
  3: { nombre: "Tres saltitos", pinta: saltitos, numero: 2.32, dura: 3.2, enciende: CAE },
  7: { nombre: "Sale del hielo", pinta: hielo, numero: 2.25, dura: 3.5, dibujos: ["hielo"] },
  9: { nombre: "La barra", pinta: barra, numero: 2.16, dura: 3, dibujos: ["barra"] },
  11: { nombre: "La campana", pinta: campana, numero: 1.28, dura: 2.3, dibujos: ["campana"] },
  14: { nombre: "La corona", pinta: corona, numero: 2.58, dura: 3.6, dibujos: ["corona"] },
});
const cargar = async (n) => { const i = new Image(); i.src = `assets/racha/${n}.webp`; await i.decode(); return [n, i]; };

/** Monta la escena del día sobre la ventana del festejo. `null` si ese día no tiene o el celular no puede dibujarla. */
export function montarEscena(dias, caja, aire) {
  const escena = ESCENAS[dias], lienzo = document.createElement("canvas"), c = escena && lienzo.getContext("2d"); if (!c) return null;
  lienzo.className = "rf-escena"; lienzo.setAttribute("aria-hidden", "true"); aire.before(lienzo);
  const figura = document.createElement("canvas"), f = figura.getContext("2d"); figura.width = 480; figura.height = 600;
  let motor = null, dibujos = null, estado = "espera", vivoAun = true, W = 0, H = 0, U = 0, piso = 0, ms = 0, cuadros = 0, suma20 = 0, nitidez = 2, dibujado = true;
  const foto = new Image(); foto.src = "ui/rafaga/fijas/cuerpo.webp";
  const pedidos = Promise.all((escena.dibujos || []).map(cargar)).then(Object.fromEntries, () => null);
  motorRafi(480, () => !vivoAun, foto).then(async (m) => { dibujos = await pedidos; if (!vivoAun || !m || !dibujos) { m?.liberar(); estado = "falla"; } else { motor = m; estado = "listo"; } }, () => { estado = "falla"; });
  function medir() {
    const r = aire.getBoundingClientRect(), d = min(nitidez, devicePixelRatio || 1); if (r.width === U && innerWidth === W && innerHeight === H && lienzo.width === Math.round(W * d)) return;
    U = r.width; W = innerWidth; piso = r.top + r.height * .8865; H = innerHeight; lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); lienzo.style.cssText = `width:${W}px;height:${H}px`; c.setTransform(d, 0, 0, d, 0, 0);
  }
  const hechos = new Set();
  function pinta(t) {
    if (!motor) return false; medir(); dibujado = true;
    c.save(); c.fillStyle = "#060608"; c.fillRect(0, 0, W, H); c.translate(W / 2, piso); c.scale(U, U);
    const rafi = ({ x = 0, y = 0, tam = 1, sx = 1, sy = 1, giro = 0, llama = .7, luz: brillo = 1, mira = [0, 0], cara = "calma" }) => {
      f.globalCompositeOperation = "source-over"; f.globalAlpha = 1; f.clearRect(0, 0, 480, 600);
      if (!motor.pintar(f, t + 8 / 24, { cara, mira, llama: min(1, llama) })) { dibujado = false; return; }
      f.globalCompositeOperation = "source-atop";
      if (brillo < 1) { f.fillStyle = `rgba(6,3,5,${.72 * (1 - brillo)})`; f.fillRect(0, 0, 480, 600); }
      const k = tam * .8 / 480;
      c.save(); c.translate(x, y - .26 * tam); c.rotate(giro); c.translate(0, .26 * tam); c.scale(k * sx, k * sy); c.drawImage(figura, -240, -514); c.restore();
    };
    escena.pinta({ c, t, rafi, ancho: W / U, arriba: piso / U, abajo: (H - piso) / U, dibujos, golpe: (q, p) => { if (t >= q && !hechos.has(q)) { hechos.add(q); if (t < q + .2) vibrar(p); } } }); c.restore();
    // Si el celular no llega, todo se dibuja más liviano: primero la nitidez, después Rafi.
    const ya = performance.now(); if (ms && ya - ms < 400) { suma20 += ya - ms; if (++cuadros === 12) { if (suma20 / 12 > 38) { if (nitidez > 1.25) nitidez = 1.25; else motor.reducir(); } cuadros = suma20 = 0; } } ms = ya;
    return dibujado;
  }
  return { ...escena, lienzo, pinta, get estado() { return estado; }, soltar() { vivoAun = false; motor?.liberar(); motor = dibujos = null; lienzo.remove(); } };
}
