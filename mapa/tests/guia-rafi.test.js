import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXTOS_GUIA, actuarGuia, T3 } from "../ui/guia-rafi.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("guia-rafi: seis pasos que recorren las cinco pestañas, con textos cortos", () => {
  assert.equal(TEXTOS_GUIA.length, 6);
  assert.match(TEXTOS_GUIA[0][1], /6 pasos/);
  assert.deepEqual(TEXTOS_GUIA.map((x) => x[3]), [undefined, undefined, 0, 1, 2, 3]);
  const todo = TEXTOS_GUIA.map((x) => x[1]).join(" ");
  for (const nombre of ["Entrenar", "Reto", "Comunidad", "Progreso", "Mi cuenta", "Escribir a Leandro"]) assert.ok(todo.includes(nombre), nombre);
  for (const [titulo, texto] of TEXTOS_GUIA) assert.ok(titulo.length <= 32 && texto.length <= 180, titulo);
  assert.equal(TEXTOS_GUIA.at(-1)[2], "Ir a Hoy");
});

test("guia-rafi: movimientos y tiempos de las 3 pantallas", () => {
  // Pantalla 1: entra desde abajo con ojos cerrados y luego sonríe.
  const p1Inicio = actuarGuia(0, 0);
  const p1Medio = actuarGuia(0, 2.5);
  assert.ok(p1Inicio.y > 500 && p1Inicio.cara === "cerrados");
  assert.ok(Math.abs(p1Medio.y) < 10 && p1Medio.cara === "risa");

  // Pantalla 2: arranca gris con ojos cerrados, luego se enciende, crece y sonríe.
  const p2Gris = actuarGuia(1, 0.2);
  const p2Vivo = actuarGuia(1, 2.5);
  assert.equal(p2Gris.gris, 1);
  assert.equal(p2Gris.cara, "cerrados");
  assert.equal(p2Vivo.gris, 0);
  assert.ok(p2Vivo.llama > 0.95);
  assert.equal(p2Vivo.cara, "risa");

  // Desde el paso 3 mira la pestaña que explica; en el último, también Mi cuenta (arriba a la izquierda).
  assert.ok(actuarGuia(2, 1.2).mira[0] < -0.5 && actuarGuia(2, 1.2).mira[1] > 0.8, "mira a Hoy");
  assert.ok(actuarGuia(5, 1.2).mira[0] > 0.2, "mira a Comunidad");
  const cuenta = actuarGuia(5, 3.3);
  assert.ok(cuenta.mira[0] < -0.8 && cuenta.mira[1] < -0.8, "mira a Mi cuenta");
  assert.deepEqual(actuarGuia(2, 1.2).mira, actuarGuia(2, 1.2 + T3).mira, "bucle exacto de T3");
});

test("guia-rafi: integración con bienvenida, Mi cuenta, accesibilidad y botón principal bordó", () => {
  const html = read("index.html");
  const app = read("legacy-app.js");
  const css = read("ui/guia-rafi.css");
  const js = read("ui/guia-rafi.js");

  assert.match(html, /href="ui\/guia-rafi\.css"/);
  assert.match(html, /id="pf-guia-rafi"[^>]*><span>Ver la guía de Rafi<\/span>/);
  assert.match(app, /import \{ crearControladorGuia \} from "\.\/ui\/guia-rafi\.js"/);
  assert.match(app, /guiaRafi\?\.abierta\(\)/);
  assert.match(app, /#w-go/);
  assert.match(app, /#pf-guia-rafi/);
  assert.match(app, /saveGuideState/);
  assert.match(app, /getGuideState/);

  // Accesibilidad y liberación de WebGL.
  assert.match(js, /role", "dialog"/);
  assert.match(js, /aria-modal", "true"/);
  assert.match(js, /aria-labelledby", "gr-titulo"/);
  assert.match(js, /rafi\.destruir\?\.\(\)/);
  assert.match(js, /prefers-reduced-motion: reduce/);

  // Botón principal píldora bordó #A13036, Oswald + Poppins, y texto scrolleable con letra grande.
  assert.match(css, /\.gr-ir\{[^}]*border-radius:999px[^}]*background:#A13036/);
  assert.match(css, /Oswald/);
  assert.match(css, /Poppins/);
  assert.match(css, /\.gr-texto\{[^}]*overflow-y:auto/);
  assert.doesNotMatch(css, /filter|blur|drop-shadow/i);
});
