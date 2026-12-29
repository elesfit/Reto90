import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as rafi from "../ui/rafi.js";

const url = (r) => new URL(`../${r}`, import.meta.url);

test("rafi: están todas las imágenes fijas y el archivo de cuadros es válido", () => {
  for (const d of rafi.RAFI_ETAPAS) assert.ok(existsSync(url(rafi.rafiFijaSrc({ dia: d }))), `dia-${d}`);
  for (const c of rafi.RAFI_CARAS) assert.ok(existsSync(url(rafi.rafiFijaSrc({ cara: c }))), `cara-${c}`);
  for (const c of rafi.RAFI_CHICOS) assert.ok(existsSync(url(rafi.rafiFijaSrc({ cara: c, chico: true }))), `chico-${c}`);

  const datos = JSON.parse(readFileSync(url("ui/rafi/rafi-fuego.json"), "utf8"));
  assert.equal(datos.fps, 24);
  assert.equal(datos.cuadros.length, 72);
  for (const c of rafi.RAFI_CARAS) assert.ok(datos.expresiones[c], `expresión ${c}`);
});

test("rafi: etapas, rutas chicas/grandes y cálculo de cuadros", () => {
  assert.deepEqual([-1, 0, 1, 6, 7, 13, 14, 29, 30, 59, 60, 89, 90, 120].map(rafi.etapaRafi), [0, 0, 1, 1, 7, 7, 14, 14, 30, 30, 60, 60, 90, 90]);
  assert.equal(rafi.rafiFijaSrc({ dia: 12 }), "ui/rafi/fijas/dia-7.webp");
  assert.equal(rafi.rafiFijaSrc({ cara: "risa" }), "ui/rafi/fijas/cara-risa.webp");
  assert.equal(rafi.rafiFijaSrc({ cara: "guino", chico: true }), "ui/rafi/fijas/chico-calma.webp");
  assert.equal(rafi.rafiFijaSrc({ cara: "risa", chico: true }), "ui/rafi/fijas/chico-risa.webp");

  const datos = JSON.parse(readFileSync(url("ui/rafi/rafi-fuego.json"), "utf8"));
  rafi.establecerDatosRafi(datos);
  assert.equal(rafi.datosRafiListos(), true);

  const c0 = rafi.capasRafi(0, { cara: "calma", llama: 1 });
  const c3 = rafi.capasRafi(3, { cara: "calma", llama: 1 });
  assert.equal(c0.contorno, c3.contorno, "bucle exacto de 3 s");
  assert.ok(c0.brasas.length >= 6);
  assert.match(c0.cuerpo, /^translate\(/);
  assert.equal(rafi.capasRafi(0.5, { cara: "desconocida", llama: 0.42 }).expresion, datos.expresiones.calma);
});

test("rafi: no incluye el viejo rafiFuegoSVG y crearRafi devuelve null sin WebGL", () => {
  const src = readFileSync(url("ui/rafi.js"), "utf8");
  assert.doesNotMatch(src, /rafiFuegoSVG/);
  assert.equal("rafiFuegoSVG" in rafi, false);
  assert.equal(rafi.crearRafi(480), null);
});

test("rafi: crearRafi libera el contexto WebGL al llamar destruir()", () => {
  const prevDoc = globalThis.document;
  let lost = false, deletedProg = false, deletedBuf = false, shadersDeleted = 0;
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
    ARRAY_BUFFER: 5, STATIC_DRAW: 6, FLOAT: 7, COLOR_BUFFER_BIT: 8, TRIANGLES: 9,
    createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true,
    createProgram: () => ({}), attachShader() {}, bindAttribLocation() {}, linkProgram() {},
    getProgramParameter: () => true, useProgram() {}, createBuffer: () => ({}), bindBuffer() {},
    bufferData() {}, getAttribLocation: () => 0, enableVertexAttribArray() {}, vertexAttribPointer() {},
    getUniformLocation: () => ({}), viewport() {}, uniform2f() {},
    deleteBuffer() { deletedBuf = true; }, deleteProgram() { deletedProg = true; },
    deleteShader() { shadersDeleted += 1; },
    getExtension: (name) => name === "WEBGL_lose_context" ? { loseContext() { lost = true; } } : null,
  };
  const canvas = { width: 0, height: 0, getContext: (k) => (k === "webgl" ? gl : null) };
  globalThis.document = { createElement: () => canvas };
  try {
    const inst = rafi.crearRafi(320);
    assert.ok(inst);
    assert.equal(canvas.width, 320);
    assert.equal(canvas.height, 400);
    inst.destruir();
    assert.equal(lost, true);
    assert.equal(deletedProg, true);
    assert.equal(deletedBuf, true);
    assert.equal(shadersDeleted, 2);
    assert.equal(canvas.width, 0);
    assert.equal(canvas.height, 0);
  } finally {
    globalThis.document = prevDoc;
  }
});
