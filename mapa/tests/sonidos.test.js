import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { sonar, ponerSonidos, usarReproductorDePrueba } from "../ui/sonidos.js";

const reproducidos = [];
globalThis.document = { baseURI: "https://elesfit.com.ar/Reto90-staging/mapa/" };
usarReproductorDePrueba((url) => { reproducidos.push(url); return { play: () => Promise.resolve() }; });

test("cada sonido de la app tiene su archivo en mapa/sonidos", () => {
  for (const n of ["confirmar", "cambio", "aviso"]) assert.ok(existsSync(new URL(`../sonidos/${n}.ogg`, import.meta.url)), n);
});
test("suena con su archivo y se puede apagar", () => {
  ponerSonidos(true); assert.equal(sonar("confirmar"), true);
  assert.equal(reproducidos.at(-1), "https://elesfit.com.ar/Reto90-staging/mapa/sonidos/confirmar.ogg");
  ponerSonidos(false); const antes = reproducidos.length; assert.equal(sonar("cambio"), false); assert.equal(reproducidos.length, antes);
  ponerSonidos(true);
});
test("un nombre desconocido o un navegador que falla no rompen la app", () => {
  assert.equal(sonar("nada"), false);
  usarReproductorDePrueba(() => { throw new Error("sin audio"); }); assert.equal(sonar("aviso"), false);
  usarReproductorDePrueba((url) => { reproducidos.push(url); return { play: () => Promise.reject(new Error("toque")) }; }); assert.equal(sonar("aviso"), true);
});
test("los créditos de los sonidos están junto a los archivos", () => {
  const c = readFileSync(new URL("../sonidos/CREDITS.md", import.meta.url), "utf8");
  for (const f of ["confirmar", "cambio", "aviso"]) assert.match(c, new RegExp(f));
});
