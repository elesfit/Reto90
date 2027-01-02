/* Los objetos con volumen de las escenas de la racha (Leandro, 2/1/2027: "ciertos objetos pueden ser en 3D"). Rafi sigue siendo 2D.
   Cada pieza se arma por código, se ilumina como en un estudio (un panel grande arriba a la izquierda y otro finito a la derecha) y recibe
   el color de la llama de Rafi. Se dibuja aparte y se apoya en el lienzo de la escena en su turno, así queda delante o detrás de quien toque.
   Sin librerías ni imágenes. Si el teléfono no puede, `pieza()` devuelve false y la escena usa su dibujo en 2D. */
import { COLOR } from "./rafi-plano.js";
const { sin, cos, PI, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2, LADO = 1024;

/* ---------- Armar formas ---------- */
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const gira = ([x, y, z], [a, b, c]) => { [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]; [x, z] = [x * cos(b) + z * sin(b), z * cos(b) - x * sin(b)]; return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z]; };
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
  for (let s = 0; s < N.length; s++) { const a = junta(N[s - 1], N[s]) || N[s], b = junta(N[s], N[s + 1]) || N[s]; v.push(...malla((i, j) => { const t = TAU * i / n, [r, y] = perfil[s + j], w = j ? b : a; return [[r * cos(t), y, r * sin(t)], [w[0] * cos(t), w[1], w[0] * sin(t)]]; }, n, 1, color, o)); }
  return v;
}
/** Pasa una curva suave por los puntos. */
const suave = (P, n = 8) => P.slice(1).flatMap((b, i) => { const a = P[i], z = P[i - 1] || a, d = P[i + 2] || b; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map((e) => .5 * (2 * a[e] + (b[e] - z[e]) * t + (2 * z[e] - 5 * a[e] + 4 * b[e] - d[e]) * t * t + (3 * a[e] - z[e] - 3 * b[e] + d[e]) * t ** 3)); }); }).concat([P.at(-1)]);
const esfera = (r, color, o, n = 24) => malla((i, j) => { const a = TAU * i / n, b = PI * j / 12, w = [sin(b) * cos(a), cos(b), sin(b) * sin(a)]; return [w.map((x) => x * r), w]; }, n, 12, color, o);
const aro = (R, r, color, o, n = 48) => malla((i, j) => { const a = TAU * i / n, b = TAU * j / 12, w = [cos(b) * cos(a), sin(b), cos(b) * sin(a)]; return [[(R + r * cos(b)) * cos(a), r * sin(b), (R + r * cos(b)) * sin(a)], w]; }, n, 12, color, o);
/** Una silueta inflada, como un globo de estrella. `borde(a)` da el punto del contorno. */
function inflada(borde, alto, n, color, o) {
  const P = (a, s) => { const [x, y] = borde(a); return [x * s, y * s, alto * sqrt(max(0, 1 - s ** 2.6))]; }, v = [];
  for (const l of [1, -1]) v.push(...malla((i, j) => { const a = i / n, s = sin(j / 10 * PI / 2), q = P(a, s), e = .004, A = P(a + e, max(.03, s)), B = P(a - e, max(.03, s)), C = P(a, min(1, s + .01)), D = P(a, max(0, s - .01)), t = [0, 1, 2].map((x) => A[x] - B[x]), u = [0, 1, 2].map((x) => C[x] - D[x]); let w = unidad([u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]); if (w[2] < 0) w = w.map((x) => -x); return [[q[0], q[1], q[2] * l], [w[0], w[1], w[2] * l]]; }, n, 10, color, o));
  return v;
}
const poligonal = (P) => (a) => { const q = ((a % 1) + 1) % 1 * P.length, i = Math.floor(q), f = q - i, A = P[i % P.length], B = P[(i + 1) % P.length]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; };
/** Redondea las puntas de un contorno. */
const redondea = (P, veces = 2) => { for (let k = 0; k < veces; k++) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return P; };

