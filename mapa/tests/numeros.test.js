import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rollPlan } from "../ui/numeros.js";
const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");

test("números: la primera vez giran todas las cifras y terminan en el valor real", () => {
  const p = rollPlan(undefined, "8.050");
  assert.equal(p.map((x) => x.c).join(""), "8.050");
  assert.deepEqual(p.filter((x) => x.to !== undefined).map((x) => x.to % 10), [8, 0, 5, 0]);
});
test("números: al cambiar giran solo las cifras distintas, siempre hacia adelante", () => {
  const p = rollPlan("9.900", "10.100"), d = p.filter((x) => x.to !== undefined);
  assert.equal(p.map((x) => x.c).join(""), "10.100");
  assert.ok(d.every((x) => x.to > x.from && x.to < 20));
  assert.deepEqual(d.map((x) => x.place), [4, 3, 2]);
});
test("insignia ganada: se puede compartir, sin datos personales en la imagen", () => {
  const f = app.slice(app.indexOf("async function shareBadge"), app.indexOf("const nativeShare"));
  assert.match(app, /id="sc-share">Compartir</);
  assert.doesNotMatch(f, /S\.name|S\.c\b|peso|furl|me-img/);
});
