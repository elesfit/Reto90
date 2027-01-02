/* Escenas de la racha, semanas 10 a 13 y el final. Misma receta y mismas medidas que `escenas-racha.js`. */
import { COLOR } from "./rafi-plano.js";
import { apunta, pieza } from "./objetos-3d.js";
import { TAU, PI, TAM, sin, cos, max, min, exp, limitar, paso, pulso, mezcla, resorte, chispas, tope, altura, estrella, fuego, velo, en, linea, disco, caja, poligono, humo, estela, actor, cielo, rayos, salen } from "./racha-piezas.js";
const HUESO = "#E9E9EC", ROJO = "#E53935", FIERRO = "#6A6A72", ORO = "#FFC53D";

/* ---------- Día 65: la ola. Se sube a la tabla y la surfea. ---------- */
function ola(e) {
  const { c, t, golpe } = e, sale = 2.14, cae = 2.62, prende = t >= 1.06; golpe(1.06, 12); golpe(sale, 12);
  const crece = paso(.35, .95, t) * (1 - paso(sale, sale + .35, t)), H = (x) => crece * cos(limitar(Math.abs(x) / .56) * PI / 2) * (.13 + .085 * sin(8 * x - (t - .35) * 6.2)), x = (.24 * sin((t - .45) * 3.1)) * paso(.45, .8, t) * (1 - paso(sale, cae - .05, t)), pend = (H(x + .03) - H(x - .03)) / .06, piso = H(x), aire = t > sale;
  const agua = (col, d, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(-.56, .012); for (let i = 0; i <= 40; i++) { const q = -.56 + i * .028; c.lineTo(q, .012 - max(0, H(q + f) * 1 - d * crece * cos(q / .56 * PI / 2))); } c.lineTo(.56, .012); c.closePath(); c.fill(); };
  if (crece > 0) { agua("#1B587F", -.045, .16); }
  const tabla = () => velo(c, paso(.05, .25, t) * (1 - paso(sale + .05, sale + .3, t)), () => en(c, x, -(aire ? H(x) : piso) - .012, -Math.atan(pend) * .8, () => { c.fillStyle = HUESO; c.beginPath(); c.ellipse(0, 0, .2, .02, 0, 0, TAU); c.fill(); linea(c, ROJO, .01, [-.12, 0], [.12, 0]); })); tabla();
  actor(e, cae, { x, y: aire ? piso * (1 - paso(sale, cae, t)) + altura(t, sale, cae, .4) : piso + .03, giro: aire ? TAU * paso(sale + .04, cae - .1, t) : -Math.atan(pend) * .8, sinSombra: crece > .05 && !aire, prende, tam: mezcla(.64, 1, paso(sale, cae, t)), forma: aire ? ["llama", "gota", paso(sale, sale + .15, t)] : ["llama", "pastilla", .55 * pulso(.9, 1.04, 1.16, t) + .6 * pulso(sale - .15, sale - .03, sale + .05, t)], cara: t < .5 ? "calma" : t < 1.06 ? "decidido" : t < 1.3 ? "sorpresa" : "risa", mira: [x * 3, 0] });
  if (crece > 0) { agua("#2E86B7", .012, 0); for (let i = 0; i < 7; i++) { const q = -.42 + i * .14 + .02 * sin(t * 4 + i); disco(c, "#C9ECFB", q, .012 - max(0, H(q) - .012 * crece) , .013 * crece); } } en(c, x, -piso, 0, () => chispas(c, t - 1.06, -.05, 9, .36, ["#C9ECFB", "#63BDEB", COLOR.blanco]));
}

/* ---------- Día 67: la hamaca. Se hamaca cada vez más fuerte y salta. ---------- */
function hamaca(e) {
  const { c, t, golpe, arriba } = e, sale = 2.02, cae = 2.5, Y = min(arriba - .02, 1), L = Y - .09, prende = t >= 1.22, w = TAU * 2 / (sale - .42), q = limitar((t - .42) / (sale - .42)); golpe(1.22, 12); golpe(sale, 12);
  const a = t < sale ? mezcla(.12, .5, q) * sin(w * (t - .42)) * (t > .42 ? 1 : 0) : .25 * sin((t - sale) * 7) * exp(-(t - sale) * 3), x = L * sin(a), y = Y - L * cos(a), va = paso(sale, sale + .35, t);
  velo(c, paso(.05, .25, t) * (1 - va), () => en(c, 0, -Y - .1 * va, -a, () => { for (const l of [-1, 1]) linea(c, FIERRO, .01, [l * .15, 0], [l * .17, L]); caja(c, ROJO, -.2, L - .002, .4, .03, .013); }));
  chispas(c, t - 1.22, -.3, 8, .4); const aire = t > sale;
  actor(e, cae, { x: aire ? 0 : x, y: aire ? .09 * (1 - paso(sale, cae, t)) + altura(t, sale, cae, .36) : y, giro: aire ? 0 : -a, prende, sombra: .8, tam: mezcla(.64, 1, paso(sale, cae, t)), sx: 1 + .05 * sin(w * 2 * t), forma: aire ? ["llama", "gota", paso(sale, sale + .15, t)] : ["llama", "pastilla", .7 * pulso(1.08, 1.2, 1.3, t) + .6 * pulso(sale - .14, sale - .03, sale + .04, t)], cara: t < .42 ? "calma" : Math.abs(a) > .33 ? "sorpresa" : prende ? "risa" : "decidido", mira: [Math.sign(a) * .6, 0] });
}