/* ---------- Las piezas. Medida de la escena (1 es el ancho del cuadro), con el alto hacia arriba. `R`: lo que ocupa. ---------- */
const ROJO = "#E53935", HUESO = "#F4F2F0", FIERRO = "#8A8A94", ORO = "#FFB71F", ACOSTADO = { rot: [0, 0, -PI / 2] };
const disco = (r, a, b, color, o = {}) => torno([[0, a], [r * .4, a], [r * .45, a + .006], [r - .016, a + .006], [r - .005, a + .01], [r, a + .018], [r, b - .018], [r - .005, b - .01], [r - .016, b - .006], [r * .45, b - .006], [r * .4, b], [0, b]], color, { ...ACOSTADO, ...o });
const PIEZAS = {
  discos: { R: .17, arma: () => [...disco(.125, -.085, -.035, ROJO), ...disco(.097, -.032, .014, HUESO), ...disco(.068, .017, .052, "#50505A"), ...torno([[.016, -.1], [.016, .075], [.011, .082], [0, .082]], "#C9C9D2", { ...ACOSTADO, metal: 1 }, 20)] },
  corona: { R: .26, arma: () => {
    const A = .168, n = 120, alto = (a) => .045 + .075 * Math.abs(1 - ((a / TAU * 6 + .5) % 1) * 2) ** 1.15, v = malla((i, j) => { const a = TAU * i / n, h = alto(a) * j, r = A * (1 + h * 1.1); return [[r * sin(a), h, r * cos(a)], [sin(a), -.15, cos(a)]]; }, n, 1, ORO, { metal: 1 });
    v.push(...aro(A, .014, ORO, { metal: 1 }), ...aro(A * 1.03, .006, "#FFE08A", { metal: 1, en: [0, .034, 0] }));
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6, h = alto(a), r = A * (1 + h * 1.1); v.push(...esfera(.019, "#FFE9A8", { metal: .6, en: [r * sin(a), h + .006, r * cos(a)] }, 16)); const b = a + TAU / 12; v.push(...esfera(.013, i % 2 ? "#3AA0FF" : ROJO, { en: [A * 1.02 * sin(b), .018, A * 1.02 * cos(b)] }, 14), ...esfera(.015, i % 2 ? ROJO : "#3AA0FF", { en: [A * 1.02 * sin(a), .018, A * 1.02 * cos(a)] }, 14)); } return v; } },
  bolo: { R: .135, arma: () => { const P = suave([[.022, -.11], [.032, -.095], [.042, -.045], [.038, -.01], [.022, .03], [.0175, .052], [.022, .078], [.024, .088], [.017, .104], [0, .11]], 6), y = (a, b) => P.filter((q) => q[1] >= a && q[1] <= b), corta = [[-1, .018, HUESO], [.018, .03, ROJO], [.03, .04, HUESO], [.04, .052, ROJO], [.052, 1, HUESO]], v = torno([[0, -.11], [.022, -.11]], HUESO); let ult = null; for (const [a, b, col] of corta) { const s = y(a, b); if (ult) s.unshift(ult); ult = s.at(-1); v.push(...torno(s, col, {}, 32)); } return v; } },
  cohete: { R: .44, centro: .27, arma: () => {
    const P = suave([[.108, 0], [.137, .1], [.147, .22], [.137, .34], [.108, .45], [.062, .535], [.02, .59], [0, .6]], 8), i = P.findIndex((q) => q[1] > .45), v = [...torno(P.slice(0, i + 1), HUESO), ...torno(P.slice(i), ROJO), ...torno([[0, -.03], [.085, -.03], [.1, -.02], [.108, 0]], FIERRO, { metal: 1 }), ...aro(.136, .007, ROJO, { en: [0, .08, 0] }), ...aro(.11, .006, "#C9C9D2", { metal: 1, en: [0, .45, 0] })], aleta = redondea([[-.05, .1], [.0, .09], [.075, .02], [.09, -.1], [.06, -.12], [-.05, -.06]], 2);
    for (const a of [0, PI, PI / 2]) v.push(...inflada(poligonal(aleta), .022, 60, ROJO, { rot: [0, a, 0], en: [.165 * cos(a), .115, -.165 * sin(a)] }));
    v.push(...aro(.122, .016, "#B9B9C4", { metal: 1, rot: [PI / 2, 0, 0], en: [0, .26, .14] }), ...torno([[0, 0], [.118, 0]], "#08080B", { rot: [PI / 2, 0, 0], en: [0, .26, .15] })); return v; } },
  globo: { R: 1.5, arma: () => [...torno(suave([[0, 1.1], [.5, .98], [.9, .55], [1, .08], [.82, -.5], [.45, -.95], [.1, -1.16]], 8), "#FFFFFF"), ...torno([[.07, -1.14], [.2, -1.34], [.12, -1.33]], "#FFFFFF")] },
  pelota: { R: 1.1, arma: () => esfera(1, "#FFFFFF", {}, 40) },
  estrella: { R: 1.3, arma: () => inflada(poligonal(redondea(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .66 : 1.24; return [cos(a) * r, sin(a) * r]; }), 3)), .55, 160, "#FFFFFF") },
  reloj: { R: .32, arma: () => { const F = { rot: [PI / 2, 0, 0] }, v = [...aro(.203, .024, ROJO, F), ...torno([[.18, -.05], [.205, -.05], [.222, 0]], ROJO, F), ...aro(.184, .006, "#D5D5DE", { ...F, metal: 1, en: [0, 0, .012] }), ...torno([[0, .0], [.186, .0]], "#121216", F)];
    for (const l of [-1, 1]) { const c = { rot: [0, 0, -l * .6] }, q = (x, y) => [l * .15 + x * cos(.6) + l * y * sin(.6), .2 + y * cos(.6) - l * x * sin(.6), -.01]; v.push(...torno(suave([[.066, 0], [.062, .03], [.042, .055], [0, .066]], 6), ROJO, { ...c, en: q(0, .008) }), ...aro(.065, .007, "#D5D5DE", { ...c, metal: 1, en: q(0, .008) }, 32), ...esfera(.011, "#D5D5DE", { metal: 1, en: q(0, .08) }, 12), ...torno([[.011, .03], [.011, -.05], [.016, -.056], [0, -.066]], "#C9C9D2", { metal: 1, rot: [0, 0, l * .55], en: [l * .135, -.195, 0] }, 16)); }
    v.push(...torno([[.008, 0], [.008, .05]], "#D5D5DE", { metal: 1, en: [0, .22, -.01] }, 12), ...esfera(.018, "#D5D5DE", { metal: 1, en: [0, .275, -.01] }, 16)); return v; } },
  canon: { R: .36, arma: () => [...torno(suave([[0, -.19], [.022, -.185], [.024, -.165], [.05, -.158], [.095, -.1], [.106, -.05]], 6).concat(suave([[.106, -.05], [.1, .1], [.088, .27]], 4)), "#3C3C46", { ...ACOSTADO, metal: .35 }), ...aro(.106, .012, ROJO, ACOSTADO), ...aro(.099, .01, ROJO, { ...ACOSTADO, en: [.12, 0, 0] }), ...torno([[.088, .262], [.104, .268], [.108, .29], [.102, .318], [.08, .322], [.072, .3]], "#5A5A66", { ...ACOSTADO, metal: .5 }), ...torno([[.073, .31], [.07, .12], [0, .12]], "#08080B", ACOSTADO)] },
  rueda: { R: .11, arma: () => { const F = { rot: [PI / 2, 0, 0] }, v = [...aro(.07, .014, "#8A4B22", F), ...aro(.071, .009, "#B9B9C4", { ...F, metal: 1, en: [0, 0, .01] }), ...torno([[0, .03], [.016, .027], [.022, .01], [.022, -.01]], ORO, { ...F, metal: 1 })]; for (let i = 0; i < 6; i++) v.push(...torno([[.007, 0], [.007, .068]], "#A9602F", { rot: [0, 0, TAU * i / 6] }, 10)); return v; } },
  copa: { R: .3, centro: .11, arma: () => [...torno([[0, 0], [.125, 0], [.132, .006], [.132, .018], [.122, .026], [.07, .03]].concat(suave([[.07, .03], [.034, .045], [.026, .06], [.04, .072]], 5)), ORO, { metal: 1 }), ...aro(.03, .009, "#FFE08A", { metal: 1, en: [0, .062, 0] }), ...torno(suave([[.03, .068], [.12, .078], [.205, .125], [.243, .2]], 7), ORO, { metal: 1 }), ...torno(suave([[.236, .2], [.196, .13], [.11, .09], [0, .084]], 6), "#B4690E", { metal: .7 }), ...aro(.241, .009, "#FFE08A", { metal: 1, en: [0, .2, 0] })] },
};

