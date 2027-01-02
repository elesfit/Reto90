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
  const { c, t, golpe, ancho, arriba, abajo } = e, junta = .5, sale = .78, abre = 1.86, baja = 2.5, cae = 2.82, k = tope(arriba), vuelo = .34 * k; golpe(sale, 12); CASCARA.forEach((x, i) => golpe(x, 8 + i * 3)); golpe(abre, [30, 24, 20]); golpe(cae, [22, 30, 26]);
  const { u, prende } = LATE(t, junta, sale), y = t < sale ? 0 : t < baja ? vuelo * (1 - (1 - limitar((t - sale) / .28)) ** 3) : vuelo * (1 - limitar((t - baja) / (cae - baja)) ** 2), dentro = t > sale && t < abre, p = alPiso(t, cae, .3), centro = -y - .2;
  // El color llena la pantalla desde Rafi y después vuelve a él.
  const lejos = Math.hypot(ancho / 2, max(arriba, abajo) + .4) + .1, mancha = paso(abre, abre + .3, t) * (1 - paso(baja - .1, cae, t)); if (mancha > 0) { c.fillStyle = "#6B0E13"; c.beginPath(); c.arc(0, centro, lejos * mancha, 0, TAU); c.fill(); }
  sombra(c, 1, y, prende ? COLOR.rojo : COLOR.gris); if (t > abre) chispas(c, (t - abre) * .8, centro, 14, .62, [COLOR.claro, COLOR.blanco]);
  const golpecito = CASCARA.reduce((s, x, i) => s + pulso(x - .03, x + .03, x + .17, t) * (i % 2 ? -1 : 1), 0), crece = pulso(abre, abre + .12, abre + .4, t);
  const forma = t < sale ? ["llama", "pastilla", u] : t < abre ? ["pastilla", "bola", paso(sale, sale + .12, t)] : t < baja ? ["bola", "alta", resorte(t - abre) * .42 * k] : t < cae ? ["alta", "gota", mezcla(1 - .42 * k, 1, paso(baja, baja + .15, t))] : ["pastilla", "llama", resorte(t - cae + .06)];
  rafiPlano(c, { y: -y, tam: TAM * (t < sale ? .86 : dentro ? .8 : t < cae ? 1.08 : 1.04) * (1 + .12 * crece), t, forma, prende, vivo: dentro ? 0 : prende ? 1 : .35, giro: dentro ? .12 * golpecito : t < sale ? .08 * sin(t * 8) * pulso(.1, .25, .48, t) : 0, sx: p.sx, sy: p.sy, vincha: resorte(t - abre - .06), cara: p.cara || (t < junta ? "calma" : t < abre ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: p.mira });
  // La cáscara: seis gajos lisos; con cada golpecito se sueltan dos.
  if (t > sale + .08 && t < abre + .6) { const nace = paso(sale + .08, sale + .22, t); for (let i = 0; i < 6; i++) { const suelta = CASCARA[[0, 2, 1, 0, 2, 1][i]], q = max(0, t - suelta), a = i * TAU / 6 - .3 + .12 * golpecito, m = a + TAU / 12, d = (1 - exp(-5 * q)) * .34; if (q > .55) continue; c.save(); c.translate(cos(m) * d, centro + .015 + sin(m) * d + 1.2 * q * q); c.rotate(q * (i % 2 ? 4 : -4)); const k = nace * (1 - paso(.2, .55, q)); c.scale(k, k); c.strokeStyle = i % 2 ? COLOR.claro : "#FFD3CC"; c.lineWidth = .042; c.lineCap = "butt"; c.beginPath(); c.arc(0, 0, .232, a + (q ? .05 : 0), a + TAU / 6 + (q ? -.05 : .01)); c.stroke(); c.restore(); } }
  if (t > cae) brasas(c, t, cae + .8, .5);
}

/** `numero`: cuándo cambia el número; `dura`: cuándo aparecen los botones; `enciende`: cuándo se prende cada uno de los últimos días; `antes`: color del número que se va. Después Rafi sigue vivo. */
export const ESCENAS = Object.freeze({
  1: { nombre: "Se enciende", pinta: encender, numero: 1.8, dura: 2.6 },
  3: { nombre: "Tres saltitos", pinta: llenarse, numero: 2.26, dura: 3, enciende: CAE },
  7: { nombre: "Rompe el hielo", pinta: descongelarse, numero: 2.08, dura: 3.1, antes: COLOR.hielo },
  9: { nombre: "El remolino", pinta: remolino, numero: 2.06, dura: 2.9 },
  11: { nombre: "La barra", pinta: levantar, numero: 2.18, dura: 3 },
  14: { nombre: "El capullo", pinta: capullo, numero: 2.84, dura: 3.7 },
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
