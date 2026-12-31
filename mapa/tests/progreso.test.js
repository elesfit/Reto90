import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scale, guias } from "../ui/progreso.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const app = read("../legacy-app.js"), html = read("../index.html"), com = read("../ui/comunidad.js"), css = read("../ui/progreso.css");
const summary = app.slice(app.indexOf("async function progSummary"), app.indexOf("function progDay"));

test("curva: más alto es arriba y la meta entra en el dibujo", () => {
  const y = scale([84, 82], 0); assert.ok(y(84) < y(82));
  const g = scale([4000, 6000], 9000); assert.ok(g(9000) < g(6000) && g(9000) >= 0 && g(0) <= 200);
});
test("curva: un solo valor o valores iguales no rompen el dibujo", () => {
  assert.ok(Number.isFinite(scale([80], 0)(80))); assert.ok(Number.isFinite(scale([80, 80], 0)(80)));
});
test("Progreso conserva peso semanal, controles, calendario, adherencia y marcas", () => {
  for (const x of ["data-pw-week", "${controles}", "Tus 90 días", "${adher}", "${marcas}"]) assert.ok(summary.includes(x), x);
  assert.match(html, /ui\/progreso\.css/);
  assert.doesNotMatch(html + app, /data-prog=/, "mapa y logros viven en Reto");
  assert.match(html, /id="v-reto"[\s\S]*data-reto="ranking"[\s\S]*data-reto="mapa"[\s\S]*data-reto="logros"/);
});
test("Comunidad: el doble toque no saca la fuerza ni actúa sobre lo propio, y si falla vuelve atrás", () => {
  assert.match(com, /if \(!twice \|\| p\.mine\) return;\s*if \(p\.myReaction \|\| p\.myFuerza\) burst\(p\.id, p\.myReaction \|\| "fuerza"\); else void react\(p, "fuerza"\)/);
  assert.match(com, /catch \(e\) \{ put\(x, was\); repaint\(x\); throw e; \}/);
});
test("hojas nuevas sin verde ni amarillo", () => { assert.doesNotMatch(css, /green|gold|yellow|#0f0|#ff0/i); });

test("curva: medio kilo no ocupa toda la altura, y un cambio grande sí se nota", () => {
  const y = scale([84.5, 84], 0, 5); assert.ok(Math.abs(y(84.5) - y(84)) < 20);
  const g = scale([90, 80], 0, 5); assert.ok(Math.abs(g(90) - g(80)) > 65);
});
test("Progreso abre con cómo venís, los controles y la curva; después los 90 días", () => {
  const out = summary.slice(summary.lastIndexOf("return `"));
  const at = ["${adher}", "${controles}", 'id="pg-hero"', "${cons}", "${marcas}"].map((x) => out.indexOf(x));
  assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), String(at));
});

test("las guías de la curva son pocas, redondas y caen dentro del dibujo", () => {
  for (const [lo, hi] of [[77.5, 82.5], [60, 123], [4, 9], [79.2, 84.2], [40, 41]]) {
    const g = guias(lo, hi); assert.ok(g.length >= 1 && g.length <= 3, `${lo}-${hi}: ${g}`);
    assert.ok(g.every((v) => Number.isInteger(v) && v >= lo && v <= hi));
  }
});
