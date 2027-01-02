/* Los objetos con volumen de las escenas de la racha (Leandro, 2/1/2027: "ciertos objetos pueden ser en 3D"). Rafi sigue siendo 2D.
   Cada pieza se arma por código, se ilumina como en un estudio (un panel grande arriba a la izquierda y otro finito a la derecha) y recibe
   el color de la llama de Rafi. Se dibuja aparte y se apoya en el lienzo de la escena en su turno, así queda delante o detrás de quien toque.
   Sin librerías ni imágenes. Si el teléfono no puede, `pieza()` devuelve false y la escena usa su dibujo en 2D. */
import { COLOR } from "./rafi-plano.js";
const { sin, cos, PI, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2, LADO = 1024;

/* ---------- Armar formas ---------- */
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const gira = ([x, y, z], [a, b, c]) => { [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]; [x, z] = [x * cos(b) + z * sin(b), z * cos(b) - x * sin(b)]; return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z]; };
/** Junta formas. De a un número: pasar listas tan largas de una vez corta en algunos teléfonos. */
const suma = (v, ...formas) => { for (const f of formas) for (let i = 0; i < f.length; i++) v.push(f[i]); return v; };
const unidad = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
/** Una superficie: `f(i, j)` da [punto, normal]. `metal` de 0 a 1. */
function malla(f, n, m, color, { metal = 0, rot = [0, 0, 0], en = [0, 0, 0] } = {}) {
  const k = rgb(color), v = [], p = (i, j) => { const [q, w] = f(i, j), a = gira(q, rot), b = gira(w, rot); return [a[0] + en[0], a[1] + en[1], a[2] + en[2], ...b, ...k, metal]; };
  const G = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => p(i, j)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) v.push(...G[i][j], ...G[i + 1][j], ...G[i][j + 1], ...G[i + 1][j], ...G[i + 1][j + 1], ...G[i][j + 1]);
  return v;
}
/** Torneado alrededor del eje vertical: `perfil` es una lista de [radio, alto]. Los quiebres fuertes quedan con filo. */
function torno(perfil, color, o = {}, n = 48) {
  const N = perfil.slice(1).map((b, i) => unidad([b[1] - perfil[i][1], perfil[i][0] - b[0], 0])), junta = (a, b) => a && b && a[0] * b[0] + a[1] * b[1] > .75 ? unidad([a[0] + b[0], a[1] + b[1], 0]) : null, v = [];
  for (let s = 0; s < N.length; s++) { const a = junta(N[s - 1], N[s]) || N[s], b = junta(N[s], N[s + 1]) || N[s]; suma(v, malla((i, j) => { const t = TAU * i / n, [r, y] = perfil[s + j], w = j ? b : a; return [[r * cos(t), y, r * sin(t)], [w[0] * cos(t), w[1], w[0] * sin(t)]]; }, n, 1, color, o)); }
  return v;
}
/** Pasa una curva suave por los puntos. */
const suave = (P, n = 8) => P.slice(1).flatMap((b, i) => { const a = P[i], z = P[i - 1] || a, d = P[i + 2] || b; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map((e) => .5 * (2 * a[e] + (b[e] - z[e]) * t + (2 * z[e] - 5 * a[e] + 4 * b[e] - d[e]) * t * t + (3 * a[e] - z[e] - 3 * b[e] + d[e]) * t ** 3)); }); }).concat([P.at(-1)]);
const esfera = (r, color, o, n = 24) => malla((i, j) => { const a = TAU * i / n, b = PI * j / 12, w = [sin(b) * cos(a), cos(b), sin(b) * sin(a)]; return [w.map((x) => x * r), w]; }, n, 12, color, o);
const aro = (R, r, color, o, n = 48) => malla((i, j) => { const a = TAU * i / n, b = TAU * j / 12, w = [cos(b) * cos(a), sin(b), cos(b) * sin(a)]; return [[(R + r * cos(b)) * cos(a), r * sin(b), (R + r * cos(b)) * sin(a)], w]; }, n, 12, color, o);
/** Una silueta inflada, como un globo de estrella. `borde(a)` da el punto del contorno. */
function inflada(borde, alto, n, color, o) {
  const P = (a, s) => { const [x, y] = borde(a); return [x * s, y * s, alto * sqrt(max(0, 1 - s ** 2.6))]; }, v = [];
  for (const l of [1, -1]) suma(v, malla((i, j) => { const a = i / n, s = sin(j / 10 * PI / 2), q = P(a, s), e = .004, A = P(a + e, max(.03, s)), B = P(a - e, max(.03, s)), C = P(a, min(1, s + .01)), D = P(a, max(0, s - .01)), t = [0, 1, 2].map((x) => A[x] - B[x]), u = [0, 1, 2].map((x) => C[x] - D[x]); let w = unidad([u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]); if (w[2] < 0) w = w.map((x) => -x); return [[q[0], q[1], q[2] * l], [w[0], w[1], w[2] * l]]; }, n, 10, color, o));
  return v;
}
/** Un bloque de medidas `w`, `h`, `d` con los cantos redondeados, centrado en su lugar. */
function cubo(w, h, d, color, { r = .01, ...o } = {}) {
  const M = [w / 2, h / 2, d / 2], v = [], corte = (m, j) => [-m, -m + r * .29, -m + r, m - r, m - r * .29, m][j];
  for (let e = 0; e < 3; e++) for (const l of [-1, 1]) { const a = (e + 1) % 3, b = (e + 2) % 3; suma(v, malla((i, j) => { const q = []; q[e] = l * M[e]; q[a] = corte(M[a], i); q[b] = corte(M[b], j); const k = q.map((x, n) => min(M[n] - r, max(r - M[n], x))), w = unidad(q.map((x, n) => x - k[n])); return [k.map((x, n) => x + w[n] * r), w]; }, 5, 5, color, o)); }
  return v;
}
const poligonal = (P) => (a) => { const q = ((a % 1) + 1) % 1 * P.length, i = Math.floor(q), f = q - i, A = P[i % P.length], B = P[(i + 1) % P.length]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; };
/** Redondea las puntas de un contorno. */
const redondea = (P, veces = 2) => { for (let k = 0; k < veces; k++) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return P; };

