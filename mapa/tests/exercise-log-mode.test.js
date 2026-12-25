import test from "node:test";
import assert from "node:assert/strict";
import { exerciseLogMode, setIsComplete, setSummary, prefillNextSet } from "../data/exercise-log-mode.js";

test("tiempo, peso corporal, por lado y carga se detectan del plan", () => {
  assert.deepEqual({ ...exerciseLogMode("Plancha", "3 × 20–40 s") }, { kind: "time", perSide: "" });
  assert.deepEqual({ ...exerciseLogMode("Plancha lateral", "3 × 20–30 s por lado") }, { kind: "time", perSide: "lado" });
  assert.deepEqual({ ...exerciseLogMode("Dead bug", "3 × 8 por lado") }, { kind: "bodyweight", perSide: "lado" });
  assert.deepEqual({ ...exerciseLogMode("Flexiones (completas o de rodillas)", "3 × 8–12") }, { kind: "bodyweight", perSide: "" });
  assert.deepEqual({ ...exerciseLogMode("Puente de glúteos", "3 × 12–15") }, { kind: "bodyweight", perSide: "" });
  assert.deepEqual({ ...exerciseLogMode("Zancadas caminando", "3 × 10 por pierna") }, { kind: "load", perSide: "pierna" });
  assert.deepEqual({ ...exerciseLogMode("Sentadilla goblet", "3 × 10–15") }, { kind: "load", perSide: "" });
  // «3 segundos al bajar» es una indicación de técnica, no un ejercicio por tiempo.
  assert.equal(exerciseLogMode("Flexiones lentas (3 segundos al bajar)", "3 × 8–12").kind, "bodyweight");
});

test("una serie se completa con reps o segundos; la carga es opcional", () => {
  const load = exerciseLogMode("Sentadilla goblet", "3 × 10–15");
  assert.equal(setIsComplete(load, { kg: "", reps: "12" }), true);
  assert.equal(setIsComplete(load, { kg: "20", reps: "" }), false);
  assert.equal(setIsComplete(load, { kg: "20", reps: "0" }), false);
  assert.equal(setIsComplete(exerciseLogMode("Plancha", "3 × 20–40 s"), { kg: "", reps: "35" }), true);
});

test("resúmenes legibles", () => {
  assert.equal(setSummary(exerciseLogMode("Plancha lateral", "3 × 20–30 s por lado"), { kg: "", reps: "25" }), "25 s por lado");
  assert.equal(setSummary(exerciseLogMode("Dead bug", "3 × 8 por lado"), { kg: "", reps: "8" }), "8 reps por lado");
  assert.equal(setSummary(exerciseLogMode("Sentadilla goblet", "3 × 10–15"), { kg: "16", reps: "12" }), "16 kg × 12");
  assert.equal(setSummary(exerciseLogMode("Sentadilla goblet", "3 × 10–15"), { kg: "", reps: "12" }), "12 reps");
});

test("la serie siguiente vacía copia la anterior y nunca pisa datos", () => {
  assert.deepEqual(prefillNextSet([{ kg: "20", reps: "10", done: 1 }], 0), { kg: "20", reps: "10", done: 0 });
  assert.deepEqual(prefillNextSet([{ kg: "20", reps: "10", done: 1 }, null], 0), { kg: "20", reps: "10", done: 0 });
  assert.equal(prefillNextSet([{ kg: "20", reps: "10", done: 1 }, { kg: "", reps: "8", done: 0 }], 0), null);
  assert.equal(prefillNextSet([{ kg: "20", reps: "10", done: 0 }], 0), null);
});
