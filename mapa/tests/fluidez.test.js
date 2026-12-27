import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const js = readFileSync(new URL("../ui/fluidez.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../ui/fluidez.css", import.meta.url), "utf8");

test("la capa de fluidez se carga en la app", () => {
  assert.match(html, /<link rel="stylesheet" href="ui\/fluidez.css">/);
  assert.match(html, /<script src="ui\/fluidez.js" defer><\/script>/);
});

test("deslizar solo recorre Hoy, Reto, Comunidad y Progreso, nunca dentro de la hoja", () => {
  assert.match(js, /ORDER = \["v-inicio", "v-reto", "v-comunidad", "v-progreso"\]/);
  assert.match(js, /document\.querySelector\("\.sheet\.on"\)/);
  assert.match(js, /\.sheet,#v-anatomia,\.nav/);
});

test("la hoja se cierra con el mismo fondo que ya la cerraba", () => {
  assert.match(js, /if \(dy > 120\) bg\.click\(\)/);
});

test("respeta reducir movimiento", () => {
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
});
