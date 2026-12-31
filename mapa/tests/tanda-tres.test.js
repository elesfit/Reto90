import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { momentoRafi, tarjetaMomento } from "../ui/pantallas.js";
import { comparables, tarjetaAntesDespues } from "../ui/antes-despues.js";
import { resumenGraduacion, seGradua } from "../ui/graduacion.js";
import { DISENOS } from "../ui/compartir.js";
import { capasCuerpo } from "../ui/cuerpo.js";

const store = new Map(), vibro = [];
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
Object.defineProperty(globalThis, "navigator", { value: { vibrate: (p) => vibro.push(p) }, configurable: true });
const { EFECTOS, TIPOS, NOMBRES, ponerTipo, sonar, tipoActivo } = await import("../ui/sonidos.js");
const { ponerVibracion, vibrar } = await import("../ui/vibrar.js");

const dia = { hora: 21, hayEntreno: true, entrenado: false, pasos: 400, meta: 7000, comida: false, sumado: false, racha: 5 };
test("Rafi avisa desde las 21 solo si falta algo, y siempre con un botón", () => {
  assert.equal(momentoRafi({ ...dia, hora: 20 }), null, "un día de entreno no interrumpe antes");
  assert.equal(momentoRafi(dia).accion, "entreno"); assert.match(momentoRafi(dia).titulo, /3 horas/); assert.match(momentoRafi({ ...dia, hora: 23 }).titulo, /Última hora/);
  const pasos = momentoRafi({ ...dia, hayEntreno: false }); assert.equal(pasos.accion, "pasos"); assert.match(pasos.texto, /6\.600 pasos/);
  assert.equal(momentoRafi({ ...dia, sumado: true, entrenado: true }).accion, "comida"); assert.equal(momentoRafi({ ...dia, sumado: true, comida: true }), null);
  assert.match(tarjetaMomento(momentoRafi(dia), () => "x.webp"), /data-rh="entreno"/);
});
test("los días sin pesas Rafi propone moverse suave", () => {
  const m = momentoRafi({ ...dia, hora: 11, hayEntreno: false }); assert.equal(m.tipo, "suave"); assert.equal(m.ideas.length, 3); assert.match(tarjetaMomento(m, () => ""), /data-rh="dias"[^>]*aria-label="Cambiar mis días de entreno"[^>]*>Cambiar días/); assert.equal((tarjetaMomento(m, () => "").match(/<button/g)).length, 1);
  assert.equal(momentoRafi({ ...dia, hora: 11, hayEntreno: false, entrenado: true }), null, "si entrenó igual, no le pide descansar");
});
test("antes y después necesita dos fotos de la misma pose", () => {
  const hay = (k, p) => (p === "fr" && k !== 9) || (p === "pe" && k === 1), l = comparables([1, 5, 9, 13], [["fr", "Frente"], ["pe", "Perfil"]], hay);
  assert.deepEqual(l, [{ id: "fr", nombre: "Frente", con: [1, 5, 13] }]); assert.match(tarjetaAntesDespues(l, (k) => `C${k}`), /data-antes="1" data-despues="13"[\s\S]*data-ad-con="5"/);
  assert.equal(tarjetaAntesDespues([], String), "");
});
test("la graduación sale al cumplir el día 90 o después, y no adelanta el resultado", () => {
  const g = { dia: 89, sumoHoy: false, entrenos: 30, dias: 80 };
  assert.equal(seGradua(g), false); assert.equal(seGradua({ ...g, sumoHoy: true }), true); assert.equal(seGradua({ ...g, dia: 90 }), true); assert.equal(seGradua({ dia: 95, entrenos: 0, dias: 0 }), false); assert.equal(seGradua({ ...g, dia: 88, sumoHoy: true }), false);
  assert.deepEqual(resumenGraduacion({ dias: 80, racha: 41, kg: 0, pasos: 612000, entrenos: 38 }).map((x) => x[1]), ["días cumplidos", "días de mejor racha", "entrenos", "pasos"], "sin kilos no muestra un cero");
  const js = readFileSync(new URL("../ui/graduacion.js", import.meta.url), "utf8"); assert.match(js, /El resultado final se conoce después de la revisión/); assert.doesNotMatch(js, /[Rr]anking|Monolito/);
  assert.equal(DISENOS.graduacion[0], "diploma");
});
test("cada tipo de sonido se apaga por separado y todos los sonidos tienen tipo", async () => {
  const con = TIPOS.flatMap((x) => x[3]); assert.deepEqual([...NOMBRES, ...Object.keys(EFECTOS)].sort(), [...con, "error"].sort());
  ponerTipo("comunidad", false); assert.equal(tipoActivo("comunidad"), false); assert.equal(tipoActivo("logros"), true); assert.equal(await sonar("like"), false); ponerTipo("comunidad", true); assert.equal(tipoActivo("comunidad"), true);
});
test("la vibración se puede apagar", () => { vibrar(9); ponerVibracion(false); vibrar(9); ponerVibracion(true); assert.deepEqual(vibro, [9]); });
test("cada músculo de la tarjeta para compartir tiene su dibujo", () => {
  for (const v of ["front", "back"]) for (const c of capasCuerpo(v, { a: ["chest", "lats", "glutes"], b: ["biceps", "middle back"] })) assert.ok(existsSync(new URL("../" + c.src, import.meta.url)), c.src);
});
