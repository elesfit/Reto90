/* Rafi en 2D, dibujado por código y con su aspecto de siempre: borde encendido que se funde hacia el interior oscuro, brillo propio,
   cuerpo bajo y ancho con ondas suaves, ojos separados y boca fina. Los colores y las medidas salen del Rafi original (`rafaga/rafi.js`).
   Además cambia de forma: llama, pastilla, gota, bola y llama alta. Medida: 1 es el ancho de su cuerpo; (0, 0) es donde apoya, hacia arriba negativo. */
const TAU = Math.PI * 2, { sin, cos, max, min, PI } = Math, N = 96, limitar = (x) => min(1, max(0, x)), mezcla = (a, b, u) => a + (b - a) * u;
export const COLOR = Object.freeze({ rojo: "#FF2A33", claro: "#FF6468", gris: "#4A4A52", hielo: "#63BDEB", hieloClaro: "#C9ECFB", blanco: "#FFFFFF" });
/** Del centro (0) al borde (1): los tonos del Rafi original, y los mismos pasos en gris y en hielo. */
const FUEGO = [[0, 35, 6, 13], [.2, 41, 6, 13], [.3, 56, 6, 13], [.4, 86, 6, 14], [.5, 120, 7, 16], [.6, 168, 10, 20], [.7, 218, 16, 25], [.8, 252, 24, 33], [.9, 255, 37, 45], [1, 255, 74, 76]];
const APAGADO = [[0, 19, 19, 23], [.3, 24, 24, 28], [.5, 36, 36, 41], [.7, 54, 54, 61], [.9, 72, 72, 80], [1, 104, 104, 114]];
const HELADO = [[0, 14, 58, 92], [.3, 18, 70, 108], [.5, 34, 104, 150], [.7, 62, 150, 200], [.9, 104, 194, 236], [1, 186, 232, 250]];
const PASOS = 34, tonos = (r) => Array.from({ length: PASOS }, (_, i) => { const s = 1 - i / PASOS * .9, k = r.findIndex((q) => q[0] >= s), a = r[max(0, k - 1)], b = r[k], u = b[0] > a[0] ? (s - a[0]) / (b[0] - a[0]) : 0; return [s, `rgb(${[1, 2, 3].map((j) => Math.round(mezcla(a[j], b[j], u))).join()})`]; });
const TONOS = { fuego: tonos(FUEGO), gris: tonos(APAGADO), hielo: tonos(HELADO) };

/** Recorre una silueta hecha de curvas y la parte en N puntos parejos, desde abajo y por la derecha. Así cualquier forma se funde con otra. */
function silueta(...curvas) {
  const p = []; let [x, y] = [0, 0];
  for (const [a, b, c, d, e, f] of curvas) { for (let i = 0; i < 60; i++) { const u = i / 60, v = 1 - u; p.push([v ** 3 * x + 3 * v * v * u * a + 3 * v * u * u * c + u ** 3 * e, v ** 3 * y + 3 * v * v * u * b + 3 * v * u * u * d + u ** 3 * f]); } [x, y] = [e, f]; }
  p.push([x, y]); const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const r = []; for (let k = 0, i = 0; k < N; k++) { const q = l.at(-1) * k / N; while (l[i + 1] < q) i++; const u = (q - l[i]) / (l[i + 1] - l[i] || 1); r.push([p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]); }
  return r;
}
export const FORMAS = Object.freeze({
  llama: silueta([.27, 0, .5, -.17, .5, -.39], [.5, -.6, .3, -.68, .17, -.86], [.11, -.95, .07, -1, .01, -1], [-.06, -1, -.1, -.93, -.17, -.85], [-.31, -.7, -.5, -.6, -.5, -.39], [-.5, -.17, -.27, 0, 0, 0]),
  gota: silueta([.27, 0, .45, -.17, .45, -.4], [.45, -.68, .17, -.9, .03, -1.36], [.01, -1.41, -.01, -1.41, -.03, -1.36], [-.17, -.9, -.45, -.68, -.45, -.4], [-.45, -.17, -.27, 0, 0, 0]),
  pastilla: silueta([.14, 0, .28, 0, .38, 0], [.55, 0, .66, -.12, .66, -.27], [.66, -.42, .55, -.54, .38, -.54], [.14, -.54, -.14, -.54, -.38, -.54], [-.55, -.54, -.66, -.42, -.66, -.27], [-.66, -.12, -.55, 0, -.38, 0], [-.28, 0, -.14, 0, 0, 0]),
  bola: silueta([.25, 0, .45, -.2, .45, -.45], [.45, -.7, .25, -.9, 0, -.9], [-.25, -.9, -.45, -.7, -.45, -.45], [-.45, -.2, -.25, 0, 0, 0]),
  alta: silueta([.27, 0, .5, -.17, .49, -.42], [.47, -.74, .33, -.86, .26, -1.14], [.2, -1.36, .12, -1.5, .04, -1.9], [.02, -1.97, -.02, -1.97, -.04, -1.9], [-.1, -1.5, -.17, -1.3, -.24, -1.1], [-.33, -.86, -.47, -.74, -.49, -.42], [-.5, -.17, -.27, 0, 0, 0]),
});

