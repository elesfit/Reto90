import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kindLine, ago } from "../ui/comunidad.js";

test("comunidad: textos de lo compartido", () => {
  assert.equal(kindLine("entreno", "S3-E2"), "Completó el entreno 2 de la semana 3");
  assert.equal(kindLine("semana", "S5"), "Cerró la semana 5 completa");
  assert.equal(kindLine("racha", "R1"), "Lleva 1 día de racha");
  assert.equal(kindLine("racha", "R12"), "Lleva 12 días de racha");
  assert.equal(kindLine("mensaje", ""), "");
  const now = Date.parse("2027-02-10T12:00:00Z");
  assert.equal(ago("2027-02-10T11:59:30Z", now), "recién");
  assert.equal(ago("2027-02-10T11:15:00Z", now), "hace 45 min");
  assert.equal(ago("2027-02-09T11:00:00Z", now), "ayer");
});

test("comunidad: conectada en la app, escapa todo y no guarda nada local", () => {
  const ui = readFileSync(new URL("../ui/comunidad.js", import.meta.url), "utf8");
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(app, /import \{ mountCommunity \} from "\.\/ui\/comunidad\.js"/);
  assert.match(app, /if\(v==="comunidad"\)community\.refresh\(\)/);
  assert.match(html, /<section class="view" id="v-comunidad">[\s\S]*?<div id="cm-box"><\/div><\/section>/);
  // Todo lo que viene de otras personas pasa por esc(); sin localStorage ni innerHTML con datos crudos.
  assert.doesNotMatch(ui, /localStorage|sessionStorage/);
  assert.doesNotMatch(ui, /\$\{(?:p|k|x)\.(?:name|text|who|id)\}/);
  // El ejemplo está marcado y no se envía.
  assert.match(ui, /EJEMPLO · Así se va a ver/);
  assert.match(ui, /if \(st\.example\) \{ toast\("Es un ejemplo/);
});
