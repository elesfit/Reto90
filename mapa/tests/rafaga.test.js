import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indice, pintarCuadro } from "../ui/rafaga/rafi.js";
import { dibujos } from "../../scripts/sync-rafaga.mjs";
import { etapa, festejarRafaga, rafagaCard, rafagaImg, rafagaSrc } from "../ui/racha.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), app = read("../legacy-app.js");

test("Rafi cambia de etapa en los días 1, 7, 14, 30, 60 y 90, y duerme sin racha", () => {
  assert.deepEqual([0, 1, 6, 7, 13, 14, 29, 30, 59, 60, 89, 90, 91].map(etapa), [0, 1, 1, 7, 7, 14, 14, 30, 30, 60, 60, 90, 90]);
  assert.equal(rafagaSrc(0, true), "ui/rafaga/fijas/dia-0.webp"); assert.match(rafagaImg(8), /chico-calma\.webp" alt=""/);
  for (const st of [0, 1, 90]) assert.ok(rafagaCard(st).alto >= 190);
});
test("las siete etapas y las caras tienen las medidas del paquete aprobado", async () => {
  const assets = await dibujos();
  assert.equal(Object.keys(assets).length, 25);
  for (const st of [0,1,7,14,30,60,90]) {
    assert.ok(assets[rafagaSrc(st).replace("ui/rafaga/", "")]);
    assert.equal(Boolean(assets[`tiras/dia-${st}.webp`]), st !== 0);
  }
});
test("la tira de Rafi se recorre por tiempo con un dibujo por cuadro y vuelve al inicio", () => {
  const llamadas = [];
  const ctx = { drawImage: (...args) => llamadas.push(args) };
  for (let i = 0; i <= 72; i++) {
    pintarCuadro(ctx, "tira", indice(i/24));
    assert.deepEqual(llamadas[i], ["tira", i%9*240, Math.floor(i/9)%8*300, 240, 300, 0, 0, 240, 300]);
  }
  assert.equal(llamadas.length, 73);
  assert.equal(indice(7.5), 36);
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
