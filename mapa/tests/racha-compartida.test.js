import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cuenta, esDiaDeEntreno, mejorRacha, rachaEn } from "../data/racha.js";
import { emparejarPremios, leerCofres, usarPieza } from "../ui/cofres.js";

const semanas = (w) => (k) => w[k];
const llena = (desde, hasta) => Object.fromEntries(Array.from({ length: hasta - desde + 1 }, (_, i) => [desde + i, { s: [1, 1, 1, 0], p: Array(7).fill(9000) }]));

test("racha: entreno los días de entreno, pasos los de descanso", () => {
  const leer = semanas({ 1: { s: [1, 0, 0, 0], p: [0, 7000, 9999, 6999, 0, 0, 0] } });
  assert.deepEqual([0, 1, 2, 3].map((j) => cuenta(leer, j)), [true, true, false, false], "los pasos no reemplazan un entreno");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(esDiaDeEntreno), [true, false, true, false, true, false, false]);
  assert.equal(cuenta(semanas({ 9: { s: [0, 0, 0, 1], p: [] } }), 61), true, "el sábado opcional suma");
  assert.equal(cuenta(semanas({ 5: { p: [0, 7999, 0, 8000] } }), 29), false); assert.equal(cuenta(semanas({ 5: { p: [0, 7999, 0, 8000] } }), 31), true);
});
test("racha: un descanso sin pasos no corta, faltar a un entreno sí, y hoy todavía no corta", () => {
  const w = { 1: { s: [1, 1, 1, 0], p: Array(7).fill(0) }, 2: { s: [1, 0, 1, 0], p: Array(7).fill(0) } }, leer = semanas(w);
  assert.equal(rachaEn(leer, 7), 4); assert.equal(rachaEn(leer, 9), 4, "miércoles de hoy sin entrenar"); assert.equal(rachaEn(leer, 10), 0); assert.equal(mejorRacha(leer, 11), 4);
});
test("racha: 90 días completos y semanas sin datos", () => {
  assert.equal(mejorRacha(semanas(llena(1, 13)), 90) >= 90, true); assert.equal(mejorRacha(() => null, 90), 0); assert.equal(mejorRacha(semanas(llena(1, 13)), -1), 0);
  assert.equal(mejorRacha(semanas({ ...llena(1, 4), 3: undefined }), 27), 14, "una semana sin respaldo corta");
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
