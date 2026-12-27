import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dibujos } from "../../scripts/sync-rafaga.mjs";
import { etapa, festejarRafaga, rafagaCard, rafagaImg, rafagaSrc } from "../ui/racha.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), app = read("../legacy-app.js");

test("Ráfaga cambia de etapa en los días 1, 7, 14, 30, 60 y 90, y duerme sin racha", () => {
  assert.deepEqual([0, 1, 6, 7, 13, 14, 29, 30, 59, 60, 89, 90, 91].map(etapa), [0, 1, 1, 7, 7, 14, 14, 30, 30, 60, 60, 90, 90]);
  assert.equal(rafagaSrc(0, true), "ui/rafaga/dia-0-chica.svg"); assert.match(rafagaImg(8), /dia-7-chica\.svg" alt=""/);
  for (const st of [0, 1, 90]) assert.ok(rafagaCard(st).alto >= 190);
});
test("los dibujos quietos son los mismos que usa la animación", async () => {
  for (const [name, svg] of Object.entries(await dibujos())) assert.equal(read(`../ui/rafaga/${name}`), svg, `${name}: correr node scripts/sync-rafaga.mjs`);
});
test("la racha se ve igual en toda la app y hay festejo simple si el celular no soporta el nuevo", () => {
  assert.equal(festejarRafaga({ st: 1, days: [] }), null);
  assert.match(app, /if \(streakCelClose\) return;[\s\S]{0,160}el\.className = "streak-cel"/);
  assert.match(app, /dataset\.etapa !== String\(etapa\(st\)\)/); assert.match(app, /flame:rafagaCard\(o\.st\)/);
  assert.doesNotMatch(app + read("../ui/luz.css") + read("../index.html"), /ef-fire|fuego-1/);
});
test("solo colores de la marca y nada externo", () => {
  const js = read("../ui/rafaga.js"); assert.doesNotMatch(js, /https?:\/\/(?!www\.w3\.org)|fetch\(|localStorage/);
});
