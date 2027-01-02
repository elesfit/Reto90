import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ESCENAS, colorea } from "../ui/escenas-racha.js";
import { COLOR, FORMAS } from "../ui/rafi-plano.js";

const lee = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
test("cada escena de racha termina después de mostrar el número y se dibuja entera sin fallar", () => {
  for (const [dia, e] of Object.entries(ESCENAS)) {
    let trazos = 0, abiertos = 0, t = 0;
    const c = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : (...n) => { if (k === "save") abiertos++; if (k === "restore") abiertos--; if (k === "fill") trazos++; assert.ok(n.every((x) => typeof x !== "number" || Number.isFinite(x)), `${dia} ${t} ${String(k)}`); if (k === "arc") assert.ok(n[2] >= 0, `${dia} ${t} radio`); if (k === "ellipse") assert.ok(n[2] >= 0 && n[3] >= 0, `${dia} ${t} radio`); }, set: (o, k, v) => { assert.ok(!String(v).includes("undefined") && !Number.isNaN(v), `${dia} ${t} ${String(k)}`); o[k] = v; return true; } });
    assert.ok(+dia >= 1 && +dia <= 90 && e.nombre && e.numero < e.dura && e.dura <= 6, dia);
    for (; t < 12; t += .02) { trazos = 0; colorea(+dia, t); e.pinta({ c, t, ancho: 1.1, arriba: 1.3, abajo: 1, golpe() {} }); assert.equal(abiertos, 0, `${dia} ${t}`); assert.ok(trazos > 2, `${dia} ${t}: Rafi está en todos los cuadros`); }
  }
});
test("las trece semanas tienen tres escenas cada una, en 2D, sin imágenes y sin conexión", () => {
  assert.deepEqual(Object.keys(ESCENAS), ["1", "3", "7", "9", "11", "14", "16", "18", "21", "23", "25", "28", "30", "32", "35", "37", "39", "42", "44", "46", "49", "51", "53", "56", "58", "60", "63", "65", "67", "70", "72", "75", "77", "79", "81", "84", "86", "88", "90"]); const sw = lee("../sw.js");
  for (const f of ["escenas-racha", "escenas-racha-2", "escenas-racha-3", "racha-piezas", "rafi-plano"]) { assert.ok(sw.includes(`"./ui/${f}.js"`), f); assert.doesNotMatch(lee(`../ui/${f}.js`), /drawImage|new Image|\.webp|webgl|Gradient/i, f); }
});
test("la llama cambia de color con la racha y lo estrena en vivo el día que llega", () => {
  const llama = (d, t) => { colorea(d, t); return COLOR.rojo; }, tono = [28, 32, 63, 77].map((d) => llama(d, 0)), todos = [...tono, llama(90, 9)]; assert.equal(new Set(todos).size, 5);
  for (const [d, antes, despues] of [[30, 0, 1], [60, 1, 2], [75, 2, 3], [90, 3, 4]]) { const k = ESCENAS[d].cambia; assert.ok(k > 1 && k < ESCENAS[d].numero, d); assert.equal(llama(d, k - .1), todos[antes], d); assert.equal(llama(d, k + .5), todos[despues], d); }
  for (const d of [23, 28]) assert.equal(llama(d, 1), todos[0]); for (const d of [35, 58]) assert.equal(llama(d, 1), todos[1]);
});
test("todas las formas de Rafi tienen los mismos puntos y apoyan en el piso", () => {
  for (const [n, f] of Object.entries(FORMAS)) { assert.equal(f.length, 96, n); assert.deepEqual(f[0], [0, 0]); assert.ok(f.every(([x, y]) => Math.abs(x) < .8 && y < .02 && y > -2.2), n); }
});
