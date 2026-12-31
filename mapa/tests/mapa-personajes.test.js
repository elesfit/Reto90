import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { trazado, pasoEntre, FASES, JEFES, estrellas, vidaJefe, poseJefe } from "../ui/camino.js";
import { PERSONAJES, VENCIDO, fraseDe } from "../data/frases-mapa.js";
import { EFECTOS } from "../ui/sonidos.js";

const lee = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

test("un solo mapa: 13 paradas en orden y un jefe al cierre de cada fase", () => {
  const { paradas, bandas, alto } = trazado();
  assert.deepEqual(paradas.map((p) => p.n), Array.from({ length: 13 }, (_, i) => i + 1));
  paradas.reduce((a, b) => { assert.ok(b.y - a.y >= 90, `semana ${b.n} pegada a la anterior`); return b; });
  assert.ok(paradas.every((p) => p.x >= 20 && p.x <= 80) && alto > paradas.at(-1).y);
  assert.equal(bandas.length, 4);
  assert.deepEqual(FASES.map((f) => f.semanas.at(-1)), Object.keys(JEFES).map(Number));
  assert.deepEqual(Object.values(JEFES).map((j) => j.nivel), [1, 2, 3, 4]);
  // Extremos táctiles con el mayor tamaño de las tiras y de la parada actual.
  for (const jefe of paradas.filter(x => x.jefe)) {
    const anterior = paradas[jefe.n - 2];
    assert.ok(jefe.y - 178 * 290 / 320 > anterior.y + 108 * (1 - 107 / 256) + 8);
  }
  // La parada del jefe deja lugar a su texto antes de la fase siguiente.
  for (const f of bandas.slice(1)) assert.ok(f.y - paradas[f.semanas[0] - 2].y >= 120);
});

test("existen todos los dibujos que usa", () => {
  const nombres = ["hombre-idle", "mujer-idle", ...Object.values(JEFES).flatMap((j) => [`jefe-${j.id}-quieto`, `jefe-${j.id}-derrotado`, `fondo-${j.id}-lejana`])];
  for (const n of nombres) assert.ok(existsSync(new URL(`../prototipos/mapa-sprites/${n}.webp`, import.meta.url)), n);
});

test("existen las poses de tu personaje y de los cuatro jefes", () => {
  const poses = [...["hombre", "mujer"].flatMap((q) => ["celebra", "fuerza", "descansa"].map((p) => `${q}-${p}`)), ...["jefe1", "jefe2", "jefe3", "jefe-final", "jefe-final-f"].flatMap((j) => ["toque", "ataque", "derrotado"].map((p) => `${j}-${p}`))];
  for (const p of poses) assert.ok(existsSync(new URL(`../assets/poses/${p}.webp`, import.meta.url)), p);
  assert.match(poseJefe(4, true), /jefe1-toque.*jefe1-derrotado/); assert.match(poseJefe(13, false), /jefe-final-ataque/); assert.doesNotMatch(poseJefe(13, false), /derrotado/);
  assert.match(poseJefe(13, false, "mujer"), /jefe-final-f-toque.*jefe-final-f-ataque/); assert.match(poseJefe(4, false, "mujer"), /jefe1-toque/);
});

test("el mapa solo dibuja: no guarda avance y la app ya no monta el recorrido anterior", () => {
  assert.doesNotMatch(lee("../ui/camino.js"), /localStorage|fetch\(|S\.w/);
  const app = lee("../legacy-app.js");
  assert.doesNotMatch(app, /recorrido-sprites|E90_APP|createElement\("iframe"\)/);
  assert.match(app, /camino\.quitar\(\)/);
  assert.match(lee("../sw.js"), /ui\/camino\.css/);
});

test("las tiras diagonales tienen ocho cuadros y cada fase tiene suelo y retrato", () => {
  const webp = nombre => readFileSync(new URL(`../assets/camino/${nombre}.webp`, import.meta.url));
  function dimensiones(nombre, ancho, alto) {
    const datos = webp(nombre);
    assert.equal(datos.toString("ascii", 8, 12), "WEBP", nombre);
    const tipo = datos.toString("ascii", 12, 16);
    // VP8X lleva el tamaño del lienzo. VP8L empaqueta las dimensiones en 14 bits.
    const bits = datos.readUInt32LE(21);
    const medida = tipo === "VP8 " ? [datos.readUInt16LE(26) & 16383, datos.readUInt16LE(28) & 16383] : tipo === "VP8L" ? [1 + (bits & 16383), 1 + ((bits >>> 14) & 16383)]
      : [1 + datos.readUIntLE(24, 3), 1 + datos.readUIntLE(27, 3)];
    assert.deepEqual(medida, [ancho, alto], nombre);
  }
  for (const atleta of ["hombre", "mujer"]) {
    for (const pose of ["quieto", "camina"]) dimensiones(`${atleta}-${pose}`, 8 * 256, 256);
  }
  for (const j of Object.values(JEFES)) {
    const nombre = j.nivel === 4 ? "jefe-final" : "jefe" + j.nivel;
    dimensiones(nombre + "-quieto", 8 * 320, 320);
    dimensiones(nombre + "-retrato", 512, 512);
    dimensiones("suelo-" + j.id, 1080, 1920);
  }
  dimensiones("jefe-final-f-quieto", 8 * 320, 320); dimensiones("jefe-final-f-retrato", 512, 512);
  for (const estado of ["pendiente", "incompleta", "superada", "aro", "aro-oro"]) dimensiones("semana-" + estado, 256, 256);
  dimensiones("semana-actual", 256, 384); // con el haz de luz
  dimensiones("plataforma-jefe", 384, 384);
});

test("la caminata baja de una parada a la siguiente sin salir del tramo", () => {
  const { paradas } = trazado();
  for (const [i, b] of paradas.slice(1).entries()) {
    const a = paradas[i];
    assert.deepEqual(pasoEntre(a, b, 0), { x: a.x, y: a.y });
    assert.deepEqual(pasoEntre(a, b, 1), { x: b.x, y: b.y });
    let anterior = a;
    for (let cuadro = 1; cuadro <= 8; cuadro++) {
      const p = pasoEntre(a, b, cuadro / 8);
      assert.ok(p.y > anterior.y);
      assert.equal(Math.sign(p.x - anterior.x), Math.sign(b.x - a.x));
      anterior = p;
    }
  }
});

test("el reconocimiento de una semana sigue los umbrales del mapa", () => {
  assert.deepEqual([0,29,30,64,65,89,90,100].map(estrellas), [0,0,1,1,2,2,3,3]);
});

test("la vida del jefe baja con el promedio y solo llega a cero al ganar la fase", () => {
  assert.deepEqual([0, 20, 40, 60, 80, 100].map((p) => vidaJefe(p)), [100, 75, 50, 25, 5, 5]); assert.equal(vidaJefe(84, true), 0);
});

test("cada personaje tiene voz, sonido y vibración, y no repite la frase anterior", () => {
  assert.deepEqual(Object.keys(PERSONAJES).sort(), ["personaje", ...Object.values(JEFES).map((j) => j.voz)].sort());
  for (const [id, p] of Object.entries(PERSONAJES)) {
    assert.ok(EFECTOS[id] && p.vibra.length && p.frases.length === 4, id);
    let antes; for (let i = 0; i < 12; i++) { const f = fraseDe(id); assert.ok(p.frases.includes(f)); assert.notEqual(f, antes); antes = f; }
  }
  assert.ok(VENCIDO.includes(fraseDe("sillon", true)));
});
