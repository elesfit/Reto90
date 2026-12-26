import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { frame, fitSize, DISENOS, FONDOS, HANDLE } from "../ui/compartir.js";
const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8"), mod = readFileSync(new URL("../ui/compartir.js", import.meta.url), "utf8");

test("foto propia: cubre siempre el fondo entero, con cualquier tamaño, zoom o arrastre", () => {
  for (const [w, h] of [[4000, 3000], [3000, 4000], [500, 500], [1080, 1920]]) for (const zoom of [0.2, 1, 2.5, 9]) for (const x of [-9999, 0, 9999]) {
    const f = frame(w, h, { zoom, x, y: x }); assert.ok(f.zoom >= 1 && f.zoom <= 4);
    assert.ok(f.dx <= 0.01 && f.dy <= 0.01 && f.dx + f.dw >= 1079.99 && f.dy + f.dh >= 1919.99, `${w}x${h} ${zoom} ${x}`);
  }
});
test("los textos se achican para entrar en el ancho", () => { assert.equal(fitSize((s) => s * 5, 900, 400), 180); assert.equal(fitSize((s) => s, 900, 400), 400); });
test("cada logro tiene diseños para elegir y fondos que existen", () => {
  for (const k of ["entreno", "racha", "progreso", "insignia"]) assert.ok(DISENOS[k].length >= 3);
  for (const [, , src] of FONDOS) if (src) assert.ok(readFileSync(new URL("../" + src, import.meta.url)).length > 0);
});
test("privacidad: la foto no sale del celular y no van datos personales", () => {
  assert.doesNotMatch(mod, /fetch\(|XMLHttpRequest|localStorage|indexedDB|sendBeacon/);
  const f = app.slice(app.indexOf("function shareDays"), app.indexOf("const nativeShare"));
  assert.doesNotMatch(f, /S\.name|S\.c\b|S\.f\b|\.pw\b|furl|me-img/);
  assert.equal(HANDLE, "@elesfit.ar"); assert.match(mod, /Mencioná a/);
});
