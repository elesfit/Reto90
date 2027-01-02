/* Las semanas completas, rehechas una por una en el estilo de Rafi (Leandro, 2/1/2027). Cada una cuenta sus semanas con algo que se ve. Mismas medidas que `escenas-racha.js`. */
import { COLOR, rafiPlano } from "./rafi-plano.js";
import { apunta, pieza } from "./objetos-3d.js";
import { liso } from "./relieve.js";
import { llena } from "./escenas-hitos.js";
import { TAU, PI, TAM, sin, cos, max, min, exp, limitar, paso, pulso, mezcla, resorte, sombra, brasas, alPiso, tope, altura, estrella, velo, en, poligono, disco, caja, linea } from "./racha-piezas.js";
const ORO = "#FFC53D", CLARO = "#E0252E", HONDO = "#5A0A10";
/** El color que llena la pantalla desde que estalla hasta que cae. */
const AZUL = ["#1C6FE0", "#08286E"], VIOLETA = ["#5E22B0", "#1B0745"], cielo = (e, E, baja, cae, [claro, hondo] = [CLARO, HONDO]) => llena(e, claro, hondo, min(paso(E, E + .34, e.t), 1 - paso(baja, cae, e.t)) * 1.1);
/** Lo que hace en el aire: sale estirado, flota y baja como gota. */
const enElAire = (t, E, baja, cae, k) => ({ y: t < baja ? .34 * k * (1 - (1 - limitar((t - E) / .32)) ** 3) + .012 * sin((t - E) * 5) : .34 * k * (1 - limitar((t - baja) / (cae - baja)) ** 2), forma: t < baja ? ["pastilla", "alta", min(1, resorte(t - E)) * (.3 + .25 * k) + .5 * (1 - paso(E, E + .1, t))] : t < cae ? ["alta", "gota", paso(baja, baja + .18, t)] : ["pastilla", "llama", resorte(t - cae + .06)] });

/* ---------- Día 14: el huevo. Se sacude dos veces, una por semana; Rafi espía, sale disparado y cae con su vincha. ---------- */
const SACUDE = [.45, 1];
/** La luz que se escapa alrededor: se apaga de a poco hasta cero. */
function resplandece(c, y, r, fuerza) { const g = c.createRadialGradient(0, y, .05, 0, y, r); [[0, .5], [.35, .28], [.6, .1], [.82, .025], [1, 0]].forEach(([q, a]) => g.addColorStop(q, `rgba(255,86,40,${a * fuerza})`)); liso(() => disco(c, g, 0, y, r)); }
function mitad(c, arriba, o) { // media cáscara; `corte` 1 adelante, -1 atrás
  if (pieza(c, arriba ? "tapita" : "cascara", o)) return; const l = arriba ? -1 : 1, P = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; P.push([-cos(a) * .2, l * sin(a) * .25]); } for (let i = 9; i > 0; i--) P.push([(i / 10 - .5) * .4, i % 2 ? -.03 : .03]);
  en(c, o.x || 0, o.y || 0, -(o.rz || 0), () => poligono(c, o.corte < 0 ? "#A8714F" : "#F3DCC0", ...P));
}
function huevo(e) {
  const { c, t, golpe, arriba } = e, asoma = 1.5, junta = 2.4, E = 2.64, baja = 3.5, cae = 3.82, k = tope(arriba), q = t - E; SACUDE.forEach((x, i) => golpe(x, 9 + i * 4)); golpe(asoma, 8); golpe(E, [30, 24, 20]); golpe(cae, [22, 30, 26]); cielo(e, E, baja, cae);
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3);
  if (q < .5) {
    let g = 0, raja = 0; SACUDE.forEach((x, i) => { const s = t - x; if (s > 0) { g += (i ? -.2 : .2) * exp(-s * 4.2) * sin(s * 15); raja += .007 * paso(0, .1, s); } });
    const sale = resorte(t - asoma, 12, 7) * (1 - paso(junta, E - .03, t)), ap = pulso(junta, E - .04, E + .03, t), vuela = max(0, q), lev = .215 * sale + raja, medio = -.235 * (1 - .12 * ap), nace = resorte(t + .12);
    velo(c, 1 - paso(.18, .46, vuela), () => { sombra(c, .9, 0, t < SACUDE[1] ? COLOR.gris : COLOR.rojo); en(c, 0, .01, g, () => { c.scale(nace * (1 + .1 * ap), nace * (1 - .12 * ap)); // Él es la luz de adentro: con cada sacudida atraviesa más la cáscara, y late.
      const brilla = (.34 * paso(0, .14, t - SACUDE[0]) + .4 * paso(0, .14, t - SACUDE[1]) + .26 * paso(0, .2, t - asoma)) * (1 - paso(.02, .3, q)) * (1 + .1 * sin(t * 9)), late = .3 * (pulso(0, .08, .4, t - SACUDE[0]) + pulso(0, .08, .4, t - SACUDE[1])), cara = mezcla(medio, -.035 - .15 * sale - .1, limitar(sale)), luz = (Y) => ({ halo: 0, brasa: [0, Y - cara, .03, min(1.15, brilla + late)] });
      if (t > SACUDE[0] && q < .3) resplandece(c, medio, .46, brilla);
      if (t < SACUDE[0] && pieza(c, "huevo", { y: medio, halo: 0 })) return; mitad(c, false, { y: medio, corte: -1, ...luz(medio) });
      const tapa = { x: .34 * vuela, y: medio - lev - (vuela ? 2.9 * vuela - 1.6 * vuela * vuela : 0), rz: -.1 * sale * (1 + .4 * sin((t - asoma) * 5)) - 7 * vuela, ...luz(medio - lev) };
      mitad(c, true, { ...tapa, corte: -1 });
      if (q < 0) rafiPlano(c, { y: -.035 - .15 * sale, tam: TAM * .66, t, prende: t > SACUDE[0] ? 1 : 0, sy: 1 - .2 * ap, cara: t < asoma ? "cerrados" : t < 2.1 ? "sorpresa" : t < junta ? "risa" : "fuerza", mira: [.95 * (pulso(1.68, 1.76, 1.94, t) - pulso(1.9, 1.98, 2.16, t)), 0] });
      mitad(c, false, { y: medio, corte: 1, ...luz(medio) }); mitad(c, true, { ...tapa, corte: 1 }); }); });
    for (const x of SACUDE) { const s = t - x; if (s > 0 && s < .5) for (let i = 0; i < 5; i++) disco(c, "#FBE9D2", .2 * (i / 2 - 1) * (1 + 1.4 * s), -.24 - .5 * s + 2.4 * s * s, .007 * (1 - s / .5) * (1 + i % 2)); }
    if (q < 0) return;
  }
  velo(c, paso(E + .3, E + .6, t), () => sombra(c, 1, A.y));
  rafiPlano(c, { t, y: -A.y - .1 * (1 - paso(E, E + .15, t)), tam: TAM * mezcla(.72, 1.05, resorte(q)), forma: A.forma, sx: p.sx, sy: p.sy, vincha: resorte(q - .28), cara: p.cara || (t < baja ? "risa" : "sorpresa"), mira: p.mira });
  if (t > cae) brasas(c, t, cae + .6, .5);
}

