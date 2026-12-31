import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { ATLAS_GROUP_IDS, atlasGroupFor, unmappedLabel, musclesForOccurrence, findOccurrence } from "../../scripts/muscle-map.mjs";
import { ZONAS, ejerciciosDe, musculosDe } from "../ui/atlas.js";
import { MUSCULO } from "../ui/cuerpo.js";
import { RUTINA_MUSCULOS } from "../data/rutina-musculos.js";

const file = (rel) => new URL(`../${rel}`, import.meta.url);
const read = (rel) => readFileSync(file(rel), "utf8");
const catalog = JSON.parse(read("data/exercise-catalog.json"));
const inventory = JSON.parse(read("data/reto-production-inventory.json"));
const byId = new Map(catalog.exercises.map((row) => [row.id, row]));

test("every catalog muscle term maps to an atlas group or has a Spanish label; nothing is guessed", () => {
  const terms = new Set();
  for (const row of catalog.exercises) for (const t of [row.target, row.muscleGroup, ...row.secondaryMuscles]) terms.add(t);
  for (const t of terms) {
    const group = atlasGroupFor(t);
    if (group) assert.ok(ATLAS_GROUP_IDS.includes(group), t);
    else assert.notEqual(unmappedLabel(t), t, `sin etiqueta en español: ${t}`);
  }
  // Términos sin equivalente claro en el modelo quedan fuera del resaltado.
  for (const t of ["hip flexors", "serratus anterior", "core", "back", "rotator cuff", "cardiovascular system"]) assert.equal(atlasGroupFor(t), null, t);
});

test("routine exercises resolve to catalog muscles; local-only variants stay without data", () => {
  const goblet = musclesForOccurrence(findOccurrence(inventory, { routine: "f1a", slot: 1, context: "gym", label: "Sentadilla goblet" }), byId);
  assert.deepEqual(goblet.primary, ["quadriceps"]);
  assert.deepEqual([...goblet.secondary].sort(), ["calves", "glutes", "hamstrings"]);
  const deadBug = musclesForOccurrence(findOccurrence(inventory, { routine: "f1b", slot: 5, context: "gym", label: "Dead bug" }), byId);
  assert.deepEqual(deadBug.primary, ["abdominals"]);
  assert.deepEqual(deadBug.secondary, ["lower back"]);
  assert.deepEqual(deadBug.unmapped, ["Flexores de cadera"]);
  const plank = findOccurrence(inventory, { routine: "f1a", slot: 5, context: "gym", label: "Plancha" });
  assert.ok(plank, "the occurrence exists");
  assert.equal(musclesForOccurrence(plank, byId), null, "ef-reto-* has no catalog muscles: nothing is invented");
  const alternated = musclesForOccurrence(findOccurrence(inventory, { routine: "fc", slot: 3, context: "gym", label: "Curl de bíceps + extensión de tríceps (alternados)" }), byId);
  assert.deepEqual([...alternated.primary].sort(), ["biceps", "triceps"]);
  assert.equal(alternated.variants, 2);
  let withData = 0, without = 0;
  for (const o of inventory.occurrences) {
    const m = musclesForOccurrence(o, byId);
    if (m) { withData++; assert.ok(m.primary.length > 0, o.label); for (const g of [...m.primary, ...m.secondary]) assert.ok(ATLAS_GROUP_IDS.includes(g)); }
    else { without++; assert.ok(o.exerciseIds.every((id) => !byId.has(id)), o.label); }
  }
  assert.equal(withData + without, inventory.occurrences.length);
  assert.ok(withData > 0 && without > 0);
});

test("a changed routine label or slot does not pick another exercise", () => {
  assert.equal(findOccurrence(inventory, { routine: "f1a", slot: 1, context: "gym", label: "Sentadilla goblet editada" }), null);
  assert.equal(findOccurrence(inventory, { routine: "f1a", slot: 2, context: "gym", label: "Sentadilla goblet" }), null);
  assert.equal(findOccurrence(inventory, { routine: "f1a", slot: 1, context: "home", label: "Sentadilla goblet" }), null);
});

test("Atlas muscular usa el cuerpo por capas y la app ya no llama al modelo 3D", () => {
  assert.equal(existsSync(file("atlas3d")), false);
  const app = read("legacy-app.js");
  assert.match(app, /if\(v==="anatomia"\)openAnatomy\(\)/); assert.match(app, /montarAtlas\(/);
  for (const f of ["legacy-app.js", "sw.js", "index.html", "ui/atlas.js"]) assert.doesNotMatch(read(f), /atlas3d|\.glb|three\.module/, f);
});

test("cada músculo del cuerpo está una vez en la lista, y los ejercicios salen de la rutina", () => {
  const lista = ZONAS.flatMap(([, l]) => l);
  assert.equal(new Set(lista).size, lista.length); assert.deepEqual([...lista].sort(), Object.keys(MUSCULO).sort()); assert.deepEqual([...lista].sort(), [...ATLAS_GROUP_IDS].sort());
  const pecho = ejerciciosDe("chest"); assert.ok(pecho.length); assert.ok(pecho[0].a.includes("chest"));
  assert.equal(new Set(pecho.map((x) => x.nombre)).size, pecho.length, "sin repetidos");
  assert.ok(pecho.every((x, i) => !i || pecho[i - 1].directo >= x.directo), "primero los principales");
  const [rutina, r] = Object.entries(RUTINA_MUSCULOS)[0];
  assert.equal(musculosDe({ routine: rutina, slot: 0, context: "gym", label: r.gym[0][0] }).nombre, r.gym[0][0]);
  assert.equal(musculosDe({ routine: rutina, slot: 0, context: "gym", label: "otro ejercicio" }), null, "no se adivina");
});

test("atlas: cada músculo guarda la última vez que se trabajó de verdad", async () => {
  const { haceCuanto, trabajados } = await import("../ui/atlas.js");
  const t = trabajados([{ dias: 2, rutina: "f1a", lugar: "gym" }, { dias: 0, rutina: "f1a", lugar: "casa" }, { dias: 9, rutina: "f1b", lugar: "gym" }]);
  assert.equal(t.chest, 0); assert.equal(t.quadriceps, 0); assert.ok(!("triceps" in t), "ayudar no cuenta como trabajo directo"); assert.deepEqual(trabajados([]), {});
  assert.deepEqual([0, 1, 3].map(haceCuanto), ["Hoy", "Ayer", "Hace 3 días"]);
});
