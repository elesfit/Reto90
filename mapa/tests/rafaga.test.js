import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { colorDe, etapas, indice, nivelDe, pintarCuadro } from "../ui/rafaga/rafi.js";
import { dibujos } from "../../scripts/sync-rafaga.mjs";
import { estadoRacha, etapa, festejarRafaga, nivelesRafi, rafagaCard, rafagaImg, rafagaSrc } from "../ui/racha.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), app = read("../legacy-app.js");

test("Rafi tiene diez niveles y duerme sin racha", () => {
  assert.deepEqual([0, 1, 2, 3, 6, 7, 13, 14, 20, 21, 29, 30, 59, 60, 74, 75, 89, 90, 91].map(nivelDe), [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10]);
  assert.equal(etapa(20), 14); assert.equal(rafagaSrc(0, true), "ui/rafaga/fijas/chico-dia-0.webp"); assert.match(rafagaImg(8), /chico-dia-7\.webp" alt=""/);
  for (const st of [0, 1, 90]) assert.ok(rafagaCard(st).alto >= 190);
});
test("los diez niveles y las caras tienen las medidas de siempre", async () => {
  const assets = await dibujos(); assert.equal(Object.keys(assets).length, 42);
  for (const st of etapas) { assert.ok(assets[`fijas/dia-${st}.webp`] && assets[`fijas/chico-dia-${st}.webp`]); assert.equal(Boolean(assets[`tiras/dia-${st}.webp`]), st !== 0); }
});
test("la llama es roja, azul a los 30, violeta a los 60, dorada a los 75 y galaxia a los 90", () => {
  assert.deepEqual([0, 29, 30, 59, 60, 74, 75, 89, 90].map(colorDe), ["", "", "azul", "azul", "violeta", "violeta", "dorado", "dorado", "galaxia"]);
  assert.equal(rafagaSrc(29), "ui/rafaga/fijas/dia-21.webp"); assert.equal(rafagaSrc(90, true), "ui/rafaga/fijas/chico-dia-90.webp"); assert.equal(rafagaSrc(90, false, "risa"), "ui/rafaga/fijas/cara-risa.webp", "el Rafi de siempre sigue rojo");
});
test("la lista de niveles marca el de hoy y guarda los que ya se vieron", () => {
  const html = nivelesRafi(2, 8); assert.equal(html.match(/<li/g).length, 10); assert.equal(html.match(/class="falta"/g).length, 6); assert.match(html, /class="hoy" aria-current="true"><img src="ui\/rafaga\/fijas\/chico-dia-1\.webp"/);
});
test("la racha se ve apagada, encendida, en peligro o cuidada por el Escudo", () => {
  const base = { racha: 4, reservas: [null, null, null], pos: 9, cuentaDesde: () => false, hoyFalta: true, hora: 17 };
  assert.equal(estadoRacha({ ...base, racha: 0 }).estado, "apagada"); assert.equal(estadoRacha(base).estado, "encendida");
  assert.equal(estadoRacha({ ...base, hora: 18 }).estado, "peligro"); assert.equal(estadoRacha({ ...base, hora: 22, hoyFalta: false }).estado, "encendida");
  assert.deepEqual(estadoRacha({ ...base, reservas: [7, null, null] }), { estado: "escudo", dia: 7 });
  assert.equal(estadoRacha({ ...base, reservas: [7, null, null], cuentaDesde: () => true }).estado, "encendida");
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
  assert.match(app, /if \(streakCelClose\) \{[^\n]*return; \}[\s\S]{0,160}el\.className = "streak-cel"/);
  assert.match(app, /`\$\{etapa\(st\)\}\$\{lleva \|\| ""\}`/); assert.match(app, /flame:rafagaCard\(st\)/);
  assert.doesNotMatch(app + read("../ui/luz.css") + read("../index.html"), /ef-fire|fuego-1/);
});
test("solo colores de la marca y nada externo", () => {
  const js = read("../ui/rafaga.js"); assert.doesNotMatch(js, /https?:\/\/(?!www\.w3\.org)|fetch\(|localStorage/);
});
