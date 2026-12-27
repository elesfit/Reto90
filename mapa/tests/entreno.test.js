import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { historial, resumenSesion, escribirDetalle, leerDetalle } from "../data/entreno-historial.js";
import { RUTINA_MUSCULOS } from "../data/rutina-musculos.js";
import { cuerpo, juntar, mejorVista, nombres } from "../ui/cuerpo.js";
import { tarjeta } from "../ui/personajes.js";
import { cleanPost } from "../../backend/lib/community-policy.js";

const s = (kg, reps, done = 1) => ({ kg, reps, done });
const S = {
  w: { 5: { sessionModalities: ["gym", null, "gym", null] }, 6: { sessionModalities: ["gym", null, null, null] }, 9: { sessionModalities: ["gym"] }, 4: { sessionModalities: ["casa"] } },
  sets: { "f2a|0|5|0": [s("45", "8"), s("40", "9")], "f2a|0|5|2": [s("40", "10"), s("40", "9"), s("99", "9", 0)], "f2a|0|4|0": [s("80", "8")], "f2a|0|6|0": [s("42,5", "8"), s("47.5", "6")], "f2a|0|7|1": [s("90", "8")] },
};
const aca = { rutina: "f2a", ejercicio: 0, semana: 6, sesion: 0, modo: "gym", porSesion: true };

test("la última vez y la mejor marca salen de sesiones anteriores del mismo lugar", () => {
  const h = historial(S, aca);
  assert.deepEqual(h.ultima, [s("40", "10"), s("40", "9"), null].map((x) => x && { kg: x.kg, reps: x.reps }), "una serie sin tildar no cuenta");
  assert.equal(h.mejor, 45, "ni casa, ni una sesión sin lugar conocido, ni una posterior");
  assert.deepEqual(historial({ sets: {}, w: {} }, aca), { ultima: [], mejor: 0 });
  assert.equal(historial(S, { ...aca, rutina: "f3a", semana: 9 }).mejor, 47.5, "el mismo ejercicio en otra fase también cuenta");
});
test("récord: solo con más peso que antes, y nunca sin historia", () => {
  const de = (x) => resumenSesion(x, { ...aca, clave: (j) => `f2a|${j}|6|0` });
  assert.deepEqual(de(S).map((x) => [x.nombre, x.series, x.kg, x.record]), [[RUTINA_MUSCULOS.f2a.gym[0][0], 2, 47.5, true]]);
  assert.equal(de({ ...S, sets: { ...S.sets, "f2a|0|6|0": [s("45", "12")] } })[0].record, false);
  assert.equal(de({ ...S, sets: { "f2a|0|6|0": [s("45", "12")] } })[0].record, false);
});
test("lo que se comparte: los pesos van solo si se eligen y el servidor lo acepta", () => {
  const r = [{ ejercicio: 0, series: 3, kg: 42.5, record: true }, { ejercicio: 5, series: 2, kg: 0, record: false }];
  const sin = escribirDetalle("f2a", "gym", r, false), con = escribirDetalle("f2a", "gym", r, true);
  assert.equal(sin, "f2a.gym.0x3!,5x2"); assert.equal(con, "f2a.gym.0x3@42.5!,5x2");
  for (const detail of [sin, con]) assert.equal(cleanPost({ kind: "entreno", week: 6, session: 1, detail }).detail, detail);
  assert.deepEqual(leerDetalle(con).map((x) => [x.series, x.kg, x.record]), [[3, 42.5, true], [2, 0, false]]);
  assert.equal(leerDetalle(sin)[0].kg, 0);
  for (const malo of ["", "f2a.gym.", "f2a.gym.0x3<b>", "f2a.gym.0x0", "zzz.gym.0x3", "f2a.gym.44x3", "constructor.gym.0x3", null]) assert.equal(leerDetalle(malo), null, String(malo));
  assert.doesNotMatch(tarjeta({ kind: "entreno", ref: "S6-E1", detail: sin }), /kg/);
  assert.match(tarjeta({ kind: "entreno", ref: "S6-E1", detail: con }), /42,5 kg/);
  assert.match(tarjeta({ kind: "entreno", ref: "S6-E1" }), /t-entreno/, "sin detalle queda la tarjeta de siempre");
});
test("cada rutina tiene sus músculos y cada capa existe", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("../../scripts/build-rutina-musculos.mjs", import.meta.url)), "--check"]);
  const todas = Object.values(RUTINA_MUSCULOS).flatMap((r) => [...r.gym, ...r.casa]);
  assert.ok(todas.every(([n, a]) => n && a.length));
  for (const vista of ["front", "back"]) for (const [, f] of cuerpo(vista, {}, todas.flatMap(([, a, b]) => [...a, ...b]).concat("neck")).matchAll(/src="([^"]+)"/g)) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
  const g = juntar([{ a: ["chest"], b: ["shoulders"] }, { a: ["shoulders"], b: ["traps"] }]);
  assert.deepEqual(g, { a: ["chest", "shoulders"], b: ["traps"] }); assert.equal(nombres(g.a), "pecho y hombros"); assert.equal(mejorVista(g), "front");
});
