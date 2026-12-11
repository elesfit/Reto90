import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
const proto = readFileSync(new URL("../prototipos/recorrido-sprites.html", import.meta.url), "utf8");
const prueba = readFileSync(new URL("../../native/prueba/prueba-entry.js", import.meta.url), "utf8");

test("Reto 90 monta el mapa con personajes arriba y deja el camino de 13 semanas", () => {
  assert.match(app, /f\.src = "prototipos\/recorrido-sprites\.html\?modo=app"/);
  assert.match(app, /intro\.after\(f\)/);
  assert.doesNotMatch(app, /con-mapa-nuevo/, "la app oficial no oculta el camino");
  // La app de prueba muestra lo mismo que la oficial: no monta un mapa propio.
  assert.doesNotMatch(prueba, /createElement\("iframe"\)|con-mapa-nuevo/);
});

test("el mapa solo lee el progreso y usa las reglas de la app", () => {
  const bridge = app.slice(app.indexOf("function mountHeroMap"), app.indexOf("function refreshHeroMap"));
  assert.doesNotMatch(bridge, /save\(|S\.w\[[^\]]+\]\s*=|localStorage\.setItem/);
  assert.match(bridge, /weekDone\(n\)\{ return !disposed&&isCurrentSession\(\)&&weekPct\(\+n\) === 100; \}/);
  assert.match(bridge, /load\(\)\{ return disposed\|\|!isCurrentSession\(\)\?\{w:\{\}\}/);
  assert.match(bridge, /need\(n\)\{ return routineSlots\(\+n\)\.filter\(x => !x\.opt\)\.length; \}/);
  assert.match(proto, /APP&&typeof APP\.weekDone==="function"/);
  assert.match(proto, /`\$\{R\.ses\[w\]\|\|0\}\/\$\{needOf\(w\)\}`/);
});

test("en la app no aparecen controles de demostración", () => {
  assert.match(proto, /function bootApp\(\)\{\["sim","note"\]\.forEach/);
  // «Marcar hoy como cumplido (demo)» existe solo en el modo ejemplo, no en el detalle de la app.
  const real = proto.slice(proto.indexOf("function detailReal"), proto.indexOf("function setReal"));
  assert.doesNotMatch(real, /\(demo\)/);
  assert.match(proto, /html\.en-app \.pick \.win>\.wt\{display:block\}/);
});

test("el mapa cuenta 90 días, como el resto de la app, y no corta textos en el borde", () => {
  assert.doesNotMatch(proto, /\/91/, "el reto dura 90 días (1/2 al 1/5)");
  assert.match(proto, /\$\{ok\}\/90/);
  assert.match(proto, /a<=Math\.min\(today,89\)/);
  assert.match(proto, /today>89\?"Cierre del reto"/);
  assert.match(proto, /\.map\{[^}]*mask-image:linear-gradient\(90deg,transparent/);
  assert.match(proto, /function clipLabs\(\)/);
  assert.match(proto, /\.lab\.cut\{visibility:hidden;animation:none\}/, "la etiqueta que titila no reaparece cortada");
});
