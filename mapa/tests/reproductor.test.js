import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const html = read("../index.html"), app = read("../legacy-app.js"), js = read("../ui/reproductor.js"), css = read("../ui/reproductor.css");

test("la pantalla de entrenamiento se carga en la app", () => {
  assert.match(html, /<link rel="stylesheet" href="ui\/reproductor.css">/);
  assert.match(html, /<script src="ui\/reproductor.js" defer><\/script>/);
});
test("no guarda por su cuenta: usa los campos y el tilde de la lista", () => {
  assert.doesNotMatch(js, /localStorage|indexedDB|firestore|S\.sets|S\.L/);
  assert.match(js, /dispatchEvent\(new Event\("input", \{ bubbles: true \}\)\)/);
  assert.match(js, /\$\("\.set-done", row\)\.click\(\)/);
});
test("solo se abre en sesiones que se pueden cargar", () => {
  assert.match(app, /data-editable="\$\{canTrain\(n,i\)\?1:0\}"/);
  assert.match(js, /\.tr-ses\[data-editable="1"\]/);
});
test("los kilos son opcionales: cero se guarda vacío", () => {
  assert.match(js, /values\.kg > 0 \? String\(values\.kg\) : ""/);
});
test("el festejo de la racha espera a que se cierre el ejercicio", () => {
  assert.match(css, /body\.pl-on \.streak-cel\{display:none!important\}/);
});