/* ---------- Las piezas. Medida de la escena (1 es el ancho del cuadro), con el alto hacia arriba. `R`: lo que ocupa. ---------- */
const ROJO = "#E53935", HUESO = "#F4F2F0", FIERRO = "#8A8A94", ORO = "#FFB71F", ACOSTADO = { rot: [0, 0, -PI / 2] };
const disco = (r, a, b, color, o = {}) => torno([[0, a], [r * .4, a], [r * .45, a + .006], [r - .016, a + .006], [r - .005, a + .01], [r, a + .018], [r, b - .018], [r - .005, b - .01], [r - .016, b - .006], [r * .45, b - .006], [r * .4, b], [0, b]], color, { ...ACOSTADO, ...o });
/* Huevo, corona y estrella: técnicas de los estudios 90 (porcelana con luz detrás), 625 (lámina inflada), 63 y 232 (joyas) de
   github.com/petergpt/cpp-3d-styles (licencia MIT), vueltas a escribir para la app. El material va en `metal`: 2 lámina, 3 oro, 4 piedra, 5 porcelana, 6 su lado de adentro.
   Después: 7 gelatina (381), 8 nube con el corazón encendido (548), 9 burbuja de vidrio (605) y 10 pétalo que deja pasar la luz (43). En esos cuatro la luz de `brasa` toma el color de `luz`. Y 11 cristal (164 y 296) y 12 tela de globo (145), donde `brasa` es [gajos prendidos, , , fuerza]. */
