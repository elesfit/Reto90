/* Rafi en 2D plano: colores lisos y una silueta que cambia de forma (llama, pastilla, gota, bola, llama alta).
   Todo se dibuja con curvas, sin imágenes ni volumen. Medida: 1 es el ancho de su cuerpo; (0, 0) es donde apoya, hacia arriba negativo. */
const TAU = Math.PI * 2, { sin, cos, max, min, PI } = Math, N = 96, limitar = (x) => min(1, max(0, x));
export const COLOR = Object.freeze({ rojo: "#E53935", claro: "#FF7A6B", adentro: "#210709", gris: "#3B3B42", grisAdentro: "#1F1F24", grisOjo: "#8C8C8C", hielo: "#63BDEB", hieloAdentro: "#1B587F", hieloClaro: "#C9ECFB", blanco: "#FFFFFF" });

/** Recorre una silueta hecha de curvas y la parte en N puntos parejos, desde abajo y por la derecha. Así cualquier forma se funde con otra. */
function silueta(...curvas) {
  const p = []; let [x, y] = [0, 0];
  for (const [a, b, c, d, e, f] of curvas) { for (let i = 0; i < 60; i++) { const u = i / 60, v = 1 - u; p.push([v ** 3 * x + 3 * v * v * u * a + 3 * v * u * u * c + u ** 3 * e, v ** 3 * y + 3 * v * v * u * b + 3 * v * u * u * d + u ** 3 * f]); } [x, y] = [e, f]; }
  p.push([x, y]); const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const r = []; for (let k = 0, i = 0; k < N; k++) { const q = l.at(-1) * k / N; while (l[i + 1] < q) i++; const u = (q - l[i]) / (l[i + 1] - l[i] || 1); r.push([p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]); }
  return r;
}
export const FORMAS = Object.freeze({
  llama: silueta([.3, 0, .5, -.19, .5, -.45], [.5, -.72, .24, -.86, .13, -1.18], [-.02, -1.1, -.13, -1, -.2, -.86], [-.24, -.9, -.27, -.94, -.31, -.95], [-.42, -.82, -.5, -.64, -.5, -.45], [-.5, -.19, -.3, 0, 0, 0]),
  gota: silueta([.28, 0, .44, -.18, .44, -.42], [.44, -.72, .14, -1, 0, -1.42], [-.14, -1, -.44, -.72, -.44, -.42], [-.44, -.18, -.28, 0, 0, 0]),
  pastilla: silueta([.14, 0, .28, 0, .38, 0], [.55, 0, .66, -.12, .66, -.27], [.66, -.42, .55, -.54, .38, -.54], [.14, -.54, -.14, -.54, -.38, -.54], [-.55, -.54, -.66, -.42, -.66, -.27], [-.66, -.12, -.55, 0, -.38, 0], [-.28, 0, -.14, 0, 0, 0]),
  bola: silueta([.25, 0, .45, -.2, .45, -.45], [.45, -.7, .25, -.9, 0, -.9], [-.25, -.9, -.45, -.7, -.45, -.45], [-.45, -.2, -.25, 0, 0, 0]),
  alta: silueta([.3, 0, .5, -.19, .48, -.5], [.46, -.84, .3, -.96, .27, -1.28], [.2, -1.3, .17, -1.2, .14, -1.34], [.1, -1.6, .06, -1.8, 0, -2.05], [-.07, -1.8, -.1, -1.5, -.16, -1.2], [-.2, -1.1, -.24, -1.14, -.27, -1.12], [-.32, -.92, -.46, -.84, -.48, -.5], [-.5, -.19, -.3, 0, 0, 0]),
});

