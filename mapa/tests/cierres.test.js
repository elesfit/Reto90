import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cierrePendiente, faseDe, resumenCierre } from "../ui/cierres.js";

test("cierre de semana: una vez por semana, solo la última y nunca la 13", () => {
  assert.deepEqual(cierrePendiente(1, 0), { mostrar: 0, vista: 0 });
  assert.deepEqual(cierrePendiente(2, 0), { mostrar: 1, vista: 1 });
  assert.deepEqual(cierrePendiente(2, 1), { mostrar: 0, vista: 1 });
  assert.deepEqual(cierrePendiente(6, 2), { mostrar: 5, vista: 5 });
  assert.deepEqual(cierrePendiente(13, 12), { mostrar: 0, vista: 12 });
  assert.equal(cierrePendiente(14, 12).mostrar, 0);
  assert.deepEqual(cierrePendiente(7, undefined), { mostrar: 0, vista: 6 }, "quien ya usaba la app no recibe cierres viejos");
});
test("resumen: cuenta lo hecho, sin nada cargado no aparece", () => {
  assert.equal(resumenCierre({ n: 2, entrenos: 0, meta: 3, pasos: Array(7).fill(0), dias: 0, pct: 0 }), null);
  const r = resumenCierre({ n: 2, entrenos: 1, meta: 3, pasos: [100, 0, 0, 11200, 0, 0, 0], dias: 1, pct: 20 });
  assert.equal(r.titulo, "Así fue tu semana 2"); assert.equal(r.mejor, "Lo mejor: el jueves, con 11.200 pasos.");
  assert.deepEqual(r.filas, [["1 de 3", "entrenos"], ["11.300", "pasos"], ["1", "día completo"]]);
  assert.equal(resumenCierre({ n: 3, entrenos: 3, meta: 3, pasos: Array(7).fill(9000), dias: 7, pct: 100 }).titulo, "Semana 3 completa");
});
test("cierre de fase: solo 4, 8 y 12, con su jefe; no anticipa el final", () => {
  assert.deepEqual([1, 4, 8, 12, 13].map((n) => faseDe(n)?.jefe.nombre ?? null), [null, "El Sillón", "El Sin Tiempo", "El Estancado", null]);
  for (const n of [4, 8, 12]) for (const k of ["retrato", "arte"]) assert.ok(readFileSync(new URL("../" + faseDe(n)[k], import.meta.url)).length > 0);
  assert.doesNotMatch(readFileSync(new URL("../ui/cierres.js", import.meta.url), "utf8"), /monolito/i);
});