/** Dibuja a Rafi. `forma`: nombre, o [de, a, cuánto]. `prende`: 0 gris, 1 rojo. `nivel`: hasta qué altura está encendido. `hielo`: 1 congelado. */
export function rafiPlano(c, { x = 0, y = 0, tam = 1, sx = 1, sy = 1, giro = 0, forma = "llama", prende = 1, nivel = 1, hielo = 0, t = 0, vivo = 1, cara = "calma", mira = [0, 0], gira = 0, vincha = 0 } = {}) {
  const [a, b, u] = Array.isArray(forma) ? forma : [forma, forma, 0], A = FORMAS[a], B = FORMAS[b];
  const chata = a === "pastilla" ? limitar(1 - u) : b === "pastilla" ? limitar(u) : 0, medio = -.4 + .13 * chata;
  // Las ondas del fuego suben por los costados; abajo queda quieto.
  const P = A.map(([px, py], i) => {
    const X = mezcla(px, B[i][0], u), Y = mezcla(py, B[i][1], u), h = vivo * (1 - chata) * limitar((-Y - .3) / .45), l = X >= 0 ? 1 : -1, d = h * (.034 * sin(Y * 15 + t * 6.5 + (l > 0 ? 0 : 2.4)) + .02 * sin(Y * 25 + t * 9.5 + l));
    return [X + l * d * min(1, Math.abs(X) * 7) + h * max(0, -Y - .6) * .17 * sin(t * 3.7 + Y * 2), Y * (1 + h * .035 * sin(t * 5.3)) - h * .022 * sin(X * 19 + t * 5)];
  });
  // Hacia adentro y en el brillo las ondas se alisan: así la luz se funde pareja, sin pliegues.
  const S = A.map(([px, py], i) => { const X = mezcla(px, B[i][0], u), Y = mezcla(py, B[i][1], u), h = vivo * (1 - chata) * limitar((-Y - .3) / .45); return [X + h * max(0, -Y - .6) * .17 * sin(t * 3.7 + Y * 2), Y]; });
  const Q = FORMAS.bola.map(([X, Y], i) => [mezcla(X, FORMAS.pastilla[i][0], chata), mezcla(Y, FORMAS.pastilla[i][1], chata)]);
  const capa = (s) => { const k = limitar((1 - s) * 1.5), e = 1 - k, o = limitar(Math.abs(1 - s) * 3.5); c.beginPath(); for (let i = 0; i < N; i++) { const X = (mezcla(P[i][0], S[i][0], o) * e + Q[i][0] * k) * s, Y = medio + (mezcla(P[i][1], S[i][1], o) * e + Q[i][1] * k - medio) * s; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); };
  const pinta = (tono) => { for (const [s, color] of TONOS[tono]) { c.fillStyle = color; capa(s); c.fill(); } };
  const brillo = (fuerza) => { const g = c.globalAlpha; c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = "#F2101C"; for (let i = 0; i < 13; i++) { const q = i / 12; c.globalAlpha = g * fuerza * (.009 + .03 * q * q); capa(1.66 - .64 * q ** .75); c.fill(); } c.restore(); };
  c.save(); c.translate(x, y); c.scale(tam, tam); c.translate(0, -.45); c.rotate(giro); c.translate(0, .45); c.scale(sx, sy);
  const lleno = min(prende, nivel);
  if (lleno > 0 && hielo < 1) brillo(lleno);
  if (vincha > 0) cintas(c, t, vincha);
  if (hielo >= 1) pinta("hielo");
  else {
    if (lleno < 1) pinta("gris");
    if (lleno > 0) { c.save(); if (lleno < 1) { const h = .04 - 1.06 * lleno; c.beginPath(); c.moveTo(-1, .2); c.lineTo(-1, h); for (let i = 0; i <= 16; i++) c.lineTo(-1 + i / 8, h + .022 * sin(i * 1.3 + t * 9)); c.lineTo(1, .2); c.closePath(); c.clip(); } pinta("fuego"); c.restore(); }
  }
  if (vincha > 0) { c.save(); capa(1); c.clip(); c.globalAlpha *= min(1, vincha * 3); for (const [w, k] of [[.125, COLOR.blanco], [.038, "#E53935"]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-.6, -.56); c.quadraticCurveTo(0, -.67, .6, -.56); c.stroke(); } c.restore(); }
  // Al girar, la cara pasa de un lado al otro y se esconde atrás.
  if (cos(gira) > .15) { c.save(); capa(.97); c.clip(); c.translate(.36 * sin(gira) + mira[0] * .07, -.37 + .09 * chata + mira[1] * .06); c.scale(cos(gira), 1); rasgos(c, cara, hielo >= 1 ? "#E4F6FD" : lleno > .3 ? COLOR.blanco : "#A2A2AA", lleno > .3 || hielo >= 1); c.restore(); }
  c.restore();
}

