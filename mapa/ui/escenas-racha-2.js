/* Escenas de la racha, semanas 6 a 9. Misma receta y mismas medidas que `escenas-racha.js`. */
import { COLOR } from "./rafi-plano.js";
import { TAU, PI, TAM, sin, cos, max, min, exp, limitar, paso, pulso, mezcla, resorte, chispas, tope, altura, velo, en, linea, disco, caja, estela, actor } from "./racha-piezas.js";
const HUESO = "#E9E9EC", ROJO = "#E53935", FIERRO = "#6A6A72", ORO = "#FFC53D";

/* ---------- Día 37: el globo. Se infla en tres soplidos, se suelta y sale volando para cualquier lado. ---------- */
function globo(e) {
  const { c, t, golpe, arriba } = e, S = [.5, .86, 1.22], sale = 1.6, suelta = 2.46, cae = 2.76, k = tope(arriba), prende = t >= S[2]; S.forEach((x, i) => golpe(x, 7 + i * 3)); golpe(sale, 14);
  const infla = S.reduce((s, x) => s + .16 * resorte(t - x), 0), junta = S.reduce((s, x) => s + pulso(x - .14, x - .04, x + .05, t), 0);
  const P = (q) => { const u = limitar((q - sale) / (suelta - sale)); return [.23 * sin(TAU * u), .1 + (.16 + .3 * k) * sin(PI * u) + .07 * sin(TAU * 2 * u)]; }, [x, alto] = P(t), y = t < sale ? .1 * paso(1.2, 1.55, t) + .012 * sin(t * 9) * paso(1.3, 1.5, t) : alto * (1 - limitar((t - suelta) / (cae - suelta)) ** 2);
  for (let i = 0; i < 9; i++) { const q = sale + i * .09, [a, b] = P(q); if (t > q) disco(c, "#55555E", a, -b - .1, .035 * (1 - paso(0, .4, t - q))); }
  actor(e, cae, { x: t < sale ? 0 : x, y, prende, tam: t < sale ? .72 + infla : mezcla(mezcla(1.2, .56, paso(sale, sale + .34, t)), 1, paso(suelta, cae, t)), sx: 1 + .1 * junta, sy: 1 - .16 * junta, giro: t < sale ? 0 : TAU * 2 * paso(sale, suelta, t), forma: t < sale ? ["llama", "bola", paso(.45, 1.25, t)] : ["bola", "gota", .7 * paso(sale, sale + .2, t)], cara: t < .4 ? "calma" : t < 1.35 ? (junta > .3 ? "cerrados" : "fuerza") : t < 2 ? "sorpresa" : "risa" });
}

/* ---------- Día 39: la batería. Se carga de a una barra hasta que no da más. ---------- */
function bateria(e) {
  const { c, t, golpe } = e, B = [.55, .84, 1.1, 1.34], junta = 1.52, sale = 1.78, cae = 2.26, carga = B.reduce((s, x) => s + .25 * paso(x, x + .1, t), 0), prende = t >= B[0]; B.forEach((x, i) => golpe(x, 7 + i * 2)); golpe(sale, 14);
  const tiembla = .006 * sin(t * 70) * paso(B[3], B[3] + .1, t) * (1 - paso(sale, sale + .1, t));
  velo(c, paso(.05, .25, t) * (1 - paso(sale, sale + .28, t)), () => { c.translate(tiembla, -.28); const z = 1 + .35 * paso(sale, sale + .28, t); c.scale(z, z); caja(c, "#3B3B42", -.09, -.31, .18, .06); caja(c, prende ? "#8C8C8C" : "#4A4A52", -.28, -.27, .56, .54, .05); caja(c, "#0C0C0F", -.255, -.245, .51, .49, .035); B.forEach((x, i) => { const q = paso(x, x + .1, t); if (q > 0) velo(c, q, () => caja(c, t - x < .12 ? COLOR.claro : COLOR.hondo, -.235, .225 - (i + 1) * .1125, .47, .098, .02)); }); });
  const u = paso(junta, junta + .14, t) * (1 - paso(sale, sale + .07, t)), salto = B.reduce((s, x) => s + pulso(x - .03, x + .04, x + .16, t), 0); chispas(c, t - sale, -.28, 12, .5, [ORO, COLOR.claro, COLOR.blanco]);
  actor(e, cae, { x: tiembla, y: t < sale ? .05 : .05 * (1 - paso(sale, cae, t)) + altura(t, sale, cae, .38), prende, nivel: t < junta ? max(.02, carga) : 1, tam: mezcla(.62, 1, paso(sale, cae, t)), sx: 1 - .06 * salto, sy: 1 + .09 * salto, forma: t < sale ? ["llama", "pastilla", u] : ["pastilla", "gota", paso(sale, sale + .12, t)], sombra: t < sale ? .1 : 1, cara: t < B[0] ? "cerrados" : t < B[2] ? "sorpresa" : t < junta ? "risa" : t < sale ? "fuerza" : "risa" });
}

