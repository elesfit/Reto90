/**
 * Firestore progress repository. Firebase SDK functions are injected so this
 * module remains testable without bundling a second SDK copy.
 *
 * The caller must pass the Firebase Auth instance and a successful Worker
 * authorization result. Firestore Security Rules remain the final authority.
 */
const SAFE_ID = /^[A-Za-z0-9_-]{1,96}$/;
const MAX_JSON_BYTES = 24 * 1024;
const ALLOWED_FIELDS = new Set([
  "day", "completed", "sessions", "habits", "loads", "notes", "updatedAt",
]);

function assertIdentity(uid, editionId) {
  if (typeof uid !== "string" || !SAFE_ID.test(uid) ||
      typeof editionId !== "string" || !SAFE_ID.test(editionId)) {
    throw new Error("Identidad o edición no válida.");
  }
}

function validateProgress(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("El progreso no tiene un formato válido.");
  }
  const keys = Object.keys(value);
  if (!keys.length || keys.some(key => !ALLOWED_FIELDS.has(key))) {
    throw new Error("El progreso contiene campos no permitidos.");
  }
  const payload = { ...value };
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
  if (!auth || !firestore || [doc, getDoc, setDoc, deleteDoc, serverTimestamp].some(fn => typeof fn !== "function")) {
    throw new Error("La integración de Firestore no está inicializada.");
  }

  function currentPath(progressId) {
    const user = auth.currentUser;
    const editionId = authorization?.editionId;
    if (!user || !user.uid) throw new Error("Necesitás iniciar sesión.");
    assertIdentity(user.uid, editionId);
    if (authorization.authorized !== true ||
        !["read-write", "read-only"].includes(authorization.access)) {
      throw new Error("No tenés acceso autorizado a esta edición.");
    }
    if (typeof progressId !== "string" || !SAFE_ID.test(progressId)) {
      throw new Error("El identificador del progreso no es válido.");
    }
    return doc(firestore, "editions", editionId, "participants", user.uid, "progress", progressId);
  }

  return Object.freeze({
    async get(progressId) {
      const snapshot = await getDoc(currentPath(progressId));
      return snapshot.exists() ? snapshot.data() : null;
    },

    async list(progressIds) {
      if (!Array.isArray(progressIds) || progressIds.length > 90 ||
          progressIds.some(id => typeof id !== "string" || !SAFE_ID.test(id))) {
        throw new Error("La consulta de progreso no es válida.");
      }
      const results = await Promise.all(progressIds.map(async id => {
        const snapshot = await getDoc(currentPath(id));
        return snapshot.exists() ? { id, ...snapshot.data() } : null;
      }));
      return results.filter(Boolean);
    },

    async save(progressId, value) {
      const reference = currentPath(progressId);
      if (authorization.access !== "read-write") {
        throw new Error("Esta edición está disponible en modo de solo lectura.");
      }
      const data = validateProgress(value);
      await setDoc(reference, { ...data, updatedAt: serverTimestamp() }, { merge: true });
      return { ok: true };
    },

    async remove(progressId) {
      const reference = currentPath(progressId);
      if (authorization.access !== "read-write") {
        throw new Error("Esta edición está disponible en modo de solo lectura.");
      }
      await deleteDoc(reference);
      return { ok: true };
    },
  });
}

export { validateProgress };