/* ---------- Día 21: la torre. Tres Rafis, uno por semana, caen uno arriba del otro; la corona queda en la punta. Se juntan en uno grande. ---------- */
const PISOS = [.42, .98, 1.46];
/** La corona: lo de atrás va antes de Rafi y lo de adelante después, así la llama sale por el medio. */
function corona(c, x, y, giro, k, atras) {
  if (k <= 0) return; en(c, x, y, giro, () => { if (pieza(c, "corona", { k, rx: .3, ry: .1 + giro * 2, corte: atras ? -1 : 1 })) return; c.scale(k, k); const A = .168;
    if (atras) { c.fillStyle = "#B8791A"; c.beginPath(); c.ellipse(0, -.05, A, .03, 0, 0, TAU); c.fill(); return; }
    c.fillStyle = ORO; c.beginPath(); c.moveTo(-A, 0); c.quadraticCurveTo(0, .05, A, 0); c.lineTo(A * 1.1, -.085); c.lineTo(A * .5, -.035); c.lineTo(0, -.095); c.lineTo(-A * .5, -.035); c.lineTo(-A * 1.1, -.085); c.closePath(); c.fill(); });
}
function torre(e) {
  const { c, t, golpe, arriba } = e, remata = 1.92, junta = 2.5, E = 2.84, baja = 3.7, cae = 4.02, llega = 4.4, k = tope(arriba), q = t - E, chico = TAM * .56, paso1 = .2; PISOS.forEach((x, i) => golpe(x, 9 + i * 3)); golpe(remata, 10); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]); golpe(llega, 12); cielo(e, E, baja, cae);
  if (q < 0) {
    const cierra = paso(junta, junta + .2, t), vaiven = (i) => i * i * .022 * sin((t - PISOS[1]) * 5.2) * paso(PISOS[1], PISOS[2] + .1, t) * (1 - cierra), peso = (i) => PISOS.slice(i + 1).concat(remata).reduce((s, x, j) => s + (.26 - .07 * j) * (pulso(x - .02, x + .05, x + .2, t) - .45 * pulso(x + .14, x + .26, x + .4, t)), 0);
    sombra(c, .8 + .3 * cierra, 0, t >= PISOS[0] ? COLOR.rojo : COLOR.gris); let y = 0;
    for (let i = 0; i < 3; i++) {
      const L = PISOS[i], aire = i ? max(0, 1 - limitar((t - L + .36) / .36) ** 2) : altura(t, .16, L, .1), a = i ? pulso(L - .01, L + .06, L + .22, t) : pulso(.04, .13, .2, t) + pulso(L - .01, L + .06, L + .22, t), s = peso(i) + .3 * a * (i ? .8 : 1); if (i && t < L - .36) break;
      rafiPlano(c, { x: vaiven(i), y: -y - aire * (i ? arriba - y + .05 : 1), tam: chico * (1 + .12 * cierra), t: t + i * 1.7, prende: t >= L || i ? 1 : 0, giro: vaiven(i) * 1.1, forma: aire > .01 && i ? ["llama", "gota", .8] : ["llama", "pastilla", cierra], sx: 1 + .5 * s, sy: 1 - .6 * s, cara: cierra > .2 ? "cerrados" : aire > .01 && i ? "sorpresa" : t > L && t < L + .5 || t > remata ? "risa" : "calma", mira: t < L ? [0, 0] : [0, -.9 * (PISOS[i + 1] ? pulso(PISOS[i + 1] - .4, PISOS[i + 1] - .3, PISOS[i + 1] + .1, t) : pulso(remata - .36, remata - .28, remata, t))] });
      y += paso1 * (1 - .6 * s) * (1 - cierra) * (t >= (PISOS[i + 1] ?? remata) - .36 ? 1 : 0);
    }
    if (t > remata - .36) { const u = 1 - limitar((t - remata + .36) / .36) ** 2, Y = -y - .008 - u * (arriba - y + .1) - .05 * altura(t, remata, remata + .2, 1), X = vaiven(2) * 1.4, g = .16 * u + vaiven(2) * 1.6 + .1 * exp(-max(0, t - remata) * 6) * sin((t - remata) * 22); corona(c, X, Y, g, .6, true); corona(c, X, Y, g, .6, false); } return;
  }
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), cu = limitar((t - cae - .06) / (llega - cae - .06)), pesa = 1 - .08 * pulso(llega - .02, llega + .04, llega + .2, t);
  const cy = -.335 * p.sy * pesa - (arriba - .2) * (1 - cu * cu) - altura(t, llega, llega + .2, .035), cg = .3 * (1 - cu) + .05 * sin((t - llega) * 16) * exp(-max(0, t - llega) * 5);
  if (q < .5) for (const a of [true, false]) corona(c, .1 * q, -.1 - 3.4 * q, 6 * q, .6 + .3 * q, a); // se va para arriba y vuelve
  velo(c, paso(E + .2, E + .5, t), () => sombra(c, 1.1, A.y)); if (cu > 0) corona(c, 0, cy, cg, 1, true);
  rafiPlano(c, { t, y: -A.y, tam: TAM * mezcla(.72, 1.12, resorte(q)), forma: A.forma, sx: p.sx / pesa, sy: p.sy * pesa, cara: p.cara || (t < baja ? "risa" : "sorpresa"), mira: p.mira });
  if (cu > 0) corona(c, 0, cy, cg, 1, false); if (t > cae) brasas(c, t, cae + .8, .56);
}

