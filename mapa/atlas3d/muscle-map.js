// Equivalencias entre el vocabulario del catálogo de ejercicios
// (mapa/data/exercise-catalog.json) y los 17 grupos del Atlas muscular 3D
// (grupos-musculares.json). Solo lógica pura: sin DOM ni red.
//
// Regla: un término del catálogo se resalta solo si corresponde sin dudas a
// un grupo del modelo. Los términos sin equivalente (por ejemplo, flexores de
// cadera o serrato) se muestran como texto, nunca como un grupo inventado.

export const ATLAS_GROUP_IDS = Object.freeze([
  "forearms", "neck", "calves", "lower back", "quadriceps", "adductors", "shoulders", "chest", "glutes",
  "abdominals", "middle back", "triceps", "biceps", "hamstrings", "abductors", "traps", "lats",
]);

const TO_ATLAS = Object.freeze({
  abs: "abdominals", abdominals: "abdominals", "lower abs": "abdominals", obliques: "abdominals",
  pectorals: "chest", chest: "chest", "upper chest": "chest",
  delts: "shoulders", deltoids: "shoulders", shoulders: "shoulders", "rear deltoids": "shoulders",
  biceps: "biceps", triceps: "triceps",
  forearms: "forearms", "wrist flexors": "forearms", "wrist extensors": "forearms",
  lats: "lats", "latissimus dorsi": "lats",
  "upper back": "middle back", rhomboids: "middle back",
  traps: "traps", trapezius: "traps",
  "lower back": "lower back", spine: "lower back",
  glutes: "glutes",
  quads: "quadriceps", quadriceps: "quadriceps",
  hamstrings: "hamstrings",
  calves: "calves", soleus: "calves",
  adductors: "adductors", "inner thighs": "adductors",
  abductors: "abductors",
  "levator scapulae": "neck", sternocleidomastoid: "neck",
});

// Etiquetas en español para lo que no tiene grupo en el modelo.
const UNMAPPED_ES = Object.freeze({
  "hip flexors": "Flexores de cadera", "serratus anterior": "Serrato anterior", core: "Core",
  back: "Espalda (sin detalle)", "rotator cuff": "Manguito rotador", brachialis: "Braquial",
  "grip muscles": "Músculos de agarre", hands: "Manos", wrists: "Muñecas", ankles: "Tobillos",
  "ankle stabilizers": "Estabilizadores del tobillo", feet: "Pies", shins: "Tibiales",
  groin: "Ingle", "cardiovascular system": "Sistema cardiovascular",
});

const norm = (value) => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function atlasGroupFor(term) {
  return Object.hasOwn(TO_ATLAS, norm(term)) ? TO_ATLAS[norm(term)] : null;
}

export function unmappedLabel(term) {
  const key = norm(term);
  return Object.hasOwn(UNMAPPED_ES, key) ? UNMAPPED_ES[key] : key;
}

/**
 * Músculos de una ocurrencia de rutina según el catálogo.
 * - `occurrence`: fila de reto-production-inventory.json.
 * - `catalogById`: Map id → fila del catálogo (solo ids ef-ex-*).
 * Devuelve null si ninguna variante tiene datos en el catálogo. Las variantes
 * locales `ef-reto-*` no traen músculos y no se completan.
 */
export function musclesForOccurrence(occurrence, catalogById) {
  const rows = (occurrence?.exerciseIds || []).map((id) => catalogById.get(id)).filter(Boolean);
  if (!rows.length) return null;
  const primary = new Set(), secondary = new Set(), unmapped = new Set();
  const add = (term, bucket) => {
    const group = atlasGroupFor(term);
    if (group) bucket.add(group); else unmapped.add(unmappedLabel(term));
  };
  for (const row of rows) add(row.target, primary);
  for (const row of rows) for (const term of [row.muscleGroup, ...(row.secondaryMuscles || [])]) add(term, secondary);
  for (const group of primary) secondary.delete(group);
  return Object.freeze({
    primary: Object.freeze([...primary]), secondary: Object.freeze([...secondary]),
    unmapped: Object.freeze([...unmapped].sort((a, b) => a.localeCompare(b, "es"))),
    variants: rows.length, exerciseIds: Object.freeze(rows.map((row) => row.id)),
  });
}

/** Busca la ocurrencia exacta; si la rutina o la etiqueta cambiaron, no adivina. */
export function findOccurrence(inventory, { routine, slot, context, label }) {
  return (inventory?.occurrences || []).find((row) => row.routine === routine && row.slot === slot && row.context === context && row.label === label) ?? null;
}

// Categorías del panel «Grupos» (mismas tres de la pantalla Anatomía).
export const ATLAS_CATEGORIES = Object.freeze([
  Object.freeze({ id: "torso", nombre: "Torso", groups: Object.freeze(["chest", "shoulders", "traps", "lats", "middle back", "biceps", "triceps", "forearms", "neck"]) }),
  Object.freeze({ id: "core", nombre: "Core", groups: Object.freeze(["abdominals", "lower back"]) }),
  Object.freeze({ id: "piernas", nombre: "Piernas", groups: Object.freeze(["glutes", "quadriceps", "hamstrings", "adductors", "abductors", "calves"]) }),
]);
export const categoryOf = (group) => ATLAS_CATEGORIES.find((c) => c.groups.includes(group))?.id || null;

// Vista que muestra mejor cada grupo al elegirlo desde el panel (el resto no cambia la vista).
const BACK_VIEW = new Set(["lats", "middle back", "traps", "lower back", "glutes", "hamstrings", "triceps"]);
const FRONT_VIEW = new Set(["chest", "abdominals", "biceps", "quadriceps", "adductors"]);
export const preferredSide = (group) => (BACK_VIEW.has(group) ? "back" : FRONT_VIEW.has(group) ? "front" : null);
