import { planValido } from "./racha.js";
/**
 * Firestore progress repository. Firebase SDK functions are injected so this
 * module remains testable without bundling a second SDK copy.
 *
 * The caller must pass the Firebase Auth instance and a successful Worker
 * authorization result. Firestore Security Rules remain the final authority.
 */
const SAFE_ID = /^[A-Za-z0-9_-]{1,96}$/;
const RESERVED_IDS = new Set(["initial-control-v1"]);
const isReserved = id => RESERVED_IDS.has(id) || /^week-(?:0[1-9]|1[0-3])$/.test(id);
const MAX_JSON_BYTES = 24 * 1024;
const ALLOWED_FIELDS = new Set([
  "day", "completed", "sessions", "habits", "loads", "notes", "updatedAt", "sessionModalities", "sessionDays", "trainingDays",
]);

function assertIdentity(uid, editionId) {
  if (typeof uid !== "string" || !SAFE_ID.test(uid) ||
      typeof editionId !== "string" || !SAFE_ID.test(editionId)) {
    throw new Error("Identidad o edición no válida.");
  }
}

function validateNested(value, depth = 0) {
  if (depth > 5) throw new Error("El progreso tiene demasiados niveles.");
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("El progreso contiene un número no válido.");
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 100) throw new Error("El progreso contiene demasiados elementos.");
    return value.map(item => validateNested(item, depth + 1));
  }
  if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
    throw new Error("El progreso contiene datos no válidos.");
  }
  const clean = {};
  for (const [key, item] of Object.entries(value)) {
    if (!key || ["__proto__", "prototype", "constructor"].includes(key) || key.length > 64) {
      throw new Error("El progreso contiene una propiedad no permitida.");
    }
    clean[key] = validateNested(item, depth + 1);
  }
  return clean;
}

function validateProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("El progreso no tiene un formato válido.");
  }
  const keys = Object.keys(value);
  if (!keys.length || keys.some(key => !ALLOWED_FIELDS.has(key))) {
    throw new Error("El progreso contiene campos no permitidos.");
  }
  const payload = validateNested(value);
  delete payload.updatedAt;
  if (payload.day !== undefined &&
      (!Number.isInteger(payload.day) || payload.day < 1 || payload.day > 90)) {
    throw new Error("El día debe estar entre 1 y 90.");
  }
  if (payload.completed !== undefined && typeof payload.completed !== "boolean") {
    throw new Error("El estado de finalización no es válido.");
  }
  if (payload.sessions !== undefined &&
      (!Array.isArray(payload.sessions) || payload.sessions.length > 24)) {
    throw new Error("La lista de sesiones no es válida.");
  }
  if(payload.sessionModalities!==undefined&&(!Array.isArray(payload.sessionModalities)||payload.sessionModalities.length!==4||!Array.from(payload.sessionModalities).every(v=>v===null||v==="gym"||v==="casa")))throw new Error("La modalidad de sesión no es válida.");
  // Días de la semana (0 lunes a 6 domingo): los tres elegidos y en cuál se hizo cada sesión.
  if (payload.trainingDays !== undefined && !planValido(payload.trainingDays)) throw new Error("Los días de entreno no son válidos.");
  if (payload.sessionDays !== undefined && (!Array.isArray(payload.sessionDays) || payload.sessionDays.length !== 4 || !Array.from(payload.sessionDays).every(v => v === null || (Number.isInteger(v) && v >= 0 && v <= 6)))) throw new Error("El día de la sesión no es válido.");
  if (payload.habits !== undefined &&
      (!payload.habits || typeof payload.habits !== "object" || Array.isArray(payload.habits))) {
    throw new Error("Los hábitos no tienen un formato válido.");
  }
  if (payload.loads !== undefined &&
      (!payload.loads || typeof payload.loads !== "object" || Array.isArray(payload.loads))) {
    throw new Error("Las cargas no tienen un formato válido.");
  }
  if (payload.notes !== undefined &&
      (typeof payload.notes !== "string" || payload.notes.length > 2000)) {
    throw new Error("Las notas superan el límite permitido.");
  }
  let serialized;
  try { serialized = JSON.stringify(payload); } catch { throw new Error("El progreso no se puede guardar."); }
  if (new TextEncoder().encode(serialized).byteLength > MAX_JSON_BYTES) {
    throw new Error("El registro supera el tamaño permitido.");
  }
  return payload;
}

export function createProgressRepository({
  auth,
  authorization,
  firestore,
  sdk,
} = {}) {
  const { doc, getDoc, setDoc, deleteDoc, serverTimestamp } = sdk || {};
  const accessGrant = authorization && Object.freeze({ ...authorization });
  if (!auth || !firestore || [doc, getDoc, setDoc, deleteDoc, serverTimestamp].some(fn => typeof fn !== "function")) {
    throw new Error("La integración de Firestore no está inicializada.");
  }
  const boundUid = auth.currentUser?.uid;

  function assertCurrentSession() {
    if (!auth.currentUser?.uid) throw new Error("Necesitás iniciar sesión.");
    if (!boundUid || auth.currentUser.uid !== boundUid) throw new Error("La sesión cambió; volvé a verificar el acceso.");
    return boundUid;
  }

  function currentPath(progressId) {
    const uid = assertCurrentSession();
    const editionId = accessGrant?.editionId;
    assertIdentity(uid, editionId);
    if (accessGrant?.authorized !== true ||
        !["read-write", "read-only"].includes(accessGrant.access)) {
      throw new Error("No tenés acceso autorizado a esta edición.");
    }
    if (typeof progressId !== "string" || !SAFE_ID.test(progressId) || isReserved(progressId)) {
      throw new Error("El identificador del progreso no es válido.");
    }
    return doc(firestore, "editions", editionId, "participants", uid, "progress", progressId);
  }

  return Object.freeze({
    async get(progressId) {
      const snapshot = await getDoc(currentPath(progressId));
      assertCurrentSession();
      return snapshot.exists() ? snapshot.data() : null;
    },

    async list(progressIds) {
      if (!Array.isArray(progressIds) || progressIds.length > 90 ||
          progressIds.some(id => typeof id !== "string" || !SAFE_ID.test(id) || isReserved(id))) {
        throw new Error("La consulta de progreso no es válida.");
      }
      const results = await Promise.all(progressIds.map(async id => {
        const snapshot = await getDoc(currentPath(id));
        return snapshot.exists() ? { ...snapshot.data(), id } : null;
      }));
      assertCurrentSession();
      return results.filter(Boolean);
    },

    async save(progressId, value) {
      const reference = currentPath(progressId);
      if (accessGrant.access !== "read-write") {
        throw new Error("Esta edición está disponible en modo de solo lectura.");
      }
      const data = validateProgress(value);
      await setDoc(reference, { ...data, updatedAt: serverTimestamp() }, { merge: true });
      assertCurrentSession();
      return { ok: true };
    },

    async remove(progressId) {
      const reference = currentPath(progressId);
      if (accessGrant.access !== "read-write") {
        throw new Error("Esta edición está disponible en modo de solo lectura.");
      }
      await deleteDoc(reference);
      assertCurrentSession();
      return { ok: true };
    },
  });
}

export { validateProgress };
