import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ESCENAS } from "../ui/escenas-racha.js";

test("cada escena de racha termina después de mostrar el número y se dibuja entera sin fallar", () => {
  const grad = { addColorStop() {} }, c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k.startsWith("create") ? (...n) => { assert.ok(n.every(Number.isFinite), k); return grad; } : (...n) => { assert.ok(n.every((x) => typeof x !== "number" || Number.isFinite(x)), String(k)); }, set: (o, k, v) => { o[k] = v; return true; } });
  for (const [dia, e] of Object.entries(ESCENAS)) {
    assert.ok(+dia >= 1 && +dia <= 90 && e.nombre && e.numero < e.dura && e.dura <= 6, dia); let veces = 0;
    for (let t = 0; t < 12; t += .04) e.pinta({ c, t, ancho: 1.1, arriba: 1.3, abajo: 1, golpe() {}, clip: (n, ...m) => { assert.ok(e.clips.includes(n), `${dia} usa ${n} sin pedirlo`); assert.ok(m.every(Number.isFinite), `${dia} ${t} video`); }, fx: (...n) => assert.ok(n.slice(0, 6).every(Number.isFinite), `${dia} ${t} efecto`), rafi: (r) => { veces++; for (const k of ["y", "tam", "sx", "sy", "llama", "luz"]) assert.ok(r[k] === undefined || Number.isFinite(r[k]), `${dia} ${t} ${k}`); assert.ok(r.sx > .5 && r.sy > .5 && ["calma", "medio", "cerrados", "guino", "risa", "decidido", "sorpresa"].includes(r.cara)); } });
    assert.ok(veces > 290, "Rafi está en todos los cuadros");
  }
});
test("la primera semana tiene tres escenas y funcionan sin conexión", () => {
  assert.deepEqual(Object.keys(ESCENAS), ["1", "3", "7"]); const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8"); for (const f of ["escenas-racha", "efectos-energia"]) assert.ok(sw.includes(`"./ui/${f}.js"`), f);
  for (const e of Object.values(ESCENAS)) for (const f of e.clips) assert.ok(sw.includes(`"./assets/racha/${f}.webp"`), f);
});
