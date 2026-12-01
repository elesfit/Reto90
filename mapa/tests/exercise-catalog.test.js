import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexExerciseCatalog, loadExerciseCatalog, mountExerciseVideo } from "../data/exercise-catalog.js";
import { buildRetoAssociations, resolveRetoExercise } from "../data/reto-exercise-associations.js";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const catalog = read("exercise-catalog.json");
const manifest = read("exercise-media.json");
const index = indexExerciseCatalog(catalog, manifest);

test("pinned catalog contains 1324 unique stable IDs and 2648 planned slots without external media", () => {
  assert.equal(index.exerciseCount, 1324);
  assert.equal(index.plannedSlots, 2648);
  assert.equal(index.approvedSlots, 0);
  assert.equal(catalog.sourceCommit, "7455efae41b330c265e7cd4b78dfa848e7ce5ebd");
  for (const item of catalog.exercises) assert.deepEqual(Object.keys(item).sort(), ["category", "equipment", "id", "muscleGroup", "name", "secondaryMuscles", "target"].sort());
});

test("search normalizes query and applies equipment, muscle and availability filters", () => {
  assert.equal(index.search({ query: "GÓBLET SQUAT", equipment: "dumbbell", muscle: "quads" })[0].id, "ef-ex-1760");
  assert.equal(index.search({ availableOnly: true, variant: "female" }).length, 0);
  assert.equal(index.mediaFor("ef-ex-1760", "male"), null);
});

test("invalid identifiers, duplicate IDs and unapproved or unknown media fail closed", () => {
  assert.throws(() => indexExerciseCatalog({ ...catalog, exercises: [catalog.exercises[0], catalog.exercises[0]] }));
  for (const asset of [{ exerciseId: "ef-ex-9999", variant: "male", owner: "ELESFIT", status: "approved", revision: 1 }, { exerciseId: "ef-ex-1760", variant: "male", owner: "other", status: "approved", revision: 1 }, { exerciseId: "ef-ex-1760", variant: "female", owner: "ELESFIT", status: "pending", revision: 1 }]) assert.throws(() => indexExerciseCatalog(catalog, { version: 1, assets: [asset] }));
});

test("approved variants have derived revisioned paths and no automatic video preload", () => {
  const approved = { exerciseId: "ef-ex-1760", variant: "female", owner: "ELESFIT", status: "approved", revision: 2, url: "https://example.invalid/foreign.mp4" };
  const i = indexExerciseCatalog(catalog, { version: 1, assets: [approved] });
  const media = i.mediaFor(approved.exerciseId, "female");
  assert.equal(i.mediaFor(approved.exerciseId, "male"), null);
  assert.equal(i.search({ variant: "female", availableOnly: true }).length, 1);
  const video = {};
  assert.equal(mountExerciseVideo(video, media, new URL("https://example.invalid/Reto90/")), true);
  assert.equal(video.preload, "none");
  assert.equal(video.src, "https://example.invalid/Reto90/assets/exercises/ef-ex-1760/female/v2/video.mp4");
  assert.equal(mountExerciseVideo({}, null), false);
  assert.throws(() => indexExerciseCatalog(catalog, { version: 1, assets: [approved, approved] }));
});

test("catalog loads metadata only on demand, and fails cleanly if unavailable", async () => {
  const requested = [];
  const loaded = await loadExerciseCatalog(async url => { requested.push(url.pathname); return { ok: true, json: async () => url.pathname.endsWith("exercise-catalog.json") ? catalog : manifest }; }, new URL("https://example.invalid/data/"));
  assert.equal(loaded.exerciseCount, 1324);
  assert.deepEqual(requested.sort(), ["/data/exercise-catalog.json", "/data/exercise-media.json"]);
  await assert.rejects(loadExerciseCatalog(async () => ({ ok: false }), new URL("https://example.invalid/data/")));
});

test("every existing reto routine has gym/home association slots; ambiguous labels stay pending", () => {
  const source = readFileSync(new URL("../legacy-app.js", import.meta.url), "utf8");
  const routines = JSON.parse(source.match(/const R = (\{.*\});/)[1]);
  const rows = buildRetoAssociations(routines, index);
  assert.equal(Object.keys(routines).length, 7);
  assert.equal(rows.length, 76);
  assert.equal(rows.filter(row => row.status === "linked").length, 12);
  assert.equal(resolveRetoExercise(rows, { routineId: "f1a", slot: 0, context: "gym", label: "Sentadilla goblet" }), "ef-ex-1760");
  assert.equal(resolveRetoExercise(rows, { routineId: "f1a", slot: 0, context: "home", label: "Sentadilla goblet con mochila o mancuerna" }), null);
  assert.equal(resolveRetoExercise(rows, { routineId: "f1a", slot: 0, context: "gym", label: "Otro movimiento" }), null);
});
