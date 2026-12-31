import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { esRecord, historial, resumenSesion, escribirDetalle, leerDetalle, marcarHora, enCurso, minutosDe, kilosMovidos } from "../data/entreno-historial.js";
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
  assert.deepEqual(h.marcas, { 40: 10, 45: 8 }, "ni casa, ni una sesión sin lugar conocido, ni una posterior");
  assert.deepEqual(historial({ sets: {}, w: {} }, aca), { ultima: [], marcas: {} });
  assert.equal(historial(S, { ...aca, rutina: "f3a", semana: 9 }).marcas[47.5], 6, "el mismo ejercicio en otra fase también cuenta");
});
test("récord: más peso, o más repeticiones con un peso ya usado", () => {
  const m = { 40: 10, 45: 8 };
  assert.deepEqual(esRecord(m, "47,5", "3"), { tipo: "kg", kg: 47.5, reps: 3, antes: 45 });
  assert.deepEqual(esRecord(m, "40", "11"), { tipo: "reps", kg: 40, reps: 11, antes: 10 });
  assert.deepEqual(esRecord(m, "45", "9"), { tipo: "reps", kg: 45, reps: 9, antes: 8 });
  assert.equal(esRecord(m, "40", "10"), null, "igualar no es récord");
  assert.equal(esRecord(m, "20", "30"), null, "con un peso más liviano que nunca usó, tampoco");
  assert.equal(esRecord({ 40: 8, 45: 9 }, "40", "9"), null, "ya hizo esas repeticiones con más peso");
  assert.deepEqual(esRecord({ 0: 12 }, "", "13"), { tipo: "reps", kg: 0, reps: 13, antes: 12 }, "sin peso cuentan las repeticiones o los segundos");
  for (const nada of [{}, null]) assert.equal(esRecord(nada, "60", "10"), null, "sin historia no hay récord");
});
test("resumen: el récord sale de la historia y nunca sin ella", () => {
  const de = (x) => resumenSesion(x, { ...aca, clave: (j) => `f2a|${j}|6|0` });
  assert.deepEqual(de(S).map((x) => [x.nombre, x.series, x.kg, x.record]), [[RUTINA_MUSCULOS.f2a.gym[0][0], 2, 47.5, true]]);
  assert.equal(de({ ...S, sets: { ...S.sets, "f2a|0|6|0": [s("45", "8")] } })[0].record, false);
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

test("duración: del primer tilde al último; un corte largo o tildar todo junto no cuentan", () => {
  const min = 60_000, S = {}, t0 = 1_800_000_000_000, pasa = (m, s = 0) => marcarHora(S, 7, s, t0 + m * min);
  assert.equal(minutosDe({}, 7, 0), 0); pasa(0); assert.equal(minutosDe(S, 7, 0), 0); pasa(3); assert.equal(minutosDe(S, 7, 0), 0, "tres minutos: tildó todo al final"); pasa(52); assert.equal(minutosDe(S, 7, 0), 52);
  pasa(60 * 24); assert.equal(minutosDe(S, 7, 0), 52, "corregir al otro día no suma horas"); pasa(10); assert.equal(minutosDe(S, 7, 0), 52, "el reloj no vuelve atrás");
  pasa(0, 1); pasa(60 * 5, 1); pasa(60 * 5 + 40, 1); assert.equal(minutosDe(S, 7, 1), 40, "un tilde suelto de antes no estira la sesión");
});
test("kilos movidos: solo series hechas con carga; por lado cuenta dos veces", () => {
  const l = [s("40", "10"), s("42,5", "8"), s("99", "9", 0)];
  assert.equal(kilosMovidos(l, { kind: "load", perSide: "" }), 740); assert.equal(kilosMovidos(l, { kind: "load", perSide: "lado" }), 1480);
  for (const kind of ["time", "bodyweight"]) assert.equal(kilosMovidos(l, { kind }), 0); assert.equal(kilosMovidos(undefined, { kind: "load" }), 0);
});

test("el reloj corre desde la primera serie y se corta tras media hora sin tildar", () => {
  const S = {}, t0 = 1_800_000_000_000; assert.equal(enCurso(S, 1, 0, t0), null); marcarHora(S, 1, 0, t0);
  assert.equal(enCurso(S, 1, 0, t0 + 90_000), 90); assert.equal(enCurso(S, 1, 0, t0 + 31 * 60_000), null); assert.equal(enCurso(S, 1, 0, t0 - 1), null);
});