function rasgos(c, cara, tinta, lengua) {
  c.fillStyle = c.strokeStyle = tinta; c.lineCap = c.lineJoin = "round";
  // Un trazo que se afina en las puntas, como los del original. `alto` positivo: sonrisa; negativo: arco.
  const arco = (x, y, ancho, alto, grosor) => { c.beginPath(); c.moveTo(x - ancho, y); c.quadraticCurveTo(x, y + alto * 2 + grosor, x + ancho, y); c.quadraticCurveTo(x, y + alto * 2 - grosor, x - ancho, y); c.closePath(); c.lineWidth = ancho > .06 ? .017 : .011; c.fill(); c.stroke(); };
  for (const l of [-1, 1]) {
    const x = l * .182, modo = cara === "guino" ? (l > 0 ? "cerrados" : "calma") : cara;
    if (modo === "cerrados") arco(x, -.006, .068, .034, .022);
    else if (modo === "risa") arco(x, .022, .068, -.042, .024);
    else if (modo === "fuerza") { c.lineWidth = .026; c.beginPath(); c.moveTo(x + l * .06, -.048); c.lineTo(x - l * .05, 0); c.lineTo(x + l * .06, .048); c.stroke(); }
    else if (modo === "decidido") { c.beginPath(); c.moveTo(x - l * .078, .006); c.lineTo(x + l * .075, -.062); c.bezierCurveTo(x + l * .085, .03, x + l * .05, .075, x, .075); c.bezierCurveTo(x - l * .045, .075, x - l * .066, .045, x - l * .06, .006); c.closePath(); c.lineWidth = .01; c.fill(); c.stroke(); }
    else { c.beginPath(); c.ellipse(x, 0, .068, modo === "sorpresa" ? .094 : .087, l * -.1, 0, TAU); c.fill(); }
  }
  const boca = (forma) => { c.save(); forma(); c.fillStyle = "#23060D"; c.fill(); c.clip(); if (lengua) { c.fillStyle = COLOR.rojo; c.beginPath(); c.ellipse(0, cara === "risa" ? .205 : .168, .052, .036, 0, 0, TAU); c.fill(); } c.restore(); c.lineWidth = .013; forma(); c.stroke(); };
  if (cara === "risa") boca(() => { c.beginPath(); c.moveTo(-.072, .105); c.quadraticCurveTo(0, .125, .072, .105); c.bezierCurveTo(.07, .165, .04, .2, 0, .2); c.bezierCurveTo(-.04, .2, -.07, .165, -.072, .105); c.closePath(); });
  else if (cara === "sorpresa") boca(() => { c.beginPath(); c.ellipse(0, .135, .042, .055, 0, 0, TAU); });
  else if (cara === "fuerza" || cara === "decidido") { c.lineWidth = .013; c.beginPath(); c.moveTo(-.06, .125); c.quadraticCurveTo(.02, .125, .065, .1); c.stroke(); }
  else arco(0, .112, .047, .014, .012);
}
function cintas(c, t, k) {
  c.fillStyle = COLOR.blanco; for (const [g, l] of [[-.1, .32], [.35, .26]]) { c.save(); c.translate(.42, -.575); c.rotate(g + .16 * sin(t * 4.5 + g * 5)); c.beginPath(); c.moveTo(0, -.04); c.quadraticCurveTo(l * .5, -.09, l * k, -.045); c.lineTo(l * k * .88, .008); c.lineTo(l * k, .055); c.quadraticCurveTo(l * .5, .02, 0, .04); c.closePath(); c.fill(); c.restore(); }
}
