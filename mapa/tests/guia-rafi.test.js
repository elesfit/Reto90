import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEXTOS_GUIA, actuarGuia, T3 } from "../ui/guia-rafi.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("guia-rafi: textos aprobados intactos y exactamente 3 pantallas", () => {
  assert.equal(TEXTOS_GUIA.length, 3);
  assert.deepEqual(TEXTOS_GUIA[0], [
    "Hola, soy Rafi",
    "Te voy a acompañar los 90 días del reto. Te muestro lo básico en 3 pantallas.",
    "Empezar",
  ]);
  assert.deepEqual(TEXTOS_GUIA[1], [
    "Tu racha me enciende",
    "Los días de entreno, sumás cuando entrenás. Los de descanso, sumás si llegás a tu meta de pasos. Solo se corta si faltás a un día de entreno.",
    "Seguir",
  ]);
  assert.deepEqual(TEXTOS_GUIA[2], [
    "Todo empieza en Hoy",
    "Ahí ves tu entrenamiento, cargás tus pasos y marcás tu comida. ¿Tenés una duda? Con el botón de ayuda, arriba, le escribís a Leandro por WhatsApp.",
    "Ir a Hoy",
  ]);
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

  // Pantalla 3: mira primero hacia Hoy (abajo-izquierda) y luego hacia Ayuda (arriba-derecha).
  const p3Hoy = actuarGuia(2, 1.2);
  const p3Ayuda = actuarGuia(2, 3.3);
  assert.ok(p3Hoy.mira[0] < -0.5 && p3Hoy.mira[1] > 0.8, "mira a Hoy");
  assert.ok(p3Ayuda.mira[0] > 0.8 && p3Ayuda.mira[1] < -0.8, "mira a Ayuda");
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
