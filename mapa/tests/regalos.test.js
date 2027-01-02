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

test("Rafi toma la forma de cada atuendo", async () => {
  const { existsSync } = await import("node:fs"); const { alturaDe, atrasSrc, moldear, puestaSrc, puestoEn } = await import("../ui/rafaga/puestos.js"); const sw = lee("../sw.js");
  for (const id of Object.keys(PUESTOS)) for (const src of [puestaSrc(id), atrasSrc(id)].filter(Boolean)) { assert.ok(existsSync(new URL("../" + src, import.meta.url)), src); assert.ok(sw.includes(src), src); }
  // Lo rígido no se dobla; la tela sí.
  for (const id of ["gorra", "casco", "vikingo", "corona", "cabezal", "astronauta"]) assert.equal(PUESTOS[id].flex, 0, id);
  for (const id of ["vincha", "panuelo", "gorro"]) assert.ok(PUESTOS[id].flex > 0, id);
  // Con gorra, gorro, casco y casco medieval la llama no se ve; con vincha, corona y cabezal sale por arriba.
  for (const id of ["gorra", "gorro", "casco", "vikingo"]) { assert.ok(PUESTOS[id].tapa < 0, id); assert.equal(PUESTOS[id].sale, undefined); }
  for (const id of ["vincha", "panuelo", "corona", "cabezal", "auriculares"]) { assert.equal(PUESTOS[id].tapa, undefined); const [, ancho] = moldear(id, PUESTOS[id].sale[0] - .1, 0, 1.3); assert.ok(ancho * 1.3 <= PUESTOS[id].sale[1] + .001, id); for (const punta of [-1.45, -2.46]) assert.ok(Math.abs(alturaDe(id, PUESTOS[id].punta[1], punta) - punta) < .001, id); assert.ok(PUESTOS[id].punta[1] >= -2, "la llama no se estira: " + id); }
  // El cabezal de boxeo tiene un hueco a cada lado de la correa: sale una lengua por cada uno.
  assert.ok(PUESTOS.cabezal.bocas[0][0] < 0 && PUESTOS.cabezal.bocas[1][0] > 0);
  // En el casco de astronauta entra toda la llama, hasta la más alta.
  assert.ok(Math.abs(alturaDe("astronauta", -1.55, -2.62) + 2.62) < .001); assert.ok(PUESTOS.astronauta.dentro);
  // Donde apoya la prenda, el cuerpo queda del mismo ancho aunque la llama se mueva.
  for (const medio of [.8, 1, 1.3]) assert.ok(Math.abs(moldear("gorra", -.3, .2, medio)[1] * medio - 1.3) < .001);
  // Los lentes, las antiparras y el laurel no cambian a Rafi.
  for (const id of ["lentes", "anteojos", "antiparras", "laurel"]) assert.deepEqual(moldear(id, -.5, .1, 1.2).slice(0, 2), [.1, 1]);
  assert.match(puestoEn("corona", "chico-calma"), /data-puesto="corona" data-dibujo="chico-calma"/); assert.equal(puestoEn(null, "chico-calma"), ""); assert.equal(puestoEn("corona", "chico-dia-0"), "");
});

test("la animación de inicio no se repite en los logros", () => {
  const racha = lee("../ui/rafaga.js"); assert.doesNotMatch(racha, /rf-bola|rf-onda|rf-destello|rotate\(\$\{giro/); assert.doesNotMatch(racha, /rf-aro/, "Rafi festeja sin un aro alrededor");
  for (const f of ["../ui/rafaga.js", "../ui/racha.js", "../ui/regalos.js", "../ui/cofres.js", "../ui/cierres.js", "../ui/graduacion.js", "../ui/fiesta.js", "../legacy-app.js"]) assert.doesNotMatch(lee(f), /boot-intro/, f);
});

test("los regalos viajan con la cuenta y nunca se pierden", async () => {
  const { juntarConCuenta, paraLaCuenta } = await import("../ui/regalos.js");
  const cuenta = { guardado: true, abiertos: [1, 2], podio: ["laurel"], diasPodio: [9], cofres: [7], puesto: "gorra" };
  // Celular nuevo: llega todo, con lo que Rafi llevaba puesto.
  const nuevo = {}; assert.equal(juntarConCuenta(nuevo, cuenta), false); assert.deepEqual(paraLaCuenta(nuevo), { abiertos: [1, 2], podio: ["laurel"], diasPodio: [9], cofres: [7], puesto: "gorra" });
  // Con algo sin mandar, gana lo elegido en este celular y se suma lo de la cuenta.
  const viejo = { regalos: { abiertos: [1, 3], podio: [], diasPodio: [10], puesto: "lentes" }, cofres: { abiertos: [30], marco: 30 } };
  assert.equal(juntarConCuenta(viejo, cuenta, true), true); assert.deepEqual(paraLaCuenta(viejo), { abiertos: [1, 2, 3], podio: ["laurel"], diasPodio: [9, 10], cofres: [7, 30], puesto: "lentes" }); assert.equal(viejo.cofres.marco, 30);
  // Cuenta vacía: no borra nada de lo que ya estaba.
  const solo = { regalos: { abiertos: [1], puesto: "vincha" } }; assert.equal(juntarConCuenta(solo, { guardado: false, abiertos: [], podio: [], diasPodio: [], cofres: [], puesto: null }), true); assert.equal(paraLaCuenta(solo).puesto, "vincha");
  // El servidor conoce las mismas prendas.
  const srv = lee("../../backend/lib/premios-service.js"); for (const id of Object.keys(PUESTOS)) assert.ok(srv.includes(`"${id}"`), id);
});
