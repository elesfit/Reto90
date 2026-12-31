import test from "node:test";
import assert from "node:assert/strict";
import { bandas, detalleDia, listaLogros, proximoCofre, resumenHoy, tarjetaLogro } from "../ui/pantallas.js";

const hoy = { hayEntreno: true, entrenado: false, pasos: 0, meta: 7000, comida: false, sumado: false };
test("Hoy: cuenta lo hecho y dice qué falta para la racha", () => {
  assert.deepEqual([resumenHoy(hoy).hechas, resumenHoy(hoy).total], [0, 3]);
  assert.equal(resumenHoy({ ...hoy, pasos: 9000, comida: true }).texto, "Entrená hoy para sumar un día a tu racha.", "los pasos no reemplazan el entreno");
  assert.equal(resumenHoy({ ...hoy, entrenado: true, sumado: true, pasos: 6400 }).texto, "Para completar el día te faltan 600 pasos y marcar tu comida.");
  assert.equal(resumenHoy({ ...hoy, entrenado: true, sumado: true, pasos: 7000 }).texto, "Para completar el día te falta marcar tu comida.");
  const descanso = resumenHoy({ ...hoy, hayEntreno: false, pasos: 5000 }); assert.equal(descanso.total, 2); assert.equal(descanso.texto, "Te faltan 2.000 pasos para sumar un día a tu racha.");
  assert.equal(resumenHoy({ ...hoy, entrenado: true, sumado: true, pasos: 7000, comida: true }).titulo, "Día completo");
});
test("el próximo cofre depende de la mejor racha y lo que falta, de la actual", () => {
  assert.deepEqual(proximoCofre(3, 3), { dias: 7, faltan: 4, avance: 43 }); assert.deepEqual(proximoCofre(2, 12), { dias: 30, faltan: 28, avance: 7 }); assert.equal(proximoCofre(5, 90), null);
});
test("logros: ganadas primero, filtro por tipo y sin HTML ajeno", () => {
  const cats = [{ id: "a", t: "A", items: [{ name: "1", on: true }, { name: "2", on: false }] }, { id: "b", t: "B", items: [{ name: "3", on: true }] }];
  assert.deepEqual(listaLogros(cats, "").map((x) => x.name), ["1", "3", "2"]); assert.deepEqual(listaLogros(cats, "b").map((x) => [x.name, x.nivel]), [["3", 0]]);
  assert.match(tarjetaLogro({ name: "<x>", how: "h", on: false, prog: "1 / 3" }, "", (s) => s.replace(/</g, "&lt;")), /&lt;x>.*1 \/ 3/s);
});
test("calendario: la banda se corta al final de la fila y con un día sin cumplir", () => {
  assert.deepEqual(bandas(["hit", "hit", "hit", "miss", "hit"], 5), [" ini", " fin", " ini fin", "", " ini fin"]);
});
test("detalle del día: dice la verdad sobre la racha", () => {
  const d = { titulo: "Lunes", plan: true, entrenado: false, dificil: false, escudo: false, hoy: false, pasos: 100, meta: 7000, comida: false, hit: false };
  assert.match(detalleDia(d), /Sin entreno.*No sumó a tu racha\./s); assert.match(detalleDia({ ...d, escudo: true }), /Tu Escudo cuidó/); assert.match(detalleDia({ ...d, hoy: true }), /Entreno pendiente.*Todavía podés/s);
  assert.match(detalleDia({ ...d, plan: false }), /Día de descanso.*tampoco cortó/s); assert.match(detalleDia({ ...d, dificil: true, hit: true }), /Día Difícil.*Sumó un día/s);
});
