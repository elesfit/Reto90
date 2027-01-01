import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
globalThis.Image ??= class { };
const { DIAS_CORONA, PODIO, REGALOS, abrirRegalo, estadoRegalos, leerRegalos, ponerPuesto, recuperarRegalos, sumarPodio } = await import("../ui/regalos.js");
const { PUESTOS } = await import("../ui/rafaga/puestos.js");
const { entremedio, trazado } = await import("../ui/camino.js");
const lee = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

test("doce regalos, uno por semana, y la 13 no anticipa nada", () => {
  assert.deepEqual(REGALOS.map((r) => r.n), Array.from({ length: 12 }, (_, i) => i + 1));
  const ids = [...REGALOS, ...PODIO].map((r) => r.id); assert.equal(new Set(ids).size, 14); assert.deepEqual([...ids].sort(), Object.keys(PUESTOS).sort());
  for (const id of ids) assert.ok(existsSync(new URL(`../assets/regalos/${id}.webp`, import.meta.url)), id);
});
test("se gana con la semana completa, queda para siempre y lo cerrado a medias no se abre", () => {
  const s = {}, pct = (n) => ({ 1: 100, 2: 99, 3: 40 })[n] || 0, e = () => estadoRegalos(s, pct, (n) => n === 2).map((x) => x.estado);
  assert.deepEqual(e().slice(0, 3), ["listo", "pasado", "cerrado"]); abrirRegalo(s, 1); abrirRegalo(s, 1); abrirRegalo(s, 13);
  assert.deepEqual(leerRegalos(s).abiertos, [1]); assert.equal(estadoRegalos(s, () => 0)[0].estado, "abierto");
});
test("Rafi solo usa lo ganado y los datos raros no rompen nada", () => {
  const s = {}; assert.equal(ponerPuesto(s, "vincha"), false); abrirRegalo(s, 1); assert.equal(ponerPuesto(s, "vincha"), true); assert.equal(leerRegalos(s).puesto, "vincha"); ponerPuesto(s, null); assert.equal(leerRegalos(s).puesto, null);
  assert.deepEqual(leerRegalos({ regalos: { abiertos: "x", podio: ["oro"], diasPodio: [0, 91, 2.5, 3, 3], puesto: "corona" } }), { abiertos: [], podio: [], diasPodio: [3], lugar: null, puesto: null });
});
test("en un celular nuevo lo ganado vuelve sin repetir aperturas ni pisar lo guardado", () => {
  const s = {}; recuperarRegalos(s, (n) => (n < 3 ? 100 : 0)); assert.deepEqual(leerRegalos(s).abiertos, [1, 2]); recuperarRegalos(s, () => 100); assert.deepEqual(leerRegalos(s).abiertos, [1, 2]);
});
test("podio: laureles al entrar y corona al sumar los días, sin contar dos veces el mismo", () => {
  const s = {}; assert.equal(sumarPodio(s, 4), "laurel"); assert.equal(sumarPodio(s, 4), null); assert.equal(sumarPodio(s, 0), null);
  const gano = Array.from({ length: DIAS_CORONA }, (_, i) => sumarPodio(s, 10 + i)); assert.deepEqual(gano.filter(Boolean), ["corona"]); assert.equal(gano.indexOf("corona"), DIAS_CORONA - 2); assert.equal(sumarPodio(s, 40), null);
});
test("los regalos no prometen plata, productos ni puntos", () => {
  assert.doesNotMatch(lee("../ui/regalos.js").replace(/\/\*[\s\S]*?\*\//g, ""), /descuento|\$\d|puntos|sorteo|premio en efectivo/i);
});
test("entre semanas hay entrenos y regalo sobre el camino, y Rafi solo donde no hay jefe", () => {
  const { paradas } = trazado(), e = entremedio(paradas); assert.equal(e.length, 12);
  for (const x of e) { const a = paradas[x.n - 1], b = paradas[x.n]; assert.ok(a.y < x.entrenos.y && x.entrenos.y + 50 <= x.regalo.y && x.regalo.y < b.y); if (b.jefe) assert.equal(x.rafi, null); else assert.ok(x.rafi.x > 10 && x.rafi.x < 90); }
});
test("la app guarda los regalos, los descarga sin conexión y los suelta al salir", () => {
  const sw = lee("../sw.js"), app = lee("../legacy-app.js"); for (const f of ["ui/regalos.js", "ui/regalos.css", "ui/rafaga/puestos.js"]) assert.ok(sw.includes(f), f); assert.match(lee("../index.html"), /ui\/regalos\.css/); assert.match(app, /removeEventListener\("click",tocarRegalo\)/);
});
