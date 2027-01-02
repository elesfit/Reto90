/* Las escenas de la racha: una por festejo, en 2D y sin imágenes, con la receta de las rachas de Duolingo (estudiadas en la colección Open UI).
   Rafi empieza gris, se aplasta hasta ser una pastilla, ahí se enciende, sale como una gota y cae. Recién entonces el número toma color.
   Cada día cuenta algo propio con esa misma base. Medidas: 1 es el ancho del cuadro; (0, 0) es el piso, hacia arriba negativo.
   Para sumar una, agregarla a ESCENAS. */
import { COLOR, rafiPlano } from "./rafi-plano.js";
import { vibrar } from "./vibrar.js";

const TAU = Math.PI * 2, { sin, cos, max, min, exp, PI } = Math;
const limitar = (x) => min(1, max(0, x));
const paso = (a, b, x) => { const u = limitar((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const pulso = (a, b, d, x) => paso(a, b, x) * (1 - paso(b, d, x));
const mezcla = (a, b, u) => a + (b - a) * u;
const TAM = .46;

/** Resorte: llega, se pasa un poco y se acomoda. */
const resorte = (t, rapidez = 15, freno = 7) => t <= 0 ? 0 : 1 - exp(-freno * t) * cos(rapidez * t);
/** Reposo tranquilo: respira, mira a un costado y parpadea. */
const reposo = (t) => { const k = t % 4.2, b = sin(t * 2.4); return { sx: 1 - .012 * b, sy: 1 + .018 * b, mira: [.45 * pulso(1.5, 1.68, 2.5, k), 0], parpadea: k > 3.3 && k < 3.42 }; };

/* ---------- Piezas planas que comparten las escenas ---------- */
/** La luz de Rafi en el piso: se apaga hacia los bordes y se achica cuando sube. */
function sombra(c, ancho, alto, color = COLOR.rojo) { const k = max(.25, 1 - alto * 1.1) * ancho; c.save(); c.globalAlpha *= color === COLOR.gris ? .035 : .05; c.fillStyle = color; for (let i = 0; i < 9; i++) { const q = 1.25 - i * .11; c.beginPath(); c.ellipse(0, .012, .25 * k * q, .034 * k * q, 0, 0, TAU); c.fill(); } c.restore(); }
/** Puntitos que salen, frenan y se achican hasta desaparecer. */
function chispas(c, q, y, n = 9, lejos = .42, colores = [COLOR.rojo, COLOR.claro, COLOR.blanco]) {
  if (q <= 0 || q >= .75) return;
  for (let i = 0; i < n; i++) { const a = TAU * (i + .35 * (i % 2)) / n - .4, r = mezcla(.16, lejos * (.8 + .1 * (i % 4)), 1 - (1 - limitar(q / .6)) ** 3), k = (.011 + .004 * (i % 3)) * (1 - paso(.2, .72, q)); c.fillStyle = colores[i % colores.length]; c.beginPath(); c.arc(cos(a) * r, y + sin(a) * r + .25 * q * q, k, 0, TAU); c.fill(); }
}
/** Las brasas del Rafi original: un punto claro con su halo, que sube de la punta mientras descansa. */
function brasas(c, t, desde, alto) { for (let i = 0; i < 3; i++) { const q = t - desde - i * .7; if (q < 0) continue; const u = (q % 2.1) / 2.1, k = sin(PI * u), x = [.05, -.06, .11][i] + .02 * sin(u * 7 + i), y = -alto - .2 * u; c.save(); for (let j = 0; j < 6; j++) { c.globalAlpha = .09 * k; c.fillStyle = "#F2101C"; c.beginPath(); c.ellipse(x, y, .006 + .004 * (6 - j), .008 + .006 * (6 - j), 0, 0, TAU); c.fill(); } c.globalAlpha = .9 * k; c.fillStyle = COLOR.claro; c.beginPath(); c.ellipse(x, y, .004, .006, 0, 0, TAU); c.fill(); c.restore(); } }
/** Lo que tienen en común todas: se aplasta hasta ser pastilla, cambia de color ahí y sale disparado. */
const LATE = (t, junta, sale) => ({ u: paso(junta, junta + .16, t) * (1 - paso(sale, sale + .07, t)), prende: t >= sale - .1 ? 1 : 0 });
/** Al caer: se aplasta, rebota y queda quieto, respirando. */
function alPiso(t, cae, fuerza = .24) { const q = t - cae, r = reposo(max(0, q - 1)); if (q < 0) return { sx: 1, sy: 1, mira: [0, 0], cara: null }; const a = fuerza * (pulso(-.01, .06, .22, q) - .45 * pulso(.16, .28, .44, q)); return { sx: (1 + a * .7) * (q > 1 ? r.sx : 1), sy: (1 - a) * (q > 1 ? r.sy : 1), mira: q > 1 ? r.mira : [0, 0], cara: q > 1 && r.parpadea ? "cerrados" : q < 2.4 ? "risa" : "calma" }; }
/** El color llena la pantalla desde Rafi y después vuelve a él. Solo en semanas completas. */
function inunda({ c, t, ancho, arriba, abajo }, centro, abre, baja, cae) { const k = paso(abre, abre + .3, t) * (1 - paso(baja - .1, cae, t)); if (k <= 0) return; c.fillStyle = "#6B0E13"; c.beginPath(); c.arc(0, centro, (Math.hypot(ancho / 2, max(arriba, abajo) + .4) + .1) * k, 0, TAU); c.fill(); }
/** En pantallas bajas sube y se estira menos, así la punta no se corta. */
const tope = (arriba) => limitar((arriba - .58) / .62);
const altura = (t, a, b, h) => { const u = (t - a) / (b - a); return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };

/* ---------- Día 1: se enciende por primera vez. ---------- */
function encender(e) {
  const { c, t, golpe } = e, junta = .98, sale = 1.28, cae = 1.78; golpe(sale, 14); golpe(cae, [18, 30, 24]);
  const { u, prende } = LATE(t, junta, sale), vuela = t > sale && t < cae, y = altura(t, sale, cae, .42), p = alPiso(t, cae), ladeo = .09 * sin((t - .3) * 7) * pulso(.3, .5, .95, t);
  const forma = t < sale ? ["llama", "pastilla", u] : t < cae ? ["pastilla", "gota", paso(sale, sale + .1, t)] : ["gota", "llama", resorte(t - cae)];
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris); chispas(c, t - sale - .04, -.3);
  const cara = p.cara || (t < .5 ? "cerrados" : t < .72 ? "guino" : t < junta ? "calma" : vuela ? "sorpresa" : "cerrados");
  rafiPlano(c, { y: -y, tam: TAM * mezcla(.86, 1, paso(sale, cae, t)), t, forma, prende, vivo: prende ? 1 : .35, giro: ladeo, sx: p.sx * (1 - .1 * vuela), sy: p.sy * (t < .5 ? 1 + .02 * sin(t * 5) : 1), cara, mira: t < junta ? [.9 * pulso(.74, .8, .95, t), 0] : p.mira });
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 3: tres saltitos. Con cada caída se llena un tercio y se prende un día. ---------- */
const CAE = [.78, 1.42, 2.24], SALE = [.46, 1.02, 1.68], ALTO = [.12, .22, .44];
function llenarse(e) {
  const { c, t, golpe } = e, fin = CAE[2]; CAE.forEach((x, i) => golpe(x, [10, 14, [18, 30, 24]][i]));
  let y = 0, junta = 0, cayo = 0, nivel = 0, vuela = 0; CAE.forEach((x, i) => { y += altura(t, SALE[i], x, ALTO[i]); junta += paso(SALE[i] - .2, SALE[i] - .04, t) * (1 - paso(SALE[i] - .02, SALE[i] + .04, t)); if (i < 2) cayo += pulso(x - .01, x + .06, x + .22, t); nivel += resorte(t - x) / 3; vuela += t > SALE[i] && t < x; });
  const p = alPiso(t, fin), lleno = t > fin + .12 ? 1 : limitar(nivel) * .995, a = .2 * cayo;
  const forma = junta > 0 ? ["llama", "pastilla", junta * (t > 1.45 ? .9 : .55)] : vuela ? ["llama", "gota", .75 * vuela] : ["gota", "llama", t > fin ? resorte(t - fin) : 1];
  sombra(c, 1, y, t > CAE[0] ? COLOR.rojo : COLOR.gris); chispas(c, t - fin, -.26);
  const cara = p.cara || (vuela ? (t > CAE[0] ? "risa" : "calma") : junta > .2 ? "decidido" : "calma");
  rafiPlano(c, { y: -y, tam: TAM * mezcla(.86, 1, resorte(t - fin)), t, forma, nivel: lleno, vivo: .3 + .7 * limitar(nivel), sx: p.sx * (1 + a * .7), sy: p.sy * (1 - a), cara, mira: t < SALE[0] - .2 ? [0, 0] : vuela ? [0, -.6] : p.mira });
  if (t > fin) brasas(c, t, fin + .5, .5);
}

/* ---------- Día 7: rompe el hielo. ---------- */
const TOCA = [.62, 1.06, 1.54];
const BLOQUE = [[-.2, .03], [.21, .03], [.33, -.1], [.31, -.34], [.34, -.5], [.16, -.69], [-.06, -.73], [-.27, -.6], [-.32, -.36], [-.35, -.13]];
const GRIETAS = [[[.03, -.73], [-.02, -.6], [.05, -.52], [-.01, -.42]], [[.33, -.3], [.2, -.33], [.13, -.27], [.02, -.33]], [[-.33, -.22], [-.2, -.27], [-.13, -.2], [-.03, -.28]]];
function descongelarse(e) {
  const { c, t, golpe } = e, libreArriba = tope(e.arriba), rompe = TOCA[2], cae = 2.06, q = t - rompe, libre = q >= 0; TOCA.forEach((x, i) => golpe(x, [10, 14, [26, 20, 18]][i])); golpe(cae, 14);
  const toque = TOCA.reduce((s, x, i) => s + (i < 2 ? pulso(x - .04, x + .03, x + .2, t) * (i ? -1 : 1) : 0), 0), y = altura(t, rompe, cae, .3 * libreArriba), p = alPiso(t, cae);
  if (!libre) {
    sombra(c, 1.3, 0, COLOR.hielo); c.save(); c.rotate(.07 * toque); c.lineJoin = "round"; c.beginPath(); BLOQUE.forEach((b, i) => i ? c.lineTo(...b) : c.moveTo(...b)); c.closePath(); c.fillStyle = c.strokeStyle = "#2E86B8"; c.lineWidth = .03; c.fill(); c.stroke();
    // Dos caras más claras alcanzan para que se lea como hielo.
    c.fillStyle = "#3E9CCF"; c.beginPath(); c.moveTo(-.06, -.73); c.lineTo(.16, -.69); c.lineTo(-.1, .03); c.lineTo(-.2, .03); c.lineTo(-.35, -.13); c.lineTo(-.32, -.36); c.closePath(); c.fill();
    rafiPlano(c, { y: -.06, tam: TAM * .92, t: 0, vivo: 0, hielo: 1, cara: t < .5 ? "cerrados" : t < 1.3 ? "calma" : "fuerza", mira: [.8 * toque, 0] });
    c.strokeStyle = COLOR.hieloClaro; c.lineCap = "round"; c.lineWidth = .02; c.beginPath(); c.moveTo(-.24, -.45); c.lineTo(-.24, -.3); c.moveTo(-.24, -.2); c.lineTo(-.24, -.19); c.stroke();
    c.lineWidth = .013; GRIETAS.forEach((g, i) => { const k = i < 1 ? paso(TOCA[0], TOCA[0] + .1, t) : paso(TOCA[1], TOCA[1] + .1, t); if (k <= 0) return; c.beginPath(); c.moveTo(...g[0]); for (let j = 1; j < g.length; j++) { const f = limitar(k * 3 - j + 1); if (f > 0) c.lineTo(mezcla(g[j - 1][0], g[j][0], f), mezcla(g[j - 1][1], g[j][1], f)); } c.stroke(); }); c.restore(); return;
  }
  sombra(c, 1, y);
  rafiPlano(c, { y: -y, tam: TAM, t, forma: t < cae ? ["llama", "alta", .8 * libreArriba * pulso(rompe, rompe + .12, cae + .05, t)] : ["pastilla", "llama", resorte(t - cae + .06)], sx: p.sx, sy: p.sy, giro: .06 * sin((t - cae) * 44) * pulso(cae + .46, cae + .54, cae + .84, t), cara: pulso(cae + .46, cae + .5, cae + .86, t) > .1 ? "cerrados" : p.cara || "sorpresa", mira: p.mira });
  // Los pedazos son recortes lisos: salen, giran, caen y se achican.
  if (q < .8) for (let i = 0; i < 10; i++) { const a = TAU * i / 10 + .2, v = .95 + .22 * (i % 3), d = (1 - exp(-4 * q)) / 4 * v * 2.1, k = (.062 + .018 * (i % 3)) * (1 - paso(.3, .78, q)); c.save(); c.translate(cos(a) * (.2 + d), -.35 + sin(a) * (.26 + d) + 1.1 * q * q); c.rotate(i * 2 + q * (i % 2 ? 5 : -5)); c.fillStyle = [COLOR.hielo, "#2E86B8", COLOR.hieloClaro][i % 3]; c.beginPath(); c.moveTo(-k, -k * .5); c.lineTo(k * .3, -k); c.lineTo(k, k * .2); c.lineTo(-k * .2, k * .9); c.closePath(); c.fill(); c.restore(); }
  if (t > cae) { chispas(c, t - cae - .5, -.28, 7, .36, [COLOR.hieloClaro, COLOR.hielo]); brasas(c, t, cae + 1, .5); }
}

/* ---------- Día 9: el remolino. Sube girando, el fuego le da vueltas y se lo guarda todo. ---------- */
function remolino(e) {
  const { c, t, golpe } = e, junta = .5, sale = .78, baja = 1.72, cae = 2.02; golpe(sale, 14); golpe(cae, [22, 30, 26]);
  const { u, prende } = LATE(t, junta, sale), y = t < sale ? 0 : t < baja ? .46 * (1 - (1 - limitar((t - sale) / .3)) ** 3) : .46 * (1 - limitar((t - baja) / (cae - baja)) ** 2), aire = t > sale && t < cae, p = alPiso(t, cae, .3), gira = aire ? (1 - (1 - limitar((t - sale) / .95)) ** 2) * TAU * 3 : 0;
  const forma = t < sale ? ["llama", "pastilla", u] : t < baja ? ["pastilla", "bola", paso(sale, sale + .12, t)] : t < cae ? ["bola", "gota", paso(baja, baja + .12, t)] : t < cae + .3 ? ["pastilla", tope(e.arriba) > .75 ? "alta" : "gota", paso(cae + .05, cae + .24, t)] : [tope(e.arriba) > .75 ? "alta" : "gota", "llama", resorte(t - cae - .3)];
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris);
  // Tres lenguas lisas que giran, se acercan y Rafi absorbe.
  const k = paso(sale + .04, sale + .22, t) * (1 - paso(baja - .2, baja + .04, t)); if (k > 0) for (let i = 0; i < 3; i++) { const a = (t - sale) * 9.5 + i * TAU / 3, r = .36 * (.5 + .5 * k) - .03 * i, largo = (1.15 - .2 * i) * k, g = (.034 - .006 * i) * k; c.fillStyle = [COLOR.rojo, COLOR.claro, COLOR.rojo][i]; c.beginPath(); for (let j = 0; j <= 14; j++) { const v = j / 14, w = g * sin(PI * v ** 1.6), b = a - largo * (1 - v); c.lineTo(cos(b) * (r + w), -y - .2 + sin(b) * (r + w)); } for (let j = 14; j >= 0; j--) { const v = j / 14, w = g * sin(PI * v ** 1.6), b = a - largo * (1 - v); c.lineTo(cos(b) * (r - w), -y - .2 + sin(b) * (r - w)); } c.closePath(); c.fill(); }
  chispas(c, t - cae - .1, -.4, 10, .5);
  rafiPlano(c, { y: -y, tam: TAM * (aire ? .88 : t < sale ? .86 : 1), t, forma, prende, vivo: aire ? 0 : prende ? 1 : .35, gira, sx: p.sx * (t > baja && t < cae ? .8 : 1), sy: p.sy, giro: aire ? 0 : .08 * sin(t * 8) * pulso(.1, .25, .48, t), cara: p.cara || (t < junta ? "calma" : t < sale ? "cerrados" : "risa"), mira: p.mira });
  if (t > cae) brasas(c, t, cae + .9, .5);
}

/* ---------- Día 11: la barra. Lo aplasta, se enciende de la fuerza y la levanta. ---------- */
function pesa(c, y, giro, curva) { // la barra y sus discos, lisos
  const X = .43, baja = curva * .16; c.save(); c.translate(0, y); c.rotate(giro); c.lineCap = "round"; c.strokeStyle = "#B9B9C0"; c.lineWidth = .022; c.beginPath(); c.moveTo(-X - .05, baja * 1.15); c.quadraticCurveTo(0, -baja, X + .05, baja * 1.15); c.stroke();
  for (const l of [-1, 1]) { c.save(); c.translate(l * X, baja); c.rotate(l * curva * .55); c.scale(l, 1); for (const [x, a, h, k] of [[-.085, .05, .25, "#E53935"], [-.03, .045, .19, "#F2F2F4"], [.02, .035, .13, "#6A6A72"]]) { c.fillStyle = k; c.beginPath(); c.roundRect(x, -h / 2, a, h, .016); c.fill(); } c.restore(); } c.restore();
}
function levantar(e) {
  const { c, t, golpe } = e, falla = .98, junta = 1.3, sale = 1.58, cae = 2.16, q = t - sale; golpe(falla, 10); golpe(sale, 16); golpe(cae, [22, 26, 22]);
  const prende = t >= sale - .12 ? 1 : 0, p = alPiso(t, cae, .26), intento = paso(.5, .76, t) * (1 - paso(.86, falla, t)), rebote = pulso(falla - .01, falla + .06, falla + .24, t), mas = paso(junta, junta + .16, t) * (1 - paso(sale, sale + .06, t)), tiembla = .007 * sin(t * 46) * (paso(.6, .72, t) * (1 - paso(.86, .94, t)) + paso(junta + .1, junta + .18, t) * (1 - paso(sale - .02, sale, t)));
  const aplasta = t < sale ? .68 - .34 * intento + .14 * rebote + .26 * mas : 0, subeBarra = altura(t, sale, cae, .34);
  const forma = t < sale ? ["llama", "pastilla", min(1, aplasta)] : t < cae ? ["pastilla", "gota", paso(sale, sale + .09, t) * .8] : ["pastilla", "llama", resorte(t - cae + .05) * .95];
  const techo = t < sale ? mezcla(.4, .25, min(1, aplasta)) : t < cae ? .46 : .375 * p.sy;
  sombra(c, 1.15, 0, prende ? COLOR.rojo : COLOR.gris); chispas(c, t - sale, -.3, 9, .46);
  rafiPlano(c, { x: tiembla, tam: TAM, t, forma, prende, vivo: t < sale ? 0 : t < cae ? 1 : .6, sx: p.sx, sy: p.sy, cara: p.cara || (t < .46 ? "cerrados" : t < .86 ? "decidido" : t < junta ? "cerrados" : t < sale ? "fuerza" : "sorpresa"), mira: t > sale && t < cae ? [0, -.9] : p.mira });
  pesa(c, -techo - subeBarra - .01, tiembla * 1.5 + .025 * sin(t * 1.8) * paso(cae + .5, cae + 1.2, t), t < sale ? .5 - .2 * intento + .5 * rebote + .1 * mas : t < cae ? -.3 * pulso(sale, sale + .14, cae - .1, t) : .15 + .8 * pulso(cae - .01, cae + .06, cae + .28, t));
  if (t > cae) brasas(c, t, cae + .8, .5);
}

/* ---------- Día 14: el capullo. Se hace bolita, la cáscara se raja, estalla en color y cae con su vincha. ---------- */
const CASCARA = [1.14, 1.38, 1.62];
function capullo(e) {
  const { c, t, golpe, arriba } = e, junta = .5, sale = .78, abre = 1.86, baja = 2.5, cae = 2.82, k = tope(arriba), vuelo = .34 * k; golpe(sale, 12); CASCARA.forEach((x, i) => golpe(x, 8 + i * 3)); golpe(abre, [30, 24, 20]); golpe(cae, [22, 30, 26]);
  const { u, prende } = LATE(t, junta, sale), y = t < sale ? 0 : t < baja ? vuelo * (1 - (1 - limitar((t - sale) / .28)) ** 3) : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2), dentro = t > sale && t < abre, p = alPiso(t, cae, .3), centro = -y - .2;
  inunda(e, centro, abre, baja, cae);
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris); if (t > abre) chispas(c, (t - abre) * .8, centro, 14, .62, [COLOR.claro, COLOR.blanco]);
  const golpecito = CASCARA.reduce((s, x, i) => s + pulso(x - .03, x + .03, x + .17, t) * (i % 2 ? -1 : 1), 0), crece = pulso(abre, abre + .12, abre + .4, t);
  const forma = t < sale ? ["llama", "pastilla", u] : t < abre ? ["pastilla", "bola", paso(sale, sale + .12, t)] : t < baja ? ["bola", "alta", resorte(t - abre) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)];
  rafiPlano(c, { y: -y, tam: TAM * (t < sale ? .86 : dentro ? .8 : t < cae ? 1.08 : 1.04) * (1 + .12 * crece), t, forma, prende, vivo: dentro ? 0 : prende ? 1 : .35, giro: dentro ? .12 * golpecito : t < sale ? .08 * sin(t * 8) * pulso(.1, .25, .48, t) : 0, sx: p.sx, sy: p.sy, vincha: resorte(t - abre - .06), cara: p.cara || (t < junta ? "calma" : t < abre ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: p.mira });
  // La cáscara: seis gajos lisos; con cada golpecito se sueltan dos.
  if (t > sale + .08 && t < abre + .6) { const nace = paso(sale + .08, sale + .22, t); for (let i = 0; i < 6; i++) { const suelta = CASCARA[[0, 2, 1, 0, 2, 1][i]], q = max(0, t - suelta), a = i * TAU / 6 - .3 + .12 * golpecito, m = a + TAU / 12, d = (1 - exp(-5 * q)) * .34; if (q > .55) continue; c.save(); c.translate(cos(m) * d, centro + .015 + sin(m) * d + 1.2 * q * q); c.rotate(q * (i % 2 ? 4 : -4)); const k = nace * (1 - paso(.2, .55, q)); c.scale(k, k); c.strokeStyle = i % 2 ? COLOR.claro : "#FFD3CC"; c.lineWidth = .042; c.lineCap = "butt"; c.beginPath(); c.arc(0, 0, .232, a + (q ? .05 : 0), a + TAU / 6 + (q ? -.05 : .01)); c.stroke(); c.restore(); } }
  if (t > cae) brasas(c, t, cae + .8, .5);
}

