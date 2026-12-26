import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexTechnique, loadTechnique, mountTechniqueVideo } from "../data/exercise-technique.js";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const inventory = read("reto-production-inventory.json");
const approved = (exerciseId, variant = "male", revision = 1) => ({ exerciseId, variant, revision, status: "approved", owner: "ELESFIT" });

test("today no Reto90 demonstration is approved, so «Ver técnica» shows no video", () => {
  const manifest = read("exercise-media.json");
  const index = indexTechnique(inventory, manifest);
  assert.equal(index.approvedCount, 0);
  for (const o of inventory.occurrences) {
    const t = index.techniqueFor({ routine: o.routine, slot: o.slot - 1, context: o.context, label: o.label });
    assert.ok(t, `${o.routine} ${o.slot} ${o.context}`);
    assert.ok(t.demos.every(d => d.media === null));
  }
});

test("only the exact demonstration assigned to the position is shown; a similar variant never fills a gap", () => {
  const index = indexTechnique(inventory, { version: 1, assets: [approved("ef-ex-1760")] });
  const gym = index.techniqueFor({ routine: "f1a", slot: 0, context: "gym", label: "Sentadilla goblet" });
  assert.equal(gym.demos.length, 1); assert.equal(gym.demos[0].media.video, "assets/exercises/ef-ex-1760/male/v1/video.mp4");
  // Home position lists both exact options; the backpack version stays without video.
  const home = index.techniqueFor({ routine: "f1a", slot: 0, context: "home", label: "Sentadilla goblet con mochila o mancuerna" });
  assert.deepEqual(home.demos.map(d => [d.id, Boolean(d.media)]), [["ef-ex-1760", true], ["ef-reto-goblet-mochila", false]]);
  // Bulgarian split squat (similar leg movement) gets nothing from the goblet video.
  const bulgara = index.techniqueFor({ routine: "f2a", slot: 0, context: "home", label: "Sentadilla búlgara" });
  assert.ok(bulgara.demos.every(d => d.media === null));
});

test("a repeated exercise reuses the same file in every week and routine", () => {
  const index = indexTechnique(inventory, { version: 1, assets: [approved("ef-ex-0198", "female", 2)] });
  const files = new Set(inventory.occurrences.filter(o => o.exerciseIds.includes("ef-ex-0198"))
    .map(o => index.techniqueFor({ routine: o.routine, slot: o.slot - 1, context: o.context, label: o.label }).demos.find(d => d.id === "ef-ex-0198").media.video));
  assert.deepEqual([...files], ["assets/exercises/ef-ex-0198/female/v2/video.mp4"]);
});

test("a renamed or moved exercise does not inherit a video", () => {
  const index = indexTechnique(inventory, { version: 1, assets: [approved("ef-ex-1760")] });
  assert.equal(index.techniqueFor({ routine: "f1a", slot: 0, context: "gym", label: "Sentadilla goblet pesada" }), null);
  assert.equal(index.techniqueFor({ routine: "f1a", slot: 1, context: "gym", label: "Sentadilla goblet" }), null);
});

test("unapproved, third-party, unknown or duplicate media is rejected", () => {
  for (const bad of [{ ...approved("ef-ex-1760"), status: "draft" }, { ...approved("ef-ex-1760"), owner: "Gym" }, approved("ef-ex-0001"), approved("ef-ex-1760", "other"), { ...approved("ef-ex-1760"), revision: 0 }])
    assert.throws(() => indexTechnique(inventory, { version: 1, assets: [bad] }));
  assert.throws(() => indexTechnique(inventory, { version: 1, assets: [approved("ef-ex-1760"), approved("ef-ex-1760")] }));
});

test("video paths are derived from the ID and mounted only on request", async () => {
  const video = {};
  mountTechniqueVideo(video, { exerciseId: "ef-reto-plancha-frontal", variant: "male", revision: 3 }, new URL("https://example.invalid/"));
  assert.equal(video.src, "https://example.invalid/assets/exercises/ef-reto-plancha-frontal/male/v3/video.mp4");
  assert.equal(video.preload, "metadata");
  assert.throws(() => mountTechniqueVideo({}, { exerciseId: "../x", variant: "male", revision: 1 }));
  await assert.rejects(loadTechnique(async () => ({ ok: false }), new URL("https://example.invalid/data/")));
});

test("technique pilot: exact variants only, staging/preview only, files present and light", async () => {
  const media = read("exercise-media-pilot.json"), steps = read("exercise-steps.json");
  const index = indexTechnique(inventory, read("exercise-media.json"), { written: steps, pilot: { media } });
  const connected = inventory.occurrences.flatMap(o => index.techniqueFor({ routine: o.routine, slot: o.slot - 1, context: o.context, label: o.label }).demos.filter(d => d.media).map(d => `${o.routine}|${o.slot}|${o.context}|${d.id}`));
  // Sin videos: «Ver técnica» muestra solo las animaciones de fotogramas de ELESFIT.
  assert.deepEqual(media.assets, []);
  assert.deepEqual(connected, []);
  // Similar movements stay without video: machine hip thrust, single-leg glute bridge, dumbbell row.
  for (const [routine, slot, context] of [["f1a", 3, "home"], ["f2a", 2, "gym"], ["fc", 0, "home"]]) {
    const o = inventory.occurrences.find(x => x.routine === routine && x.slot === slot + 1 && x.context === context);
    assert.ok(index.techniqueFor({ routine, slot, context, label: o.label }).demos.every(d => !d.media));
  }
  const goblet = index.techniqueFor({ routine: "f1a", slot: 0, context: "gym", label: "Sentadilla goblet" }).demos[0];
  assert.equal(goblet.text.status, "approved"); assert.ok(goblet.text.steps.length >= 3);
  // Without the pilot option (production) the approved steps are shown and pilot files are never requested.
  const requested = [];
  const prod = await loadTechnique(async url => { requested.push(String(url)); return { ok: true, json: async () => read(String(url).split("/").pop()) }; }, new URL("https://example.invalid/data/"));
  assert.ok(requested.every(u => !u.includes("pilot")));
  assert.ok(prod.techniqueFor({ routine: "f1a", slot: 0, context: "gym", label: "Sentadilla goblet" }).demos.every(d => !d.media && d.text?.status === "approved"));
  // Pilot entries must say "pilot"; a draft step is rejected everywhere, so it cannot reach production.
  assert.throws(() => indexTechnique(inventory, { version: 1, assets: [] }, { pilot: { media: { version: 1, assets: [{ exerciseId: "ef-ex-1760", variant: "male", revision: 1, owner: "ELESFIT", status: "approved" }] } } }));
  assert.throws(() => indexTechnique(inventory, { version: 1, assets: [] }, { written: { version: 1, exercises: { "ef-ex-1760": { status: "draft", steps: ["x"] } } } }));
  for (const a of media.assets) for (const file of ["video.mp4", "poster.webp"]) {
    const bytes = readFileSync(new URL(`../../assets/exercises/${a.exerciseId}/${a.variant}/v${a.revision}/${file}`, import.meta.url));
    assert.ok(bytes.length < 150_000, `${a.exerciseId} ${file} ${bytes.length}`);
    if (file === "video.mp4") assert.equal(bytes.subarray(4, 8).toString(), "ftyp");
  }
});
