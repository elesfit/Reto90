import test from "node:test";
import assert from "node:assert/strict";
import { bandas, detalleDia, listaLogros, proximoCofre, tarjetaLogro } from "../ui/pantallas.js";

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
  const marca = (x) => /<li class="(ok)?"/.exec(detalleDia({ ...d, plan: false, ...x }))[1];
  assert.equal(marca({ hit: true, pasos: 8000 }), "ok", "el descanso con la meta de pasos se marca"); assert.equal(marca({}), undefined);
});
test("logros: los bloqueados se ordenan por cercanía y muestran su barra", () => {
  const cats = [{ id: "a", t: "A", items: [{ name: "lejos", on: false, prog: "1 / 10", avance: .1 }, { name: "cerca", on: false, prog: "6 / 7", avance: 6 / 7 }, { name: "sin dato", on: false, prog: "" }, { name: "ganada", on: true, avance: 1 }] }];
  assert.deepEqual(listaLogros(cats, "a").map((x) => x.name), ["ganada", "cerca", "lejos", "sin dato"]);
  const ver = (x) => tarjetaLogro(x, "", (s) => s); assert.match(ver(cats[0].items[1]), /6 \/ 7<\/em><i class="hp-barra"[^>]*><i style="width:85%"/);
  assert.doesNotMatch(ver(cats[0].items[2]) + ver(cats[0].items[3]), /hp-barra/, "sin avance medido no se inventa una barra");
});