/* ---------- Día 16: la soga. Cada vuelta es más rápida; en la tercera se enciende. ---------- */
const PASA = [.72, 1.2, 1.58, 1.88, 2.12];
function soga(e) {
  const { c, t, golpe } = e, suelta = 2.24, cae = 2.62, prende = t >= PASA[2] - .17 ? 1 : 0; PASA.forEach((x, i) => golpe(x + .15, 7 + i * 2)); golpe(cae, [22, 30, 24]);
  // La soga pasa bajo Rafi justo en cada PASA: entre una y otra da una vuelta entera.
  let n = 0; while (n < PASA.length - 1 && t > PASA[n + 1]) n++; const giro = t < PASA[0] ? .62 * limitar((PASA[0] - t) / .45) : t > PASA[4] ? 0 : -(t - PASA[n]) / ((PASA[n + 1] ?? 9) - PASA[n]), a = PI / 2 + giro * TAU;
  let y = 0, baja = 0, sube = 0; PASA.forEach((x, i) => { const d = i < 4 ? [.19, .17, .145, .125][i] : .12; y += i < 4 ? altura(t, x - d, x + d, .15) : altura(t, x - .12, cae, .4 * mezcla(.6, 1, tope(e.arriba))); baja += pulso(x - d - .1, x - d - .03, x - d + .03, t); if (i < 4) sube += pulso(x + d - .01, x + d + .03, x + d + .1, t); });
  const p = alPiso(t, cae), aprieta = limitar(.5 * baja + .32 * sube), salto = paso(PASA[4] - .1, PASA[4] + .04, t) * (t < cae ? 1 : 0), x = .37, mano = -.2, medio = -.39 + .42 * sin(a), va = paso(suelta, suelta + .5, t);
  const cuerda = () => { if (va >= 1) return; c.save(); c.globalAlpha *= 1 - va; c.translate(0, -.3 * va); c.lineCap = "round"; c.strokeStyle = "#E9E9EC"; c.lineWidth = .016; c.beginPath(); c.moveTo(-x, mano); c.bezierCurveTo(-x * .95, mezcla(mano, medio, 1.33), x * .95, mezcla(mano, medio, 1.33), x, mano); c.stroke(); c.strokeStyle = "#E53935"; c.lineWidth = .03; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(l * x, mano); c.lineTo(l * (x + .055), mano + .012); c.stroke(); } c.restore(); };
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris); chispas(c, t - PASA[2] + .1, -.25, 8, .38); chispas(c, t - cae, -.24);
  const adelante = cos(a) < 0; if (!adelante) cuerda();
  rafiPlano(c, { y: -y, tam: TAM * mezcla(.84, 1, resorte(t - cae)), t, forma: t > cae ? ["gota", "llama", resorte(t - cae)] : salto > 0 ? ["llama", "gota", salto] : ["llama", "pastilla", aprieta], prende, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .45 ? "calma" : prende ? "risa" : y > .03 ? "sorpresa" : "decidido"), mira: t < .45 ? [.9 * sin(t * 9), 0] : p.mira });
  if (adelante) cuerda();
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 18: la carrera. Acelera, se enciende de la velocidad y llega a la bandera. ---------- */
const LLEGA = 2.2, RITMO = (t) => 2.1 * paso(.35, 1.35, t) * (1 - paso(1.82, LLEGA, t));
const recorrido = (t) => { let d = 0; for (let x = 0; x < min(t, LLEGA); x += .02) d += RITMO(x) * .02; return d + (t < LLEGA ? RITMO(t) * (t % .02) : 0); }, META = recorrido(LLEGA);
function bandera(c, x, t) {
  c.save(); c.translate(x, 0); c.lineCap = "round"; c.strokeStyle = "#B9B9C0"; c.lineWidth = .018; c.beginPath(); c.moveTo(0, .01); c.lineTo(0, -.66); c.stroke();
  const k = .034, onda = (i) => .012 * sin(t * 7 - i * 1.1) * min(1, i / 2); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#2A2A30" : "#F2F2F4"; c.beginPath(); c.moveTo(.009 + i * k, -.66 + j * k + onda(i)); c.lineTo(.01 + (i + 1) * k, -.66 + j * k + onda(i + 1)); c.lineTo(.01 + (i + 1) * k, -.659 + (j + 1) * k + onda(i + 1)); c.lineTo(.009 + i * k, -.659 + (j + 1) * k + onda(i)); c.closePath(); c.fill(); } c.restore();
}
function carrera(e) {
  const { c, t, golpe, ancho } = e, arde = 1.06, salta = 2.38, cae = 2.78, v = RITMO(t) / 2.1, d = recorrido(t), prende = t >= arde ? 1 : 0; golpe(arde, 14); golpe(LLEGA, 12); golpe(cae, [22, 30, 24]);
  const corre = paso(.3, .5, t) * (1 - paso(LLEGA - .22, LLEGA - .06, t)), fase = d * 2.1 + .9 * max(0, t - .3), paso1 = Math.abs(sin(PI * fase)), y = .085 * paso1 * corre + altura(t, salta, cae, .3), toca = (1 - paso1) ** 3 * corre, frena = pulso(LLEGA - .3, LLEGA - .1, LLEGA + .12, t), junta = pulso(salta - .16, salta - .04, salta + .04, t), p = alPiso(t, cae);
  // El piso corre para atrás: rayitas abajo y líneas de velocidad a los costados.
  c.lineCap = "round"; c.strokeStyle = "#55555E"; c.lineWidth = .009; c.save(); c.globalAlpha *= 1 - paso(cae, cae + .4, t); for (let i = 0; i < 6; i++) { const q = ((i * .24 - d) % 1.44 + 1.44) % 1.44 - .72; c.beginPath(); c.moveTo(q, .05); c.lineTo(q + .07 + .05 * v, .05); c.stroke(); } c.restore();
  if (v > .3) { c.strokeStyle = prende ? COLOR.claro : "#6A6A72"; c.lineWidth = .008; for (let i = 0; i < 5; i++) { const q = ((i * .37 - d * 1.7) % 1.3 + 1.3) % 1.3 - .65; c.save(); c.globalAlpha *= .7 * paso(.3, .8, v); c.beginPath(); c.moveTo(q, [-.5, -.12, -.34, -.58, -.22][i]); c.lineTo(q + .16 * v, [-.5, -.12, -.34, -.58, -.22][i]); c.stroke(); c.restore(); } }
  const lugar = .33 + META - d; if (lugar < ancho) bandera(c, lugar, t);
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris); chispas(c, t - arde, -.25, 8, .4); chispas(c, t - cae, -.24, 11, .46);
  const aire = t > salta && t < cae;
  rafiPlano(c, { x: -.06 * paso(.3, .7, t), y: -y, tam: TAM * mezcla(.86, 1, paso(arde, cae, t)), t: t + d, giro: -.34 * v + .26 * frena, forma: t > cae ? ["gota", "llama", resorte(t - cae)] : aire ? ["llama", "gota", .8] : junta > .02 ? ["llama", "pastilla", .6 * junta] : v > .05 ? ["llama", "gota", .85 * v * prende + .3 * v] : "llama", prende, vivo: prende ? 1 : .35, sx: p.sx * (1 + .13 * toca + .1 * frena), sy: p.sy * (1 - .15 * toca - .12 * frena), cara: p.cara || (t < .35 ? "calma" : t < 1.5 ? "decidido" : aire || t < LLEGA - .2 ? "risa" : "sorpresa"), mira: t < salta ? [.9 * paso(.2, .35, t), 0] : p.mira });
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 21: tres semanas. Se divide en tres, festejan en ronda y se juntan en uno grande, con corona de tres puntas. ---------- */
const SALTITOS = [1.12, 1.3, 1.48];
/** La corona, lisa: tres puntas, una por semana. Lo de atrás va antes de Rafi y lo de adelante después, así la llama sale por el medio. */
function corona(c, y, giro, atras) {
  const A = .168, H = [.085, .115, .085]; c.save(); c.translate(0, y); c.rotate(giro); c.lineJoin = "round";
  if (atras) { c.fillStyle = "#B8791A"; c.beginPath(); c.ellipse(0, -.05, A, .03, 0, 0, TAU); c.fill(); c.restore(); return; }
  c.fillStyle = "#FFC53D"; c.beginPath(); c.moveTo(-A, 0); c.quadraticCurveTo(0, .05, A, 0); c.lineTo(A * 1.1, -H[2]); c.lineTo(A * .5, -.035); c.lineTo(0, -H[1] + .02); c.lineTo(-A * .5, -.035); c.lineTo(-A * 1.1, -H[0]); c.closePath(); c.fill();
  c.strokeStyle = "#E29A1F"; c.lineWidth = .012; c.beginPath(); c.moveTo(-A * .98, -.008); c.quadraticCurveTo(0, .042, A * .98, -.008); c.stroke();
  for (let i = 0; i < 3; i++) { c.fillStyle = "#FFF0B8"; c.beginPath(); c.arc((i - 1) * A * 1.1, -H[i] + (i === 1 ? .012 : -.006), .017, 0, TAU); c.fill(); } c.restore();
}
function tresSemanas(e) {
  const { c, t, golpe, arriba } = e, junta = .42, prendeEn = .6, parte = .8, sube = 2.02, une = 2.28, baja = 2.9, cae = 3.2, k = tope(arriba); golpe(parte, [12, 20, 12]); SALTITOS.forEach((x) => golpe(x + .3, 9)); golpe(une, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  const vuelo = .32 * k, u = limitar((t - sube) / (une - sube)), y = t < une ? 0 : t < baja ? vuelo : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2), centro = -y - .2, p = alPiso(t, cae, .3);
  inunda(e, centro, une, baja, cae); if (t > une) chispas(c, (t - une) * .8, centro, 14, .62, [COLOR.claro, COLOR.blanco]);
  if (t < parte) { const a = paso(junta, junta + .16, t), largo = paso(parte - .14, parte, t); sombra(c, 1 + .5 * largo, 0, t >= prendeEn ? COLOR.rojo : COLOR.gris); rafiPlano(c, { tam: TAM * .86, t, forma: ["llama", "pastilla", a], prende: t >= prendeEn ? 1 : 0, vivo: .35, giro: .08 * sin(t * 8) * pulso(.08, .2, .4, t), sx: 1 + .5 * largo, sy: 1 - .22 * largo, cara: t < junta ? "calma" : "cerrados" }); return; }
  if (t < une) {
    // Tres Rafis chicos: saltan de a uno, se miran y se encuentran arriba.
    const abre = resorte(t - parte), encoge = paso(sube - .2, sube - .05, t) * (1 - paso(sube - .02, sube + .05, t)); chispas(c, t - parte, -.15, 8, .4);
    for (const i of [0, 2, 1]) {
      const l = i - 1, s = SALTITOS[i], h = altura(t, s, s + .3, .16) + altura(t, parte - .02, parte + .26, .1), x = l * mezcla(.2, .335, abre) * (1 - paso(0, 1, u)), yy = h + vuelo * sin(u * PI / 2), toca = pulso(s - .1, s - .03, s + .03, t) + pulso(s + .29, s + .35, s + .46, t);
      c.save(); c.translate(x, 0); sombra(c, .62, yy); c.restore();
      rafiPlano(c, { x, y: -yy, tam: TAM * .6, t: t + i * 1.7, forma: u > 0 ? ["llama", "bola", u] : encoge > .02 ? ["llama", "pastilla", .7 * encoge] : ["pastilla", "llama", abre], sx: 1 + .14 * toca, sy: 1 - .18 * toca, giro: -l * .25 * u, cara: u > 0 ? "risa" : encoge > .3 ? "cerrados" : t > s - .05 || h > 0 ? "risa" : "calma", mira: [l ? -l * .9 * paso(1.05, 1.15, t) : .9 * sin((t - 1.1) * 6) * pulso(1.05, 1.15, 1.9, t), 0] });
    } return;
  }
  const llega = cae + .42, cu = limitar((t - cae - .1) / (llega - cae - .1)), cy = -.335 * p.sy - .5 * k * (1 - cu * cu) - altura(t, llega, llega + .2, .035), cg = .22 * (1 - cu) + .05 * sin((t - llega) * 16) * Math.exp(-max(0, t - llega) * 5); golpe(llega, 12);
  const ponla = (atras) => { if (cu > 0) { c.save(); c.globalAlpha *= limitar(cu * 4); corona(c, cy, cg, atras); c.restore(); } }, pesa = 1 - .07 * pulso(llega - .02, llega + .04, llega + .2, t);
  const crece = pulso(une, une + .12, une + .4, t); sombra(c, 1.1, y); ponla(true);
  rafiPlano(c, { y: -y, tam: TAM * mezcla(.95, 1.12, resorte(t - une)) * (1 + .1 * crece), t, forma: t < baja ? ["bola", "alta", resorte(t - une) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)], sx: p.sx / pesa, sy: p.sy * pesa, cara: p.cara || (t < baja ? "risa" : "sorpresa"), mira: p.mira });
  ponla(false); if (t > cae) brasas(c, t, cae + .8, .56);
}

