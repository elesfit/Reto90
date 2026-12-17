// Repeatable, non-destructive initialization of the E01 plan B seat counter.
// Creates commercialCapacity/ELESFIT_90 with zeros only when it does not exist
// (Firestore create precondition). An existing counter is validated and
// reported, never overwritten or "repaired". Staging/demo projects only.
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";
import { COMMERCIAL_TERMS } from "./commercial-capacity.js";
import { MANUAL_CAPACITY_PATH } from "./admin-service.js";

const KEYS = Object.freeze(["founderHeld", "founderSold", "normalHeld", "normalSold"]);
const defaults = { getPrivateDocument, commitPrivateWrites, firestoreFields };

function assertNonProduction(env) {
  const project = env?.FIREBASE_PROJECT_ID;
  if (env?.ELESFIT_ENVIRONMENT !== "staging" || typeof project !== "string" || project === "elesfit-90" ||
      !(project === "elesfit-90-staging" || project.startsWith("demo-"))) {
    throw new Error("Counter initialization is limited to the staging or demo project");
  }
}
export function readCounter(document) {
  const counts = {};
  for (const key of KEYS) {
    const raw = document?.fields?.[key]?.integerValue;
    const value = raw === undefined ? NaN : Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) throw new Error(`Invalid existing counter field ${key}`);
    counts[key] = value;
  }
  for (const tier of ["founder", "normal"]) {
    if (counts[`${tier}Held`] + counts[`${tier}Sold`] > COMMERCIAL_TERMS[tier].limit) throw new Error(`Existing ${tier} counter exceeds its limit`);
  }
  return counts;
}
export async function ensureManualCapacityCounter(env, { dependencies = defaults } = {}) {
  assertNonProduction(env);
  const existing = await dependencies.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
  if (existing) return { created: false, path: MANUAL_CAPACITY_PATH, counts: readCounter(existing) };
  const zeros = Object.fromEntries(KEYS.map((key) => [key, 0]));
  const saved = await dependencies.commitPrivateWrites(env, [{ mode: "create", path: MANUAL_CAPACITY_PATH, fields: dependencies.firestoreFields(zeros) }]);
  if (saved?.committed === true) return { created: true, path: MANUAL_CAPACITY_PATH, counts: zeros };
  // Lost a race with another initializer: report what is stored, untouched.
  const winner = await dependencies.getPrivateDocument(env, MANUAL_CAPACITY_PATH);
  if (!winner) throw new Error("Counter could not be initialized");
  return { created: false, path: MANUAL_CAPACITY_PATH, counts: readCounter(winner) };
}
