import test from "node:test";
import assert from "node:assert/strict";
import { MINIMA, versionInstalada, hayQueAvisar } from "../ui/version-app.js";
const app = n => `Mozilla/5.0 (Linux; Android 15; wv) Chrome/140.0 Mobile Safari/537.36 ELESFIT-Android/${n}`;
test("lee la versión solo dentro de la app", () => {
  assert.equal(versionInstalada(app(27)), 27);
  assert.equal(versionInstalada("Mozilla/5.0 (Linux; Android 15) Chrome/140.0"), null);
});
test("avisa solo si la instalada es más vieja, y una vez por día después de cerrarlo", () => {
  assert.equal(hayQueAvisar({ ua: app(27), minima: 30, hoy: "a" }), true);
  assert.equal(hayQueAvisar({ ua: app(30), minima: 30, hoy: "a" }), false);
  assert.equal(hayQueAvisar({ ua: "Chrome/140.0", minima: 30, hoy: "a" }), false);
  assert.equal(hayQueAvisar({ ua: app(27), minima: 30, visto: "30|a", hoy: "a" }), false);
  assert.equal(hayQueAvisar({ ua: app(27), minima: 30, visto: "30|a", hoy: "b" }), true);
});
test("queda apagado hasta que haya un instalador publicado", () => assert.equal(MINIMA, 0));
