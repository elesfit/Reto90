import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
globalThis.Image ??= class { };
const { VISTAS, efectoVista, fraseVista, rafiVista, vistaRacha } = await import("../ui/vistas-racha.js");
const base = { estado: "encendida", racha: 9, mejor: 20, hoy: false, plan: true, hora: 10 };

test("cada momento de la racha tiene su vista", () => {
  const v = (x) => vistaRacha({ ...base, ...x });
  assert.deepEqual([9, 12, 18, 21].map((hora) => v({ hora })), ["manana", "tarde", "peligro", "ultima"]);
  assert.equal(v({ racha: 0, mejor: 0 }), "dormida"); assert.equal(v({ racha: 0 }), "cortada"); assert.equal(v({ racha: 0, hora: 19 }), "peligro"); assert.equal(v({ plan: false }), "descanso");
  assert.equal(v({ hoy: true, entrenado: true }), "hecho"); assert.equal(v({ hoy: true }), "sumado"); assert.equal(v({ estado: "escudo" }), "escudo"); assert.equal(v({ hoy: true, racha: 30 }), "hito"); assert.equal(v({ hoy: true, faltaCofre: 1 }), "cofre");
  assert.equal(v({ hoy: true, racha: 12, mejor: 12, antes: 11 }), "record"); assert.equal(v({ hoy: true, racha: 12, mejor: 12, antes: 0, entrenado: true }), "hecho", "la primera racha no es récord todos los días"); assert.equal(v({ terminado: true }), "final");
});
test("las vistas usan dibujos que existen, frases cortas y fondos con estilo", () => {
  const css = readFileSync(new URL("../ui/vistas-racha.css", import.meta.url), "utf8");
  for (const [id, v] of Object.entries(VISTAS)) {
    assert.ok(v.frases.length >= 2 && v.frases.every((f) => f.length <= 34), id); assert.notEqual(fraseVista(id, 0), fraseVista(id, 1)); assert.match(efectoVista(id), /vr-/); if (v.fondo) assert.ok(css.includes(`[data-vista=${v.fondo}]`), v.fondo);
    if (v.cara) for (const [, src] of rafiVista(id, { puesto: "gorra" }).matchAll(/src="([^"]+)"/g)) assert.ok(existsSync(new URL(`../${src}`, import.meta.url)), src);
  }
});
test("las caras con animación la usan solo sin prenda y quedan quietas con movimiento reducido", () => {
  for (const [id, a] of [["descanso", "calma"], ["tarde", "animo"], ["cofre", "sorpresa"]]) {
    const html = rafiVista(id); assert.match(html, new RegExp(`no-preference\\)" srcset="assets/rafi/anima-${a}\\.webp"`)); assert.ok(existsSync(new URL(`../assets/rafi/anima-${a}.webp`, import.meta.url)));
    assert.match(html, /<img class="vr-cara" src="ui\/rafaga\/fijas/); assert.doesNotMatch(rafiVista(id, { puesto: "gorra" }), /anima-/);
  }
});
test("con la racha cortada quedan las cenizas, y el aviso la muestra triste antes de apagarse", () => {
  const html = rafiVista("cortada", { puesto: "gorra" }); assert.match(html, /vr-ceniza"><img class="vr-cara" src="ui\/rafaga\/fijas\/dia-0\.webp"/); assert.match(html, /vr-humo/); assert.doesNotMatch(html, /rg-puesto/);
  assert.match(readFileSync(new URL("../ui/vistas-racha.js", import.meta.url), "utf8"), /vr-adios[^`]*imagen\("triste"/);
});
test("no quedan rayos girando en los premios", () => {
  for (const f of ["fiesta.css", "regalos.css", "cofres.css", "luz.css", "vistas-racha.css", "rafaga.js"]) assert.doesNotMatch(readFileSync(new URL(`../ui/${f}`, import.meta.url), "utf8"), /repeating-conic/, f);
});

test("una versión nueva se baja entera de la red, sin mezclarse con archivos viejos del navegador", () => {
  assert.match(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), /cache\.addAll\(SHELL\.map\(path => new Request\(path, \{ cache: "reload" \}\)\)\)/);
});