/* ---------- Día 23: el trampolín. Rebota cada vez más alto, se enciende en la lona y da una vuelta en el aire. ---------- */
const REBOTES = [.5, 1.02, 1.64], LONA = .1;
function trampolin(e) {
  const { c, t, golpe, arriba } = e, cae = 2.56, k = tope(arriba), [a, b, d] = REBOTES, prende = t >= d ? 1 : 0; REBOTES.forEach((x, i) => golpe(x, 8 + i * 5)); golpe(cae, [22, 30, 24]);
  const y = altura(t, a + .06, b, .12) + altura(t, b + .06, d, .24 * k) + altura(t, d + .07, cae, .46 * k), aire = (t > a + .06 && t < b) || (t > b + .06 && t < d) || (t > d + .07 && t < cae);
  // La lona se hunde con cada caída y queda vibrando; Rafi baja con ella.
  let hunde = .012; [[a, .04], [b, .055], [d, .075], [cae, .07]].forEach(([x, h]) => { hunde += h * pulso(x - .1 * (x === a), x + .035, x + .09, t); if (t > x + .09) hunde += h * .35 * sin((t - x - .09) * 26) * Math.exp(-(t - x - .09) * 7); });
  const piso = LONA - (aire ? 0 : hunde), aprieta = REBOTES.reduce((s, x) => s + pulso(x - .03, x + .035, x + .1, t), 0), p = alPiso(t, cae), vuelta = paso(d + .16, cae - .12, t), X = .33;
  c.save(); c.translate(0, .01); c.lineCap = "round"; c.strokeStyle = "#6A6A72"; c.lineWidth = .018; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(l * X * .86, -LONA); c.lineTo(l * X, 0); c.stroke(); } c.restore();
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris);
  c.strokeStyle = "#E9E9EC"; c.lineWidth = .014; c.lineCap = "round"; c.beginPath(); c.moveTo(-X, -LONA); c.bezierCurveTo(-X * .45, -LONA + hunde * 1.33, X * .45, -LONA + hunde * 1.33, X, -LONA); c.stroke();
  c.strokeStyle = "#E53935"; c.lineWidth = .034; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(l * X * .84, -LONA); c.lineTo(l * X * 1.06, -LONA); c.stroke(); }
  c.save(); c.translate(0, -LONA); chispas(c, t - d, -.2, 8, .4); chispas(c, t - cae, -.24, 12, .5); c.restore();
  rafiPlano(c, { y: -y - piso, tam: TAM * mezcla(.82, .96, resorte(t - cae)), t, giro: TAU * vuelta, forma: t > cae ? ["gota", "llama", resorte(t - cae)] : t > d + .07 ? ["pastilla", "gota", paso(d + .07, d + .25, t) * .9] : ["llama", "pastilla", limitar(aprieta * .75)], prende, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .3 ? "calma" : t < d ? (aire ? "sorpresa" : "decidido") : "risa"), mira: t < .4 ? [0, .9] : p.mira });
  if (t > cae) { c.save(); c.translate(0, -LONA); brasas(c, t, cae + .5, .48); c.restore(); }
}