/** Una superficie cualquiera: la normal sale de la propia forma. `l` -1 la da vuelta. */
const piel = (f, n, m, color, o, l = 1) => malla((i, j) => { const e = .02, a = f(i + e, j), b = f(i - e, j), c = f(i, min(m, j + e)), d = f(i, max(0, j - e)), u = a.map((x, k) => x - b[k]), v = c.map((x, k) => x - d[k]); return [f(i, j), unidad([(u[1] * v[2] - u[2] * v[1]) * l, (u[2] * v[0] - u[0] * v[2]) * l, (u[0] * v[1] - u[1] * v[0]) * l])]; }, n, m, color, o);
/** Medio huevo, con pared de verdad: `l` 1 la de arriba, -1 la de abajo. El 0 es la rotura. */
const QUIEBRE = [.9, -.7, .55, -1, .8, -.35, 1, -.85, .4, -.6, .95, -.9, .3, -.75, .7, -1, .6, -.5];
function media(l, pico = .15) {
  const n = 144, rotura = (i) => { const q = ((i / n * 18) % 18 + 18) % 18, k = Math.floor(q); return PI / 2 + pico * (QUIEBRE[k] + (QUIEBRE[(k + 1) % 18] - QUIEBRE[k]) * (q - k)); };
  const pared = (s) => (i, j) => { const a = TAU * i / n, f0 = rotura(i), f = f0 + (l > 0 ? PI - f0 : -f0) * j / 16, h = -cos(f), r = (.205 - s) * sin(f) * (1 - .13 * h); return [r * cos(a), (.255 - s) * h, r * sin(a)]; }, fuera = pared(0), dentro = pared(.015);
  const v = piel(fuera, n, 16, "#FFF0DC", { metal: 5 }, l); if (pico) suma(v, piel(dentro, n, 16, "#FFE2C4", { metal: 6 }, -l), piel((i, j) => { const a = fuera(i, 0), b = dentro(i, 0); return a.map((x, k) => x + (b[k] - x) * j); }, n, 1, "#FFF6EA", { metal: 5.5 }, -l));
  return v;
}
/** Una piedra tallada, de caras planas, mirando hacia afuera en el ángulo `a`. */
function piedra(w, h, d, color, a, r, y, caras = 8) {
  const k = rgb(color), v = [], P = (i, s, z) => { const q = TAU * (i + .5) / caras; return gira([cos(q) * w * s, sin(q) * h * s, z * d], [0, a, 0]).map((x, e) => x + [r * sin(a), y, r * cos(a)][e]); };
  const cara = (A, B, C) => { const u = B.map((x, i) => x - A[i]), t = C.map((x, i) => x - A[i]), q = unidad([u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]); for (const p of [A, B, C]) suma(v, p, q, k, [4]); };
  for (let i = 0; i < caras; i++) { const a0 = P(i, 1, 0), a1 = P(i + 1, 1, 0), b = P(i + .5, .8, .6), b1 = P(i + 1.5, .8, .6), c0 = P(i + .5, .5, 1), c1 = P(i + 1.5, .5, 1); cara(a0, a1, b); cara(a1, b1, b); cara(b, b1, c0); cara(b1, c1, c0); cara(c0, c1, P(0, 0, 1)); }
  return v;
}
/** Estrella de lámina inflada: dos caras que se hinchan desde la misma costura, con arruguitas que mueren cerca del borde. */
function lamina(borde, alto, n, color) {
  const v = []; for (const l of [1, -1]) { suma(v, piel((i, j) => { const a = i / n, s = sin(j / 14 * PI / 2), [x, y] = borde(a), q = min(1, s), arruga = 1 + .05 * q ** 16 * sin(a * TAU * 40) + .012 * q ** 6 * sin(a * TAU * 15 + 1); return [x * q, y * q, l * (.012 + alto * sqrt(max(0, 1 - q ** 1.75)) * arruga)]; }, n, 14, color, { metal: 2 }, -l),
    piel((i, j) => { const [x, y] = borde(i / n), q = 1 + .075 * j; return [x * q, y * q, l * .012 * (1 - j * .9)]; }, n, 1, color, { metal: 2.5 }, -l)); } return v;
}
/** Una nube: bolas encimadas que comparten la luz, para que se lean como una sola masa. Panza casi plana. */
function masa() {
  const v = []; for (const [x, y, z, r] of [[-.235, -.012, 0, .05], [-.165, .022, .012, .075], [-.085, .062, -.1, .088], [.02, .082, -.12, .1], [.115, .05, -.095, .085], [.19, .012, .01, .068], [.25, -.018, 0, .044], [-.1, -.004, .062, .066], [.005, .004, .075, .076], [.105, -.004, .062, .066]])
    suma(v, malla((i, j) => { const a = TAU * i / 40, b = PI * j / 24, w = [sin(b) * cos(a), cos(b), sin(b) * sin(a)], q = [x + w[0] * r, y + w[1] * r, z + w[2] * r]; if (q[1] < -.045) q[1] = -.045 + (q[1] + .045) * .3; return [q, unidad([w[0] * .62 + q[0] * 1.1, w[1] * .62 + (q[1] - .02) * 2.6, w[2] * .8 + .12])]; }, 40, 24, "#F3F5FC", { metal: 8 })); return v;
}
/** Un pétalo parado sobre su base, mirando hacia adelante: acanalado, con panza y punta. `abre` lo vuelca hacia afuera. */
const petalo = () => piel((i, j) => { const u = i / 20 - 1, v = .004 + .992 * j / 28, w = .112 * sin(PI * v ** .8) ** .72 * (1 - .18 * v), x = u * w; return [x, .37 * v, .014 + .15 * sin(PI * v ** .9) * (1 - .1 * v) - x * x * 3.2 + .0022 * sin(u * PI * 7) * sin(PI * v) + .006 * Math.abs(u) ** 3]; }, 40, 28, "#DCD6FF", { metal: 10 });
/** Un copo de crema: seis lomos que se enroscan hacia la punta (estudio 57). */
const copo = (r, h, en) => piel((i, j) => { const v = j / 8, a = TAU * i / 36, q = r * (1 - v) ** .75 * (1 + .16 * cos(6 * (a + v * 2.2))) * (v < .12 ? .8 + 1.7 * v : 1); return [en[0] + q * sin(a), en[1] + h * v, en[2] + q * cos(a)]; }, 36, 8, "#FFF6EE", { metal: 8 });
function pastel() {
  const n = 120, R = .315, H = .135, cae = (a) => .03 + .034 * (.5 + .5 * sin(a * 9)) ** 1.6 + .01 * sin(a * 4 + 1), G = "#E0354A";
  const v = torno(suave([[0, -.018], [.3, -.018], [.385, -.008], [.392, .002], [.37, .004], [.3, 0]], 4), "#FFC22E", { metal: 3 }, 72); suma(v, torno(suave([[R - .004, 0], [R + .004, .03], [R, H - .02]], 5), "#FFF1E2", { metal: 8 }, 72),
    piel((i, j) => { const a = TAU * i / n, q = j / 10, d = .0135 * sqrt(max(0, 1 - q ** 4)); return [(R + d) * sin(a), H - .006 - q * cae(a), (R + d) * cos(a)]; }, n, 10, G, { metal: 2 }, -1), torno(suave([[R + .0135, H - .006], [R + .004, H + .008], [R - .03, H + .012], [0, H + .012]], 5), G, { metal: 2 }, 72));
  for (let i = 0; i < 20; i++) { const a = TAU * i / 20; suma(v, copo(.034, .042, [(R + .018) * sin(a), 0, (R + .018) * cos(a)])); } return v;
}
/** Una vela con su vuelta de color. */
const vela = () => { const v = torno([[.0135, 0], [.0135, .082], [.011, .087], [0, .088]], "#FFF8F0", { metal: 8 }, 20); return suma(v, piel((i, j) => { const u = i / 60, a = u * TAU * 2.5, b = TAU * j / 8; return [(.0135 + .0035 * cos(b)) * cos(a), .004 + u * .078 + .006 * sin(b), (.0135 + .0035 * cos(b)) * sin(a)]; }, 60, 8, "#FF8A3D", { metal: 8 }, -1), torno([[.002, .086], [.002, .1]], "#3A3A42", {}, 8)); };
/** Un cristal de seis caras con la punta tallada. Las caras son planas y cada canto tiene su bisel claro. */
function cristal() {
  const v = [], k = rgb("#A85BFF"), c = rgb("#E9CCFF"), R = (y) => y < .68 ? .088 + .03 * y : y < 1 ? .108 * (1 - (y - .68) / .32) : 0;
  const P = (i, y, d) => { const a = TAU * (i + d) / 6, q = R(y) * (1 + .06 * sin(i * 2.4)); return [q * cos(a), y, q * sin(a)]; }, tri = (A, B, C, col) => { const u = B.map((x, e) => x - A[e]), t = C.map((x, e) => x - A[e]); let w = unidad([u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]); const m = [0, 2].reduce((s, e) => s + (A[e] + B[e] + C[e]) * w[e], 0); if (m < 0) w = w.map((x) => -x); for (const q of [A, B, C]) suma(v, q, w, col, [11]); };
  const g = .045; for (let i = 0; i < 6; i++) for (const [a, b] of [[0, .68 + .03 * (i % 3)], [.68 + .03 * (i % 3), 1]]) { const A = P(i, a, g), B = P(i + 1, a, -g), C = P(i, b, g), D = P(i + 1, b, -g), E = P(i + 1, a, g), F = P(i + 1, b, g); tri(A, B, C, k); tri(B, D, C, k); tri(B, E, D, c); tri(E, F, D, c); } return v;
}
/** El globo aerostático: diez gajos cosidos, con panza entre costura y costura. */
function aerostato() {
  const S = suave([[.13, -1.12], [.3, -.88], [.68, -.42], [.94, 0], [.99, .3], [.86, .68], [.52, .96], [.02, 1.06]], 5), v = []; const C = ["#E53935", "#FFF1E2"];
  for (let g = 0; g < 10; g++) suma(v, piel((i, j) => { const q = min(S.length - 1, j), e = Math.floor(q), f = q - e, A = S[e], B = S[min(e + 1, S.length - 1)], r = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, a = TAU * (g + i / 12 - .5) / 10, R = r * (1 + .075 * max(0, sin(PI * i / 12)) ** .7); return [R * sin(a), y, R * cos(a)]; }, 12, S.length - 1, C[g % 2], { metal: 12 }));
  return suma(v, aro(.135, .022, "#FFC22E", { metal: 3, en: [0, -1.12, 0] }, 40));
}
/** La canasta: varillas trenzadas y un borde de cuero. */
function canasta() {
  const R = (y) => .098 + .018 * y / .11, v = piel((i, j) => { const a = TAU * i / 96, y = .11 * j / 32, q = R(y) + .0042 * sin(a * 14 + (Math.floor(j / 4) % 2) * PI) * sin(PI * (j % 4) / 4) + .002 * sin(PI * (j % 4) / 4); return [q * sin(a), y, q * cos(a)]; }, 96, 32, "#B9763A", { metal: 8 });
  return suma(v, torno([[.088, .11], [.084, .01], [0, .01]], "#5A3317", { metal: 8 }, 40), aro(.117, .0115, "#8A3A22", { en: [0, .112, 0] }, 48), aro(.1, .007, "#8A3A22", { en: [0, .003, 0] }, 48));
}
const PIEZAS = {
  discos: { R: .17, arma: () => [...disco(.125, -.085, -.035, ROJO), ...disco(.097, -.032, .014, HUESO), ...disco(.068, .017, .052, "#50505A"), ...torno([[.016, -.1], [.016, .075], [.011, .082], [0, .082]], "#C9C9D2", { ...ACOSTADO, metal: 1 }, 20)] },
  corona: { R: .27, arma: () => {
    // Hojas que suben desde la banda, con un lomo al medio y pared de verdad; una perla en cada punta y piedras talladas con sus garras.
    const A = .168, n = 192, G = { metal: 3 }, onda = (i) => Math.abs(1 - ((i / n * 6 + 6) % 1) * 2), alto = (i) => .05 + .086 * onda(i) ** 1.7;
    const hoja = (s) => (i, j) => { const a = TAU * i / n, q = j / 6, h = -.004 + (alto(i) + .004) * q, r = A * (1 + h * 1.15) - s + (s ? 0 : .009 * onda(i) ** 3 * (1 - .7 * q)); return [r * sin(a), h, r * cos(a)]; }, fuera = hoja(0), dentro = hoja(.011);
    const v = piel(fuera, n, 6, ORO, G), une = (i, j) => { const a = fuera(i, 6), b = dentro(i, 6); return a.map((x, k) => x + (b[k] - x) * j + (k === 1 ? .004 * sin(PI * j) : 0)); }; suma(v, piel(dentro, n, 6, "#E59A12", G, -1), piel(une, n, 1, "#FFD76A", G), aro(A * 1.005, .0115, ORO, { ...G, en: [0, -.006, 0] }, 72), aro(A * 1.045, .0075, "#FFC93F", { ...G, en: [0, .047, 0] }, 72));
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6, m = n * i / 6, h = alto(m), r = A * (1 + h * 1.15), b = a + TAU / 12; suma(v, esfera(.0185, "#FFF3DA", { metal: 5, en: [r * sin(a), h + .012, r * cos(a)] }, 20), aro(.011, .004, "#FFD76A", { ...G, en: [r * sin(a), h - .003, r * cos(a)] }, 20));
      suma(v, piedra(.0185, .024, .016, i % 2 ? "#2F8CFF" : "#FF2F3C", a, A + .012, .026), piedra(.0115, .0115, .011, i % 2 ? "#FF2F3C" : "#2F8CFF", b, A + .009, .02)); for (const [x, y] of [[-.014, .018], [.014, .018], [-.014, -.018], [.014, -.018]]) suma(v, esfera(.0048, "#FFE08A", { ...G, en: [(A + .018) * sin(a) + x * cos(a), .026 + y, (A + .018) * cos(a) - x * sin(a)] }, 10)); } return v; } },
  cascara: { R: .27, centro: -.12, arma: () => media(-1) }, // las dos mitades del huevo, con el borde quebrado que encaja
  huevo: { R: .3, arma: () => suma(media(-1, 0), media(1, 0)) }, // entero, antes del primer golpe
  tapita: { R: .28, centro: .13, arma: () => media(1) },
  nube: { R: .36, arma: masa },
  pastel: { R: .42, centro: .05, arma: pastel }, vela: { R: .07, centro: .05, arma: vela },
  cristal: { R: .95, arma: cristal }, aerostato: { R: 1.16, arma: aerostato }, canasta: { R: .15, centro: .055, arma: canasta },
  gelatina: { R: .17, arma: () => cubo(.25, .062, .15, "#FFFFFF", { r: .029, metal: 7 }) },
  burbuja: { R: 1.03, arma: () => piel((i, j) => { const a = TAU * i / 64, b = PI * min(.999, max(.001, j / 40)); return [sin(b) * sin(a), cos(b), sin(b) * cos(a)]; }, 64, 40, "#FFFFFF", { metal: 9 }) },
  petalo: { R: .5, arma: petalo },
  bolo: { R: .135, arma: () => { const P = suave([[.022, -.11], [.032, -.095], [.042, -.045], [.038, -.01], [.022, .03], [.0175, .052], [.022, .078], [.024, .088], [.017, .104], [0, .11]], 6), y = (a, b) => P.filter((q) => q[1] >= a && q[1] <= b), corta = [[-1, .018, HUESO], [.018, .03, ROJO], [.03, .04, HUESO], [.04, .052, ROJO], [.052, 1, HUESO]], v = torno([[0, -.11], [.022, -.11]], HUESO); let ult = null; for (const [a, b, col] of corta) { const s = y(a, b); if (ult) s.unshift(ult); ult = s.at(-1); suma(v, torno(s, col, {}, 32)); } return v; } },
  cohete: { R: .44, centro: .27, arma: () => {
    const P = suave([[.108, 0], [.137, .1], [.147, .22], [.137, .34], [.108, .45], [.062, .535], [.02, .59], [0, .6]], 8), i = P.findIndex((q) => q[1] > .45), v = [...torno(P.slice(0, i + 1), HUESO), ...torno(P.slice(i), ROJO), ...torno([[0, -.03], [.085, -.03], [.1, -.02], [.108, 0]], FIERRO, { metal: 1 }), ...aro(.136, .007, ROJO, { en: [0, .08, 0] }), ...aro(.11, .006, "#C9C9D2", { metal: 1, en: [0, .45, 0] })], aleta = redondea([[-.05, .1], [.0, .09], [.075, .02], [.09, -.1], [.06, -.12], [-.05, -.06]], 2);
    for (const a of [0, PI, PI / 2]) suma(v, inflada(poligonal(aleta), .022, 60, ROJO, { rot: [0, a, 0], en: [.165 * cos(a), .115, -.165 * sin(a)] }));
    suma(v, aro(.122, .016, "#B9B9C4", { metal: 1, rot: [PI / 2, 0, 0], en: [0, .26, .14] }), torno([[0, 0], [.118, 0]], "#08080B", { rot: [PI / 2, 0, 0], en: [0, .26, .15] })); return v; } },
  globo: { R: 1.5, arma: () => [...torno(suave([[0, 1.1], [.5, .98], [.9, .55], [1, .08], [.82, -.5], [.45, -.95], [.1, -1.16]], 8), "#FFFFFF"), ...torno([[.07, -1.14], [.2, -1.34], [.12, -1.33]], "#FFFFFF")] },
  pelota: { R: 1.1, arma: () => esfera(1, "#FFFFFF", {}, 40) },
  estrella: { R: 1.32, arma: () => lamina(poligonal(redondea(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .7 : 1.22; return [cos(a) * r, sin(a) * r]; }), 3)), .5, 240, "#FFFFFF") },
  reloj: { R: .32, arma: () => { const F = { rot: [PI / 2, 0, 0] }, v = [...aro(.203, .024, ROJO, F), ...torno([[.18, -.05], [.205, -.05], [.222, 0]], ROJO, F), ...aro(.184, .006, "#D5D5DE", { ...F, metal: 1, en: [0, 0, .012] }), ...torno([[0, .0], [.186, .0]], "#121216", F)];
    for (const l of [-1, 1]) { const c = { rot: [0, 0, -l * .6] }, q = (x, y) => [l * .15 + x * cos(.6) + l * y * sin(.6), .2 + y * cos(.6) - l * x * sin(.6), -.01]; suma(v, torno(suave([[.066, 0], [.062, .03], [.042, .055], [0, .066]], 6), ROJO, { ...c, en: q(0, .008) }), aro(.065, .007, "#D5D5DE", { ...c, metal: 1, en: q(0, .008) }, 32), esfera(.011, "#D5D5DE", { metal: 1, en: q(0, .08) }, 12), torno([[.011, .03], [.011, -.05], [.016, -.056], [0, -.066]], "#C9C9D2", { metal: 1, rot: [0, 0, l * .55], en: [l * .135, -.195, 0] }, 16)); }
    suma(v, torno([[.008, 0], [.008, .05]], "#D5D5DE", { metal: 1, en: [0, .22, -.01] }, 12), esfera(.018, "#D5D5DE", { metal: 1, en: [0, .275, -.01] }, 16)); return v; } },
  canon: { R: .36, arma: () => [...torno(suave([[0, -.19], [.022, -.185], [.024, -.165], [.05, -.158], [.095, -.1], [.106, -.05]], 6).concat(suave([[.106, -.05], [.1, .1], [.088, .27]], 4)), "#3C3C46", { ...ACOSTADO, metal: .35 }), ...aro(.106, .012, ROJO, ACOSTADO), ...aro(.099, .01, ROJO, { ...ACOSTADO, en: [.12, 0, 0] }), ...torno([[.088, .262], [.104, .268], [.108, .29], [.102, .318], [.08, .322], [.072, .3]], "#5A5A66", { ...ACOSTADO, metal: .5 }), ...torno([[.073, .31], [.07, .12], [0, .12]], "#08080B", ACOSTADO)] },
  rueda: { R: .11, arma: () => { const F = { rot: [PI / 2, 0, 0] }, v = [...aro(.07, .014, "#8A4B22", F), ...aro(.071, .009, "#B9B9C4", { ...F, metal: 1, en: [0, 0, .01] }), ...torno([[0, .03], [.016, .027], [.022, .01], [.022, -.01]], ORO, { ...F, metal: 1 })]; for (let i = 0; i < 6; i++) suma(v, torno([[.007, 0], [.007, .068]], "#A9602F", { rot: [0, 0, TAU * i / 6] }, 10)); return v; } },
  copa: { R: .3, centro: .11, arma: () => [...torno([[0, 0], [.125, 0], [.132, .006], [.132, .018], [.122, .026], [.07, .03]].concat(suave([[.07, .03], [.034, .045], [.026, .06], [.04, .072]], 5)), ORO, { metal: 1 }), ...aro(.03, .009, "#FFE08A", { metal: 1, en: [0, .062, 0] }), ...torno(suave([[.03, .068], [.12, .078], [.205, .125], [.243, .2]], 7), ORO, { metal: 1 }), ...torno(suave([[.236, .2], [.196, .13], [.11, .09], [0, .084]], 6), "#B4690E", { metal: .7 }), ...aro(.241, .009, "#FFE08A", { metal: 1, en: [0, .2, 0] })] },
  ladrillo: { R: .13, arma: () => cubo(.155, .073, .085, "#FFFFFF", { r: .011 }) },
  medio: { R: .13, arma: () => cubo(.073, .073, .085, "#FFFFFF", { r: .011 }) },
  yoyo: { R: .15, arma: () => { const v = []; for (const l of [-1, 1]) suma(v, torno(suave([[.03, .008], [.11, .012], [.128, .03], [.124, .05], [.108, .058]], 6).concat([[.1, .05], [0, .046]]), ROJO, { rot: [l * PI / 2, 0, 0] }), aro(.113, .006, "#FFE08A", { metal: 1, rot: [PI / 2, 0, 0], en: [0, 0, l * .055] })); suma(v, torno([[.03, -.01], [.03, .01]], FIERRO, { metal: 1, rot: [PI / 2, 0, 0] })); return v; } },
  futbol: { R: 1.1, arma: () => { const F = (1 + sqrt(5)) / 2, P = [[0, 1, F], [1, F, 0], [F, 0, 1]].flatMap(([a, b, d]) => [[a, b, d], [a, -b, d], [a, b, -d], [a, -b, -d]].concat(a ? [[-a, b, d], [-a, -b, d], [-a, b, -d], [-a, -b, -d]] : [])).map(unidad), N = [...new Map(P.map((p) => [p.map((x) => x.toFixed(2)).join(), p])).values()], n = 96, negro = rgb("#1B1B20"), blanco = rgb(HUESO);
    const s = malla((i, j) => { const a = TAU * i / n, b = PI * j / 64, w = [sin(b) * cos(a), cos(b), sin(b) * sin(a)]; return [w, w]; }, n, 64, "#FFFFFF"); for (let i = 0; i < s.length; i += 10) { const d = N.map((p) => p[0] * s[i] + p[1] * s[i + 1] + p[2] * s[i + 2]).sort((a, b) => b - a), z = (x) => min(1, max(0, x)), m = max(z((d[0] - .915) / .03), .7 * z((.05 - d[0] + d[1]) / .04) * z((.93 - d[0]) / .02)), k = blanco.map((x, e) => x + (negro[e] - x) * m); s[i + 6] = k[0]; s[i + 7] = k[1]; s[i + 8] = k[2]; } return s; } },
  arco: { R: .46, centro: .21, arma: () => { const caño = (a, b, r, color, metal = 0) => { const d = b.map((x, i) => x - a[i]), l = hypot(...d), rx = atan2(hypot(d[0], d[2]), d[1]), q = atan2(d[0], d[2]); return torno([[0, -r * .4], [r, 0], [r, l], [0, l + r * .4]], color, { rot: [rx, q, 0], en: a, metal }, 20); }, v = [...caño([-.34, .42, 0], [.34, .42, 0], .014, HUESO)];
    for (const l of [-.34, .34]) suma(v, caño([l, 0, 0], [l, .42, 0], .014, HUESO), esfera(.0145, HUESO, { en: [l, .42, 0] }, 16), caño([l, .42, 0], [l, .42, -.08], .006, FIERRO, 1), caño([l, .42, -.08], [l, 0, -.2], .006, FIERRO, 1)); suma(v, caño([-.34, 0, -.2], [.34, 0, -.2], .006, FIERRO, 1), caño([-.34, .42, -.08], [.34, .42, -.08], .005, FIERRO, 1)); return v; } },
  torta: { R: .44, centro: .07, arma: () => { const n = 132, R = .33, H = .14, cae = (a) => .034 + .026 * (.5 + .5 * sin(a * 11)) ** 1.5 + .012 * sin(a * 5), v = [...torno([[0, -.016], [.3, -.016], [.385, -.006], [.4, .004], [.392, .008], [.3, .001], [0, .001]], "#C9C9D2", { metal: .8 }, 72), ...torno([[R, 0], [R, H - .01]], "#A12A30", {}, 72), ...aro(R, .007, "#FFE08A", { en: [0, .062, 0] }, 72), ...torno(suave([[0, H + .002], [R - .03, H + .002], [R + .002, H - .004], [R + .013, H - .022]], 5), HUESO, {}, 72)];
    suma(v, malla((i, j) => { const a = TAU * i / n, q = j / 8, r = R + .013 * sqrt(max(0, 1 - q ** 4)), w = unidad([cos(a), -(q ** 3) * 1.1, sin(a)]); return [[r * cos(a), H - .02 - q * cae(a), r * sin(a)], w]; }, n, 8, HUESO)); for (let i = 0; i < 34; i++) { const a = TAU * i / 34; suma(v, esfera(.021, HUESO, { en: [(R + .012) * cos(a), .014, (R + .012) * sin(a)] }, 12)); } return v; } },
  velita: { R: .05, arma: () => { const v = torno([[0, -.045], [.01, -.045], [.01, .034], [.007, .038], [0, .038]], "#FFFFFF", {}, 20); suma(v, torno([[.0018, .036], [.0018, .047]], "#50505A", {}, 8)); return v; } },
  cajon: { R: .33, centro: .135, arma: () => { const W = .4, H = .27, D = .28, g = .018, v = [...cubo(W - .02, .02, D - .02, "#3A0E11", { en: [0, .012, 0] })]; for (const l of [-1, 1]) { suma(v, cubo(W, H, g, "#C22E32", { r: .008, en: [0, H / 2, l * (D - g) / 2] }), cubo(g, H, D, "#C22E32", { r: .008, en: [l * (W - g) / 2, H / 2, 0] })); for (const x of [-.13, 0, .13]) suma(v, cubo(.046, H - .004, .008, HUESO, { r: .003, en: [x, H / 2, l * (D / 2 + .001)] })); for (const y of [.012, H - .012]) suma(v, cubo(W + .012, .024, .012, "#FFB71F", { r: .005, en: [0, y, l * (D / 2 + .004)] })); }
    suma(v, inflada(poligonal(redondea(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .042 : .08; return [cos(a) * r, sin(a) * r]; }), 3)), .028, 120, "#FFC22E", { en: [0, H / 2, D / 2 + .004] })); return v; } },
  tapa: { R: .36, arma: () => [...cubo(.34, .008, .22, "#7A1A1F", { r: .003, en: [0, -.001, .145] }), ...cubo(.05, .006, .3, HUESO, { r: .002, en: [0, -.004, .145] }), ...cubo(.425, .034, .31, "#C22E32", { r: .012, en: [0, .017, .145] }), ...cubo(.05, .006, .3, HUESO, { r: .002, en: [0, .035, .145] }), ...cubo(.43, .012, .012, "#FFB71F", { r: .005, en: [0, .012, .3] })] },
  manija: { R: .12, arma: () => [...torno([[.009, -.01], [.009, .046]], "#C9C9D2", { ...ACOSTADO, metal: 1 }, 16), ...esfera(.0115, "#C9C9D2", { metal: 1, en: [.046, 0, 0] }, 14), ...torno([[.008, 0], [.008, .07]], "#C9C9D2", { metal: 1, en: [.046, 0, 0] }, 16), ...torno(suave([[0, -.012], [.012, -.008], [.018, .012], [.015, .036], [0, .044]], 5), "#FFC22E", { ...ACOSTADO, en: [.046, .07, 0] }, 20)] },
};

