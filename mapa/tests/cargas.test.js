import test from "node:test";
import assert from "node:assert/strict";
import { cargasPorEjercicio, grupoPrincipal, GRUPOS } from "../data/entreno-historial.js";

const z = (kg, done = 1) => ({ kg, reps: "10", done });
const S = {
  w: { 1: { sessionModalities: ["gym"] }, 2: { sessionModalities: ["gym", "casa"] }, 3: { sessionModalities: ["gym"] } },
  sets: { "f1a|0|2|0": [z("22,5"), z("25")], "f1a|0|1|0": [z("20")], "f1a|0|3|0": [z("40", 0)], "f1a|1|1|0": [z("60")], "f1a|0|2|1": [z("90")], "zz|0|1|0": [z("99")], "f1a|0|77|0": [z("99")] },
};
test("la curva de kilos toma lo más alto de cada semana, por ejercicio", () => {
  const l = cargasPorEjercicio(S, { modo: "gym", porSesion: true });
  assert.equal(l[0].nombre, "Sentadilla goblet"); assert.deepEqual(l[0].puntos, [{ sem: 1, kg: 20 }, { sem: 2, kg: 25 }], "sin series sin marcar");
  assert.ok(l.every((x) => x.puntos.every((p) => p.kg !== 99)), "ignora rutinas y semanas que no existen");
  assert.equal(l.filter((x) => x.puntos.some((p) => p.kg === 90)).length, 1, "lo de casa queda en su propio ejercicio");
});
test("sin registros no hay curva", () => assert.deepEqual(cargasPorEjercicio({}, { modo: "gym", porSesion: true }), []));
test("cada ejercicio de la rutina tiene su grupo y su dibujo", async () => {
  const { RUTINA_MUSCULOS } = await import("../data/rutina-musculos.js"), { existsSync } = await import("node:fs");
  for (const [r, lugares] of Object.entries(RUTINA_MUSCULOS)) for (const [lugar, lista] of Object.entries(lugares)) lista.forEach(([nombre], j) => assert.ok(GRUPOS[grupoPrincipal(r, lugar, j)], `${r} ${lugar} ${nombre}`));
  for (const g of Object.keys(GRUPOS)) assert.ok(existsSync(new URL(`../assets/musculos/${g}.webp`, import.meta.url)), g);
  assert.equal(grupoPrincipal("f1a", "gym", 1), "pecho"); assert.equal(grupoPrincipal("zz", "gym", 0), null);
});
