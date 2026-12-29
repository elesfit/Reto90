import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { MOMENTOS, RECETAS, momentoDe } from "../data/recetas.js";
import { POSES, poseSrc } from "../ui/personajes.js";

const url = (r) => new URL(`../${r}`, import.meta.url), read = (r) => readFileSync(url(r), "utf8");

test("las diez recetas están completas y cada una tiene su foto", () => {
  assert.equal(RECETAS.length, 10); assert.equal(new Set(RECETAS.map((x) => x.id)).size, 10);
  for (const x of RECETAS) { assert.ok(x.nombre && x.preparacion && x.ingredientes.length > 2, x.id); assert.ok(existsSync(url(x.foto)), x.foto); assert.ok(MOMENTOS.some(([m]) => m === x.momento)); }
  assert.deepEqual([7, 13, 21, 1].map(momentoDe), ["desayuno", "almuerzo", "cena", "cena"]);
});
test("no quedan ni la lista de compras ni el PDF", () => {
  for (const f of ["index.html", "legacy-app.js", "sw.js"]) assert.doesNotMatch(read(f), /v-compras|data-go="compras"|guia-comidas-elesfit\.pdf/, f);
  assert.doesNotMatch(read("../index.html"), /lista de compras/i);
});
test("cada personaje tiene sus tres gestos y son dibujos sin código", () => {
  const usados = Object.entries(POSES).flatMap(([k, l]) => l.map((_, n) => poseSrc(k, n)));
  assert.equal(new Set(usados).size, 21); assert.equal(readdirSync(url("ui/poses")).length, 18);
  assert.deepEqual(usados.filter(s => s.endsWith(".webp")), ["calma","risa","guino"].map(c => `ui/rafaga/fijas/cara-${c}.webp`));
  for (const f of usados) assert.doesNotMatch(read(f), /<script|https?:\/\/(?!www\.w3\.org)|\son\w+=/i, f);
  assert.equal(poseSrc("fuego", 4), poseSrc("fuego", 1)); assert.match(poseSrc("otro"), /fuerza/);
});