/* ---------- Día 44: el martillo de la feria. Cae sobre la base y hace sonar la campana. ---------- */
function feria(e) {
  const { c, t, golpe, arriba } = e, pega = 1, suena = 1.44, salta = 1.84, cae = 2.3, alto = mezcla(.56, .86, tope(arriba)), prende = t >= pega; golpe(pega, [24, 16, 12]); golpe(suena, [30, 24, 20]);
  const sube = t < suena ? 1 - (1 - limitar((t - pega - .02) / (suena - pega))) ** 2 : 1 - .96 * limitar((t - suena) / .5) ** 2, suelo = .03 - .018 * pulso(pega - .01, pega + .03, pega + .2, t);
  velo(c, paso(.05, .25, t) * (1 - paso(salta, salta + .3, t)), () => {
    caja(c, "#26262C", .29, -alto, .1, alto + .01, .02); for (let i = 1; i < 7; i++) caja(c, sube > i / 7 && prende ? COLOR.vivo : "#4A4A52", .31, -alto * i / 7 - .006, .06, .012, .005);
    caja(c, COLOR.blanco, .295, -.03 - (alto - .08) * (t < pega ? 0 : sube), .09, .03, .012); en(c, .34, -alto - .005, .35 * sin((t - suena) * 30) * exp(-max(0, t - suena) * 4) * (t > suena ? 1 : 0), () => { c.fillStyle = ORO; c.beginPath(); c.arc(0, 0, .07, PI, TAU); c.closePath(); c.fill(); disco(c, "#B8791A", 0, .012, .016); });
    linea(c, FIERRO, .018, [0, .005], [.3, .005]); caja(c, ROJO, -.15, -suelo, .3, .03, .014);
  });
  en(c, .34, -alto, 0, () => chispas(c, t - suena, 0, 10, .26, [ORO, COLOR.blanco])); chispas(c, t - pega, -.05, 8, .36);
  const y = t < .5 ? 0 : t < pega ? altura(t, .5, pega, .26) + .03 * paso(.5, .7, t) : t < salta ? suelo : suelo * (1 - paso(salta, cae, t)) + altura(t, salta, cae, .34), junta = pulso(.34, .47, .54, t), chato = pulso(pega - .02, pega + .05, pega + .22, t) + pulso(salta - .14, salta - .03, salta + .04, t);
  actor(e, cae, { x: -.27 * (1 - limitar((t - .5) / .5)), y, prende, tam: mezcla(.72, 1, paso(salta, cae, t)), forma: t > salta ? ["llama", "gota", paso(salta, salta + .15, t)] : ["llama", "pastilla", limitar(.5 * junta + .9 * chato)], cara: t < .35 ? "calma" : t < pega ? "decidido" : t < pega + .12 ? "fuerza" : t < suena ? "sorpresa" : "risa", mira: t < .5 ? [.9, -.3] : t > pega ? [.8, mezcla(.3, -1, sube)] : [0, .8] });
}

/* ---------- Día 46: la rampa. Va y viene cada vez más alto hasta salir volando. ---------- */
function rampa(e) {
  const { c, t, golpe } = e, arranca = .36, sale = 2.2, cae = 2.68, R = .42, tam = .54, r = .45 * TAM * tam, prende = t >= 1.28, w = TAU * 2 / (sale - arranca), q = limitar((t - arranca) / (sale - arranca)); golpe(1.28, 14); golpe(sale, 12);
  const a = mezcla(.45, 1.42, q) * sin(w * (min(t, sale) - arranca)) * (t > arranca ? 1 : 0), cx = (R - r) * sin(a), cy = -R + (R - r) * cos(a), v = Math.abs(cos(w * (t - arranca))) * q;
  velo(c, paso(.05, .25, t) * (1 - paso(sale, sale + .3, t)), () => { c.lineCap = "round"; c.strokeStyle = prende ? COLOR.vivo : "#4A4A52"; c.lineWidth = .03; c.beginPath(); c.arc(0, -R, R + .015, PI * .06, PI * .94); c.stroke(); for (const l of [-1, 1]) linea(c, HUESO, .034, [l * (R + .008), -R + .075], [l * (R + .055), -R + .075]); });
  if (t > arranca && t < sale) for (let i = 1; i < 5; i++) { const b = mezcla(.45, 1.42, q) * sin(w * (t - arranca - i * .035)); estela(c, prende ? COLOR.hondo : "#26262C", (R - r) * sin(b), -R + (R - r) * cos(b), r * .7 * v * (1 - i / 5)); }
  chispas(c, t - 1.28, -.1, 8, .32); const aire = t > sale;
  actor(e, cae, { x: aire ? cx * (1 - paso(sale, cae, t)) : cx, y: aire ? altura(t, sale, cae, .42) : -cy - r, giro: aire ? 0 : -a, sinSombra: !aire, prende, tam: aire ? mezcla(tam, 1, paso(sale, cae, t)) : tam, forma: aire ? ["bola", "gota", paso(sale, sale + .15, t)] : ["llama", "bola", .6 * v], sx: 1 + .1 * v, sy: 1 - .08 * v, cara: t < arranca ? "calma" : Math.abs(a) > .75 ? "sorpresa" : prende ? "risa" : "decidido" });
}

