import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leerAjustes, recordatorios } from "../data/recordatorios.js";
import { cuando, limpiar, sinLeer, sumar } from "../ui/avisos.js";

const inicio = Date.parse("2027-02-01T00:00:00-03:00"), H = 36e5, D = 24 * H;
const dia = (hechos = []) => (j) => ({ entreno: [0, 2, 4].includes(j % 7), hecho: hechos.includes(j), cuenta: hechos.includes(j), rutina: "Rutina A" });
test("recordatorios: apagados hasta que la persona los prende", () => {
  assert.deepEqual(recordatorios({ ajustes: null, inicio, ahora: inicio, dia: dia() }), []);
  assert.deepEqual(leerAjustes({ activo: "si", hora: 99, racha: false }), { activo: false, hora: 18, entreno: true, racha: false, leandro: true });
});
test("recordatorios: avisa solo lo que falta, a la hora elegida y con la hora del teléfono", () => {
  const base = { ajustes: { activo: true, hora: 9 }, inicio, ahora: inicio + 8 * H, racha: 3, dia: dia() }, l = recordatorios(base);
  assert.equal(l[0].at, inicio + 9 * H); assert.equal(l[0].titulo, "Hoy toca entrenar"); assert.match(l[0].texto, /Rutina A/);
  assert.equal(l[1].at, inicio + 21 * H); assert.equal(l[1].titulo, "Cuidá tu racha de 3 días"); assert.equal(l[2].titulo, "¿Cargaste tu día?");
  const ya = recordatorios({ ...base, dia: dia([0]), corre: 5000 }); assert.equal(ya[0].at, inicio + D + 21 * H + 5000, "el día cargado no avisa");
  assert.ok(l.length <= 24 && l.every((a) => a.at > base.ahora && a.titulo.length <= 80 && a.texto.length <= 240));
  assert.ok(recordatorios({ ...base, ahora: inicio - 3 * D }).every((a) => a.at >= inicio), "antes del reto no molesta");
  assert.deepEqual(recordatorios({ ...base, ahora: inicio + 90 * D }), [], "terminado el reto tampoco");
  assert.ok(recordatorios({ ...base, ajustes: { activo: true, racha: false } }).every((a) => a.titulo === "Hoy toca entrenar"));
});
test("avisos: no se repiten, se cuentan los nuevos y lo guardado se limpia", () => {
  const g = limpiar(null); assert.equal(sumar(g, [{ id: "a", tipo: "regalo", titulo: "Uno" }, { id: "a", tipo: "regalo", titulo: "Otro" }, { id: "b", tipo: "raro", titulo: "No" }], 1000), 1);
  assert.equal(sumar(g, [{ id: "a", tipo: "regalo", titulo: "Uno" }], 2000), 0); assert.equal(sinLeer(g), 1);
  sumar(g, Array.from({ length: 60 }, (_, i) => ({ id: `x${i}`, tipo: "insignia", titulo: "I", t: 3000 + i })), 0); assert.equal(g.lista.length, 40); assert.equal(g.lista[0].id, "x59");
  assert.equal(limpiar({ lista: [null, { id: 1 }, { id: "z", tipo: "cofre", t: 1, titulo: "Z" }, { id: "z", tipo: "cofre", t: 1, titulo: "Z" }] }).lista.length, 1);
  const t = Date.parse("2027-02-10T15:00:00-03:00"); assert.equal(cuando(t - 6e4, t), "Recién"); assert.equal(cuando(t - 3 * H, t), "Hace 3 h"); assert.equal(cuando(t - 20 * H, t), "Ayer"); assert.match(cuando(t - 9 * D, t), /1 de febrero/);
});
test("avisos: la app, el teléfono y el servidor hablan de lo mismo", () => {
  const lee = (x) => readFileSync(new URL(x, import.meta.url), "utf8"), plugin = lee("../../native/plugin/android/com/elesfit/reto90/avisos/AvisosPlugin.java"), app = lee("../legacy-app.js");
  for (const m of ["estado", "pedir", "programar", "cancelar", "widget", "destino"]) assert.match(plugin, new RegExp(`@PluginMethod public void ${m}\\(`), m);
  assert.match(lee("../../native/plugin/android/com/elesfit/reto90/avisos/CanalJob.java"), /\/v1\/reto90\/avisos\/ultimo\?grupo=/);
  assert.match(lee("../../backend/routes.js"), /path==="\/v1\/reto90\/avisos\/ultimo"/); assert.match(app, /quitarAvisos\(\);/);
});