/* ---------- Día 25: el aro. Pica dos veces como una pelota, se enciende y se emboca solo. ---------- */
const ARO = .28;
function aro(c, alto, infla, soplo, frente) { // tablero, aro y red, lisos; `frente`: lo que pasa por delante de Rafi
  const w = .15; c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.translate(ARO, -alto);
  if (!frente) { c.fillStyle = "#E9E9EC"; c.fillRect(w + .012, -.19, .026, .26); c.fillStyle = "#E53935"; c.fillRect(w + .012, -.11, .026, .1); c.strokeStyle = "#8A221F"; c.lineWidth = .016; c.beginPath(); c.ellipse(0, 0, w, .03, 0, PI, TAU); c.stroke(); }
  else {
    const fondo = .17 + .05 * infla, b = .085 + .05 * infla; c.strokeStyle = "#D5D5DA"; c.lineWidth = .007; c.beginPath();
    for (let i = 0; i <= 4; i++) for (const l of [-1, 1]) { const p = -1 + i / 2, q = p + l * .5; if (Math.abs(q) > 1) continue; c.moveTo(p * w, .028 * Math.sqrt(1 - p * p)); c.quadraticCurveTo((p * w + q * b) / 2, fondo * .5, q * b + soplo, fondo); }
    c.moveTo(-w, 0); c.lineTo(-b + soplo, fondo); c.moveTo(w, 0); c.lineTo(b + soplo, fondo); c.stroke();
    c.strokeStyle = "#E53935"; c.lineWidth = .02; c.beginPath(); c.ellipse(0, 0, w, .03, 0, 0, PI); c.stroke();
  } c.restore();
}
function embocada(e) {
  const { c, t, golpe, arriba } = e, [a, b] = [.72, 1.08], sale = 1.5, toca = 2.52, cae = 2.94, R = mezcla(.37, .5, tope(arriba)), prende = t >= sale - .12 ? 1 : 0; golpe(a, 9); golpe(b, 9); golpe(sale, 14);
  // Sube y baja en un solo arco; cruza el aro de arriba hacia abajo.
  const H = R * 1.42, u = limitar((t - sale) / (toca - sale)), cruza = .5 + .5 * Math.sqrt(1 - (R + .02) / H), mete = sale + (toca - sale) * cruza, vuela = t > sale && t < toca; golpe(mete, [16, 20, 12]); golpe(toca, 9); golpe(cae, [22, 30, 24]);
  const y = altura(t, .42, a, .12) + altura(t, a + .02, b, .15) + altura(t, sale, toca, H) + altura(t, toca, cae, .17), x = mezcla(-.13, ARO, paso(.2, cruza - .02, u)) * (1 - limitar((t - toca) / (cae - toca)));
  const junta = paso(sale - .28, sale - .12, t) * (1 - paso(sale, sale + .07, t)), pica = pulso(a - .05, a, a + .07, t) + pulso(b - .05, b, b + .08, t) + pulso(toca - .04, toca + .01, toca + .1, t), bola = paso(.3, .46, t) * (1 - paso(toca, cae, t)), chico = paso(sale, sale + .25, t) * (1 - paso(toca, cae, t)), p = alPiso(t, cae);
  const se = paso(toca - .04, toca + .2, t), infla = pulso(mete - .05, mete + .07, mete + .2, t), soplo = t > mete + .1 ? .03 * sin((t - mete) * 15) * exp(-(t - mete) * 3.5) : 0;
  const pon = (frente) => { if (se >= 1) return; c.save(); c.globalAlpha *= paso(.05, .3, t) * (1 - se); c.translate(.3 * se, 0); aro(c, R, infla, soplo, frente); c.restore(); };
  pon(false); if (t > toca) pon(true); c.save(); c.translate(x, 0); sombra(c, 1 - .35 * chico, y, prende ? COLOR.rojo : COLOR.gris); c.restore();
  c.save(); c.translate(-.13, 0); chispas(c, t - sale, -.2, 8, .36); c.restore(); c.save(); c.translate(ARO, 0); if (t > mete) chispas(c, t - mete - .04, -R, 10, .3); c.restore(); chispas(c, t - cae, -.24, 12, .46);
  rafiPlano(c, { x, y: -y, tam: TAM * mezcla(mezcla(.84, .56, chico), 1, t > toca ? paso(toca, cae, t) : 0), t, giro: vuela ? TAU * paso(0, .72, u) : 0, forma: t > cae ? ["bola", "llama", resorte(t - cae)] : junta > .01 ? [t < sale ? "bola" : "pastilla", t < sale ? "pastilla" : "bola", t < sale ? junta : 1 - junta] : ["llama", "bola", t < sale ? bola : 1], prende, vivo: prende ? 1 : .35, sx: p.sx * (1 + .14 * pica), sy: p.sy * (1 - .18 * pica), cara: p.cara || (t < .4 ? "calma" : t < sale - .1 ? "decidido" : t < mete ? "sorpresa" : "risa"), mira: t < .45 ? [.9, -.9] : vuela ? [.6, -.5] : p.mira });
  if (t <= toca) pon(true);
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 28: cuatro semanas. Enciende una estrella por semana, de a saltos, y sale como un fuego artificial. ---------- */
const ESTRELLAS = [[-.345, -.5], [-.125, -.615], [.125, -.615], [.345, -.5]], SALTOS = [[.5, .9], [.9, 1.24], [1.24, 1.54], [1.54, 1.82]];
function estrella(c, x, y, r, giro, luz) {
  if (r <= 0) return; c.save(); c.translate(x, y); c.rotate(giro); c.lineJoin = "round"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .52 : r; c.lineTo(cos(a) * q, sin(a) * q); } c.closePath();
  c.fillStyle = c.strokeStyle = luz ? "#FFC53D" : "#33333A"; c.lineWidth = r * .32; c.stroke(); c.fill(); if (luz) { c.fillStyle = "#FFF0B8"; c.beginPath(); c.arc(-r * .22, -r * .2, r * .16, 0, TAU); c.fill(); } c.restore();
}
/** Un fuego artificial liso: rayas que se abren y se apagan. */
function fuego(c, x, y, q, r, color) { if (q <= 0 || q >= .8) return; const u = 1 - (1 - q / .8) ** 3, k = 1 - paso(.35, .8, q); c.strokeStyle = color; c.lineCap = "round"; c.lineWidth = .016 * k + .001; c.beginPath(); for (let i = 0; i < 10; i++) { const a = TAU * i / 10 + .2, d = r * (.3 + .7 * u), l = r * .34 * k; c.moveTo(x + cos(a) * max(.02, d - l), y + sin(a) * max(.02, d - l) + .12 * q * q); c.lineTo(x + cos(a) * d, y + sin(a) * d + .12 * q * q); } c.stroke(); }
function cuatroSemanas(e) {
  const { c, t, golpe, arriba } = e, junta = 1.86, sale = 2.14, abre = 2.42, baja = 3.12, cae = 3.44, k = tope(arriba), vuelo = .36 * k, toque = SALTOS.map(([a, b]) => (a + b) / 2); toque.forEach((x, i) => golpe(x, 9 + i * 2)); golpe(sale, 12); golpe(abre, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  const chico = .66, alto = TAM * chico, p = alPiso(t, cae, .3), prende = t >= toque[0] ? 1 : 0, nivel = t >= sale - .1 ? 1 : toque.reduce((s, x) => s + .25 * paso(x, x + .1, t), 0);
  let x = 0, y = 0, pica = 0; const ruta = [[.5, 0], ...toque.map((q, i) => [q, ESTRELLAS[i][0]]), [1.82, 0]]; for (let i = 0; i < 5; i++) if (t >= ruta[i][0] && t < ruta[i + 1][0]) x = mezcla(ruta[i][1], ruta[i + 1][1], (t - ruta[i][0]) / (ruta[i + 1][0] - ruta[i][0]));
  SALTOS.forEach(([a, b], i) => { y += altura(t, a, b, -ESTRELLAS[i][1] - alto - .01); pica += pulso(a - .08, a - .02, a + .05, t); }); pica += pulso(1.79, 1.83, 1.9, t);
  const uno = limitar((t - sale) / (abre - sale)); if (t >= sale) y = t < baja ? vuelo * sin(uno * PI / 2) : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2);
  const centro = -y - .22, u = paso(junta, junta + .16, t) * (1 - paso(sale, sale + .08, t)), crece = pulso(abre - .04, abre + .1, abre + .4, t);
  inunda(e, centro, abre, baja, cae);
  // Cada estrella suelta su fuego artificial; después vuelven arriba de él y quedan flotando.
  [[-.35, -.6], [.35, -.72], [-.33, -.17], [.37, -.26]].forEach(([X, Y], i) => fuego(c, X, Y, t - abre - .08 - i * .13, .2, i % 2 ? COLOR.blanco : "#FFC53D"));
  ESTRELLAS.forEach(([X, Y], i) => { const q = t - toque[i], luz = q >= 0 ? 1 : 0, va = paso(sale + .02, abre, t) * (1 - paso(cae + .12 + i * .09, cae + .2 + i * .09, t)), nace = resorte(t - .12 - i * .07), vuelve = t > cae ? resorte(t - cae - .14 - i * .09) : 1 - va, salto = luz ? .5 * pulso(0, .07, .3, q) : 0, flota = .008 * sin(t * 2.2 + i * 1.3) * luz;
    estrella(c, X, Y + flota - .05 * pulso(0, .06, .24, q) - (t > cae ? .035 : 0), .04 * (t > abre ? max(0, vuelve) : nace * (1 - va)) * (1 + salto), luz ? .5 * exp(-q * 4) * sin(q * 18) : 0, luz); if (luz && t < sale) { c.save(); c.translate(X, 0); chispas(c, q, Y, 6, .17, ["#FFC53D", "#FFF0B8"]); c.restore(); } });
  c.save(); c.translate(x, 0); sombra(c, t < sale ? .7 : 1.1, y, prende ? COLOR.rojo : COLOR.gris); c.restore(); chispas(c, t - sale, -.15, 8, .4); chispas(c, t - cae, -.24, 12, .5);
  const forma = t < sale ? ["llama", "pastilla", max(u, .5 * limitar(pica))] : t < abre ? ["pastilla", "gota", paso(sale, sale + .1, t)] : t < baja ? ["gota", "alta", resorte(t - abre) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)];
  rafiPlano(c, { x, y: -y, tam: TAM * (t < sale ? chico : mezcla(chico, 1, resorte(t - sale)) * (1 + .1 * crece)), t, giro: t < 1.82 ? .1 * sin(x * 6) * (y > 0 ? 1 : 0) : 0, forma, prende, nivel, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .42 ? "calma" : t < toque[0] ? "decidido" : t < 1.82 ? "risa" : t < sale ? "cerrados" : t < abre ? "sorpresa" : t < baja ? "risa" : "sorpresa"), mira: t < .45 ? [-.9 * paso(.15, .28, t), -.9 * paso(.15, .28, t)] : p.mira });
}

