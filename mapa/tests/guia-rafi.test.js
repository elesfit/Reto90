import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECORRIDOS } from "../ui/recorridos.js";
import { PASOS_GUIA, actuarGuia, ubicarGlobo } from "../ui/guia-rafi.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("guia-rafi: una bienvenida y seis pasos sobre las pantallas reales, con textos cortos", () => {
  assert.equal(PASOS_GUIA.length, 7);
  assert.match(PASOS_GUIA[0].texto, /6 pasos/);
  assert.deepEqual(PASOS_GUIA.map((p) => p.vista), ["inicio", "inicio", "inicio", "semana", "reto", "comunidad", "progreso"]);
  const html = read("index.html"), focos = PASOS_GUIA.slice(1).map((p) => p.foco);
  for (const f of focos) assert.match(html, new RegExp(f.startsWith("#") ? `id="${f.slice(1)}"` : `<button data-v="${f.match(/data-v="(.+?)"/)[1]}"`), f);
  for (const p of PASOS_GUIA) assert.ok(p.titulo.length <= 32 && p.texto.length <= 150, p.titulo);
  assert.match(PASOS_GUIA.at(-1).texto, /«Mi cuenta».*«Ayuda»/);
  assert.equal(PASOS_GUIA.at(-1).boton, "Ir a Hoy");
});

test("guia-rafi: se asoma, mira lo que explica y se enciende con la racha", () => {
  const inicio = actuarGuia("calma", 0), medio = actuarGuia("calma", 2, [0.6, 0.9]);
  assert.ok(inicio.y > 250 && inicio.cara === "cerrados");
  assert.ok(Math.abs(medio.y) < 5);
  assert.ok(medio.mira[0] > 0.5 && medio.mira[1] > 0.8, "mira hacia el foco");
  assert.equal(actuarGuia("risa", 2).cara, "risa");
  const gris = actuarGuia("racha", 0.2), vivo = actuarGuia("racha", 2.5);
  assert.ok(gris.gris === 1 && gris.cara === "cerrados");
  assert.ok(vivo.gris === 0 && vivo.llama > 0.95 && vivo.cara === "risa");
});

test("guia-rafi: la tarjeta queda del lado libre y dentro de la pantalla", () => {
  const menu = { x: 80, y: 760, w: 70, h: 70 }, tarjeta = { x: 16, y: 300, w: 358, h: 150 };
  const a = ubicarGlobo(menu, 220, { h: 844 }, 0), b = ubicarGlobo(tarjeta, 220, { h: 844 }, 0);
  assert.ok(a.arriba + 220 <= menu.y && a.lado === "arriba");
  assert.ok(b.arriba >= 450 && b.arriba + 220 <= 844 && b.lado === "abajo");
  assert.equal(ubicarGlobo(tarjeta, 700, { h: 640 }, 0).arriba, 12);
  assert.ok(ubicarGlobo(null, 260, { h: 844 }, 180).arriba >= 180, "en la bienvenida queda lugar para Rafi");
});

test("recorridos: cada pantalla tiene pasos cortos sobre elementos que existen", () => {
  const fuentes = ["index.html", "legacy-app.js", "ui/comunidad.js", "ui/camino.js", "ui/cofres.js"].map(read).join("\n");
  assert.deepEqual(Object.keys(RECORRIDOS), ["inicio", "semana", "reto", "sumarse", "comunidad", "progreso", "todo", "racha", "perfil"]);
  for (const [v, { espera, pasos }] of Object.entries(RECORRIDOS)) {
    assert.ok(espera && pasos.length >= (v === "sumarse" ? 1 : 3) && pasos.length <= 5, v);
    for (const p of pasos) {
      assert.ok(p.titulo.length <= 26 && p.texto.length <= 130, p.titulo);
      for (const [, id] of p.foco.matchAll(/[#.]([\w-]+)/g)) assert.ok(fuentes.includes(id), `${v}: ${id}`);
    }
  }
  assert.match(read("sw.js"), /ui\/recorridos\.js/);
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
  assert.match(css, /\.gr-ir\{[^}]*background:#A13036/);
  assert.match(css, /Oswald/);
  assert.match(css, /Poppins/);
  assert.match(css, /\.gr-texto\{[^}]*overflow-y:auto/);
  assert.doesNotMatch(css, /filter|blur|drop-shadow/i);
});
