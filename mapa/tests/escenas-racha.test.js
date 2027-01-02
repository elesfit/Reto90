import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ESCENAS, colorea } from "../ui/escenas-racha.js";
import { COLOR, FORMAS } from "../ui/rafi-plano.js";
import { pieza } from "../ui/objetos-3d.js";
import { hielo, trozos } from "../ui/hielo-3d.js";
import { conRelieve, liso } from "../ui/relieve.js";

const lee = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
test("cada escena de racha termina después de mostrar el número y se dibuja entera sin fallar", () => {
  for (const [dia, e] of Object.entries(ESCENAS)) {
    let trazos = 0, abiertos = 0, t = 0;
    const c = new Proxy({ globalAlpha: 1, createRadialGradient: (...n) => { assert.ok(n.every(Number.isFinite) && n[2] >= 0 && n[5] >= 0); return { addColorStop() {} }; } }, { get: (o, k) => k in o ? o[k] : (...n) => { if (k === "save") abiertos++; if (k === "restore") abiertos--; if (k === "fill") trazos++; assert.ok(n.every((x) => typeof x !== "number" || Number.isFinite(x)), `${dia} ${t} ${String(k)}`); if (k === "arc") assert.ok(n[2] >= 0, `${dia} ${t} radio`); if (k === "ellipse") assert.ok(n[2] >= 0 && n[3] >= 0, `${dia} ${t} radio`); }, set: (o, k, v) => { assert.ok(!String(v).includes("undefined") && !Number.isNaN(v), `${dia} ${t} ${String(k)}`); o[k] = v; return true; } });
    assert.ok(+dia >= 1 && +dia <= 90 && e.nombre && e.numero < e.dura && e.dura <= ({ 60: 8, 90: 7 }[dia] || 6), dia) /* el 60 y el 90 son más largos: aprobado por Leandro el 2/1/2027 */;
    for (; t < 12; t += .02) { trazos = 0; colorea(+dia, t); e.pinta({ c, t, ancho: 1.1, arriba: 1.3, abajo: 1, golpe() {} }); assert.equal(abiertos, 0, `${dia} ${t}`); assert.ok(trazos > 2, `${dia} ${t}: Rafi está en todos los cuadros`); }
  }
});
test("las trece semanas tienen tres escenas cada una, sin imágenes y sin conexión; el 3D es solo para los objetos", () => {
  assert.deepEqual(Object.keys(ESCENAS), ["1", "3", "7", "9", "11", "14", "16", "18", "21", "23", "25", "28", "30", "32", "35", "37", "39", "42", "44", "46", "49", "51", "53", "56", "58", "60", "63", "65", "67", "70", "72", "75", "77", "79", "81", "84", "86", "88", "90"]); const sw = lee("../sw.js");
  for (const f of ["escenas-racha", "escenas-racha-2", "escenas-racha-3", "racha-piezas", "rafi-plano", "relieve"]) { assert.ok(sw.includes(`"./ui/${f}.js"`), f); assert.doesNotMatch(lee(`../ui/${f}.js`), /drawImage|new Image|\.webp|webgl|Gradient/i, f); }
  // Los hitos llevan degradados en los fondos y en el planeta; tampoco usan imágenes.
  for (const f of ["escenas-hitos", "escenas-semanas"]) { assert.ok(sw.includes(`"./ui/${f}.js"`), f); assert.doesNotMatch(lee(`../ui/${f}.js`), /drawImage|new Image|\.webp|webgl/i, f); }
  for (const f of ["objetos-3d", "hielo-3d"]) { assert.ok(sw.includes(`"./ui/${f}.js"`), f); assert.doesNotMatch(lee(`../ui/${f}.js`), /new Image|\.webp|\.png|fetch\(|https?:/i, f); }
  assert.doesNotMatch(lee("../ui/objetos-3d.js"), /new Image|\.webp|\.png|fetch\(|https?:/i);
});
test("la llama cambia de color con la racha y lo estrena en vivo el día que llega", () => {
  const llama = (d, t) => { colorea(d, t); return COLOR.rojo; }, tono = [28, 32, 63, 77].map((d) => llama(d, 0)), todos = [...tono, llama(90, 9)]; assert.equal(new Set(todos).size, 5);
  for (const [d, antes, despues] of [[30, 0, 1], [60, 1, 2], [75, 2, 3], [90, 3, 4]]) { const k = ESCENAS[d].cambia; assert.ok(k > 1 && k < ESCENAS[d].numero, d); assert.equal(llama(d, k - .1), todos[antes], d); assert.equal(llama(d, k + .5), todos[despues], d); }
  for (const d of [23, 28]) assert.equal(llama(d, 1), todos[0]); for (const d of [35, 58]) assert.equal(llama(d, 1), todos[1]);
});
test("todas las formas de Rafi tienen los mismos puntos y apoyan en el piso", () => {
  for (const [n, f] of Object.entries(FORMAS)) { assert.equal(f.length, 96, n); assert.deepEqual(f[0], [0, 0]); assert.ok(f.every(([x, y]) => Math.abs(x) < .8 && y < .02 && y > -2.2), n); }
});
test("el acabado de los objetos tiene la luz fija aunque giren, y no toca a Rafi", () => {
  const antes = globalThis.Path2D; globalThis.Path2D = class { constructor() { this.corridas = []; } addPath(p, m) { if (m) this.corrida = [m.e, m.f]; else this.corridas.push(p.corrida); } moveTo() {} lineTo() {} arc() {} rect() {} closePath() {} };
  try {
    const arma = (giro) => { const l = []; const c = conRelieve({ fillStyle: "#E53935", l, getTransform: () => ({ a: Math.cos(giro), b: Math.sin(giro), c: -Math.sin(giro), d: Math.cos(giro) }), fill: (p) => l.push(p?.corridas[0] || "base"), stroke() {}, beginPath() {}, arc() {}, save() {}, restore() {}, clip() {}, translate() {} }); return c; };
    const disco = (c) => { c.beginPath(); c.arc(0, 0, .1, 0, 7); c.fill(); return c.l; };
    for (const giro of [0, 1, 2.5]) { const [base, [x, y], brillo] = disco(arma(giro)), X = x * Math.cos(giro) - y * Math.sin(giro), Y = x * Math.sin(giro) + y * Math.cos(giro); assert.equal(base, "base"); assert.ok(brillo); assert.ok(X < 0 && Y < 0 && Math.abs(X / Y - .55 / .835) < 1e-6, giro); }
    const c = arma(0); liso(() => disco(c)); assert.deepEqual(c.l, ["base"]);
  } finally { globalThis.Path2D = antes; }
});
test("si el teléfono no puede con el 3D, la pieza avisa y la escena usa su dibujo", () => {
  assert.equal(pieza({ getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, "corona"), false); assert.equal(pieza({}, "bolo"), false);
});
test("las formas 3D se juntan de a un número, para que no se corten en ningún teléfono", () => {
  assert.doesNotMatch(lee("../ui/objetos-3d.js").replace(/v\.push\(\.\.\.G\[.*$/m, ""), /\.push\(\.\.\./);
});
test("el hielo se parte en trozos enteros, con grosor, que juntos forman a Rafi", () => {
  const T = trozos(); assert.ok(T.length >= 18 && T.length <= 30, String(T.length)); for (const t of T) { assert.ok(t.v.length % 27 === 0 && t.v.every(Number.isFinite)); let a = 9, b = -9; for (let i = 2; i < t.v.length; i += 9) { a = Math.min(a, t.v[i]); b = Math.max(b, t.v[i]); } assert.ok(b - a > .05, "tiene grosor"); }
  assert.equal(hielo({}, null, () => ({})), false, "sin 3D avisa, y la escena muestra a Rafi congelado en 2D");
});