/* ---------- Día 30: el primer mes. Los 30 días del calendario se encienden y entran en Rafi. ---------- */
const DIA = (i) => .45 + i * .036, LUGAR = (i) => [(i % 6 - 2.5) * .088, -.655 + Math.floor(i / 6) * .062];
function elMes(e) {
  const { c, t, golpe, arriba } = e, vuelan = 1.68, junta = 2.16, sale = 2.44, abre = 2.72, baja = 3.4, cae = 3.72, k = tope(arriba), vuelo = .36 * k; for (let f = 0; f < 5; f++) golpe(DIA(f * 6), 7 + f); golpe(sale, 12); golpe(abre, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  const p = alPiso(t, cae, .3), llena = paso(vuelan + .32, junta, t), prende = t >= vuelan + .3 ? 1 : 0, uno = limitar((t - sale) / (abre - sale)), chico = .66;
  let y = 0, pica = 0; if (t < sale) for (let f = 0; f < 5; f++) { const a = DIA(f * 6); y += altura(t, a, a + .19, .035); pica += .6 * pulso(a - .04, a, a + .05, t); } else y = t < baja ? vuelo * sin(uno * PI / 2) : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2);
  const centro = -y - .22, u = paso(junta, junta + .14, t) * (1 - paso(sale, sale + .08, t)), entra = t > vuelan + .3 && t < junta ? .05 * sin((t - vuelan) * 30) : 0, crece = pulso(abre - .04, abre + .1, abre + .4, t);
  inunda(e, centro, abre, baja, cae);
  // La hoja del mes: se va para arriba cuando los días la dejan.
  const hoja = paso(.06, .3, t) * (1 - paso(vuelan + .15, vuelan + .5, t)); if (hoja > 0) { c.save(); c.globalAlpha *= hoja; c.translate(0, -.1 * paso(vuelan + .15, vuelan + .5, t)); c.lineJoin = c.lineCap = "round"; c.fillStyle = c.strokeStyle = "#1B1B20"; c.lineWidth = .04; c.beginPath(); c.rect(-.27, -.77, .54, .4); c.fill(); c.stroke(); c.strokeStyle = "#E53935"; c.lineWidth = .05; c.beginPath(); c.moveTo(-.265, -.765); c.lineTo(.265, -.765); c.stroke(); c.strokeStyle = "#E9E9EC"; c.lineWidth = .016; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(l * .15, -.81); c.lineTo(l * .15, -.765); c.stroke(); } c.restore(); }
  for (let i = 0; i < 30; i++) {
    const [X, Y] = LUGAR(i), q = t - DIA(i), v = limitar((t - vuelan - (29 - i) * .008) / .34), r = .021 * (1 + .55 * pulso(0, .05, .18, q)); if (v >= 1) continue; const w = v * v, lado = (i % 2 ? 1 : -1) * .16 * sin(PI * v);
    c.save(); c.globalAlpha *= paso(.1, .32, t); c.fillStyle = q > 0 ? (q < .1 ? COLOR.blanco : COLOR.rojo) : "#3B3B42"; c.beginPath(); c.arc(mezcla(X, 0, w) + lado, mezcla(Y, -.15, w), r * (1 - .45 * v), 0, TAU); c.fill(); c.restore();
  }
  // Y salen otra vez: los 30 días, en dos vueltas de puntos.
  const s = t - abre; if (s > 0 && s < .95) for (let i = 0; i < 30; i++) { const a = TAU * i / 30, f = 1 - (1 - limitar(s / .8)) ** 3, d = .2 + (i % 2 ? .48 : .32) * f; c.fillStyle = [COLOR.blanco, COLOR.claro, "#FFC53D"][i % 3]; c.beginPath(); c.arc(cos(a) * d, centro + sin(a) * d, .018 * (1 - paso(.45, .95, s)), 0, TAU); c.fill(); }
  sombra(c, t < sale ? .7 : 1.1, y, prende ? COLOR.rojo : COLOR.gris); chispas(c, t - sale, -.15, 8, .4); chispas(c, t - cae, -.24, 12, .5);
  const forma = t < sale ? ["llama", "pastilla", max(u, .5 * pica)] : t < abre ? ["pastilla", "gota", paso(sale, sale + .1, t)] : t < baja ? ["gota", "alta", resorte(t - abre) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)];
  rafiPlano(c, { y: -y, tam: TAM * (t < sale ? chico + .14 * llena : mezcla(chico + .14, 1.06, resorte(t - sale)) * (1 + .1 * crece)), t, forma, prende, nivel: t < junta ? max(.02, llena) : 1, vivo: prende ? 1 : .35, sx: p.sx * (1 + entra), sy: p.sy * (1 - entra), cara: p.cara || (t < DIA(6) ? "calma" : t < vuelan ? "sorpresa" : t < junta ? "risa" : t < sale ? "cerrados" : t < abre ? "sorpresa" : t < baja ? "risa" : "sorpresa"), mira: t < vuelan + .2 ? [.8 * sin((t - .45) * 8.7), -.9 * paso(.15, .3, t)] : p.mira });
  if (t > cae) brasas(c, t, cae + .5, .52);
}

