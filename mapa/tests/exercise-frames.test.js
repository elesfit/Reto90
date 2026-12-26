import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const inv = read("../data/reto-production-inventory.json");
const frames = read("../data/exercise-frames-pilot.json");
const steps = read("../data/exercise-steps-pilot.json");
const ids = new Set(inv.assets.map((a) => a.id));

test("cada clip muestra un ejercicio del inventario y sus archivos existen", () => {
  assert.equal(frames.version, 2);
  for (const [id, c] of Object.entries(frames.clips)) {
    assert.ok(ids.has(c.exerciseId), id);
    assert.ok(c.frames.length && c.frames.every((f) => Number.isInteger(f) && f >= 1 && f <= 7), id);
    for (const f of c.frames) assert.ok(existsSync(new URL(`../../assets/v/ejercicios/${c.slug}/f${f}.webp`, import.meta.url)), `${id} f${f}`);
  }
});

test("una posición solo usa clips de los ejercicios exactos que la rutina le asigna", () => {
  const byKey = new Map(inv.occurrences.map((o) => [`${o.context}|${o.label}`, o.exerciseIds]));
  for (const [key, clipIds] of Object.entries(frames.exercises)) {
    assert.ok(byKey.has(key), key);
    for (const c of clipIds) assert.ok(byKey.get(key).includes(frames.clips[c].exerciseId), `${key} → ${c}`);
  }
  for (const key of byKey.keys()) assert.ok(frames.exercises[key]?.length, `sin fotogramas: ${key}`);
});

test("curl + tríceps alternados: el tríceps de gimnasio es la polea alta con cuerda (#21)", () => {
  const gym = frames.exercises["gym|Curl de bíceps + extensión de tríceps (alternados)"].map((c) => frames.clips[c]);
  assert.deepEqual(gym.map((c) => [c.exerciseId, c.slug, c.frames]), [
    ["ef-ex-0294", "curl-triceps-alternado", [1, 2]],
    ["ef-ex-0201", "extension-triceps-polea", [1, 2, 3, 4]],
  ]);
  assert.deepEqual(frames.exercises["gym|Extensión de tríceps en polea"].map((c) => frames.clips[c].slug), ["extension-triceps-polea"]);
  // La extensión con mancuerna sobre la cabeza (cuadros 3-4 del alternado) no se vincula a ningún ejercicio.
  for (const c of Object.values(frames.clips)) assert.ok(!(c.slug === "curl-triceps-alternado" && c.frames.some((f) => f > 2)));
});

test("cada ejercicio del inventario tiene explicación escrita en borrador", () => {
  for (const id of ids) {
    const e = steps.exercises[id];
    assert.ok(e && e.status === "draft" && e.steps.length >= 3 && e.steps.length <= 6, id);
    assert.ok(e.steps.every((s) => s.length > 0 && s.length <= 240), id);
  }
});

test("variantes de casa: peso muerto a una pierna sin carga y fondos con rodillas flexionadas", () => {
  const slugs = (k) => frames.exercises[k].map((c) => frames.clips[c].slug);
  assert.deepEqual(slugs("home|Peso muerto rumano a una pierna"), ["peso-muerto-una-pierna-sin-carga"]);
  assert.deepEqual(slugs("home|Fondos en silla"), ["fondos-silla-rodillas-flexionadas"]);
  // La versión con mancuernas no se vincula a ninguna posición de la rutina.
  assert.ok(Object.values(frames.clips).every((c) => c.slug !== "peso-muerto-una-pierna"));
  assert.ok(Object.values(frames.clips).filter((c) => c.slug === "remo-invertido-mesa").every((c) => c.exerciseId === "ef-reto-remo-mesa"));
});

test("dead bug: 7 cuadros, vuelve al centro antes de cambiar de lado (2,76 s por ciclo)", () => {
  for (const ctx of ["gym", "home"]) {
    const [c] = frames.exercises[`${ctx}|Dead bug`].map((id) => frames.clips[id]);
    assert.equal(c.slug, "dead-bug-alternado");
    assert.deepEqual(c.seq.map((x) => x[0]), [1, 2, 3, 4, 3, 2, 1, 5, 6, 7, 6, 5]);
    assert.equal(c.seq.reduce((a, x) => a + x[1], 0), 2760);
  }
});

test("el reproductor usa 320/180/180/340/180/180 ms para 4 cuadros y precarga antes de arrancar", () => {
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  assert.match(app, /4: \[\[1,320\],\[2,180\],\[3,180\],\[4,340\],\[3,180\],\[2,180\]\]/);
  assert.match(app, /im\.decode\(\)/);
});

test("figuras en producción: todas las posiciones tienen una, sin prender los pasos en borrador", () => {
  const app = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  const inv = JSON.parse(readFileSync(new URL("../data/reto-production-inventory.json", import.meta.url), "utf8"));
  const f = JSON.parse(readFileSync(new URL("../data/exercise-frames-pilot.json", import.meta.url), "utf8"));
  for (const o of inv.occurrences) assert.ok((f.exercises[`${o.context}|${o.label}`] || []).some(id => o.exerciseIds.includes(f.clips[id]?.exerciseId)), `${o.context} ${o.label}`);
  assert.doesNotMatch(app, /!TECHNIQUE_PILOT/);
  assert.match(app, /const TECHNIQUE_PILOT = \["elesfit-90-staging", "elesfit-preview"\]\.includes\(firebaseProjectId\);/);
  assert.doesNotMatch(app, /piloto en revisión/);
});

test("las planchas son isométricas: una sola posición, quieta", () => {
  for (const k of ["plancha", "plancha-lateral"]) assert.equal(frames.clips[k].frames.length, 1, k);
});
