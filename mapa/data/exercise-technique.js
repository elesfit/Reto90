// «Ver técnica»: cruza la posición exacta de una rutina (rutina, ejercicio,
// casa/gimnasio y etiqueta tal como figura en la rutina) con el inventario de
// producción y el manifiesto de medios aprobados por ELESFIT.
// Reglas: solo se muestra un medio cuyo ID es exactamente uno de los que el
// inventario asigna a esa posición; nunca una variante parecida. El mismo ID
// usa el mismo archivo en todas las semanas. Nada se descarga hasta que la
// persona abre la ficha.
export const TECHNIQUE_VARIANTS = Object.freeze(["male", "female"]);
const ID = /^ef-(?:ex-\d{4}|reto-[a-z0-9]+(?:-[a-z0-9]+)*)$/;
const CONTEXTS = ["gym", "home"];

// `written` holds the steps approved by Leandro, shown everywhere. `pilot`
// (staging and Design Preview only) adds media with status "pilot".
export function indexTechnique(inventory, manifest = { version: 1, assets: [] }, { pilot = null, written = { version: 1, exercises: {} } } = {}) {
  if (inventory?.version !== 1 || !Array.isArray(inventory.occurrences) || !Array.isArray(inventory.assets)) throw new Error("Invalid production inventory");
  if (manifest?.version !== 1 || !Array.isArray(manifest.assets)) throw new Error("Invalid media manifest");
  const demos = new Map();
  for (const a of inventory.assets) {
    if (!ID.test(a?.id) || demos.has(a.id) || typeof a.name !== "string" || typeof a.equipment !== "string") throw new Error("Invalid inventory asset");
    demos.set(a.id, a);
  }
  const positions = new Map();
  for (const o of inventory.occurrences) {
    if (!CONTEXTS.includes(o?.context) || !Number.isInteger(o.slot) || o.slot < 1 || !Array.isArray(o.exerciseIds) || !o.exerciseIds.length || !o.exerciseIds.every(id => demos.has(id))) throw new Error("Invalid inventory occurrence");
    positions.set(`${o.routine}|${o.slot}|${o.context}`, o);
  }
  const media = new Map();
  for (const entry of manifest.assets) {
    const { exerciseId, variant, status, revision, owner } = entry ?? {};
    const key = `${exerciseId}:${variant}`;
    if (!demos.has(exerciseId) || !TECHNIQUE_VARIANTS.includes(variant) || media.has(key) || status !== "approved" || owner !== "ELESFIT" || !Number.isSafeInteger(revision) || revision < 1) throw new Error("Invalid or duplicate approved asset");
    // Paths are derived from the ID, never read from the manifest.
    const root = `assets/exercises/${exerciseId}/${variant}/v${revision}`;
    media.set(key, Object.freeze({ exerciseId, variant, revision, video: `${root}/video.mp4`, poster: `${root}/poster.webp` }));
  }
  const steps = new Map();
  if (pilot) {
    if (pilot.media?.version !== 1 || !Array.isArray(pilot.media.assets)) throw new Error("Invalid technique pilot");
    for (const entry of pilot.media.assets) {
      const { exerciseId, variant, status, revision, owner } = entry ?? {};
      const key = `${exerciseId}:${variant}`;
      if (!demos.has(exerciseId) || !TECHNIQUE_VARIANTS.includes(variant) || status !== "pilot" || owner !== "ELESFIT" || !Number.isSafeInteger(revision) || revision < 1) throw new Error("Invalid pilot asset");
      if (media.has(key)) continue; // An approved file always wins over a pilot one.
      const root = `assets/exercises/${exerciseId}/${variant}/v${revision}`;
      media.set(key, Object.freeze({ exerciseId, variant, revision, pilot: true, video: `${root}/video.mp4`, poster: `${root}/poster.webp` }));
    }
  }
  if (written?.version !== 1 || !written.exercises || typeof written.exercises !== "object") throw new Error("Invalid written steps");
  for (const [id, text] of Object.entries(written.exercises)) {
    if (!demos.has(id) || text?.status !== "approved" || !Array.isArray(text.steps) || !text.steps.length || text.steps.length > 6 || !text.steps.every(x => typeof x === "string" && x.length > 0 && x.length <= 240)) throw new Error("Invalid written steps");
    steps.set(id, Object.freeze({ status: "approved", steps: Object.freeze([...text.steps]) }));
  }
  const mediaFor = id => TECHNIQUE_VARIANTS.map(v => media.get(`${id}:${v}`)).find(Boolean) ?? null;
  // slot is 0-based here (as in the routine table); the inventory stores 1-based positions.
  function techniqueFor({ routine, slot, context, label }) {
    const o = positions.get(`${routine}|${slot + 1}|${context}`);
    if (!o || o.label !== label) return null; // A renamed or reordered exercise never inherits another one's video.
    return Object.freeze({ label, prescription: o.prescription, demos: o.exerciseIds.map(id => { const d = demos.get(id); return Object.freeze({ id, name: d.name, equipment: d.equipment, media: mediaFor(id), text: steps.get(id) ?? null }); }) });
  }
  return Object.freeze({ techniqueFor, approvedCount: media.size });
}

export async function loadTechnique(fetcher = fetch, base = new URL("./", import.meta.url), { pilot = false } = {}) {
  const read = async name => {
    const response = await fetcher(new URL(name, base), { credentials: "same-origin" });
    if (!response.ok) throw new Error("Technique data unavailable");
    return response.json();
  };
  const [inventory, manifest, written, media] = await Promise.all([read("reto-production-inventory.json"), read("exercise-media.json"), read("exercise-steps.json"), ...(pilot ? [read("exercise-media-pilot.json")] : [])]);
  return indexTechnique(inventory, manifest, { written, pilot: pilot ? { media } : null });
}

// Mounts one approved demonstration. Only called after the person opens «Ver técnica».
export function mountTechniqueVideo(video, media, assetRoot = new URL("../../", import.meta.url)) {
  if (!media || !ID.test(media.exerciseId) || !TECHNIQUE_VARIANTS.includes(media.variant) || !Number.isSafeInteger(media.revision) || media.revision < 1) throw new Error("Invalid media reference");
  const root = `assets/exercises/${media.exerciseId}/${media.variant}/v${media.revision}`;
  video.preload = "metadata";
  video.playsInline = true;
  video.controls = true;
  video.muted = true;
  video.poster = new URL(`${root}/poster.webp`, assetRoot).href;
  video.src = new URL(`${root}/video.mp4`, assetRoot).href;
  return video;
}