/* ---------- Día 32: los bolos. Toma carrera, rueda encendido y hace un pleno. ---------- */
const BOLOS = [[.17, -.55, 1.75, -9], [.26, -.1, 2.1, 11], [.35, .15, 1.8, -8], [.44, .1, 1.5, 10]];
function bolo(c, x, y, giro, k) {
  c.save(); c.globalAlpha *= k; c.translate(x, y - .11); c.rotate(giro); c.fillStyle = "#F2F2F4"; c.beginPath(); c.moveTo(-.024, .11); c.bezierCurveTo(-.06, .03, -.03, -.03, -.018, -.06); c.bezierCurveTo(-.04, -.13, .04, -.13, .018, -.06); c.bezierCurveTo(.03, -.03, .06, .03, .024, .11); c.closePath(); c.fill();
  c.strokeStyle = "#E53935"; c.lineWidth = .013; for (const q of [-.045, -.022]) { c.beginPath(); c.moveTo(-.02, q); c.lineTo(.02, q); c.stroke(); } c.restore();
}
function bolos(e) {
  const { c, t, golpe } = e, sale = 1.02, choca = 1.22, frena = 1.74, vuelve = 2, cae = 2.44, prende = t >= sale - .12 ? 1 : 0, p = alPiso(t, cae); golpe(sale, 12); golpe(choca, [26, 18, 20, 18, 12]); golpe(cae, [22, 30, 24]);
  const u = limitar((t - sale) / (frena - sale)), rueda = .6 * (1 - (1 - u) ** 2), x = t < sale ? mezcla(-.17, -.3, paso(.45, .78, t)) : t < vuelve ? -.3 + rueda : .3 * (1 - limitar((t - vuelve) / (cae - vuelve))), y = altura(t, vuelve, cae, .26);
  const junta = paso(.74, .9, t) * (1 - paso(sale, sale + .07, t)), agacha = pulso(vuelve - .16, vuelve - .05, vuelve + .03, t), bola = t > sale ? 1 - paso(vuelve, cae, t) : 0, tam = TAM * mezcla(.74, 1, paso(vuelve, cae, t));
  const q = t - choca; for (const [X, vx, vy, g] of BOLOS) { const s = max(0, q - (X - .17) * .7), k = paso(.1, .3, t) * (1 - paso(.6, .82, s)); if (k > 0) bolo(c, X + vx * s * .7, -vy * s + 2.1 * s * s, g * s, k); }
  if (t > sale && t < frena) { c.lineCap = "round"; c.strokeStyle = COLOR.claro; c.lineWidth = .009; for (let i = 0; i < 4; i++) { const l = .2 * sin(PI * u); c.save(); c.globalAlpha *= .7 * sin(PI * u); c.beginPath(); c.moveTo(x - .22 - .03 * (i % 2), -.06 - i * .08); c.lineTo(x - .22 - .03 * (i % 2) - l, -.06 - i * .08); c.stroke(); c.restore(); } }
  c.save(); c.translate(x, 0); sombra(c, .85, y, prende ? COLOR.rojo : COLOR.gris); c.restore(); c.save(); c.translate(.2, 0); chispas(c, q, -.16, 12, .44); c.restore(); chispas(c, t - cae, -.24, 12, .48);
  rafiPlano(c, { x, y: -y, tam, t, giro: t < sale ? -.16 * pulso(.45, .7, .9, t) : t < vuelve ? TAU * (1 - (1 - u) ** 2) : 0, forma: t > cae ? ["gota", "llama", resorte(t - cae)] : t > vuelve ? ["bola", "gota", paso(vuelve, vuelve + .2, t)] : agacha > .02 ? ["bola", "pastilla", .7 * agacha] : t > sale ? ["pastilla", "bola", paso(sale, sale + .07, t)] : ["llama", "pastilla", junta], prende, vivo: prende ? max(.3, 1 - bola) : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .4 ? "calma" : t < choca ? "decidido" : t < choca + .22 ? "fuerza" : "risa"), mira: t < .6 ? [.95, 0] : p.mira });
  if (t > cae) brasas(c, t, cae + .5, .5);
}

