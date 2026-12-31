import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const html = read("../index.html"), app = read("../legacy-app.js"), css = read("../ui/simple.css"), player = read("../ui/reproductor.js");

test("la bienvenida va en cinco pasos, sin la foto de Leandro y con los mismos campos", () => {
  const w = html.slice(html.indexOf('id="welcome"'), html.indexOf('id="w-go"'));
  assert.equal((w.match(/class="w-step[ "]/g) || []).length, 5);
  for (const id of ["w-name", "w-dias", "w-grupo"]) assert.ok(w.includes(`id="${id}"`), id);
  assert.match(w, /data-seg="lugar"/);
  assert.match(css, /\.welcome::before\{[^}]*stock-rack\.webp/);
  assert.doesNotMatch(css, /leandro-/);
});
test("cargar pasos abre solo el día, no la semana entera", () => {
  assert.match(app, /if\(!plugin\)\{openDay\(t\.n,t\.i\);return;\}/);
  assert.match(app, /showSheet\("day"/);
  assert.match(app, /data-act="add-steps"/);
});
test("el control muestra tres partes y cuánto falta", () => {
  for (const t of ["Cuerpo", "Pruebas de fuerza", "Fotos"]) assert.ok(app.includes(`"${t}", \``), t);
  assert.match(app, /datos cargados/);
});
test("el cierre muestra el resumen antes del festejo de la racha", () => {
  const f = player.slice(player.indexOf("function finish()"), player.indexOf("Abrir y cerrar"));
  assert.doesNotMatch(f, /streak-cel/);
  assert.match(f, /"récord", "récords"/);
});
test("los colores nuevos son de la marca", () => {
  assert.doesNotMatch(css, /#5BC98A|#E8B04B|green|gold|yellow/i);
});
test("la técnica no queda tapada por «Empezar» y se puede volver a la serie", () => {
  assert.match(css, /details\.tech\[open\]\) \.tr-start\{position:static\}/);
  assert.match(app, /t\.scrollIntoView\(\{behavior:"smooth", block:"start"\}\)/);
  assert.match(player, /Volver a la serie/);
});
test("la medalla de fase usa el promedio y sale al cierre de la fase", () => {
  const won = new Function(`return ${app.match(/const phaseWon = (.+);/)[1]}`)();
  assert.equal(won([100, 100, 40, 100], true), true, "una semana floja no la quita");
  assert.equal(won([80, 80, 80, 80], false), true);
  assert.equal(won([100, 100, 100, 20], false), false, "no sale antes de cerrar la fase");
  assert.equal(won([100, 100, 100, 20], true), true, "promedio justo de 80 al terminar");
  assert.equal(won([100, 80, 60, 75], true), false, "promedio menor a 80");
  assert.doesNotMatch(app, /80% o más en cada semana/);
});
test("los términos finales no tienen textos de prueba", () => {
  const legal = readFileSync(new URL("../legal.html", import.meta.url), "utf8");
  assert.doesNotMatch(legal, /borrador|para aprobar|staging|ficticio|DECIDIR|nota legal|no procesa cobros|formulario corto en la app/i);
  for (const t of ["Factura C", "Órgano de Control", "10 de febrero de 2027"]) assert.ok(legal.includes(t), t);
  // Decisión de Leandro (29/12): el domicilio particular no se publica. Falta confirmar uno comercial.
  assert.doesNotMatch(legal, /con domicilio en|Parque San Mart/); assert.match(legal, /Domicilio comercial pendiente de confirmación/);
});