/* ---------- Día 51: la bolsa. Tres cabezazos, cada uno más fuerte. ---------- */
function bolsa(e) {
  const { c, t, golpe, arriba } = e, H = [.62, 1.04, 1.5], sale = 1.96, cae = 2.42, prende = t >= 1.34, Y = min(arriba - .01, 1.05); H.forEach((x, i) => golpe(x, [12, 16, [28, 20, 20]][i]));
  const a = H.reduce((s, h, i) => s + (t > h ? [.1, .17, .4][i] * exp(-(t - h) * 1.9) * sin((t - h) * 6) : 0), 0), ida = H.reduce((s, h) => s + pulso(h - .13, h, h + .22, t), 0), toma = H.reduce((s, h) => s + pulso(h - .32, h - .17, h - .08, t), 0), duro = H.reduce((s, h) => s + pulso(h - .01, h + .03, h + .12, t), 0);
  velo(c, paso(.05, .25, t) * (1 - paso(sale - .05, sale + .25, t)), () => en(c, .25, -Y - .3 * paso(sale - .05, sale + .25, t), -a, () => { linea(c, FIERRO, .012, [0, 0], [0, Y - .62]); linea(c, FIERRO, .01, [-.07, Y - .55], [0, Y - .62], [.07, Y - .55]); caja(c, "#A3262A", -.095, Y - .56, .19, .43, .045); caja(c, HUESO, -.095, Y - .47, .19, .035, .004); caja(c, "#6B0E13", -.095, Y - .24, .19, .02, .004); }));
  en(c, .14, 0, 0, () => H.forEach((h, i) => chispas(c, t - h, -.28, 6 + i * 2, .2 + i * .07))); const u = pulso(1.18, 1.34, 1.42, t);
  actor(e, cae, { x: (-.24 + .2 * ida - .05 * toma) * (1 - paso(sale, cae, t)), y: altura(t, sale, cae, .36), prende, tam: mezcla(.72, 1, paso(sale, cae, t)), giro: .3 * ida * (t < sale ? 1 : 0) - .14 * toma, sx: 1 - .12 * duro, sy: 1 + .07 * duro, forma: t > sale ? ["llama", "gota", paso(sale, sale + .15, t)] : ["llama", "pastilla", limitar(u + .6 * pulso(sale - .15, sale - .03, sale + .05, t))], cara: t < .3 ? "calma" : duro > .2 ? "fuerza" : t < H[2] + .1 ? "decidido" : "risa", mira: [.8, 0] });
}