/* ---------- Día 35: cinco semanas. Sube un escalón por semana hasta llegar a una nube. ---------- */
const SUBE = [[.45, .8], [.83, 1.14], [1.17, 1.45], [1.48, 1.74], [1.77, 2.06]], ESCALON = [-.19, .19, -.19, .19, 0], TRAMO = .2, BASE = .085;
function nube(c, x, y, k, delante, color = "#E9E9EC") { // lisa, de bolitas; `delante`: el borde que lo abraza
  c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = color; c.beginPath(); for (const [a, b, r] of delante ? [[-.2, .032, .045], [-.07, .04, .038], [.06, .038, .04], [.19, .032, .046]] : [[-.27, .035, .045], [-.15, .01, .065], [0, .008, .07], [.16, .008, .066], [.28, .035, .043]]) { c.moveTo(a + r, b); c.arc(a, b, r, 0, TAU); } if (!delante) c.rect(-.27, .03, .55, .0495); c.fill(); c.restore();
}
function cincoSemanas(e) {
  const { c, t, golpe, arriba } = e, junta = 2.16, sale = 2.42, abre = 2.7, baja = 3.4, cae = 3.72, k = tope(arriba), vuelo = .34 * k; SUBE.forEach(([, b], i) => golpe(b, 8 + i * 2)); golpe(sale, 12); golpe(abre, [30, 24, 20]); golpe(cae, [24, 30, 28]);
  let x = 0, mundo = 0, camara = 0, pica = 0, nivel = 0; SUBE.forEach(([a, b], i) => { const u = limitar((t - a) / (b - a)); if (t >= a) x = mezcla(i ? ESCALON[i - 1] : 0, ESCALON[i], u); mundo += TRAMO * u; camara += TRAMO * paso(a + .06, b + .1, t); mundo += altura(t, a, b, .11); pica += .55 * pulso(a - .07, a - .01, a + .05, t) + (i === 4 ? .5 * pulso(b - .02, b + .03, b + .1, t) : 0); nivel += .2 * paso(b - .02, b + .08, t); });
  const uno = limitar((t - sale) / (abre - sale)), aire = t < sale ? 0 : t < baja ? vuelo * sin(uno * PI / 2) : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2), y = mundo - camara + aire, prende = t >= SUBE[0][1] - .02 ? 1 : 0, p = alPiso(t, cae, .3), centro = -y - BASE - .22, u = paso(junta, junta + .15, t) * (1 - paso(sale, sale + .08, t)), crece = pulso(abre - .04, abre + .1, abre + .4, t), chico = .62;
  inunda(e, centro, abre, baja, cae); if (t > abre) chispas(c, (t - abre) * .8, centro, 15, .62, [COLOR.claro, COLOR.blanco, "#FFC53D"]);
  // El mundo baja mientras él sube: escalones cerca, nubecitas lejos. Lo que queda abajo se apaga antes de tocar el número.
  const velo = (q) => paso(-.66, -.4, q) * (1 - paso(.0, .07, q)), lejos = 1 - paso(sale, abre, t);
  if (lejos > 0) for (const [X, Y, r] of [[.4, .5, .42], [-.4, 1.02, .46]]) { const q = camara * .8 - Y; c.save(); c.globalAlpha *= velo(q) * lejos; nube(c, X, q, r, false, "#1E1E23"); c.restore(); }
  ESCALON.forEach((X, i) => { const q = camara - (i + 1) * TRAMO, pisado = t >= SUBE[i][1] - .02; if (i === 4) return; c.save(); c.globalAlpha *= velo(q) * lejos * paso(.05, .3, t); c.lineCap = "round"; c.lineWidth = .034; c.strokeStyle = pisado ? "#E53935" : "#4A4A52"; c.beginPath(); const h = q - BASE + .017 + .02 * pulso(-.02, .04, .16, t - SUBE[i][1]); c.moveTo(X - .11, h); c.lineTo(X + .11, h); c.stroke(); c.restore(); });
  const hunde = .018 * (pica + u) + .03 * pulso(cae - .01, cae + .06, cae + .24, t) + (t > cae + .2 ? .004 * sin(t * 2) : 0), qn = camara - 5 * TRAMO, kn = mezcla(.8, 1, paso(SUBE[4][1], SUBE[4][1] + .2, t)); c.save(); c.globalAlpha *= paso(-.66, -.4, qn) * paso(.05, .3, t); nube(c, 0, qn - BASE + .045 + hunde, kn, false); c.restore();
  if (t < SUBE[0][1]) { c.save(); c.translate(x, camara); sombra(c, .7, mundo, COLOR.gris); c.restore(); }
  SUBE.forEach(([, b], i) => { c.save(); c.translate(ESCALON[i], camara - (i + 1) * TRAMO); if (t < sale) chispas(c, t - b, -.06, 5, .2); c.restore(); }); chispas(c, t - sale, -.2, 8, .4); chispas(c, t - cae, -.26, 12, .5);
  const forma = t < sale ? ["llama", "pastilla", max(u, limitar(pica))] : t < abre ? ["pastilla", "gota", paso(sale, sale + .1, t)] : t < baja ? ["gota", "alta", resorte(t - abre) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)], gira = SUBE.reduce((s, [a, b], i) => s + (ESCALON[i] - (i ? ESCALON[i - 1] : 0)) * .7 * sin(PI * limitar((t - a) / (b - a))), 0);
  rafiPlano(c, { x, y: -y - (t < SUBE[0][1] ? BASE * limitar((t - SUBE[0][0]) / .35) : BASE) + hunde * .8, tam: TAM * (t < sale ? chico : mezcla(chico, 1, resorte(t - sale)) * (1 + .1 * crece)), t, giro: gira, forma, prende, nivel: t >= sale - .1 ? 1 : nivel, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .35 ? "calma" : t < SUBE[1][1] ? "decidido" : t < junta ? "risa" : t < sale ? "cerrados" : t < abre ? "sorpresa" : t < baja ? "risa" : "sorpresa"), mira: t < .42 ? [-.5 * paso(.12, .25, t), -.9 * paso(.12, .25, t)] : p.mira });
  if (t > SUBE[4][1] - .06) nube(c, 0, qn - BASE + .045 + hunde, kn, true);
  if (t > cae) { c.save(); c.translate(0, -BASE); brasas(c, t, cae + .5, .5); c.restore(); }
}