/* ---------- Día 70: diez semanas. Diez globos lo levantan y se van reventando. ---------- */
function globitos(c, x, y, r, col) { if (pieza(c, "globo", { x, y, k: max(0, r), color: col, quieta: true })) return; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, max(0, r), max(0, r * 1.15), 0, 0, TAU); c.fill(); poligono(c, col, [x - r * .2, y + r * 1.32], [x, y + r], [x + r * .2, y + r * 1.32]); velo(c, .55, () => disco(c, COLOR.blanco, x - r * .36, y - r * .45, r * .17)); }
function diezGlobos(e) {
  const { c, t, golpe, arriba } = e, T = { junta: 2.4, sale: 2.66, abre: 2.94, baja: 3.64, cae: 3.96 }, S = cielo(e, T, .62), k = tope(arriba), I = (i) => .34 + i * .085, P = (i) => 1.84 + ((i * 7) % 10) * .036, color = [ROJO, HUESO, COLOR.claro, ORO]; for (let i = 0; i < 10; i++) golpe(P(i), 7);
  for (let i = 0; i < 10; i++) { const q = t - T.abre - .04 * i; if (q > 0 && q < 1.2) globitos(c, -.5 + ((i * .37 + .05) % 1) + .02 * sin(t * 5 + i), .25 - 1.5 * q + (i % 3) * .1, .05 * limitar(q * 6), color[i % 4]); }
  const y = (.05 + .16 * k) * paso(1.1, 1.75, t) * (1 - limitar((t - 2.06) / .3) ** 2), vaiven = .03 * sin(t * 3.4) * paso(1.1, 1.5, t) * (1 - paso(2, 2.3, t));
  for (let i = 0; i < 10; i++) { const q = t - I(i), s = min(1.1, resorte(q)), m = i - 4.5, gx = vaiven * 1.6 + m * .072 * min(1, s), gy = -y - .28 - (.27 - .0075 * m * m + (i % 2 ? .085 : 0)) * min(1, s); if (q <= 0) continue; if (t < P(i)) { linea(c, FIERRO, .005, [vaiven, -y - .26], [gx, gy + .05]); globitos(c, gx, gy, .05 * s, color[i % 4]); } else en(c, gx, gy, 0, () => { const u = t - P(i); if (u < .22) for (let j = 0; j < 6; j++) { const a = TAU * j / 6; linea(c, color[i % 4], .009 * (1 - u / .22), [cos(a) * (.03 + .2 * u), sin(a) * (.03 + .2 * u)], [cos(a) * (.045 + .3 * u), sin(a) * (.045 + .3 * u)]); } }); }
  actor(e, T.cae, { x: vaiven, y, prende: t > I(0), nivel: max(.02, paso(I(0), I(9) + .15, t)), tam: .62, sombra: .7, sx: 1 + .1 * pulso(2.33, 2.38, 2.45, t), sy: 1 - .15 * pulso(2.33, 2.38, 2.45, t), cara: t < .5 ? "calma" : t < 1.15 ? "sorpresa" : t < 1.88 ? "risa" : "sorpresa", mira: [.7 * sin(t * 4), -.9], ...(t >= T.junta ? S : {}) });
}

/* ---------- Día 72: el yoyó. Baja, sube y da la vuelta entera. ---------- */
function yoyo(e) {
  const { c, t, golpe, arriba } = e, k = tope(arriba), Y = min(arriba, 1.15), alto = .2 + .26 * k, M = [.42, .78, 1.02, 1.26], vuelta = 1.84, cae = 2.24, prende = t >= M[2], r = .2 + .06 * k; golpe(M[2], 14); golpe(vuelta, 12);
  const u = limitar((t - M[3]) / (vuelta - M[3])), ang = TAU * paso(0, 1, u), medio = mezcla(.06 + r, .06 + r, u), x = t > M[3] && t < vuelta ? -r * sin(ang) * 1.15 : 0, y = t < M[0] ? 0 : t < M[1] ? alto * paso(M[0], M[1], t) : t < M[2] ? mezcla(alto, .05, limitar((t - M[1]) / (M[2] - M[1])) ** 2) : t < M[3] ? .05 + .0 + .01 * sin((t - M[2]) * 40) * exp(-(t - M[2]) * 9) : t < vuelta ? medio - r * cos(ang) : .06 + altura(t, vuelta, cae, .3) - .06 * paso(vuelta, cae, t);
  velo(c, paso(.05, .25, t) * (1 - paso(vuelta, vuelta + .25, t)), () => linea(c, HUESO, .008, [0, -Y - .1], [x, -y - .16])); if (t > M[3] && t < vuelta) for (let i = 1; i < 7; i++) { const q = TAU * paso(0, 1, limitar(u - i * .03)); estela(c, COLOR.hondo, -r * sin(q) * 1.15, -medio + r * cos(q) - .12, .07 * (1 - i / 7)); }
  velo(c, paso(.05, .25, t) * (1 - paso(vuelta, vuelta + .2, t)), () => pieza(c, "yoyo", { x: x - .026, y: -y - .108, ry: .5, rx: .1, k: 1.04, luz: prende ? .9 : 0, desde: [1, 0] }));
  chispas(c, t - M[2], -.15, 9, .4);
  actor(e, cae, { x, y, prende, tam: mezcla(.56, 1, paso(vuelta, cae, t)), giro: TAU * (paso(M[0], M[1], t) - 2 * paso(M[1], M[3], t) + paso(M[3], vuelta, t)), forma: t < M[0] ? ["llama", "bola", paso(.2, .4, t)] : t < vuelta ? "bola" : ["bola", "gota", paso(vuelta, vuelta + .15, t)], sx: 1 + .14 * pulso(M[2] - .02, M[2] + .04, M[2] + .16, t), sy: 1 - .16 * pulso(M[2] - .02, M[2] + .04, M[2] + .16, t), cara: t < .35 ? "calma" : t < M[2] ? "sorpresa" : t < M[3] ? "fuerza" : "risa", mira: [0, -.8] });
}