/* ---------- Día 53: el paracaídas. Cae, se abre de golpe y baja hamacándose. ---------- */
function paracaidas(e) {
  const { c, t, golpe, arriba } = e, abre = .66, cae = 2.1, k = tope(arriba), Y = mezcla(.28, .74, k), fin = Y - .16, prende = t >= abre; golpe(abre, [24, 20, 12]);
  const baja = limitar((t - abre) / (cae - abre)), y = t < abre ? mezcla(Y, fin, (t / abre) ** 2) + .0 : fin * (1 - baja) + .035 * pulso(abre, abre + .12, abre + .4, t), vaiven = sin((t - abre) * 4.4) * (t > abre ? 1 - paso(.7, 1, baja) : 0), x = .12 * vaiven, s = .6, alto = y + .46 * s * 1;
  const u = paso(cae, cae + .4, t), q = resorte(t - abre, 13, 6); if (q > 0 && u < 1) velo(c, 1 - u, () => en(c, x + .22 * u, -y - .17, .16 * vaiven + .8 * u, () => {
    const w = .25 * q, h = .15 * q, d = -.2; for (const l of [-1, -.35, .35, 1]) linea(c, FIERRO, .007, [l * .07, .0], [l * w, d]);
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? HUESO : ROJO; c.beginPath(); const f = (j) => -w + 2 * w * j / 5; c.moveTo(f(i), d); c.bezierCurveTo(f(i) * 1.02, d - h * .9, f(i) * .5, d - h * 1.25, 0, d - h * 1.25); c.bezierCurveTo(f(i + 1) * .5, d - h * 1.25, f(i + 1) * 1.02, d - h * .9, f(i + 1), d); c.quadraticCurveTo(f(i + .5), d - .03 * q, f(i), d); c.fill(); }
  }));
  if (t < abre) for (let i = 0; i < 4; i++) { const g = -.24 + i * .16, f = ((t * 2.4 + i * .37) % 1); velo(c, paso(.1, .3, t) * .8, () => linea(c, FIERRO, .008, [g, -y - .5 + .6 * (1 - f)], [g, -y - .4 + .6 * (1 - f)])); }
  en(c, 0, -fin - .35, 0, () => chispas(c, t - abre, 0, 9, .36)); void alto;
  actor(e, cae, { x, y, prende, tam: mezcla(s, 1, paso(cae - .3, cae, t)), giro: .16 * vaiven, forma: t < abre ? ["llama", "gota", paso(.05, .4, t)] : ["gota", "llama", resorte(t - abre)], llega: "llama", cara: t < abre ? "sorpresa" : t < abre + .25 ? "fuerza" : baja < .75 ? "risa" : "calma", mira: [.6 * vaiven, .5] });
}

/* ---------- Día 58: la honda. Se estira hasta abajo y sale disparado. ---------- */
function honda(e) {
  const { c, t, golpe, arriba } = e, tira = .5, suelta = 1.22, cae = 2.18, k = tope(arriba), prende = t >= 1.02, P = .36, X = .25; golpe(1.02, 10); golpe(suelta, [26, 18, 14]);
  const tenso = paso(tira, 1.02, t), v = limitar((t - suelta) / (cae - suelta)), y = t < suelta ? mezcla(.25, .03, tenso) : .03 * (1 - v) + (.3 + .36 * k) * 4 * v * (1 - v), vibra = t > suelta && (y > P || v > .5), m = vibra ? P + .06 * sin((t - suelta) * 40) * exp(-(t - suelta) * 6) : y, temblor = .005 * sin(t * 75) * tenso * (t < suelta ? 1 : 0);
  const goma = (f) => velo(c, paso(.05, .25, t) * (1 - paso(1.7, 1.95, t)), f); goma(() => { for (const l of [-1, 1]) { linea(c, "#4A4A52", .05, [l * X, 0], [l * X, -P]); linea(c, FIERRO, .05, [l * (X - .06), .005], [l * (X + .06), .005]); disco(c, ROJO, l * X, -P, .034); } });
  const a = () => goma(() => linea(c, HUESO, .016, [-X, -P], [-.1, -m], [.1, -m], [X, -P])); if (v > .5 || y > P) a(); chispas(c, t - suelta, -.3, 9, .42);
  actor(e, cae, { x: temblor, y, prende, tam: mezcla(.66, 1, paso(1.6, cae, t)), forma: t < suelta ? ["llama", "pastilla", .95 * tenso] : ["pastilla", "gota", paso(suelta, suelta + .1, t)], cara: t < tira ? "calma" : t < 1.02 ? "decidido" : t < suelta ? "fuerza" : v < .6 ? "sorpresa" : "risa", mira: [0, t < tira ? .6 : -.9] }); if (!(v > .5 || y > P)) a();
}

export const SEMANAS_6_A_9 = {
  37: { nombre: "El globo", pinta: globo, numero: 2.78, dura: 3.5 },
  39: { nombre: "La batería", pinta: bateria, numero: 2.28, dura: 3.1 },
  44: { nombre: "El martillo", pinta: feria, numero: 2.32, dura: 3.1 },
  46: { nombre: "La rampa", pinta: rampa, numero: 2.7, dura: 3.4 },
  51: { nombre: "La bolsa", pinta: bolsa, numero: 2.44, dura: 3.2 },
  53: { nombre: "El paracaídas", pinta: paracaidas, numero: 2.12, dura: 3 },
  58: { nombre: "La honda", pinta: honda, numero: 2.2, dura: 3 },
};