/** `numero`: cuándo cambia el número; `dura`: cuándo aparecen los botones; `enciende`: cuándo se prende cada uno de los últimos días; `antes`: color del número que se va. Después Rafi sigue vivo. */
export const ESCENAS = Object.freeze({
  1: { nombre: "Se enciende", pinta: encender, numero: 1.8, dura: 2.6 },
  3: { nombre: "Tres saltitos", pinta: llenarse, numero: 2.26, dura: 3, enciende: CAE },
  7: { nombre: "Rompe el hielo", pinta: descongelarse, numero: 2.08, dura: 3.1, antes: COLOR.hielo },
  9: { nombre: "El remolino", pinta: remolino, numero: 2.06, dura: 2.9 },
  11: { nombre: "La barra", pinta: levantar, numero: 2.18, dura: 3 },
  14: { nombre: "El capullo", pinta: capullo, numero: 2.84, dura: 3.7 },
  16: { nombre: "La soga", pinta: soga, numero: 2.64, dura: 3.3 },
  18: { nombre: "La carrera", pinta: carrera, numero: 2.8, dura: 3.5 },
  21: { nombre: "Tres semanas", pinta: tresSemanas, numero: 3.22, dura: 4.1 },
  23: { nombre: "El trampolín", pinta: trampolin, numero: 2.58, dura: 3.3 },
  25: { nombre: "El aro", pinta: embocada, numero: 2.96, dura: 3.7 },
  28: { nombre: "Cuatro semanas", pinta: cuatroSemanas, numero: 3.46, dura: 4.4 },
  30: { nombre: "El primer mes", pinta: elMes, numero: 3.74, dura: 4.6 },
  32: { nombre: "Los bolos", pinta: bolos, numero: 2.46, dura: 3.2 },
  35: { nombre: "Cinco semanas", pinta: cincoSemanas, numero: 3.74, dura: 4.6 },
});

/** Monta la escena del día sobre la ventana del festejo. `null` si ese día no tiene o el celular no puede dibujarla. */
export function montarEscena(dias, caja, aire) {
  const escena = ESCENAS[dias], lienzo = document.createElement("canvas"), c = escena && lienzo.getContext("2d"); if (!c) return null;
  lienzo.className = "rf-escena"; lienzo.setAttribute("aria-hidden", "true"); aire.before(lienzo);
  let W = 0, H = 0, U = 0, piso = 0; const hechos = new Set();
  function medir() {
    const r = aire.getBoundingClientRect(), d = min(2.5, devicePixelRatio || 1); if (r.width === U && innerWidth === W && innerHeight === H) return;
    U = r.width; W = innerWidth; H = innerHeight; piso = r.top + r.height * .8865; lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d); lienzo.style.cssText = `width:${W}px;height:${H}px`; c.setTransform(d, 0, 0, d, 0, 0);
  }
  function pinta(t) {
    medir(); c.save(); c.fillStyle = "#060608"; c.fillRect(0, 0, W, H); c.translate(W / 2, piso); c.scale(U, U); c.globalAlpha = paso(0, .2, t);
    escena.pinta({ c, t, ancho: W / U, arriba: piso / U, abajo: (H - piso) / U, golpe: (q, p) => { if (t >= q && !hechos.has(q)) { hechos.add(q); if (t < q + .2) vibrar(p); } } }); c.restore(); return true;
  }
  return { ...escena, lienzo, pinta, estado: "listo", soltar() { lienzo.remove(); } };
}
