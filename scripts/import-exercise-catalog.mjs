import { readFileSync, writeFileSync } from "node:fs";
import { indexExerciseCatalog } from "../mapa/data/exercise-catalog.js";

// Usage: node scripts/import-exercise-catalog.mjs /path/to/exercises.json SOURCE_COMMIT
// The upstream media, URLs, instructions and attribution fields are not copied.
const [source, sourceCommit] = process.argv.slice(2);
if (!source || !/^[a-f0-9]{40}$/.test(sourceCommit ?? "")) throw new Error("Provide source JSON and pinned commit");
const data = JSON.parse(readFileSync(source, "utf8"));
if (!Array.isArray(data) || data.length !== 1324) throw new Error("Unexpected dataset size; review changes before importing");
const exercises = data.map(row => {
  if (typeof row.id !== "string" || !/^\d{4}$/.test(row.id)) throw new Error("Unexpected upstream ID");
  return { id: `ef-ex-${row.id}`, name: row.name, category: row.category, equipment: row.equipment, target: row.target, muscleGroup: row.muscle_group, secondaryMuscles: row.secondary_muscles };
}).sort((a, b) => a.id.localeCompare(b.id));
const catalog = { version: 1, sourceCommit, exercises };
indexExerciseCatalog(catalog);
// One record per line to make additions and review straightforward.
writeFileSync(new URL("../mapa/data/exercise-catalog.json", import.meta.url), `{"version":1,"sourceCommit":"${sourceCommit}","exercises":[\n${exercises.map(row => JSON.stringify(row)).join(",\n")}\n]}\n`);
