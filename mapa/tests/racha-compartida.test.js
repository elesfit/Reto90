import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DESAFIOS, cuenta, cumpleDesafio, desafioGanado, adelantado, esDiaDeEntreno, mejorRacha, planSemana, planValido, rachaEn, recorrido } from "../data/racha.js";
import { emparejarPremios, leerCofres, usarPieza } from "../ui/cofres.js";

const semanas = (w) => (k) => w[k];
const llena = (desde, hasta) => Object.fromEntries(Array.from({ length: hasta - desde + 1 }, (_, i) => [desde + i, { s: [1, 1, 1, 0], p: Array(7).fill(9000) }]));

test("racha: entreno los días de entreno, pasos los de descanso", () => {
  const leer = semanas({ 1: { s: [1, 0, 0, 0], p: [0, 7000, 9999, 6999, 0, 0, 0] } });
  assert.deepEqual([0, 1, 2, 3].map((j) => cuenta(leer, j)), [true, true, false, false], "los pasos no reemplazan un entreno");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((j) => esDiaDeEntreno(leer, j)), [true, false, true, false, true, false, false]);
  assert.equal(cuenta(semanas({ 9: { s: [0, 0, 0, 1], p: [] } }), 61), true, "el sábado opcional suma");
  assert.equal(cuenta(semanas({ 5: { p: [0, 7999, 0, 8000] } }), 29), false); assert.equal(cuenta(semanas({ 5: { p: [0, 7999, 0, 8000] } }), 31), true);
});
test("racha: un descanso sin pasos no corta y hoy todavía no corta", () => {
  const sin = Array(7).fill(0), leer = semanas({ 1: { s: [1, 1, 1, 0], p: sin }, 2: { s: [1, 0, 0, 0], p: sin } });
  assert.equal(rachaEn(leer, 7), 4); assert.equal(rachaEn(leer, 9), 4, "miércoles de hoy sin entrenar"); assert.deepEqual(recorrido(leer, 9).reservas, [null, null, null]);
});
test("reserva: cubre la primera falta de cada 30 días, no suma y no se gasta sin racha", () => {
  const sin = Array(7).fill(0), w = (...s) => ({ s: [...s, 0], p: sin });
  const leer = semanas({ 1: w(0, 1, 1), 2: w(1, 0, 1), 3: w(0, 1, 1), 5: w(1, 1, 1), 6: w(0, 1, 1) });
  const r = recorrido(leer, 11); assert.deepEqual([r.racha, r.reservas[0], r.cumplidos], [4, 9, 4], "la falta del primer lunes no gasta la reserva; la del segundo miércoles sí");
  assert.equal(rachaEn(leer, 15), 0, "la segunda falta corta");
  assert.deepEqual(recorrido(leer, 39).reservas, [9, 35, null], "en el tramo siguiente hay otra"); assert.equal(rachaEn(leer, 39), 5);
});
test("Día Difícil: cuenta en un día de entreno con rutina", () => {
  const sin = Array(7).fill(0), leer = semanas({ 1: { s: [1, 0, 1, 0], p: sin, dificil: [0, 1, 1, 0, 0, 0, 0] }, 13: { s: [0, 0, 0, 0], p: sin, dificil: [0, 0, 0, 0, 1, 0, 0] } });
  assert.deepEqual([1, 2, 88].map((j) => cuenta(leer, j)), [false, true, false]); assert.equal(rachaEn(leer, 4), 3);
});
test("racha: 90 días completos y semanas sin datos", () => {
  assert.equal(mejorRacha(semanas(llena(1, 13)), 90) >= 90, true); assert.equal(mejorRacha(() => null, 90), 0); assert.equal(mejorRacha(semanas(llena(1, 13)), -1), 0);
  assert.equal(mejorRacha(semanas({ ...llena(1, 4), 3: undefined }), 27), 14, "una semana entera sin respaldo corta");
});
test("la app usa esta regla y no una copia", () => {
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(app, /return mejorRacha\(semanaDe, pos\)/); assert.match(app, /return rachaEn\(semanaDe, pos\)/); assert.doesNotMatch(app, /const TRAIN_DAY = \[/);
});
test("premios en dos celulares: lo pendiente se manda; si no, manda la cuenta", () => {
  const n = { marco: null, fondo: null, titulo: null }, viejo = { cofres: { abiertos: [7, 30], marco: 30, fondo: null, titulo: 7 } };
  assert.equal(emparejarPremios(viejo, null), true, "elegido antes de esta versión"); assert.equal(leerCofres(viejo).porMandar, true);
  assert.equal(emparejarPremios(viejo, { ...n, titulo: 7 }), true, "comprobado a medias: no se pierde lo elegido"); assert.equal(leerCofres(viejo).marco, 30);
  assert.equal(emparejarPremios(viejo, { marco: 30, fondo: null, titulo: 7 }), false); assert.equal(leerCofres(viejo).porMandar, undefined);
  usarPieza(viejo, "marco", null); assert.equal(emparejarPremios(viejo, { marco: 30, fondo: null, titulo: 7 }), true, "sacarse el marco también se manda");
  const otro = { cofres: { abiertos: [7], marco: 7, fondo: null, titulo: null } };
  assert.equal(emparejarPremios(otro, { marco: 30, fondo: 30, titulo: null }), false); assert.deepEqual(leerCofres(otro), { abiertos: [7, 30], marco: 30, fondo: 30, titulo: null });
  const nuevo = {}; assert.equal(emparejarPremios(nuevo, null), false); assert.equal(nuevo.cofres, undefined);
});

test("desafío de fin de semana: da un Escudo extra, de a uno, y se usa después del propio", () => {
  const w = (s, x = {}) => ({ s: [...s, 0], p: [0, 0, 0, 0, 0, 7000, 7000], h: Array(7).fill(0), ...x });
  const base = { 1: w([1, 1, 1]), 2: w([1, 1, 1], { finde: 1 }), 3: w([0, 1, 1]), 4: w([0, 1, 1], { h: [0, 0, 0, 0, 0, 1, 1], finde: 1 }) };
  const r = recorrido(semanas(base), 26); assert.deepEqual([r.reservas[0], r.extras, r.extra, r.racha > 0], [14, [21], false, true], "primero el de los 30 días, después el extra");
  assert.equal(recorrido(semanas(base), 27).extra, true, "el domingo se gana el siguiente"); assert.equal(recorrido(semanas(base), 12).extra, false, "el sábado todavía no");
  const tarde = { ...base, 2: w([1, 1, 1]) }; assert.equal(cumpleDesafio(semanas(tarde), 2), true); assert.equal(desafioGanado(semanas(tarde), 2), false, "cargado fuera de plazo");
  assert.equal(recorrido(semanas(tarde), 21 + 1).racha, 0); assert.equal(desafioGanado(semanas({ 3: w([1, 1, 1], { finde: 1 }) }), 3), false, "esa semana no hay desafío");
  assert.equal(desafioGanado(semanas({ 6: w([1, 1, 1], { finde: 1 }) }), 6), false, "en la semana 6 la meta es 8.000"); assert.deepEqual(Object.keys(DESAFIOS), ["2", "4", "6", "8", "10", "12"]);
  const dos = { 1: w([1, 1, 1]), 2: w([1, 1, 1], { finde: 1 }), 3: w([1, 1, 1]), 4: w([1, 1, 1], { h: [0, 0, 0, 0, 0, 1, 1], finde: 1 }), 5: w([1, 0, 0]) };
  assert.equal(recorrido(semanas(dos), 33).racha, 0 + recorrido(semanas(dos), 32).racha); assert.deepEqual(recorrido(semanas({ ...dos, 6: w([0, 1, 1]) }), 37).extras.length, 1, "se guarda de a uno");
});

test("días elegidos: la racha sigue el plan de cada semana y el día en que se entrenó", () => {
  const sin = Array(7).fill(0), leer = semanas({ 1: { s: [1, 1, 1, 0], p: sin, plan: [1, 3, 5], sd: [1, 3, 5, null] } });
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map((j) => cuenta(leer, j)), [false, true, false, true, false, true, false]);
  assert.equal(rachaEn(leer, 6), 3, "el lunes libre no corta");
  assert.equal(planValido([1, 1, 3]) || planValido([3, 1, 5]) || planValido([0, 2]) || planValido([0, 2, 7]), false);
  assert.deepEqual([planSemana([1, 3, 5], 13), planSemana([4, 5, 6], 13), planSemana(undefined, 13)], [[1, 3, 4], [0, 2, 4], [0, 2, 4]], "las pruebas finales siguen el viernes");
});
test("entrenar antes no corta; entrenar después no borra la falta", () => {
  const sin = Array(7).fill(0);
  const antes = semanas({ 1: { s: [1, 1, 0, 0], p: sin, sd: [0, 1, null, null] } });
  assert.equal(adelantado(antes, 2), true); assert.deepEqual([rachaEn(antes, 3), recorrido(antes, 3).reservas[0]], [2, null], "el miércoles ya estaba hecho el martes");
  const despues = semanas({ 1: { s: [1, 1, 0, 0], p: sin, sd: [0, 3, null, null] } });
  assert.equal(adelantado(despues, 2), false); assert.deepEqual([rachaEn(despues, 3), recorrido(despues, 3).reservas[0]], [2, 2], "la falta del miércoles gastó el Escudo");
});