/** Dibuja a Rafi. `forma`: nombre, o [de, a, cuánto]. `prende`: 0 gris, 1 rojo. `nivel`: hasta qué altura está encendido. `hielo`: 1 congelado. */
export function rafiPlano(c, { x = 0, y = 0, tam = 1, sx = 1, sy = 1, giro = 0, forma = "llama", prende = 1, nivel = 1, hielo = 0, t = 0, vivo = 1, cara = "calma", mira = [0, 0], gira = 0, vincha = 0 } = {}) {
  const [a, b, u] = Array.isArray(forma) ? forma : [forma, forma, 0], A = FORMAS[a], B = FORMAS[b];
  // La punta se mece; el cuerpo, no.
  const mece = (q) => vivo * max(0, -q - .55) * (.13 * sin(t * 5 + q * 2.4) + .05 * sin(t * 8.3));
  const P = A.map(([px, py], i) => { const X = px + (B[i][0] - px) * u, Y = py + (B[i][1] - py) * u; return [X + mece(Y), Y * (1 + vivo * .025 * sin(t * 6.1) * (Y < -.6))]; });
  // El interior es la misma silueta, más chica y más redonda.
  const chata = a === "pastilla" ? 1 - u : b === "pastilla" ? limitar(u) : 0, r = .5 * (1 - chata), centro = -.43 + .15 * chata;
  const D = P.map(([X, Y], i) => [(X + (FORMAS.bola[i][0] - X) * r) * .7, centro + (Y + (FORMAS.bola[i][1] - Y) * r - centro) * .68]);
  const trazo = (q) => { c.beginPath(); q.forEach(([X, Y], i) => i ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.closePath(); };
  const pinta = (borde, dentro) => { c.lineJoin = "round"; c.lineWidth = .07; c.fillStyle = c.strokeStyle = borde; trazo(P); c.fill(); c.stroke(); c.fillStyle = dentro; trazo(D); c.fill(); };
  c.save(); c.translate(x, y); c.scale(tam, tam); c.translate(0, -.45); c.rotate(giro); c.translate(0, .45); c.scale(sx, sy); c.translate(0, -.035);
  if (vincha > 0) cintas(c, t, vincha);
  const lleno = min(prende, nivel);
  if (hielo >= 1) pinta(COLOR.hielo, COLOR.hieloAdentro);
  else {
    if (lleno < 1) pinta(COLOR.gris, COLOR.grisAdentro);
    if (lleno > 0) { c.save(); if (lleno < 1) { const h = .06 - 1.24 * lleno; c.beginPath(); c.moveTo(-1, .2); c.lineTo(-1, h); for (let i = 0; i <= 16; i++) c.lineTo(-1 + i / 8, h + .025 * sin(i * 1.3 + t * 9)); c.lineTo(1, .2); c.closePath(); c.clip(); } pinta(COLOR.rojo, COLOR.adentro); c.restore(); }
  }
  if (vincha > 0) { c.save(); trazo(P); c.clip(); c.globalAlpha *= min(1, vincha * 3); for (const [w, k] of [[.15, COLOR.blanco], [.045, COLOR.rojo]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-.6, -.66); c.quadraticCurveTo(0, -.76, .6, -.66); c.stroke(); } c.restore(); }
  // Al girar, la cara pasa de un lado al otro y se esconde atrás.
  if (cos(gira) > .15) { c.save(); trazo(D); c.clip(); c.translate(.34 * sin(gira) + mira[0] * .07, -.41 + .1 * chata + mira[1] * .07); c.scale(cos(gira) * (1 - .12 * chata), 1 - .12 * chata); rasgos(c, cara, hielo >= 1 ? COLOR.hieloClaro : lleno > .3 ? COLOR.blanco : COLOR.grisOjo, lleno > .3 ? COLOR.adentro : COLOR.grisAdentro); c.restore(); }
  c.restore();
}

function rasgos(c, cara, tinta, fondo) {
  c.fillStyle = c.strokeStyle = tinta; c.lineCap = "round"; c.lineWidth = .036;
  const arco = (x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  for (const l of [-1, 1]) {
    const x = l * .155, modo = cara === "guino" ? (l > 0 ? "cerrados" : "calma") : cara;
    if (modo === "cerrados") arco(x, -.03, .06, .15 * PI, .85 * PI);
    else if (modo === "risa") arco(x, .025, .065, 1.15 * PI, 1.85 * PI);
    else if (modo === "fuerza") { c.beginPath(); c.moveTo(x + l * .055, -.045); c.lineTo(x - l * .05, 0); c.lineTo(x + l * .055, .045); c.stroke(); }
    else {
      const alto = modo === "sorpresa" ? .105 : .088; c.beginPath(); c.ellipse(x, 0, .058, alto, 0, 0, TAU); c.fill();
      if (modo === "decidido") { c.fillStyle = fondo; c.beginPath(); c.moveTo(x - l * .09, -.02); c.lineTo(x + l * .09, -.085); c.lineTo(x + l * .09, -.14); c.lineTo(x - l * .09, -.14); c.closePath(); c.fill(); c.fillStyle = tinta; }
    }
  }
  if (cara === "risa") { c.beginPath(); c.moveTo(-.075, .09); c.lineTo(.075, .09); c.quadraticCurveTo(.07, .19, 0, .19); c.quadraticCurveTo(-.07, .19, -.075, .09); c.closePath(); c.fill(); c.lineJoin = "round"; c.lineWidth = .02; c.stroke(); c.fillStyle = COLOR.rojo; c.beginPath(); c.ellipse(0, .165, .036, .02, 0, 0, TAU); c.fill(); }
  else if (cara === "sorpresa") { c.beginPath(); c.ellipse(0, .15, .03, .04, 0, 0, TAU); c.fill(); }
  else if (cara === "fuerza" || cara === "decidido") { c.lineWidth = .028; c.beginPath(); c.moveTo(-.04, .135); c.lineTo(.04, .135); c.stroke(); }
  else { c.lineWidth = .026; arco(0, .1, .04, .15 * PI, .85 * PI); }
}
function cintas(c, t, k) {
  c.fillStyle = COLOR.blanco; for (const [g, l] of [[-.1, .34], [.35, .28]]) { c.save(); c.translate(.45, -.67); c.rotate(g + .16 * sin(t * 4.5 + g * 5)); c.beginPath(); c.moveTo(0, -.045); c.quadraticCurveTo(l * .5, -.1, l * k, -.05); c.lineTo(l * k * .88, .01); c.lineTo(l * k, .06); c.quadraticCurveTo(l * .5, .02, 0, .045); c.closePath(); c.fill(); c.restore(); }
}
