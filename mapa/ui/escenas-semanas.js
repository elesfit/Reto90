/* Las semanas completas, rehechas una por una en el estilo de Rafi (Leandro, 2/1/2027). Cada una cuenta sus semanas con algo que se ve. Mismas medidas que `escenas-racha.js`. */
import { COLOR, rafiPlano } from "./rafi-plano.js";
import { pieza } from "./objetos-3d.js";
import { liso } from "./relieve.js";
import { llena } from "./escenas-hitos.js";
import { TAU, PI, TAM, sin, cos, max, min, exp, limitar, paso, pulso, mezcla, resorte, sombra, brasas, alPiso, tope, altura, estrella, velo, en, poligono, disco } from "./racha-piezas.js";
const ORO = "#FFC53D", CLARO = "#E0252E", HONDO = "#5A0A10";
/** El color que llena la pantalla desde que estalla hasta que cae. */
const cielo = (e, E, baja, cae) => llena(e, CLARO, HONDO, min(paso(E, E + .34, e.t), 1 - paso(baja, cae, e.t)) * 1.1);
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

export const SEMANAS = {
  14: { nombre: "El huevo", pinta: huevo, numero: 3.87, dura: 4.8 },
  21: { nombre: "La torre", pinta: torre, numero: 4.07, dura: 5.2 },
  28: { nombre: "Cuatro estrellas", pinta: estrellas, numero: 3.69, dura: 4.7 },
};
