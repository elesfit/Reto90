/**
 * Estado remoto de la guía de inicio de Rafi por participante.
 * Se guarda bajo editions/ELESFIT_90/participants/{uid}/privateProfile/guide-v1,
 * fuera del alcance directo del navegador (solo Worker). Así la guía no reaparece
 * cuando la persona cambia de teléfono.
 */
import { authorizeParticipantEdition } from "./account-service.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const EDITION_ID = "ELESFIT_90";
const defaults = {
  authorize: (env, token) => authorizeParticipantEdition(env, token, EDITION_ID),
  getPrivateDocument,
  commitPrivateWrites,
  firestoreFields,
  now: () => Date.now(),
};

export function guideStatePath(uid) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error("Invalid UID");
  return `editions/${EDITION_ID}/participants/${uid}/privateProfile/guide-v1`;
}

function view(doc) {
  if (!doc) return { seen: false, seenAt: null };
  const f = doc.fields || {};
  const seen = f.seen?.booleanValue === true;
  const seenAt = f.updatedAt?.timestampValue || doc.updateTime || null;
  return { seen, seenAt: seen ? seenAt : null };
}

export async function readGuideState(env, token, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const access = await deps.authorize(env, token);
  if (!access.ok) return access;
  const doc = await deps.getPrivateDocument(env, guideStatePath(access.uid));
  return { ok: true, ...view(doc) };
}

export async function saveGuideState(env, token, input, { dependencies = defaults } = {}) {
  const deps = { ...defaults, ...dependencies };
  const access = await deps.authorize(env, token);
  if (!access.ok) return access;
  if (!input || typeof input !== "object" || Array.isArray(input) || input.seen !== true || Object.keys(input).length !== 1) {
    return { ok: false, status: 400 };
  }
  const path = guideStatePath(access.uid);
  const previous = await deps.getPrivateDocument(env, path);
  const prior = view(previous);
  if (prior.seen) return { ok: true, ...prior };
  const now = new Date(deps.now());
  const fields = deps.firestoreFields({
    schemaVersion: 1,
    groupId: access.groupId,
    seen: true,
    updatedAt: now,
  });
  const write = previous
    ? { mode: "update", path, updateTime: previous.updateTime, fields }
    : { mode: "create", path, fields };
  const result = await deps.commitPrivateWrites(env, [write]);
  if (!result?.committed) {
    const reread = await deps.getPrivateDocument(env, path);
    const current = view(reread);
    if (current.seen) return { ok: true, ...current };
    return { ok: false, status: 409 };
  }
  return { ok: true, seen: true, seenAt: now.toISOString() };
}