/* ---------- Dibujarlas ---------- */
const VERT = `attribute vec3 p,n,k;attribute float m;uniform mat3 g;uniform vec3 lugar;uniform float R,y0;varying vec3 N,K;varying float M,Z,D;varying vec3 P;
void main(){P=p;vec3 q=g*(p-vec3(0.,y0,0.))+lugar;N=g*n;D=length(q.xy)/R;K=k;M=m;Z=(g*p).z;gl_Position=vec4(q.xy/R,-q.z/R*.45,1.-q.z/R*.16);}`;
const FRAG = `precision highp float;varying vec3 N,K,P;varying float M,Z,D;uniform vec3 tinte,luz;uniform vec4 brasa;uniform vec2 desde;uniform float corte,claro;
float panel(vec2 q,vec2 c,vec2 t,float b){vec2 d=abs(q-c)-t;return 1.-smoothstep(0.,b,length(max(d,0.)));}
void main(){float alfa=1.;if(corte*Z<0.)discard;vec3 n=normalize(N);if(n.z<0.)n=-n;vec3 k=K*tinte,r=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.);vec2 s=r.xy/(1.15+r.z);
float f=pow(1.-n.z,4.),a=panel(s,vec2(-.4,.47),vec2(.13,.17),.1),b=panel(s,vec2(.82,.05),vec2(.02,.5),.14);
float d=clamp(dot(n,normalize(vec3(-.45,.7,.55)))*.55+.45,0.,1.),q=1.-n.z,mx=max(k.r,max(k.g,k.b)),sat=mx>0.?1.-min(k.r,min(k.g,k.b))/mx:0.;
// Como Rafi: el borde encendido se funde hacia un interior oscuro del mismo color. Lo blanco se oscurece menos, para que siga siendo blanco.
vec3 centro=mix(k*vec3(.2,.21,.3),k*k*.12+k*.05,smoothstep(.1,.6,sat))*(.55+.9*d),filo=k*(.7+.45*d);float v=smoothstep(.0,.72,q+.1*d*d+.42*smoothstep(.25,1.,D));
centro=mix(centro,k*(.5+.5*d),claro);vec3 c=mix(centro,filo,v);c=mix(c,mix(k,vec3(1.),.42),smoothstep(.5,1.,q)*.6*(.4+.6*d));c+=mix(k,vec3(1.),.5)*smoothstep(.0,1.,a)*.24*(M>1.5?0.:M);
if(M>1.5&&M<2.7){// lámina: la ventana ancha y las tiras largas del estudio se doblan con la forma
c=k*mix(.3,.95,smoothstep(.1,.95,d))+k*.3*smoothstep(.35,.95,q);float w=panel(s,vec2(-.42,.5),vec2(.07,.2),.16),t=panel(s,vec2(.62,-.1),vec2(.01,.4),.16);if(M>2.3)c=c*.62+k*.12;else c+=(vec3(1.,.97,.88)*w*.75+k*t*.4);}
else if(M>2.7&&M<3.5){// oro: cielo claro arriba, franja oscura al lado del brillo angosto
float e=r.y*.75+r.x*-.3;vec3 o=mix(k*k*.16+k*.05,k*.95,smoothstep(-.35,.75,e));o*=1.-.5*smoothstep(.1,0.,abs(e-.1));o+=vec3(1.,.9,.62)*panel(s,vec2(-.38,.44),vec2(.08,.16),.12)*.75+k*panel(s,vec2(.7,.05),vec2(.02,.5),.14)*.55+mix(k,vec3(1.),.35)*smoothstep(.55,1.,q)*.45;c=o;}
else if(M>3.5&&M<4.5){// piedra: cada cara devuelve otra luz, y el fondo se enciende del lado contrario
float h=fract(sin(dot(floor(n*23.),vec3(12.9,78.2,37.7)))*437.5);c=k*(.16+.75*h*h+.55*max(0.,-dot(n,normalize(vec3(-.5,.6,.2)))))+mix(k,vec3(1.),.75)*smoothstep(.9,.99,dot(n,normalize(vec3(-.3,.42,.86))))*.8+mix(k,vec3(1.),.3)*smoothstep(.55,.9,q)*.25;}
else if(M>11.5){// tela: el gajo prendido deja pasar la llama, más abajo que arriba; las costuras quedan oscuras
float g=atan(P.x,P.z)*1.5915494+.5;g=g<0.?g+10.:g;float i=floor(g),f=fract(g),on=smoothstep(i-.1,i+.9,brasa.x)*brasa.w,y=P.y;vec3 b=mix(k*vec3(.1,.09,.15),k*.34,smoothstep(.1,1.,d));float sube=exp(-(y+1.1)*.62);vec3 pasa=pow(k+.02,vec3(.82,1.07,1.16))*vec3(1.25,1.,.82);c=mix(b,pasa*(.5+.95*sube),on*.82);c+=luz*on*sube*.3*(1.-q);c*=1.-.45*(1.-smoothstep(0.,.05,min(f,1.-f)));c+=mix(k,vec3(1.),.4)*smoothstep(.5,1.,q)*.28*(.3+.7*on)+vec3(1.)*panel(s,vec2(-.42,.5),vec2(.05,.13),.26)*.2;}
else if(M>10.5){// cristal: caras planas con luz distinta; la luz entra por el pie y se junta en la punta
float h=fract(sin(dot(floor(n*17.),vec3(12.9,78.2,37.7)))*437.5),y=clamp(P.y,0.,1.);vec3 hondo=k*k*.3+k*.06;c=mix(hondo,k*.72,clamp(.12+.5*h+.5*smoothstep(.3,1.,d)-.25*y,0.,1.));c+=mix(luz,k,.3)*brasa.w*(.75*exp(-y*3.2)+.5*smoothstep(.55,1.,y)*(.4+.6*h));c+=mix(k,vec3(1.),.55)*(smoothstep(.55,.95,q)*.3+step(.55,k.g)*.22*(.4+brasa.w))+vec3(1.)*smoothstep(.93,.995,dot(n,normalize(vec3(-.45,.25,.86))))*(.25+.3*brasa.w);}
else if(M>9.5){// pétalo: fino, la luz de adentro lo enciende y las venas quedan más oscuras; la punta, blanca
float v=P.y/.37,w=length(P-brasa.xyz),p=exp(-max(w-.1,0.)*6.5)*brasa.w,vena=.5+.5*cos(P.x*150.);vec3 b=mix(k*vec3(.34,.3,.62),k,smoothstep(.1,1.,d));b=mix(b,vec3(.95,.95,1.),smoothstep(.6,1.,v)*.4*d);b*=1.-.16*vena*(1.-v);c=b*(.42+.58*brasa.w)*mix(1.,.55,p)+mix(luz,vec3(1.),.22)*p*(1.15-.4*vena)*(.55+.45*q)+mix(luz,vec3(1.),.5)*smoothstep(.55,1.,q)*.3*(.3+brasa.w);}
else if(M>8.5){// burbuja: casi nada al medio; borde celeste, un arco blanco arriba y una medialuna fría abajo
float e=pow(q,2.2),arco=smoothstep(.1,.0,abs(length(n.xy)-.8))*smoothstep(.55,.95,dot(normalize(n.xy+1e-4),normalize(vec2(-.6,.8)))),luna=smoothstep(.16,.0,abs(length(n.xy)-.84))*smoothstep(.5,1.,dot(normalize(n.xy+1e-4),normalize(vec2(.5,-.86))));float punto=smoothstep(.13,.03,length(n.xy-vec2(-.34,.4)));alfa=clamp(.07+e*.75+arco*.85+luna*.5+punto*.8,0.,1.);c=mix(k*(.55+.6*e),vec3(1.),clamp(arco+punto+luna*.45,0.,1.));}
else if(M>7.5){// nube: blanda, sin brillo; sombra azulada abajo y el corazón encendido por lo que tiene cerca
float w=length(P-brasa.xyz);c=mix(k*vec3(.2,.24,.42),k*.97,smoothstep(.1,.95,d+.12*n.y));c=mix(c,k,smoothstep(.55,1.,q)*.25*d);c+=mix(luz,vec3(1.),.12)*exp(-max(w-.03,0.)*13.)*brasa.w;}
else if(M>6.5){// gelatina: cuanto más camino hace la luz, más se hunde el color; el canto deja pasar más
float h=mix(1.9,.35,smoothstep(.15,.95,q))*(.75+.5*smoothstep(.03,-.03,P.y));vec3 pasa=exp(-h*(1.02-k)*1.5);c=pasa*k*mix(.55,1.15,brasa.w)+k*.1;c+=mix(k,vec3(1.),.25)*brasa.w*exp(-length(P.xy*vec2(7.,16.)))*.55;c+=vec3(1.)*(panel(s,vec2(-.3,.62),vec2(.3,.06),.12)*.55)+mix(k,vec3(1.),.5)*smoothstep(.5,1.,q)*.4;}
else if(M>4.5){// porcelana: la luz de adentro la atraviesa; cuanto más camino hace, más roja sale
float w=max(length(P-brasa.xyz)-.175,0.),h=w*11.+(1.-n.z)*1.2+.1;if(M>5.8)h*=.45;if(M>5.3&&M<5.8)h*=.3;float x=exp(-.76*h);vec3 pasa=vec3(x,.83*x*x,.74*x*x*x*x)*brasa.w;c=mix(k*vec3(.3,.27,.33),k*.95,smoothstep(.12,1.,d))*(M>5.8?.3:1.);c=mix(c,k*.9,smoothstep(.45,1.,q)*.5*(.3+.7*d));c+=vec3(1.,.98,.95)*panel(s,vec2(-.42,.5),vec2(.05,.12),.24)*.22*step(M,5.2);c=c*mix(vec3(1.),vec3(.34,.13,.07),min(brasa.w,1.))+pasa*vec3(1.5,.6,.2);c+=vec3(1.,.5,.25)*brasa.w*smoothstep(.5,1.,q)*.16;}
float l=max(dot(n.xy,desde),0.)*pow(1.-n.z,1.3);c+=luz*l*.9*(.35+k);
c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.6);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*alfa,alfa);}`;
/* El resplandor de Rafi, para los objetos: la misma pieza achicada y vuelta a agrandar queda difuminada, con sus colores y sin ningún borde. */
const nieblas = []; function resplandor(c, de, l, medio, fuerza) {
  if (!nieblas.length) for (const n of [48, 24, 12, 24, 48]) { const d = document.createElement("canvas"); d.width = d.height = n; nieblas.push(d); }
  let antes = de, w = l; for (const [i, d] of nieblas.entries()) { const q = d.getContext("2d"), n = d.width, r = i ? n : n * .5; q.clearRect(0, 0, n, n); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high"; q.drawImage(antes, 0, 0, w, w, (n - r) / 2, (n - r) / 2, r, r); antes = d; w = n; }
  const a = c.globalAlpha; c.globalAlpha = a * fuerza; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(antes, -medio * 2, -medio * 2, medio * 4, medio * 4); c.globalAlpha = a;
}
let motor; const hechas = new Map(), guardadas = new Map();
function enciende() {
  if (motor !== undefined) return motor && !motor.gl.isContextLost() ? motor : null; motor = null; if (typeof document === "undefined") return null;
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = LADO; const gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    const pr = gl.createProgram(); for (const [tipo, txt] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); gl.attachShader(pr, s); }
    ["p", "n", "k", "m"].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    const u = Object.fromEntries(["g", "R", "y0", "tinte", "luz", "desde", "corte", "claro", "brasa", "lugar"].map((x) => [x, gl.getUniformLocation(pr, x)])); motor = { cv, gl, u };
  } catch { motor = null; } return motor;
}
function deja(nombre) { // la forma se arma una sola vez
  const { gl } = motor; if (!hechas.has(nombre)) { const d = new Float32Array(PIEZAS[nombre].arma()), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); hechas.set(nombre, { b, n: d.length / 10 }); }
  const q = hechas.get(nombre); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, o], i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o)); return q.n;
}
function retrata(nombre, lado, { rx = 0, ry = 0, rz = 0, abre = 0, color = "#FFFFFF", luz = 0, desde = [0, -1], corte = 0, claro = 0, brasa = [0, 0, 0, 0], varias }) {
  const { gl, u } = motor, { R, centro = 0 } = PIEZAS[nombre], n = deja(nombre), gira3 = (ry, abre, lado = 0, k = 1, [x, y, z] = [0, 0, 0]) => { gl.uniformMatrix3fv(u.g, false, ejes(ry, abre, lado).flat().map((q) => q * k)); gl.uniform3fv(u.lugar, gira([x, y, z], [rx, 0, rz])); }, ejes = (ry, abre, lado) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => gira(gira(gira(v, [abre, 0, 0]), [0, ry, lado]), [rx, 0, rz]));
  gl.viewport(0, LADO - lado, lado, lado); gl.scissor(0, LADO - lado - 2, lado + 2, lado + 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gira3(ry, abre); gl.uniform1f(u.R, R); gl.uniform1f(u.y0, centro); gl.uniform3fv(u.tinte, rgb(color)); gl.uniform3fv(u.luz, rgb(COLOR.vivo).map((x) => x * luz)); gl.uniform2fv(u.desde, desde); gl.uniform1f(u.corte, corte); gl.uniform1f(u.claro, claro); gl.uniform4fv(u.brasa, brasa);
  if (varias) for (const o of varias) { gira3(o.ry || 0, o.abre || 0, o.lado, o.k, o.en); gl.uniform4fv(u.brasa, o.brasa); gl.drawArrays(gl.TRIANGLES, 0, n); } else gl.drawArrays(gl.TRIANGLES, 0, n);
}
/** Arma de antemano lo que va a usar una escena, para que no se trabe al aparecer. */
export function prepara(nombres = []) { if (!enciende()) return false; for (const n of nombres) deja(n); return true; }
/** Dónde cae en la escena un punto de una pieza inclinada `rx`, para dibujarle cosas 2D encima. */
export function apunta(nombre, [x, y, z], rx) { const { R, centro = 0 } = PIEZAS[nombre], h = y - centro, f = 1 / (1 - (h * sin(rx) + z * cos(rx)) / R * .16); return [x * f, -centro - (h * cos(rx) - z * sin(rx)) * f]; }
/** Dibuja una pieza donde está parado el lienzo. `k`: tamaño; `rx`, `ry`, `rz`: cómo está girada; `corte`: 1 solo la mitad de adelante, -1 la de atrás;
    `luz` y `desde`: cuánto le pega la luz de Rafi y de qué lado; `claro`: 0 a 1, menos oscura en el centro, para lo muy chico; `halo`: su resplandor; `brasa`: [x, y, z, fuerza] de una luz adentro, que atraviesa la porcelana; `abre`: cuánto se vuelca hacia afuera; `estira`: [ancho, alto] para aplastarla; `varias`: [{ ry, abre, lado, k, en, brasa }], muchas copias en una sola pasada; `quieta`: se dibuja una vez por color y se repite. */