/* ---------- Día 75: el volcán. Se mete adentro, tiembla todo y sale en erupción. ---------- */
function volcan(e) {
  const { c, t, golpe } = e, T = { junta: 1.36, sale: 1.62, abre: 1.94, baja: 2.86, cae: 3.2 }, S = cielo(e, T, .5, 1.06), C = .27, tiembla = .007 * sin(t * 85) * paso(.9, 1.5, t) * (1 - paso(T.sale, T.abre, t)), hay = paso(.05, .25, t) * (1 - paso(T.abre, T.abre + .22, t)), calor = paso(.8, 1.55, t); golpe(.9, 8); golpe(1.15, 12); golpe(1.4, 16); golpe(T.sale, [40, 24, 30]);
  rayos(e, T, S.centro, 11); velo(c, hay, () => { c.fillStyle = calor > .3 ? "#7A1419" : "#1B1B20"; c.beginPath(); c.ellipse(tiembla, -C, .14, .028, 0, 0, TAU); c.fill(); });
  for (let i = 0; i < 16; i++) { const q = t - T.sale - .012 * (i % 5); if (q > 0 && q < 1.1) disco(c, [ROJO, ORO, COLOR.claro][i % 3], sin(i * 2.4) * .62 * q, -C - (1.1 + .5 * ((i * .37) % 1)) * q + 1.5 * q * q, (.022 + .014 * (i % 3)) * (1 - paso(.6, 1.1, q))); }
  const mete = paso(.45, .78, t), gran = t >= T.junta, s = gran ? { ...S, y: S.y + .05 * (1 - paso(T.sale, T.abre, t)) } : {};
  actor(e, T.cae, { x: tiembla, y: mezcla(C - .005, .04, mete) + altura(t, .28, .5, .05), prende: t > 1.2, tam: .5, sinSombra: t < T.abre, sx: 1 - .1 * mete, sy: 1 - .28 * mete, cara: t < .4 ? "calma" : "sorpresa", mira: [0, .9], ...s });
  velo(c, hay, () => { c.translate(tiembla, 0); c.fillStyle = "#3A2A2E"; c.beginPath(); c.moveTo(-.14, -C); c.quadraticCurveTo(0, -C + .055, .14, -C); c.bezierCurveTo(.19, -.13, .28, -.04, .42, .01); c.lineTo(-.42, .01); c.bezierCurveTo(-.28, -.04, -.19, -.13, -.14, -C); c.fill(); velo(c, calor, () => { const g = [ROJO, ORO]; [[-.07, .12], [.03, .17], [.095, .09]].forEach(([x, l], i) => { linea(c, g[i % 2], .022, [x, -C + .025], [x * 1.25, -C + .025 + l * calor]); }); }); });
  if (t < T.sale) for (let i = 0; i < 3; i++) humo(c, t - .9 - i * .22, tiembla, -C - .08, .1);
}

