import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { trazado, FASES, JEFES } from "../ui/camino.js";

const lee = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

test("un solo mapa: 13 paradas en orden y un jefe al cierre de cada fase", () => {
  const { paradas, bandas, alto } = trazado();
  assert.deepEqual(paradas.map((p) => p.n), Array.from({ length: 13 }, (_, i) => i + 1));
  paradas.reduce((a, b) => { assert.ok(b.y - a.y >= 90, `semana ${b.n} pegada a la anterior`); return b; });
  assert.ok(paradas.every((p) => p.x >= 20 && p.x <= 80) && alto > paradas.at(-1).y);
  assert.equal(bandas.length, 4);
  assert.deepEqual(FASES.map((f) => f.semanas.at(-1)), Object.keys(JEFES).map(Number));
  assert.deepEqual(Object.values(JEFES).map((j) => j.nivel), [1, 2, 3, 4]);
  // La parada del jefe deja lugar a su texto antes de la fase siguiente.
  for (const f of bandas.slice(1)) assert.ok(f.y - paradas[f.semanas[0] - 2].y >= 120);
});

test("existen todos los dibujos que usa", () => {
  const nombres = ["hombre-idle", "mujer-idle", ...Object.values(JEFES).flatMap((j) => [`jefe-${j.id}-quieto`, `jefe-${j.id}-derrotado`, `fondo-${j.id}-lejana`])];
  for (const n of nombres) assert.ok(existsSync(new URL(`../prototipos/mapa-sprites/${n}.webp`, import.meta.url)), n);
});

test("el mapa solo dibuja: no guarda avance y la app ya no monta el recorrido anterior", () => {
  assert.doesNotMatch(lee("../ui/camino.js"), /localStorage|fetch\(|S\.w/);
  const app = lee("../legacy-app.js");
  assert.doesNotMatch(app, /recorrido-sprites|E90_APP|createElement\("iframe"\)/);
  assert.match(app, /camino\.quitar\(\)/);
  assert.match(lee("../sw.js"), /ui\/camino\.css/);
});
