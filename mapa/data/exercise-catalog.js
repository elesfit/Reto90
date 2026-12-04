// Public exercise metadata only. Never put participant photos or signed URLs here.
export const VARIANTS = Object.freeze(["male", "female"]);
const ID = /^ef-ex-\d{4}$/;
const SHA = /^[a-f0-9]{40}$/;
const clean = value => typeof value === "string" && value.trim().length > 0;
const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function indexExerciseCatalog(catalog, manifest = { version: 1, assets: [] }) {
  if (catalog?.version !== 1 || !SHA.test(catalog.sourceCommit) || !Array.isArray(catalog.exercises)) throw new Error("Invalid exercise catalog");
  if (manifest?.version !== 1 || !Array.isArray(manifest.assets)) throw new Error("Invalid media manifest");
  const index = new Map();
  for (const row of catalog.exercises) {
    const { id, name, category, equipment, target, muscleGroup, secondaryMuscles } = row;
    if (!ID.test(id) || index.has(id) || ![name, category, equipment, target, muscleGroup].every(clean) || !Array.isArray(secondaryMuscles) || !secondaryMuscles.every(clean)) throw new Error("Invalid or duplicate exercise");
    index.set(id, Object.freeze({ id, name, category, equipment, target, muscleGroup, secondaryMuscles: Object.freeze([...secondaryMuscles]) }));
  }
  const assets = new Map();
  for (const entry of manifest.assets) {
    const { exerciseId, variant, status, revision, owner } = entry;
    const key = `${exerciseId}:${variant}`;
    if (!index.has(exerciseId) || !VARIANTS.includes(variant) || assets.has(key) || status !== "approved" || owner !== "ELESFIT" || !Number.isSafeInteger(revision) || revision < 1) throw new Error("Invalid or duplicate approved asset");
    // Derive paths; never trust URLs read from a manifest.
    const root = `assets/exercises/${exerciseId}/${variant}/v${revision}`;
    assets.set(key, Object.freeze({ exerciseId, variant, revision, video: `${root}/video.mp4`, poster: `${root}/poster.webp` }));
  }
  function mediaFor(id, variant) { return VARIANTS.includes(variant) ? assets.get(`${id}:${variant}`) ?? null : null; }
  function search({ query = "", category = "", equipment = "", muscle = "", variant = "", availableOnly = false } = {}) {
    if (variant && !VARIANTS.includes(variant)) return [];
    const q = normalize(query);
    return Array.from(index.values()).filter(row => {
      const muscles = [row.target, row.muscleGroup, ...row.secondaryMuscles].map(normalize);
      return (!q || normalize([row.id, row.name, row.category, row.equipment, ...muscles].join(" ")).includes(q)) &&
        (!category || normalize(row.category) === normalize(category)) && (!equipment || normalize(row.equipment) === normalize(equipment)) &&
        (!muscle || muscles.includes(normalize(muscle))) && (!availableOnly || (variant ? mediaFor(row.id, variant) : VARIANTS.some(v => mediaFor(row.id, v))));
    });
  }
  return Object.freeze({ get: id => index.get(id) ?? null, mediaFor, search, exerciseCount: index.size, plannedSlots: index.size * VARIANTS.length, approvedSlots: assets.size });
}

// Invoke only on demand from an already authorized exercise detail view.
// The module itself does not preload or fetch any video.
export async function loadExerciseCatalog(fetcher = fetch, base = new URL("./", import.meta.url)) {
  const read = async name => {
    const response = await fetcher(new URL(name, base), { credentials: "same-origin" });
    if (!response.ok) throw new Error("Exercise catalog unavailable");
    return response.json();
  };
  const [catalog, manifest] = await Promise.all([read("exercise-catalog.json"), read("exercise-media.json")]);
  return indexExerciseCatalog(catalog, manifest);
}

export function mountExerciseVideo(video, media, assetRoot = new URL("../../", import.meta.url)) {
  if (!media) return false;
  // Revalidate the derived path before touching a media element.
  if (!ID.test(media.exerciseId) || !VARIANTS.includes(media.variant) || !Number.isSafeInteger(media.revision) || media.revision < 1) throw new Error("Invalid media reference");
  const root = `assets/exercises/${media.exerciseId}/${media.variant}/v${media.revision}`;
  video.preload = "none";
  video.playsInline = true;
  video.controls = true;
  video.poster = new URL(`${root}/poster.webp`, assetRoot).href;
  video.src = new URL(`${root}/video.mp4`, assetRoot).href;
  return true;
}