/* ---------- Día 77: once semanas. Un golazo al ángulo. ---------- */
function gol(e) {
  const { c, t, golpe } = e, T = { junta: 2, sale: 2.26, abre: 2.54, baja: 3.24, cae: 3.56 }, S = cielo(e, T, .66), tira = .92, entra = 1.28, pica = 1.56, vuelve = 1.94, prende = t >= tira - .12; golpe(tira, 14); golpe(entra, [34, 20, 24, 20, 20]);
  salen(t - T.abre, 11, .6, (x, y, k, i) => pieza(c, "futbol", { x, y: S.centro + y, k: .05 * k, ry: i % 4, rx: .3 * (i % 3), rz: t * (i % 2 ? 3 : -3) + i, quieta: true }) || disco(c, [COLOR.blanco, ORO, COLOR.claro][i % 3], x, S.centro + y, .034 * k)); const red = pulso(entra - .02, entra + .08, entra + .3, t), A = .34, B = .2, H = .62;
  velo(c, paso(.05, .25, t) * (1 - paso(1.7, 1.95, t)), () => { c.strokeStyle = "#4A4A52"; c.lineWidth = .006; c.beginPath(); const tira2 = (x, y) => { const d = exp(-((x - .2) ** 2 + (y + .47) ** 2) * 40) * red * .06; return [x + d, y - d]; };
    const malla = (x, v) => { const p = apunta("arco", [x, .42 * (1 - v), -.08 - .12 * v], .12); return tira2(p[0], p[1] - B); }, trazo = (n, f) => { for (let i = 0; i <= n; i++) i ? c.lineTo(...f(i / n)) : c.moveTo(...f(0)); };
    for (let i = 1; i < 12; i++) trazo(8, (v) => malla(-A + 2 * A * i / 12, v)); for (let j = 1; j < 8; j++) trazo(12, (u) => malla(-A + 2 * A * u, j / 8));
    for (const l of [-A, A]) for (let j = 1; j < 8; j++) trazo(1, (u) => { const p = apunta("arco", [l, .42 * (1 - j / 8), -(.08 + .12 * j / 8) * u], .12); return [p[0], p[1] - B]; });
    const quedo = pieza(c, "arco", { y: -B, rx: .12 }); if (quedo) { c.stroke(); linea(c, "#3A3A42", .008, [-.46, -B + .016], [.46, -B + .016]); return; } c.beginPath(); for (let i = 1; i < 10; i++) for (let j = 0; j <= 8; j++) { const p = tira2(-A + 2 * A * i / 10, -H + (H - B) * j / 8); j ? c.lineTo(...p) : c.moveTo(...p); } for (let j = 1; j < 7; j++) for (let i = 0; i <= 12; i++) { const p = tira2(-A + 2 * A * i / 12, -H + (H - B) * j / 7); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke(); linea(c, HUESO, .024, [-A, -B], [-A, -H], [A, -H], [A, -B]); linea(c, "#4A4A52", .01, [-.46, -B + .005], [.46, -B + .005]); });
  const u = limitar((t - tira) / (entra - tira)), v = limitar((t - entra) / (pica - entra)), z = limitar((t - pica) / (vuelve - pica)), ida = 1 - (1 - u) ** 1.6, x = t < entra ? .2 * ida - .1 * sin(PI * u) : .2 * (1 - z), y = t < tira ? 0 : t < entra ? .4 * ida + .05 * sin(PI * u) : t < pica ? mezcla(.4, B, v * v) : mezcla(B, 0, z) + altura(t, pica, vuelve, .12), tam = t < entra ? mezcla(.72, .36, ida) : t < pica ? .36 : mezcla(.36, .66, z);
  en(c, .2, -.47, 0, () => chispas(c, t - entra, 0, 11, .3)); const u2 = paso(tira - .28, tira - .12, t) * (1 - paso(tira, tira + .06, t));
  actor(e, T.cae, { x, y, prende, tam, sinSombra: t > tira && t < pica, sombra: .7, giro: TAU * 2 * ida - TAU * (1 - paso(pica, vuelve, t)) * (t > entra ? 1 : 0) * 0, forma: t < tira ? ["llama", "pastilla", u2] : t < vuelve ? ["bola", "llama", paso(pica, vuelve, t)] : "llama", cara: t < .4 ? "calma" : t < tira ? "decidido" : t < entra ? "fuerza" : "risa", mira: t < .6 ? [.5, -.9] : [0, 0], ...(t >= T.junta ? S : {}) });
}

/* ---------- Día 79: la caja sorpresa. Se esconde, gira la manija y salta con resorte. ---------- */
function cajaSorpresa(e) {
  const { c, t, golpe, arriba } = e, cierra = .66, abre = 1.5, salta = 2.1, cae = 2.56, k = tope(arriba), prende = t >= 1.36, W = .2, H = .27; for (let i = 0; i < 4; i++) golpe(.76 + i * .17, 7); golpe(abre, [34, 20, 24]);
  const gira = paso(cierra, abre - .05, t), nervio = .012 * sin(t * 60) * paso(1.15, 1.45, t) * (1 - paso(abre, abre + .05, t)), sube = resorte(t - abre, 17, 4.2), y = t < abre ? mezcla(.2, .02, paso(.38, .6, t)) : t < salta ? .02 + (.26 + .2 * k) * sube : (.28 + .2 * k) * (1 - limitar((t - salta) / (cae - salta)) ** 2) + altura(t, salta, cae, .12), hay = paso(.05, .25, t) * (1 - paso(salta + .05, salta + .35, t)), tapa = t < abre ? paso(.46, cierra, t) : 1 - min(1.1, resorte(t - abre, 20, 9));
  const laTapa = () => pieza(c, "tapa", { y: -.317, k: .96, rx: .2 - 1.85 * (1 - tapa) });
  velo(c, hay, () => { c.translate(nervio, 0); if (pieza(c, "cajon", { y: -.025, rx: .2, corte: -1 })) { if (tapa < .4) laTapa(); } else en(c, W, -H, 1.9 * (1 - tapa), () => caja(c, "#A3262A", -2 * W - .01, -.03, 2 * W + .02, .035, .012)); if (t > abre) { const a = (y + .03) * (t < salta ? 1 : max(.45, 1 - (t - salta) * 2)), n = 7; for (const frente of [0, 1]) for (let i = 0; i < n; i++) linea(c, frente ? "#C9C9D2" : "#55555E", .014, ...Array.from({ length: 9 }, (_, j) => { const g = PI * (j / 8 + frente); return [.075 * cos(g), -.03 - a * (i + g / TAU) / n + .016 * sin(g)]; })); } });
  en(c, 0, -H, 0, () => chispas(c, t - abre, -.05, 12, .46, [ORO, COLOR.claro, COLOR.blanco]));
  actor(e, cae, { x: nervio, y, prende, tam: mezcla(.6, 1, paso(salta, cae, t)), sinSombra: t < salta, forma: t < abre ? ["llama", "pastilla", paso(.36, .58, t)] : t < salta ? ["pastilla", "llama", limitar(sube)] : ["llama", "gota", paso(salta, salta + .15, t)], sx: t < abre ? .95 : 1 - .06 * (sube - 1), sy: 1 + .12 * (t > abre && t < salta ? sube - 1 : 0), cara: t < .34 ? "calma" : t < abre ? "guino" : t < abre + .25 ? "sorpresa" : "risa" });
  velo(c, hay, () => { c.translate(nervio, 0); if (pieza(c, "cajon", { y: -.025, rx: .2, corte: 1, luz: prende ? .8 : 0, desde: [0, 1] })) { pieza(c, "manija", { x: W, y: -.157, rx: .2 + TAU * 2 * gira }); if (tapa >= .4) laTapa(); return; } caja(c, "#C22E32", -W, -H, 2 * W, H + .005, .02); for (const x of [-.13, 0, .13]) caja(c, HUESO, x - .022, -H + .012, .044, H - .02, .004); estrella(c, 0, -.13, .062, 0, 1); const a = TAU * 2 * gira; linea(c, FIERRO, .014, [W, -.13], [W + .045, -.13], [W + .045 + .012 * cos(a), -.13 - .065 * cos(a)]); disco(c, ORO, W + .05 + .012 * cos(a), -.13 - .065 * cos(a), .018); });
}

/* ---------- Día 81: el rulo. Toma velocidad y da la vuelta completa. ---------- */
function rulo(e) {
  const { c, t, golpe } = e, sale = .94, entra = 1.14, fin = 1.72, para = 1.9, salta = 2, cae = 2.46, R = .31, tam = .46, r = .45 * TAM * tam, prende = t >= sale - .12; golpe(sale, 14); golpe((entra + fin) / 2, 9);
  const u = limitar((t - entra) / (fin - entra)), f = TAU * (u + .09 * sin(TAU * u) / 1), dentro = t >= entra && t < fin, x = t < sale ? mezcla(-.26, -.36, paso(.45, .8, t)) : t < entra ? mezcla(-.36, 0, ((t - sale) / (entra - sale)) ** 1.2) : dentro ? (R - r) * sin(f) : .32 * paso(fin - .1, para, t) * (t < salta ? 1 : 1 - paso(salta, cae, t)), cy = -.02 - R + (R - r) * cos(f), y = dentro ? -cy - r : .02 * (t < salta ? 1 : 1 - paso(salta, cae, t)) + altura(t, salta, cae, .34);
  velo(c, paso(.05, .25, t) * (1 - paso(salta, salta + .3, t)), () => { linea(c, "#4A4A52", .022, [-.5, -.008], [.5, -.008]); c.lineWidth = .022; c.beginPath(); c.arc(0, -.02 - R, R + .012, 0, TAU); c.stroke(); for (const l of [-1, 1]) linea(c, "#26262C", .016, [l * .34, -.36], [l * .42, 0]); if (u > 0) { c.strokeStyle = COLOR.vivo; c.lineWidth = .022; c.beginPath(); c.arc(0, -.02 - R, R + .012, PI / 2, PI / 2 - min(f, TAU - .001), true); c.stroke(); } });
  if (dentro) for (let i = 1; i < 6; i++) { const q = f - i * .17; if (q > 0) estela(c, COLOR.hondo, (R - r) * sin(q), -.02 - R + (R - r) * cos(q), r * .75 * (1 - i / 6)); } en(c, 0, -.3, 0, () => chispas(c, t - fin, 0, 10, .5));
  const u2 = paso(sale - .26, sale - .12, t) * (1 - paso(sale, sale + .07, t));
  actor(e, cae, { x, y, prende, sinSombra: t < salta, tam: mezcla(tam, 1, paso(salta, cae, t)), giro: dentro ? -f : 0, forma: t < sale ? ["llama", "pastilla", u2] : t < para ? "bola" : ["bola", "gota", paso(salta, salta + .15, t)], sx: 1 + .12 * pulso(sale, entra, fin, t), cara: t < .4 ? "calma" : t < entra ? "decidido" : dentro && u < .6 ? "sorpresa" : "risa", mira: [.9, 0] });
}

/* ---------- Día 84: doce semanas. El reloj llega a las doce. ---------- */
function reloj(e) {
  const { c, t, golpe } = e, T = { junta: 2.14, sale: 2.4, abre: 2.68, baja: 3.42, cae: 3.74 }, S = cielo(e, T, .62), M = (i) => .4 + i * .1, suena = M(12), Y = -.57; for (let i = 1; i <= 12; i++) golpe(M(i), 6); golpe(suena, [30, 24, 30, 24, 20]);
  rayos(e, T, S.centro, 12); salen(t - T.abre, 12, .62, (x, y, k, i, a) => velo(c, k, () => linea(c, i % 3 ? COLOR.blanco : ORO, .02, [x, S.centro + y], [x + cos(a) * .08, S.centro + y + sin(a) * .08])));
  let hora = 0; for (let i = 1; i <= 12; i++) hora += min(1.15, resorte(t - M(i), 30, 16)); const timbre = .12 * sin((t - suena) * 55) * pulso(suena, suena + .08, suena + .42, t), va = paso(1.88, 2.14, t);
  velo(c, paso(.05, .25, t) * (1 - va), () => en(c, 0, Y - .12 * va, timbre, () => { if (!pieza(c, "reloj", { luz: paso(M(1), M(12), t) * 1.2 })) { for (const l of [-1, 1]) { en(c, l * .15, -.2, l * .6, () => { c.fillStyle = ROJO; c.beginPath(); c.arc(0, 0, .062, PI, TAU); c.closePath(); c.fill(); }); linea(c, FIERRO, .022, [l * .12, .17], [l * .155, .225]); } disco(c, ROJO, 0, 0, .222); disco(c, "#101013", 0, 0, .19); } for (let i = 1; i <= 12; i++) { const a = TAU * i / 12 - PI / 2, luz = t > M(i); linea(c, luz ? (i % 3 ? COLOR.claro : ORO) : "#4A4A52", i % 3 ? .013 : .019, [cos(a) * .15, sin(a) * .15], [cos(a) * .168, sin(a) * .168]); } linea(c, HUESO, .017, [0, 0], [sin(TAU * hora / 12) * .115, -cos(TAU * hora / 12) * .115]); linea(c, "#8C8C8C", .02, [0, 0], [0, -.07]); disco(c, ROJO, 0, 0, .018); }));
  const tic = Array.from({ length: 12 }, (_, i) => pulso(M(i + 1) - .02, M(i + 1) + .02, M(i + 1) + .08, t)).reduce((a, b) => a + b, 0), lado = Math.floor((t - .4) / .1) % 2 ? 1 : -1;
  actor(e, T.cae, { y: altura(t, suena, suena + .3, .07), prende: t > M(1), nivel: max(.02, paso(M(1), M(12) + .1, t)), tam: .62, sombra: .7, giro: .05 * lado * limitar(tic), cara: t < .5 ? "calma" : t < suena ? "sorpresa" : "risa", mira: t < suena ? [.7 * sin(TAU * hora / 12), -.9] : [0, -.5], ...(t >= T.junta ? S : {}) });
}

/* ---------- Día 86: el muro. Le crece una pared adelante y la rompe. ---------- */
const LADRILLOS = Array.from({ length: 5 }, (_, f) => Array.from({ length: f % 2 ? 5 : 4 }, (_, i) => { const n = f % 2 ? 5 : 4, w = f % 2 && (i === 0 || i === 4) ? .078 : .16, x = f % 2 ? (i === 0 ? -.281 : i === 4 ? .281 : (i - 2) * .16) : (i - 1.5) * .16; return { x, y: -.04 - f * .078, w, f, i: f * 5 + i, n }; })).flat();
function muro(e) {
  const { c, t, golpe } = e, G = [1, 1.32], rompe = 1.72, cae = 2.24, prende = t >= 1.56; golpe(.4, 6); golpe(.6, 6); golpe(.78, 8); golpe(G[0], 14); golpe(G[1], 18); golpe(rompe, [40, 20, 30, 20, 20]);
  const topa = G.reduce((s, g) => s + pulso(g - .06, g, g + .18, t), 0), toma = [...G, rompe].reduce((s, g) => s + pulso(g - .2, g - .1, g - .02, t), 0);
  const rafi = () => actor(e, cae, { y: altura(t, rompe, cae, .36) + .02 * topa, prende, tam: mezcla(.8, 1, paso(rompe, cae, t)), sx: 1 + .1 * topa + .08 * toma, sy: 1 - .16 * toma, forma: t < rompe ? ["llama", "pastilla", .9 * paso(1.44, 1.58, t)] : ["pastilla", "gota", paso(rompe, rompe + .12, t)], cara: t < .45 ? "calma" : t < .9 ? "sorpresa" : topa > .3 ? "fuerza" : t < rompe ? "decidido" : "risa", mira: t < .9 ? [0, mezcla(.8, -.9, paso(.35, .8, t))] : [0, 0] });
  if (t < rompe + .06) rafi();
  for (const b of LADRILLOS) { const llega = .3 + b.f * .1 + .02 * (b.i % 3), q = t - rompe - .02 * (b.i % 3), baja = (1 - limitar((t - llega) / .16)) ** 2, cerca = exp(-(b.x ** 2 + (b.y + .17) ** 2) * 16); if (t < llega || q > .8) continue; const o = (b.i * 1.7) % 1 - .5, s = q > 0 ? q : 0, grieta = G.reduce((z, g) => z + (t > g ? .5 : 0), 0) * cerca; velo(c, paso(llega, llega + .06, t) * (1 - paso(.45, .8, s)), () => en(c, b.x * (1 + 3.6 * s) + o * .9 * s + .012 * grieta * Math.sign(o), b.y - .5 * baja - (1.5 + o) * s + 2.6 * s * s - .05 * topa * cerca, o * (.14 * grieta + 9 * s), () => { const z = 1 + .3 * topa * cerca + .7 * s; c.scale(z, z); const gris = ["#62626C", "#54545E", "#70707A"][b.i % 3], vuela = s > 0 ? [.5, -.5, .8][b.i % 3] : 0; if (pieza(c, b.w > .1 ? "ladrillo" : "medio", { rx: .25 + vuela * .6, ry: vuela, color: gris, quieta: true })) return; caja(c, ["#5A5A63", "#4E4E57", "#66666F"][b.i % 3], -b.w / 2 + .003, -.036, b.w - .006, .072, .01); })); }
  chispas(c, t - rompe, -.2, 14, .55); for (const g of G) chispas(c, t - g, -.2, 7, .36, ["#8C8C8C", "#66666F"]); if (t >= rompe + .06) rafi();
}

/* ---------- Día 88: el cañón. Se mete, se quema la mecha y vuelve del cielo. ---------- */
function canon(e) {
  const { c, t, golpe, arriba } = e, mete = .84, pum = 1.5, tope2 = arriba + .15, arribaYa = 1.82, cae = 2.5, prende = t >= 1.36, bx = -.25, G = .9, [dx, dy] = [cos(G), -sin(G)], boca = [bx + dx * .3, -.1 + dy * .3]; golpe(mete, 9); golpe(pum, [50, 20, 24]);
  const u = limitar((t - .42) / (mete - .42)), q = limitar((t - mete) / .14), v = limitar((t - pum) / (arribaYa - pum)), w = limitar((t - 1.98) / (cae - 1.98)), patea = pulso(pum - .01, pum + .05, pum + .3, t), hincha = paso(1.2, pum, t) * (1 - paso(pum, pum + .08, t)), arde = limitar((t - .96) / (pum - .96));
  let x, y, tam, giro; if (t < mete) { x = mezcla(.2, boca[0], u); y = mezcla(0, -boca[1] - .05, u) + altura(t, .42, mete, .16); tam = mezcla(.6, .4, u); giro = (PI / 2 - G) * u; } else if (t < pum) { x = mezcla(boca[0], bx + dx * .1, q); y = mezcla(-boca[1] - .05, .1 - dy * .1 - .08, q); tam = .4; giro = PI / 2 - G; } else if (t < 1.98) { x = boca[0] + .26 * v; y = mezcla(-boca[1] - .05, tope2, v); tam = .5; giro = (PI / 2 - G) * (1 - .4 * v); } else { x = 0; y = tope2 * (1 - w ** 1.7); tam = 1; giro = 0; }
  if (t > arribaYa - .04 && t < 2.1) estrella(c, .27, -arriba + .12, .05 * pulso(arribaYa - .04, arribaYa + .08, arribaYa + .26, t), t * 4, 1);
  const P = () => actor(e, cae, { x, y, prende, tam, giro, sinSombra: t > .5 && t < 1.98, sombra: t < .5 ? .6 : 1, forma: t < pum ? ["llama", "bola", u] : ["bola", "gota", paso(pum, pum + .08, t)], cara: t < .4 ? "calma" : t < mete ? "risa" : t < 2 ? "sorpresa" : "risa", mira: [-.9, 0] });
  const hay = paso(.05, .25, t) * (1 - paso(2, 2.3, t)); if (t < pum) P();
  velo(c, hay, () => { en(c, bx - dx * .05 * patea, -.1 - dy * .05 * patea, -G, () => { if (pieza(c, "canon", { ry: -.3, k: 1 + .1 * hincha, luz: arde, desde: [1, .4] })) return; const h = .105 * (1 + .12 * hincha); c.fillStyle = "#3B3B42"; c.beginPath(); c.moveTo(-.06, -h); c.lineTo(.3, -h * .86); c.lineTo(.3, h * .86); c.lineTo(-.06, h); c.arc(-.06, 0, h, PI / 2, PI * 1.5); c.fill(); caja(c, "#55555E", .275, -h * 1.02, .045, h * 2.04, .012); caja(c, ROJO, .06, -h * .97, .03, h * 1.94, .006); }); if (!pieza(c, "rueda", { x: bx - .03 * patea, y: -.078, ry: -.3, rz: patea, k: 1.3 })) { disco(c, "#8C8C8C", bx, -.075, .08); disco(c, "#26262C", bx, -.075, .055); disco(c, "#8C8C8C", bx, -.075, .018); } if (t < pum) { const m = [bx - .12, -.12], f = [mezcla(bx - .2, m[0], arde), mezcla(-.23, m[1], arde)]; linea(c, HUESO, .009, m, f); if (arde > 0) { disco(c, ORO, ...f, .018 + .006 * sin(t * 60)); disco(c, COLOR.blanco, ...f, .008); } } });
  humo(c, t - pum, ...boca, .24, "#8C8C8C"); humo(c, t - pum - .05, boca[0] + .05, boca[1] - .05, .15, COLOR.claro); en(c, ...boca, 0, () => chispas(c, t - pum, 0, 12, .42, [ORO, COLOR.claro, COLOR.blanco])); if (t >= pum) P();
}

/* ---------- Día 90: el final. Noventa luces, una por día, entran en él; y queda encendido para siempre. ---------- */
function copa(c, k, adelante) { // el pebetero, liso y dorado
  if (k <= 0 || pieza(c, "copa", { rx: .22, k, corte: adelante ? 1 : -1, luz: 1.1, desde: [0, 1] })) return; c.save(); c.scale(k, k); if (!adelante) { c.fillStyle = "#8A5A10"; c.beginPath(); c.ellipse(0, -.2, .25, .035, 0, 0, TAU); c.fill(); c.restore(); return; }
  caja(c, "#B8791A", -.13, -.022, .26, .034, .012); poligono(c, "#E29A1F", [-.035, -.08], [.035, -.08], [.075, -.018], [-.075, -.018]); c.fillStyle = ORO; c.beginPath(); c.moveTo(-.25, -.2); c.quadraticCurveTo(0, -.13, .25, -.2); c.bezierCurveTo(.23, -.11, .12, -.068, 0, -.068); c.bezierCurveTo(-.12, -.068, -.23, -.11, -.25, -.2); c.fill(); c.strokeStyle = "#FFF0B8"; c.lineWidth = .012; c.lineCap = "round"; c.beginPath(); c.moveTo(-.25, -.2); c.quadraticCurveTo(0, -.13, .25, -.2); c.stroke(); c.restore();
}
function elFinal(e) {
  const { c, t, golpe } = e, T = { junta: 2.14, sale: 2.42, abre: 2.72, baja: 4.1, cae: 4.46 }, hasta = .165, S = cielo(e, T, .74, 1.04, hasta), L = (i) => .62 + 1.4 * (i / 90) ** .75; for (let i = 0; i < 90; i += 9) golpe(L(i), 6 + i / 9);
  golpe(T.abre + .5, [20, 40, 20]); golpe(T.abre + .9, [20, 40, 20]); rayos(e, T, S.centro, 13);
  if (t < T.junta) for (let i = 0; i < 90; i++) { const v = limitar((t - L(i) + .8) / .8); if (v <= 0 || v >= 1) continue; const a = i * 2.4 + 3.4 * v * v, d = .78 * (1 - v) ** 1.1; velo(c, limitar(v * 5) * paso(.05, .3, t), () => disco(c, [COLOR.rojo, COLOR.blanco, COLOR.claro, ORO][i % 4], cos(a) * d * .8, -.2 + sin(a) * d, .013 + .006 * (i % 3) / 2)); }
  const q = t - T.abre; for (let o = 0; o < 3; o++) salen(q - o * .28, 30, .5 + o * .13, (x, y, k, i) => disco(c, [COLOR.blanco, ORO, COLOR.claro][(i + o) % 3], x, S.centro + y, .018 * k), 1.1);
  [[-.34, -.62], [.34, -.74], [-.36, -.16], [.36, -.3], [-.2, -.84], [.22, -.1], [-.38, -.4], [.38, -.55]].forEach(([x, y], i) => fuego(c, x, y, q - .15 - i * .13, .21, [ORO, COLOR.blanco, COLOR.claro][i % 3]));
  const taza = resorte(t - T.baja + .12, 12, 6); copa(c, taza, false);
  const gira = t < T.junta ? .004 * sin(t * 70) * paso(1.2, 2, t) : 0, llena = Array.from({ length: 10 }, (_, i) => pulso(L(i * 9) - .02, L(i * 9) + .03, L(i * 9) + .12, t)).reduce((a, b) => a + b, 0);
  actor(e, T.cae, { x: gira, prende: t > L(0), nivel: max(.02, paso(L(0), L(89), t)), tam: .62 + .12 * paso(L(0), L(89), t), sombra: .8, sx: 1 + .04 * llena, sy: 1 + .03 * llena, cara: t < .5 ? "calma" : t < 1.4 ? "sorpresa" : "risa", mira: [.7 * cos(t * 5), -.5 + .5 * sin(t * 5)], ...(t >= T.junta ? { ...S, sinSombra: t > T.baja, queda: .55 } : {}) }); copa(c, taza, true);
}

export const SEMANAS_10_A_13 = {
  65: { nombre: "La ola", pinta: ola, numero: 2.64, dura: 3.4 },
  67: { nombre: "La hamaca", pinta: hamaca, numero: 2.52, dura: 3.3 },
  70: { nombre: "Diez semanas", pinta: diezGlobos, numero: 3.98, dura: 4.8 },
  72: { nombre: "El yoyó", pinta: yoyo, numero: 2.26, dura: 3.1 },
  75: { nombre: "El volcán", pinta: volcan, cambia: 1.66, numero: 3.22, dura: 4.1 },
  77: { nombre: "Once semanas", pinta: gol, numero: 3.58, dura: 4.4 },
  79: { nombre: "La caja sorpresa", pinta: cajaSorpresa, numero: 2.58, dura: 3.4 },
  81: { nombre: "El rulo", pinta: rulo, numero: 2.48, dura: 3.3 },
  84: { nombre: "Doce semanas", pinta: reloj, numero: 3.76, dura: 4.6 },
  86: { nombre: "El muro", pinta: muro, numero: 2.26, dura: 3.1 },
  88: { nombre: "El cañón", pinta: canon, numero: 2.52, dura: 3.3 },
  90: { nombre: "Los noventa", pinta: elFinal, cambia: 2.7, numero: 4.48, dura: 5.6 },
};