/* ---------- Día 28: cuatro estrellas. Las prende de a una, de a saltos; giran, festejan con él en el cielo y vuelven a su lugar. ---------- */
const LUGAR = [[-.345, -.5], [-.125, -.625], [.125, -.625], [.345, -.5]], SALTOS = [[.5, .9], [.9, 1.24], [1.24, 1.54], [1.54, 1.82]], FIESTA = [[-.35, -.56], [-.27, -.9], [.3, -.84], [.36, -.42]];
function astro(c, x, y, r, giro, ry, luz) { if (r <= 0) return; if (luz && pieza(c, "estrella", { x, y, k: r, rz: -giro, ry, color: "#FFC22E", halo: .6 })) return; estrella(c, x, y, r, giro, luz); }
function estrellas(e) {
  const { c, t, golpe, arriba } = e, junta = 1.92, E = 2.24, baja = 3.3, cae = 3.64, k = tope(arriba), toque = SALTOS.map(([a, b]) => (a + b) / 2), q = t - E; toque.forEach((x, i) => golpe(x, 9 + i * 2)); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]); cielo(e, E, baja, cae);
  const alto = TAM * .66, nivel = t >= E - .1 ? 1 : toque.reduce((s, x) => s + .25 * paso(x, x + .1, t), 0), ruta = [[.5, 0], ...toque.map((x, i) => [x, LUGAR[i][0]]), [1.82, 0]]; let x = 0, y = 0, pica = 0;
  for (let i = 0; i < 5; i++) if (t >= ruta[i][0] && t < ruta[i + 1][0]) x = mezcla(ruta[i][1], ruta[i + 1][1], (t - ruta[i][0]) / (ruta[i + 1][0] - ruta[i][0]));
  SALTOS.forEach(([a, b], i) => { y += altura(t, a, b, -LUGAR[i][1] - alto - .03); pica += pulso(a - .1, a - .02, a + .05, t); }); pica += pulso(1.79, 1.84, 1.92, t);
  LUGAR.forEach(([X, Y], i) => {
    const s = t - toque[i], luz = s >= 0 ? 1 : 0, va = resorte(q - i * .05, 10, 6) * (1 - paso(baja + i * .07, cae + .1 + i * .09, t)), [FX, FY] = FIESTA[i], llega = cae + .1 + i * .09, asienta = pulso(llega - .03, llega + .05, llega + .25, t), flota = .009 * sin(t * 2.2 + i * 1.3) * luz;
    // Al tocarla da dos vueltas; en el cielo sigue girando despacio.
    const vuelta = luz ? TAU * 2 * (1 - exp(-s * 3.2)) + (q > 0 ? .5 * sin(q * 3 + i) * limitar(va) : 0) : 0;
    astro(c, mezcla(X, FX, va), mezcla(Y, max(FY, -arriba + .12), va) + flota - .06 * pulso(0, .07, .26, s) - altura(t, baja + i * .07, llega, .05), resorte(t - .12 - i * .07) * (.052 + .05 * va) * (1 + (luz ? .45 * pulso(0, .07, .32, s) : 0) + .25 * asienta), luz ? .4 * exp(-s * 4) * sin(s * 16) + .25 * sin(q * 2 + i) * limitar(va) : 0, vuelta, luz);
    // Y suelta un puñado de estrellitas, que caen solas.
    const b = q - .22 - i * .16; if (b > 0 && b < .9) for (let j = 0; j < 5; j++) { const a = TAU * (j + .3 * i) / 5, d = .09 + .13 * (1 - exp(-b * 5)); estrella(c, FX + cos(a) * d, max(FY, -arriba + .12) + sin(a) * d + .45 * b * b, .021 * paso(0, .12, b) * (1 - paso(.45, .9, b)), b * 5 + j, 1); }
  });
  const p = alPiso(t, cae, .3), A = enElAire(t, E, baja, cae, k), u = paso(junta, junta + .16, t) * (q < 0 ? 1 : 0); if (q >= 0) y = A.y; const prende = t >= toque[0] ? 1 : 0;
  en(c, x, 0, 0, () => sombra(c, q < 0 ? .7 : 1.1, y, prende ? COLOR.rojo : COLOR.gris));
  rafiPlano(c, { x, y: -y, tam: q < 0 ? alto : TAM * mezcla(.66, 1.02, resorte(q)), t, giro: q < 0 ? .1 * sin(x * 6) * (y > 0 ? 1 : 0) : 0, forma: q < 0 ? ["llama", "pastilla", max(u, .5 * limitar(pica))] : A.forma, prende, nivel, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .42 ? "calma" : t < toque[0] ? "decidido" : t < 1.82 ? "risa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: t < .45 ? [-.9 * paso(.15, .28, t), -.9 * paso(.15, .28, t)] : p.mira });
  if (t > cae) brasas(c, t, cae + .8, .5);
}

/* ---------- Día 35: la escalera. Cinco escalones de gelatina, uno por semana: se hunden y se encienden al pisarlos. Arriba lo espera una nube. ---------- */
const SUBE = [[.45, .8], [.84, 1.16], [1.2, 1.5], [1.54, 1.82], [1.86, 2.18]], LADO = [-.19, .19, -.19, .19, 0], TRAMO = .2, BASE = .11;
function gelatina(c, x, y, q, pisado, k) { // `q`: hace cuánto la pisó
  if (k <= 0) return; const h = q > 0 ? .5 * exp(-q * 5) * cos(q * 19) : 0, luz = pisado ? .45 + .9 * exp(-max(0, q) * 3) : 0;
  velo(c, k, () => { if (!pieza(c, "gelatina", { x, y: y + .012 * h, rx: .34, color: pisado ? COLOR.vivo : "#5A5A66", brasa: [0, 0, 0, luz], halo: pisado ? .7 : 0, quieta: !pisado, estira: [1 + .2 * h, 1 - .5 * h] })) caja(c, pisado ? COLOR.vivo : "#4A4A52", x - .12, y - .025, .24, .05, .022); });
}
function nube(c, x, y, k, fuerza, corte) { if (pieza(c, "nube", { x, y, k, rx: .14, luz: 1, brasa: [0, .11, .05, fuerza], corte, halo: .3 }) || corte > 0) return; for (const [X, Y, r] of [[-.2, 0, .055], [-.1, -.04, .085], [.02, -.06, .1], [.13, -.03, .08], [.22, .005, .05]]) disco(c, "#DDE1EE", x + X * k, y + Y * k, r * k); }
function escalera(e) {
  const { c, t, golpe, arriba } = e, junta = 2.34, E = 2.6, baja = 3.55, cae = 3.88, k = tope(arriba), q = t - E; SUBE.forEach(([, b], i) => golpe(b, 8 + i * 2)); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]); cielo(e, E, baja, cae, AZUL);
  let x = 0, mundo = 0, camara = 0, pica = 0, nivel = 0, gira = 0; SUBE.forEach(([a, b], i) => { const u = limitar((t - a) / (b - a)), de = i ? LADO[i - 1] : 0; if (t >= a) x = mezcla(de, LADO[i], u); mundo += TRAMO * u + altura(t, a, b, .12); camara += TRAMO * paso(a + .06, b + .12, t); pica += .6 * (pulso(a - .09, a - .01, a + .05, t) + .7 * pulso(b - .01, b + .05, b + .16, t)); nivel += .2 * paso(b - .02, b + .1, t); gira += (LADO[i] - de) * .8 * sin(PI * u); });
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), prende = t >= SUBE[0][1] - .02 ? 1 : 0, lejos = (Y) => paso(-.95, -.7, Y) * (1 - paso(.02, .1, Y)) * (1 - paso(junta, E + .1, t)) * paso(.05, .3, t);
  LADO.forEach((X, i) => { const Y = camara - (i + 1) * TRAMO; if (i < 4) gelatina(c, X, Y - BASE + .031, t - SUBE[i][1], t >= SUBE[i][1] - .02, lejos(Y)); });
  // La nube cede cuando él cae y le guarda la luz adentro.
  const llega = SUBE[4][1], yn = camara - 5 * TRAMO, hunde = .05 * (pulso(llega - .02, llega + .06, llega + .3, t) + pulso(junta, E - .03, E + .1, t) + 1.3 * pulso(cae - .01, cae + .07, cae + .32, t)) - .02 * pulso(cae + .2, cae + .4, cae + .6, t) + .004 * sin(t * 2), brilla = .85 * paso(llega - .1, llega + .1, t) * (1 - .6 * (pulso(E, E + .3, cae, t))) + .4 * pulso(cae - .02, cae + .08, cae + .6, t), kn = mezcla(.85, 1.08, paso(llega, llega + .25, t)), ve = paso(-1.05, -.8, yn) * paso(.05, .3, t), N = (corte) => velo(c, ve, () => nube(c, 0, yn - BASE + .078 + hunde, kn, brilla, corte));
  const arrimado = t > SUBE[4][0] + .12; N(arrimado ? -1 : 0); velo(c, 1 - paso(.5, .7, t), () => en(c, x, camara, 0, () => sombra(c, .7, mundo, COLOR.gris)));
  const y = q < 0 ? mundo - camara : A.y, u = paso(junta, junta + .16, t); rafiPlano(c, { x: q < 0 ? x : 0, y: -y - (t < SUBE[0][1] ? BASE * limitar((t - SUBE[0][0]) / .35) : BASE) + hunde * .85, tam: TAM * (q < 0 ? .62 : mezcla(.62, 1, resorte(q))), t, giro: gira, forma: q < 0 ? ["llama", "pastilla", max(u, .55 * limitar(pica))] : A.forma, prende, nivel: t >= E - .1 ? 1 : nivel, vivo: prende ? 1 : .35, sx: p.sx, sy: p.sy, cara: p.cara || (t < .35 ? "calma" : t < SUBE[1][1] ? "decidido" : t < junta ? "risa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: t < .42 ? [-.5 * paso(.12, .25, t), -.9 * paso(.12, .25, t)] : p.mira });
  if (arrimado) N(1); if (t > cae) en(c, 0, -BASE, 0, () => brasas(c, t, cae + .5, .5));
}

/* ---------- Día 42: las burbujas. Sopla seis, una por semana, cada una con una llamita adentro. Revientan y las llamitas vuelven a él. ---------- */
const SOPLA = (i) => .5 + i * .27, SITIO = [[-.375, -.34], [.375, -.34], [-.285, -.545], [.285, -.545], [-.1, -.665], [.1, -.665]];
function burbuja(c, x, y, r, t, conLlama, estira) {
  if (r <= .002) return; if (conLlama) rafiPlano(c, { x, y: y + r * .52, tam: r * 1.15, t, fino: 1, cara: "risa" });
  if (!pieza(c, "burbuja", { x, y, k: r, color: "#9BD8FF", halo: 0, quieta: true, estira })) { c.strokeStyle = "#9BD8FF"; c.lineWidth = .006; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
}
/** Revienta: unas gotitas que se abren y se van. */
const revienta = (c, x, y, r, q) => { if (q > 0 && q < .32) liso(() => { for (let i = 0; i < 7; i++) { const a = TAU * i / 7 + .3, d = r * (1 + 2.2 * q); disco(c, "#D5F0FF", x + cos(a) * d, y + sin(a) * d + 1.2 * q * q, .007 * (1 - q / .32)); } }); };
function burbujas(e) {
  const { c, t, golpe, arriba, ancho } = e, explota = (i) => 2.36 + i * .055, E = 3.02, baja = 3.95, cae = 4.27, pop = cae + 1.25, k = tope(arriba), q = t - E, alto = min(1, (arriba - .09) / .74); for (let i = 0; i < 6; i++) { golpe(SOPLA(i), 7 + i); golpe(explota(i), 6); } golpe(E, [30, 24, 20]); golpe(cae, [22, 30, 26]); cielo(e, E, baja, cae, AZUL);
  // En el cielo suben burbujas vacías, pocas.
  if (q > 0) for (const [x, r, v, d] of [[-.4, .06, 1.5, .05], [.36, .085, 1.25, 0], [-.27, .035, 1.8, .2], [.22, .04, 1.9, .3], [-.44, .03, 1.5, .42], [.43, .035, 1.7, .38]]) { const s = q - d, y = e.abajo * .5 - v * s * (arriba + .3); if (s > 0) velo(c, 1 - paso(baja, cae, t), () => burbuja(c, x * ancho + .025 * sin(s * 6 + x * 9), y, r, t)); }
  let infla = 0, echa = 0; for (let i = 0; i < 6; i++) { infla += pulso(SOPLA(i) - .17, SOPLA(i) - .03, SOPLA(i) + .05, t); echa += pulso(SOPLA(i) - .03, SOPLA(i) + .05, SOPLA(i) + .17, t); }
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), nivel = [0, 1, 2, 3, 4, 5].reduce((s, i) => s + paso(SOPLA(i) - .05, SOPLA(i) + .1, t) / 6, 0), traga = [0, 1, 2, 3, 4, 5].reduce((s, i) => s + pulso(explota(i) + .26, explota(i) + .32, explota(i) + .5, t), 0), u = paso(E - .2, E - .05, t) * (q < 0 ? 1 : 0), prende = t > SOPLA(0) - .05 ? 1 : 0, mira = t > SOPLA(0) && t < E ? SITIO[min(5, Math.floor((t - SOPLA(0)) / .27))] : null;
  sombra(c, q < 0 ? .75 : 1, A.y * (q > 0 ? 1 : 0), prende ? COLOR.rojo : COLOR.gris);
  // Espera la última, que baja despacio y le revienta en la punta.
  const juega = t > cae + .5 ? paso(cae + .5, cae + .75, t) * (1 - paso(pop, pop + .08, t)) : 0, susto = pulso(pop - .01, pop + .05, pop + .3, t);
  rafiPlano(c, { t, y: q < 0 ? 0 : -A.y, tam: TAM * (q < 0 ? .68 + .035 * limitar(traga) : mezcla(.68, 1, resorte(q))), prende, nivel: q > -.1 ? 1 : nivel, vivo: prende ? 1 : .35, forma: q < 0 ? ["llama", "pastilla", u] : A.forma, sx: p.sx * (1 + .1 * infla - .07 * echa + .1 * susto), sy: p.sy * (1 + .06 * infla - .03 * echa - .13 * susto), cara: juega ? "calma" : susto > .05 ? "cerrados" : p.cara || (t < .3 ? "calma" : echa > .1 ? "sorpresa" : infla > .15 ? "cerrados" : t < 2.3 ? "risa" : q < -.2 ? "sorpresa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: juega ? [.3 * sin((t - cae) * 4), -.9 * juega] : mira ? [Math.sign(mira[0]) * .7, -.8] : p.mira });
  for (let i = 0; i < 6; i++) {
    const s = t - SOPLA(i), b = t - explota(i); if (s <= 0 || q > .1) continue; const sube = 1 - (1 - limitar(s / .6)) ** 3, [X, Y0] = SITIO[i], Y = Y0 * alto, r = .078 * limitar(.25 + resorte(s, 9, 5)), x = X * sube + .012 * sin(t * 2.1 + i * 2), y = mezcla(-.12, Y, sube) + .014 * sin(t * 1.7 + i * 1.3), tiembla = .14 * exp(-s * 3.5) * sin(s * 17);
    if (b < 0) burbuja(c, x, y, r, t + i, true, [1 + tiembla, 1 - tiembla]);
    else { revienta(c, x, y, r, b); const v = limitar((b - .03) / .3) ** 2; if (v < 1) rafiPlano(c, { x: x * (1 - v) + .1 * sin(v * PI) * Math.sign(-X), y: mezcla(y + r * .52, -.1, v) - .09 * sin(v * PI), tam: r * 1.15 * (1 - .45 * v), t: t + i, fino: 1, cara: "sorpresa", giro: (X > 0 ? -1 : 1) * 1.4 * v }); }
  }
  if (t > cae + .35 && t < pop) { const s = (t - cae - .35) / (pop - cae - .35); velo(c, paso(0, .15, s), () => burbuja(c, .05 * sin(s * 7) * (1 - s), mezcla(-.68 * alto, -.415, s), .052, t)); } revienta(c, 0, -.4, .052, t - pop);
  if (t > cae) brasas(c, t, pop + .3, .5);
}

/* ---------- Día 49: la flor. Un capullo con él adentro: se abre un pétalo por semana y cada uno deja pasar más luz. Después es su nido. ---------- */
const ORDEN = [3, 4, 2, 5, 1, 6, 0], ABRE = (i) => .5 + ORDEN.indexOf(i) * .21;
function flor(e) {
  const { c, t, golpe, arriba } = e, junta = 2.24, E = 2.56, baja = 3.55, cae = 3.88, k = tope(arriba), q = t - E; for (let i = 0; i < 7; i++) golpe(ABRE(i), 7 + ORDEN.indexOf(i)); golpe(E, [30, 24, 20]); golpe(cae, [22, 30, 26]); cielo(e, E, baja, cae, AZUL);
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), abiertos = [0, 1, 2, 3, 4, 5, 6].reduce((s, i) => s + paso(ABRE(i), ABRE(i) + .25, t) / 7, 0), Z = mezcla(1, 1.2, paso(E, E + .4, t)) * resorte(t + .1, 11, 7), cierra = .42 * pulso(junta, E - .04, E + .02, t), sacude = q > 0 ? .3 * exp(-q * 4) * cos(q * 13) : 0, peso = t > cae ? .26 * exp(-(t - cae) * 5) * cos((t - cae) * 15) : 0;
  const fuerza = (.12 + .88 * abiertos) * (1 - .45 * pulso(E + .05, E + .3, cae - .02, t)) * (1 + .05 * sin(t * 5)) + .3 * pulso(cae - .03, cae + .06, cae + .5, t), hoja = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ i, ry: TAU * (i + .5) / 7 + PI, a: (1.02 + .05 * sin(t * 1.6 + i * 2)) * resorte(t - ABRE(i), 9, 5) * (1 - cierra) + sacude + peso })).sort((a, b) => cos(a.ry) - cos(b.ry));
  const petalos = (frente) => { const P = hoja.filter(({ ry }) => cos(ry) > 0 === frente); if (!pieza(c, "petalo", { y: -.07, k: Z, rx: .27, luz: 1, halo: 0, varias: P.map(({ ry, a }) => ({ ry, abre: a, brasa: [0, .13 * cos(a), -.13 * sin(a), fuerza] })) })) for (const { ry, a } of P) en(c, 0, -.07, sin(ry) * (.25 + .8 * a), () => poligono(c, frente ? "#B9B2EE" : "#8E88C4", [0, 0], [-.09 * Z, -.14 * Z], [0, -.34 * Z], [.09 * Z, -.14 * Z])); };
  if (q > 0) for (let i = 0; i < 5; i++) { const s = q - i * .1, x = [-.4, .36, -.27, .42, .2][i]; if (s > 0 && s < 1.3) velo(c, (1 - paso(baja, cae, t)) * paso(0, .15, s), () => pieza(c, "petalo", { x: x + .05 * sin(s * 4 + i), y: -arriba - .1 + (arriba + .4) * s * (.75 + .1 * (i % 3)), k: .24 + .05 * (i % 3), rx: .6 + sin(s * 3 + i), ry: s * 3 + i, rz: s * 2 + i, luz: 1, halo: 0, brasa: [0, .1, .1, .5] })); }
  sombra(c, 1.25, 0, abiertos > .1 ? COLOR.rojo : COLOR.gris); petalos(false);
  const u = paso(junta, junta + .18, t) * (q < 0 ? 1 : 0), prende = t > ABRE(3) ? 1 : 0, mirada = t > 1.3 && t < 2 ? sin((t - 1.3) * 9) * .9 : 0;
  rafiPlano(c, { t, y: -.137 - (q < 0 ? 0 : A.y * .86), tam: TAM * (q < 0 ? .68 : mezcla(.68, .94, resorte(q))), prende, nivel: q > -.1 ? 1 : abiertos, vivo: prende ? 1 : .35, forma: q < 0 ? ["llama", "pastilla", u * .8] : A.forma, sx: p.sx, sy: p.sy, cara: p.cara || (t < 1.15 ? "cerrados" : t < 2 ? "calma" : t < junta ? "risa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: mirada ? [mirada, 0] : p.mira });
  petalos(true); if (t > cae) en(c, 0, -.137, 0, () => brasas(c, t, cae + .8, .44));
}

/* ---------- Día 56: la torta. Ocho velas, una por semana, y él es la del medio. Una chispa las prende de a una y cada llamita lo carga. ---------- */
const PRENDE = (i) => .62 + i * .18, INCLINA = .33, RUMBO = [-1.95, -1.45, -1, -.62, .62, 1, 1.45, 1.95]; // dejan libre el frente, para que se le vea la cara
/** Dónde queda en la escena la punta o el pie de la vela `i`. */
const mecha = (i, y) => apunta("pastel", [.262 * sin(RUMBO[i]), y, -.262 * cos(RUMBO[i])], INCLINA);
function torta(e) {
  const { c, t, golpe, arriba } = e, junta = 2.24, E = 2.52, baja = 3.5, cae = 3.84, k = tope(arriba), q = t - E; for (let i = 0; i < 8; i++) golpe(PRENDE(i), 7 + i); golpe(E, [30, 24, 20]); golpe(cae, [22, 30, 26]); cielo(e, E, baja, cae, AZUL);
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), piso = -.08, [, top] = apunta("pastel", [0, .147, 0], INCLINA), nivel = [0, 1, 2, 3, 4, 5, 6, 7].reduce((s, i) => s + paso(PRENDE(i), PRENDE(i) + .16, t) / 8, 0), hunde = .022 * (pulso(E - .14, E - .03, E + .08, t) + 1.5 * pulso(cae - .01, cae + .06, cae + .28, t)), nace = resorte(t + .1, 11, 7), ancho = 1 + hunde * 1.3;
  en(c, 0, -.03, 0, () => sombra(c, 1.5, 0, nivel > 0 ? COLOR.rojo : COLOR.gris));
  en(c, 0, piso, 0, () => { c.scale(nace, nace); const estira = [ancho, 1 - hunde * 1.6];
    if (!pieza(c, "pastel", { y: hunde * .2, rx: INCLINA, luz: 1, brasa: [0, .2, 0, nivel * (q < 0 ? .8 : .45)], halo: .22, estira })) { caja(c, "#FFF1E2", -.32, -.14, .64, .16, .03); caja(c, "#E0354A", -.325, -.16, .65, .06, .028); }
    const una = (i) => { const [x, y] = mecha(i, .145); if (!pieza(c, "vela", { x, y: y + hunde, rx: .12, quieta: true, halo: 0 })) caja(c, "#FFF8F0", x - .012, y - .085, .024, .09, .01); };
    const llama = (i) => { const s = t - PRENDE(i); if (s <= 0) return; const [x, y] = mecha(i, .145), va = paso(E + .02 * i, E + .4 + .02 * i, t) * (1 - paso(baja - .05 + .03 * i, cae + .02 * i, t)), bota = altura(t, cae + .04 + i * .05, cae + .34 + i * .05, .06), g = (i < 4 ? -1 : 1) * [2.05, 1.6, 1.15, .72, .72, 1.15, 1.6, 2.05][i], X = mezcla(x, (.4 + .012 * sin(t * 4 + i)) * sin(g), va), Y = mezcla(y - .088 + hunde, -.17 - A.y * .9 - .33 * cos(g), va); rafiPlano(c, { x: X, y: Y - bota, tam: .098 * resorte(s, 13, 6) * (1 + .3 * va + .3 * pulso(0, .07, .3, s)), t: t + i * 1.3, fino: 1, cara: "risa" }); };
    const todas = [0, 1, 2, 3, 4, 5, 6, 7], detras = todas.filter((i) => cos(RUMBO[i]) > 0), delante = todas.filter((i) => !detras.includes(i));
    for (const i of detras) { una(i); llama(i); }
    const u = paso(junta, junta + .18, t) * (q < 0 ? 1 : 0), prende = t > PRENDE(0) ? 1 : 0, sig = min(7, max(0, Math.floor((t - PRENDE(0)) / .18))), ojo = RUMBO[sig], sigue = paso(.35, .5, t) * (1 - paso(PRENDE(7) + .1, PRENDE(7) + .25, t));
    rafiPlano(c, { t, y: top + .03 + hunde * 1.4 - (q < 0 ? 0 : A.y * .9), tam: TAM * (q < 0 ? .6 : mezcla(.6, .72, resorte(q))), prende, nivel: q > -.1 ? 1 : nivel, vivo: prende ? 1 : .35, forma: q < 0 ? ["llama", "pastilla", u * .8] : A.forma, sx: p.sx, sy: p.sy, cara: p.cara || (t < PRENDE(3) ? "calma" : t < PRENDE(7) + .1 ? "sorpresa" : t < junta ? "risa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: sigue > .1 ? [.9 * sin(ojo) * sigue, -.7 * cos(ojo) * sigue] : p.mira });
    for (const i of delante) { una(i); llama(i); }
    // La chispa: salta de mecha en mecha y deja una cola corta.
    if (t > .36 && t < PRENDE(7) + .02) liso(() => { for (let j = 7; j >= 0; j--) { const s = t - j * .016; if (s < .36) continue; const f = (s - PRENDE(0)) / .18, i = Math.floor(f), v = f - i, [bx, by] = mecha(max(0, min(7, i + 1)), .24), [ax, ay] = i < 0 ? [-.5, -.5] : mecha(min(7, i), .24), w = i < 0 ? limitar((s - .36) / (PRENDE(0) - .36)) : v; if (i >= 7) continue; disco(c, j ? "#FFC53D" : "#FFF6D8", mezcla(ax, bx, w), mezcla(ay, by, w) - .05 * sin(PI * w), .012 * (1 - j / 8.5)); } });
    if (t > cae) en(c, 0, top + .03, 0, () => brasas(c, t, cae + .9, .42)); });
}

/* ---------- Día 63: los cristales. Tres pisotones y tres cristales con cada uno: nueve, uno por semana. Brotan del piso y le guardan la luz. ---------- */
const PISA = [.72, 1.28, 1.84], CRISTALES = [[-.33, .62, .3, 0, 1], [.34, .55, .27, 0, 0], [-.2, .3, .2, 0, 2, 1], [-.235, .42, .46, 1, 1], [.25, .4, .44, 1, 0], [.235, -.36, .17, 1, 2, 1], [-.1, .17, .6, 2, 0], [.115, .2, .55, 2, 1], [.01, .01, .7, 2, 2]];
function cristales(e) {
  const { c, t, golpe, arriba } = e, junta = 2.42, E = 2.68, baja = 3.62, cae = 3.95, k = tope(arriba), q = t - E, alto = min(1, (arriba - .03) / .76); PISA.forEach((x, i) => golpe(x, 12 + i * 5)); golpe(E, [30, 24, 20]); golpe(cae, [24, 30, 28]); cielo(e, E, baja, cae, VIOLETA);
  const A = enElAire(t, E, baja, cae, k), p = alPiso(t, cae, .3), salto = PISA.reduce((s, x, i) => s + altura(t, x - .34, x, .09 + .035 * i), 0), aplasta = PISA.reduce((s, x) => s + .5 * pulso(x - .44, x - .36, x - .28, t) + pulso(x - .02, x + .04, x + .2, t), 0), nivel = PISA.reduce((s, x) => s + paso(x - .01, x + .14, t) / 3, 0);
  const grupo = (frente) => { const L = CRISTALES.map(([x, giro, h, tanda, j, f], i) => { const s = t - PISA[tanda] - .05 * j, crece = resorte(s, 12, 9), ola = cae + .05 + Math.abs(x) * .55; return { f: f ? 1 : 0, k: h * alto * crece * (1 + .07 * pulso(ola, ola + .08, ola + .34, t)), ry: i * 1.3, lado: -Math.abs(giro) * Math.sign(x || 1) * (i === 8 ? 0 : 1), en: [x, -.05, f ? .12 : -.12 + .02 * (i % 3)], brasa: [0, 0, 0, .16 + 1.2 * exp(-max(0, s) * 3.5) + .9 * pulso(ola - .02, ola + .1, ola + .6, t) + .06 * sin(t * 2 + i)] }; }).filter((x) => x.f === frente && x.k > .002); if (!L.length) return; c.save(); c.beginPath(); c.rect(-2, -3, 4, 3.004); c.clip(); if (!pieza(c, "cristal", { rx: .1, luz: 1, halo: 0, varias: L })) for (const { en: [x], lado, k: h } of L) en(c, x, 0, -lado, () => poligono(c, "#8E48E0", [-.1 * h, 0], [-.11 * h, -.68 * h], [0, -h], [.11 * h, -.68 * h], [.1 * h, 0])); c.restore(); };
  sombra(c, 1.3, q < 0 ? salto : A.y, nivel > 0 ? COLOR.rojo : COLOR.gris); grupo(0);
  // En el cielo, unos pocos cristalitos que suben girando.
  if (q > 0) velo(c, 1 - paso(baja, cae, t), () => { [[-.4, .17, .1], [.38, .2, 0], [-.3, .11, .35], [.43, .13, .42]].forEach(([x, h, d], i) => { const s = q - d; if (s > 0) pieza(c, "cristal", { x, y: .1 - s * (arriba + .2) * (.8 + .1 * i), k: h, rx: .5 + s * 1.5, ry: s * 3 + i, rz: .5 * i + s, luz: 1, brasa: [0, 0, 0, .8], halo: .4 }); }); });
  const u = paso(junta, junta + .16, t) * (q < 0 ? 1 : 0), prende = t >= PISA[0] - .01 ? 1 : 0; rafiPlano(c, { t, y: q < 0 ? -salto : -A.y, tam: TAM * (q < 0 ? .62 : mezcla(.62, .94, resorte(q))), prende, nivel: q > -.1 ? 1 : nivel, vivo: prende ? 1 : .35, forma: q < 0 ? ["llama", "pastilla", max(u, .5 * limitar(aplasta))] : A.forma, sx: p.sx, sy: p.sy, cara: p.cara || (t < .25 ? "calma" : PISA.some((x) => t > x - .46 && t < x + .03) ? "decidido" : t < junta ? "risa" : q < 0 ? "cerrados" : t < baja ? "risa" : "sorpresa"), mira: p.mira });
  for (const x of PISA) { const s = t - x; if (s > 0 && s < .45) liso(() => { for (let i = 0; i < 8; i++) disco(c, i % 2 ? COLOR.claro : COLOR.vivo, (i / 3.5 - 1) * (.12 + .5 * s), -.02 - .55 * s * (1 - Math.abs(i / 3.5 - 1) * .5) + 1.7 * s * s, .008 * (1 - s / .45)); }); }
  grupo(1); if (t > cae) brasas(c, t, cae + .8, .5);
}

/* ---------- Día 70: el globo. Él es la llama: con cada llamarada lo infla y prende un gajo, diez en total. Vuela entre las nubes y baja de un salto. ---------- */
const LLAMARADA = (i) => .46 + i * .155;
function aerostato(e) {
  const { c, t, golpe, arriba, ancho } = e, sube = 2.1, E = 2.62, salta = 3.72, cae = 4.18, k = tope(arriba), q = t - E, z = min(1, (arriba - .03) / .9), lit = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((s, i) => s + paso(LLAMARADA(i), LLAMARADA(i) + .14, t), 0); for (let i = 0; i < 10; i++) golpe(LLAMARADA(i), 6 + i); golpe(E, [20, 20, 16]); golpe(cae, [24, 30, 28]);
  llena(e, VIOLETA[0], VIOLETA[1], min(paso(E - .1, E + .4, t), 1 - paso(salta + .12, cae, t)) * 1.1);
  const vuela = .2 * k * paso(sube, E + .5, t), lejos = paso(salta, salta + 1.5, t), flota = .012 * sin(t * 2.2) * paso(sube, E, t), yb = -vuela - flota - lejos * (arriba + .5), vaiven = .03 * sin((t - sube) * 1.7) * paso(sube, E, t) + .16 * lejos, K = z * (1 - .45 * lejos), bufa = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((s, i) => s + pulso(LLAMARADA(i) - .03, LLAMARADA(i) + .04, LLAMARADA(i) + .15, t), 0);
  if (q > -.1) for (const [x, r, d, v] of [[-.38, .5, 0, .8], [.4, .62, .3, .7], [-.3, .38, .62, 1], [.2, .34, .05, 1.1]]) { const s = q - d, y = -arriba - .12 + s * v * (arriba + .3); if (s > 0) velo(c, .92 * (1 - paso(salta, cae - .05, t)), () => nube(c, x * ancho, y, r, .25, 0)); }
  const infla = lit / 10, gordo = .22 * (.5 + .5 * infla + .03 * bufa), flaco = .5 + .5 * infla ** .7 + .03 * bufa, ye = -(.235 + .245 * flaco); sombra(c, 1, vuela * (1 - limitar((t - salta) / (cae - salta))), lit > 0 ? COLOR.rojo : COLOR.gris);
  if (lejos < 1) en(c, vaiven, yb, .05 * sin((t - sube) * 1.7 + .6) * paso(sube, E, t), () => { c.scale(K, K);
    const canasto = (corte) => { if (!pieza(c, "canasta", { rx: .22, corte, luz: lit > 0 ? .5 : 0, brasa: [0, .14, 0, lit > 0 ? .7 : 0], halo: 0 }) && corte > 0) caja(c, "#B9763A", -.11, -.11, .22, .11, .02); };
    canasto(-1); const boca = ye + 1.12 * .22 * flaco; for (const x of [-.1, -.045, .045, .1]) linea(c, "#A08C78", .005, [x, -.115], [x * .27, boca]);
    if (!pieza(c, "aerostato", { y: ye, k: .22, rx: -.06, ry: -TAU * (min(9.5, lit) - .5) / 10 - .25 * max(0, t - LLAMARADA(9)), luz: 1, brasa: [lit, 0, 0, 1 + .18 * bufa], halo: .4 * infla * infla, estira: [gordo / .22, flaco] })) { c.fillStyle = COLOR.vivo; c.beginPath(); c.ellipse(0, ye, gordo, .24 * flaco, 0, 0, TAU); c.fill(); }
    if (t < salta) rafiPlano(c, { t, y: -.075, tam: TAM * .48, prende: lit > 0 ? 1 : 0, nivel: max(.02, infla), vivo: lit > 0 ? 1 : .35, forma: ["llama", "gota", .75 * limitar(bufa)], sx: 1 - .1 * limitar(bufa), sy: 1 + .28 * limitar(bufa), cara: t < .36 ? "calma" : t < LLAMARADA(9) + .15 ? bufa > .45 ? "fuerza" : "decidido" : t > salta - .2 ? "decidido" : "risa", mira: t < .45 ? [0, -.9] : [.7 * sin(t * 2.4), t > sube ? .5 : 0] });
    canasto(1); });
  if (t < salta) return; const u = limitar((t - salta) / (cae - salta)), p = alPiso(t, cae, .3), y0 = vuela + flota + .075 * z; // salta de la canasta y crece mientras cae
  rafiPlano(c, { t, x: vaiven * (1 - u) * (t < cae ? 1 : 0), y: -(y0 * (1 - u * u) + .5 * u * (1 - u) * (.6 + .4 * k)), tam: TAM * mezcla(.46 * z, 1, paso(0, .85, u)), forma: t < cae ? ["llama", "gota", paso(0, .3, u)] : ["pastilla", "llama", resorte(t - cae + .06)], sx: p.sx, sy: p.sy, cara: p.cara || (u < .5 ? "risa" : "sorpresa"), mira: t > cae + 1 && t < cae + 2 ? [.5, -.8] : p.mira });
  if (t > cae) brasas(c, t, cae + .8, .5);
}

export const SEMANAS = {
  14: { nombre: "El huevo", pinta: huevo, numero: 3.87, dura: 4.8 },
  21: { nombre: "La torre", pinta: torre, numero: 4.07, dura: 5.2 },
  28: { nombre: "Cuatro estrellas", pinta: estrellas, numero: 3.69, dura: 4.7 },
  35: { nombre: "La escalera", pinta: escalera, numero: 3.93, dura: 4.9 },
  42: { nombre: "Las burbujas", pinta: burbujas, numero: 4.32, dura: 5.2 },
  49: { nombre: "La flor", pinta: flor, numero: 3.93, dura: 4.9 },
  56: { nombre: "La torta", pinta: torta, numero: 3.89, dura: 4.8 },
  63: { nombre: "Los cristales", pinta: cristales, numero: 4, dura: 4.9 },
  70: { nombre: "El globo", pinta: aerostato, numero: 4.23, dura: 5.2 },
};