/* ---------- Dibujarlas ---------- */
const VERT = `attribute vec3 p,n,k;attribute float m;uniform mat3 g;uniform float R,y0;varying vec3 N,K;varying float M,Z;
void main(){vec3 q=g*(p-vec3(0.,y0,0.));N=g*n;K=k;M=m;Z=(g*p).z;gl_Position=vec4(q.xy/R,-q.z/R*.45,1.-q.z/R*.16);}`;
const FRAG = `precision highp float;varying vec3 N,K;varying float M,Z;uniform vec3 tinte,luz;uniform vec2 desde;uniform float corte;
float panel(vec2 q,vec2 c,vec2 t,float b){vec2 d=abs(q-c)-t;return 1.-smoothstep(0.,b,length(max(d,0.)));}
void main(){if(corte*Z<0.)discard;vec3 n=normalize(N);if(n.z<0.)n=-n;vec3 k=K*tinte,r=vec3(2.*n.z*n.x,2.*n.z*n.y,2.*n.z*n.z-1.);vec2 s=r.xy/(1.15+r.z);
float f=pow(1.-n.z,4.),a=panel(s,vec2(-.4,.47),vec2(.13,.17),.1),b=panel(s,vec2(.82,.05),vec2(.02,.5),.14);
float d=clamp(dot(n,normalize(vec3(-.5,.72,.6)))*.62+.38,0.,1.);d=mix(d,smoothstep(.16,.62,d),.55);
vec3 plas=k*(.16+.98*d)+vec3(.9)*a*.62+vec3(.7,.78,1.)*b*.16+f*.1;
float h=smoothstep(-.35,.1,r.y)*.55+smoothstep(.1,.8,r.y)*.5;vec3 met=k*k*(.62-.4*h)+k*(.2+h*.9)+mix(k,vec3(1.),.6)*(a*.95+b*.5)+k*f*.5;
vec3 c=mix(plas,met,M);float l=max(dot(n.xy,desde),0.)*pow(1.-n.z,1.3);c+=luz*l*.9*(.35+k);
c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.6);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
let motor; const hechas = new Map(), guardadas = new Map();
function enciende() {
  if (motor !== undefined) return motor && !motor.gl.isContextLost() ? motor : null; motor = null; if (typeof document === "undefined") return null;
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = LADO; const gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return null;
    const pr = gl.createProgram(); for (const [tipo, txt] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(tipo); gl.shaderSource(s, txt); gl.compileShader(s); gl.attachShader(pr, s); }
    ["p", "n", "k", "m"].forEach((a, i) => gl.bindAttribLocation(pr, i, a)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    const u = Object.fromEntries(["g", "R", "y0", "tinte", "luz", "desde", "corte"].map((x) => [x, gl.getUniformLocation(pr, x)])); motor = { cv, gl, u };
  } catch { motor = null; } return motor;
}
function deja(nombre) { // la forma se arma una sola vez
  const { gl } = motor; if (!hechas.has(nombre)) { const d = new Float32Array(PIEZAS[nombre].arma()), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); hechas.set(nombre, { b, n: d.length / 10 }); }
  const q = hechas.get(nombre); gl.bindBuffer(gl.ARRAY_BUFFER, q.b); [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, o], i) => gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o)); return q.n;
}
function retrata(nombre, lado, { rx = 0, ry = 0, rz = 0, color = "#FFFFFF", luz = 0, desde = [0, -1], corte = 0 }) {
  const { gl, u } = motor, { R, centro = 0 } = PIEZAS[nombre], n = deja(nombre), ejes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => gira(gira(v, [0, ry, 0]), [rx, 0, rz]));
  gl.viewport(0, LADO - lado, lado, lado); gl.scissor(0, LADO - lado, lado, lado); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(u.g, false, ejes.flat()); gl.uniform1f(u.R, R); gl.uniform1f(u.y0, centro); gl.uniform3fv(u.tinte, rgb(color)); gl.uniform3fv(u.luz, rgb(COLOR.vivo).map((x) => x * luz)); gl.uniform2fv(u.desde, desde); gl.uniform1f(u.corte, corte); gl.drawArrays(gl.TRIANGLES, 0, n);
}
/** Arma de antemano lo que va a usar una escena, para que no se trabe al aparecer. */
export function prepara(nombres = []) { if (!enciende()) return false; for (const n of nombres) deja(n); return true; }
/** Dibuja una pieza donde está parado el lienzo. `k`: tamaño; `rx`, `ry`, `rz`: cómo está girada; `corte`: 1 solo la mitad de adelante, -1 la de atrás;
    `luz` y `desde`: cuánto le pega la luz de Rafi y de qué lado; `quieta`: se dibuja una vez por color y se repite. */
export function pieza(c, nombre, o = {}) {
  if (!c.getTransform || !enciende()) return false; const { k = 1, x = 0, y = 0, quieta = false } = o; if (k <= 0) return true;
  const m = c.getTransform(), escala = hypot(m.a, m.b), { R, centro = 0 } = PIEZAS[nombre], giro = -atan2(m.b, m.a), medio = R * k * escala, lado = min(LADO, max(8, Math.ceil(medio * 2)));
  let de = motor.cv, l = lado; const rz = (o.rz || 0) + giro;
  if (quieta) { const q = `${nombre}${o.color}${COLOR.vivo}${o.luz || 0}`; if (!guardadas.has(q)) { if (guardadas.size > 40) guardadas.clear(); const g = document.createElement("canvas"); g.width = g.height = 160; retrata(nombre, 160, { ...o, rz: 0 }); g.getContext("2d").drawImage(motor.cv, 0, 0, 160, 160, 0, 0, 160, 160); guardadas.set(q, g); } de = guardadas.get(q); l = 160; }
  else retrata(nombre, lado, { ...o, rz });
  c.save(); const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, sube = centro * k * escala;
  // El punto de apoyo de la pieza gira con ella; el resto queda derecho para que la luz no se mueva.
  c.setTransform(1, 0, 0, 1, X + (quieta ? 0 : -sin(rz) * sube), Y - (quieta ? sube : cos(rz) * sube)); if (quieta) c.rotate(-rz); c.drawImage(de, 0, 0, l, l, -medio, -medio, medio * 2, medio * 2); c.restore(); return true;
}