export function pieza(c, nombre, o = {}) {
  if (!c.getTransform || !enciende()) return false; const { k = 1, x = 0, y = 0, quieta = false } = o; if (k <= 0) return true;
  const m = c.getTransform(), escala = hypot(m.a, m.b), { R, centro = 0 } = PIEZAS[nombre], giro = -atan2(m.b, m.a), medio = R * k * escala, lado = min(LADO, max(8, Math.ceil(medio * 2)));
  let de = motor.cv, l = lado; const rz = (o.rz || 0) + giro;
  if (quieta) { const q = `${nombre}${o.color}${COLOR.vivo}${o.luz || 0},${o.rx || 0},${o.ry || 0},${o.claro || 0}`; if (!guardadas.has(q)) { if (guardadas.size > 60) guardadas.clear(); const g = document.createElement("canvas"); g.width = g.height = 160; retrata(nombre, 160, { ...o, rz: 0 }); g.getContext("2d").drawImage(motor.cv, 0, 0, 160, 160, 0, 0, 160, 160); guardadas.set(q, g); } de = guardadas.get(q); l = 160; }
  else retrata(nombre, lado, { ...o, rz });
  c.save(); const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, sube = centro * k * escala;
  // El punto de apoyo de la pieza gira con ella; el resto queda derecho para que la luz no se mueva.
  c.setTransform(1, 0, 0, 1, X + (quieta ? 0 : -sin(rz) * sube), Y - (quieta ? sube : cos(rz) * sube)); if (quieta) c.rotate(-rz); if (!o.corte && medio > 9) resplandor(c, de, l, medio, o.halo ?? .5); const [ex, ey] = o.estira || [1, 1]; c.drawImage(de, 0, 0, l, l, -medio * ex, -medio * ey, medio * 2 * ex, medio * 2 * ey); c.restore(); return true;
}
