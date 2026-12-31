import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { abrirCofre, avanceCofres, COFRES, cofreSrc, estadoCofres, fondo, leerCofres, pista, recuperarCofres, retrato, titulo, usarPieza } from "../ui/cofres.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), estados = (s, m) => estadoCofres(s, m).map((c) => c.estado);

test("los cofres se ganan a los 7, 30, 60 y 90 días de la mejor racha y esperan a que los abran", () => {
  assert.deepEqual(COFRES.map((c) => c.dias), [7, 30, 60, 90]);
  assert.deepEqual(estados({}, 6), ["cerrado", "cerrado", "cerrado", "cerrado"]);
  assert.deepEqual(estados({}, 30), ["listo", "listo", "cerrado", "cerrado"]);
});
test("un cofre abierto no se cierra ni se pierde lo ganado", () => {
  const s = {}; abrirCofre(s, 7); abrirCofre(s, 7); abrirCofre(s, 8); assert.deepEqual(s.cofres.abiertos, [7]);
  assert.equal(usarPieza(s, "marco", 7), true); assert.equal(estados(s, 0)[0], "abierto"); assert.equal(leerCofres(s).marco, 7);
});
test("nada se usa sin haberlo ganado, y abrir no cambia el perfil", () => {
  const s = {}; abrirCofre(s, 30); assert.deepEqual(leerCofres(s), { abiertos: [30], marco: null, fondo: null, titulo: null });
  assert.equal(usarPieza(s, "marco", 90), false); assert.equal(usarPieza(s, "puntos", 30), false);
  assert.equal(usarPieza(s, "titulo", 30), true); assert.equal(usarPieza(s, "titulo", null), true); assert.equal(leerCofres(s).titulo, null);
});
test("un guardado raro o anterior no rompe ni regala premios", () => {
  for (const cofres of [undefined, null, 3, "x", { abiertos: "7" }, { abiertos: [5, "30", 1e9], marco: 90 }]) assert.deepEqual(leerCofres({ cofres }), { abiertos: [], marco: null, fondo: null, titulo: null });
  assert.equal(retrato("cara", null), "cara"); assert.equal(fondo("<b>"), ""); assert.equal(titulo(undefined), "");
});
test("al recuperar el avance en otro celular no se repite la ceremonia", () => {
  const nuevo = {}; recuperarCofres(nuevo, 31); assert.deepEqual(estados(nuevo, 31), ["abierto", "abierto", "cerrado", "cerrado"]);
  const propio = { cofres: { abiertos: [7], marco: 7 } }; recuperarCofres(propio, 61); assert.deepEqual(leerCofres(propio).abiertos, [7]);
});
test("la barra llega a cada cofre cuando corresponde", () => assert.deepEqual([0, 6, 7, 30, 45, 60, 90, 91].map(avanceCofres), [0, 0, 0, 33, 50, 67, 100, 100]));
test("los dibujos existen y cada estado se dice con palabras", () => {
  const html = pista({ cofres: { abiertos: [7] } }, 30) + COFRES.map((c) => retrato("", c.dias) + fondo(c.dias) + cofreSrc(c.dias, true)).join("");
  for (const [f] of html.matchAll(/assets\/[\w/-]+\.webp/g)) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  assert.match(html, /Abierto\. Ver lo que ganaste/); assert.match(html, /Listo para abrir/); assert.match(html, /Se gana a los 60 días de racha/);
});
test("racha, cierre de semana, cofre e insignia salen en ese orden y de a uno; los premios no salen del celular", () => {
  const app = read("../legacy-app.js");
  assert.match(app, /winQueue = \[.*semana:pasada.*fase:pasada.*\.\.\.nuevos\.filter\(x => !gradua \|\| x !== 90\)\.map\(cofre => \(\{cofre\}\)\), \.\.\.\(fresh\.length/); assert.match(app, /winQueue = \[\.\.\.\(gradua \? \[\{graduacion:true\}, \.\.\.nuevos\.filter\(x => x === 90\)/, "la graduación y su cofre van primero");
  assert.match(app, /if \(winsBusy\(\) \|\| winHeld\)/); assert.doesNotMatch(read("../data/account-backup.js") + read("../data/weekly-progress-sync.js"), /cofres/);
  assert.doesNotMatch(read("../ui/cofres.js"), /localStorage|fetch\(/);
});
test("los efectos se apagan con movimiento reducido", () => {
  const css = read("../ui/cofres.css"), i = css.indexOf("@media(prefers-reduced-motion:no-preference)");
  assert.ok(i > 0); assert.doesNotMatch(css.slice(0, i), /animation:/);
});
