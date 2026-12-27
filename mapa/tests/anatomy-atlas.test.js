import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { ATLAS_GROUP_IDS, atlasGroupFor, unmappedLabel, musclesForOccurrence, findOccurrence, ATLAS_CATEGORIES, categoryOf, preferredSide } from "../atlas3d/muscle-map.js";
import { ZONAS, ejerciciosDe, musculosDe } from "../ui/atlas.js";
import { MUSCULO } from "../ui/cuerpo.js";
import { RUTINA_MUSCULOS } from "../data/rutina-musculos.js";

const file = (rel) => new URL(`../${rel}`, import.meta.url);
const read = (rel) => readFileSync(file(rel), "utf8");
const catalog = JSON.parse(read("data/exercise-catalog.json"));
const inventory = JSON.parse(read("data/reto-production-inventory.json"));
const byId = new Map(catalog.exercises.map((row) => [row.id, row]));
const registry = JSON.parse(read("atlas3d/grupos-musculares.json"));

test("the 17 atlas groups match the registry shipped with the model", () => {
  assert.equal(registry.length, 17);
  assert.deepEqual(registry.map((g) => g.id).sort(), [...ATLAS_GROUP_IDS].sort());
  for (const g of registry) assert.ok(g.nombre && g.mallas > 0);
});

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

test("model, decoder and three.js are local, unmodified model, with credits and CC BY-SA 4.0", () => {
  const glb = readFileSync(file("atlas3d/ELESFIT_Atlas_Muscular_3D.glb"));
  assert.equal(createHash("sha256").update(glb).digest("hex").slice(0, 20), "a9aed83a2fa1e0b70a44", "GLB del paquete, sin regenerar");
  for (const rel of ["atlas3d/CC-BY-SA-4.0.txt", "atlas3d/LICENSE-upstream.txt", "atlas3d/CREDITOS.md", "atlas3d/vendor/LICENSE", "atlas3d/draco/LICENSE", "atlas3d/draco/draco_decoder.wasm", "atlas3d/draco/draco_wasm_wrapper.js", "atlas3d/draco/draco_decoder.js"]) assert.ok(statSync(file(rel)).size > 0, rel);
  assert.match(read("atlas3d/CC-BY-SA-4.0.txt"), /Attribution-ShareAlike 4\.0/);
  const screen = read("atlas3d/anatomy-screen.js");
  for (const credit of ["Free Muscles", "Z-Anatomy", "Lluís Vinent", "BodyParts3D", "CC BY-SA 4.0", "creativecommons.org/licenses/by-sa/4.0"]) assert.ok(screen.includes(credit), credit);
  for (const name of readdirSync(file("atlas3d/vendor"))) {
    if (!name.endsWith(".js")) continue;
    const src = read(`atlas3d/vendor/${name}`);
    assert.doesNotMatch(src, /from\s+['"]three['"]/, `${name}: bare specifier`);
    assert.doesNotMatch(src, /^\s*import[^;]+https?:/m, `${name}: remote import`);
  }
  for (const rel of ["atlas3d/atlas-viewer.js", "atlas3d/anatomy-screen.js"]) assert.doesNotMatch(read(rel), /import\s[^;]*https?:\/\//, rel);
});

test("Atlas muscular usa el cuerpo por capas y la app ya no llama al modelo 3D", () => {
  const app = read("legacy-app.js");
  assert.match(app, /if\(v==="anatomia"\)openAnatomy\(\)/); assert.match(app, /montarAtlas\(/);
  for (const f of ["legacy-app.js", "sw.js", "index.html", "ui/atlas.js"]) assert.doesNotMatch(read(f), /atlas3d|\.glb|three\.module/, f);
});

test("cada músculo del cuerpo está una vez en la lista, y los ejercicios salen de la rutina", () => {
  const lista = ZONAS.flatMap(([, l]) => l);
  assert.equal(new Set(lista).size, lista.length); assert.deepEqual([...lista].sort(), Object.keys(MUSCULO).sort());
  const pecho = ejerciciosDe("chest"); assert.ok(pecho.length); assert.ok(pecho[0].a.includes("chest"));
  assert.equal(new Set(pecho.map((x) => x.nombre)).size, pecho.length, "sin repetidos");
  assert.ok(pecho.every((x, i) => !i || pecho[i - 1].directo >= x.directo), "primero los principales");
  const [rutina, r] = Object.entries(RUTINA_MUSCULOS)[0];
  assert.equal(musculosDe({ routine: rutina, slot: 0, context: "gym", label: r.gym[0][0] }).nombre, r.gym[0][0]);
  assert.equal(musculosDe({ routine: rutina, slot: 0, context: "gym", label: "otro ejercicio" }), null, "no se adivina");
});

test("the Grupos panel splits the 17 groups into Torso, Core and Piernas without gaps or repeats", () => {
  assert.deepEqual(ATLAS_CATEGORIES.map((c) => c.nombre), ["Torso", "Core", "Piernas"]);
  const all = ATLAS_CATEGORIES.flatMap((c) => c.groups);
  assert.equal(new Set(all).size, all.length, "no group in two categories");
  assert.deepEqual([...all].sort(), [...ATLAS_GROUP_IDS].sort());
  assert.equal(categoryOf("lats"), "torso");
  assert.equal(categoryOf("abdominals"), "core");
  assert.equal(categoryOf("hamstrings"), "piernas");
  assert.equal(preferredSide("lats"), "back");
  assert.equal(preferredSide("chest"), "front");
  assert.equal(preferredSide("shoulders"), null);
});
