/**
 * Premios de los cofres a la vista de la comunidad: marco, fondo y título.
 * La app pide lo que eligió la persona; acá se guarda solo lo que se puede
 * comprobar con las semanas que respaldó en su cuenta. No suman puntos EPS.
 */
import { communityContext, communityDefaults } from "./community-service.js";
import { prizesOf, lookOf, PRIZE_DAYS, PRIZE_FIELDS } from "./community-policy.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { weeklyProgressPath, storedWeeklyProgress, stageOf } from "./weekly-progress-service.js";
import { mejorRacha } from "../../mapa/data/racha.js";

/** Mejor racha con lo respaldado. Una semana ausente o que no se puede leer cuenta como vacía. */
async function verifiedStreak(env, deps, uid, groupId) {
  const now = deps.now(), pos = Math.min(90, Math.floor((now - Date.parse(COHORT_STARTS[groupId])) / 86_400_000));
  if (!(pos >= 0)) return 0;
  const weeks = Array.from({ length: Math.min(13, Math.floor(pos / 7) + 1) }, (_, i) => i + 1), stage = stageOf(env, now);
  const docs = await deps.batchGetPrivateDocuments(env, weeks.map((n) => weeklyProgressPath(uid, n))), read = new Map();
  for (const n of weeks) {
    try { const { data } = storedWeeklyProgress(docs.get(weeklyProgressPath(uid, n)), groupId, n, stage); if (data) read.set(n, { s: data.sessions, p: data.habits.steps, dificil: data.habits.hard, h: data.habits.daily, finde: data.habits.weekend, plan: data.trainingDays, sd: data.sessionDays }); } catch { /* requiere revisión: no comprueba nada */ }
  }
  return mejorRacha((n) => read.get(n), pos);
}

export async function setCommunityPrizes(env, idToken, input, { dependencies = communityDefaults } = {}) {
  const deps = { ...communityDefaults, ...dependencies }, keys = Object.keys(PRIZE_FIELDS);
  if (!input || typeof input !== "object" || Object.keys(input).length !== keys.length || !keys.every((k) => Object.hasOwn(input, k) && (input[k] === null || PRIZE_DAYS.includes(input[k])))) throw new Error("Premio inválido");
  // Con la edición terminada un cofre ganado se puede usar igual: no pide `write`.
  const c = await communityContext(env, idToken, deps);
  if (!c.ok) return c;
  let best = Number.isInteger(c.profile.communityStreak) ? c.profile.communityStreak : 0;
  if (keys.some((k) => input[k] > best)) best = Math.max(best, await verifiedStreak(env, deps, c.uid, c.groupId));
  const fields = { communityStreak: best, ...Object.fromEntries(keys.map((k) => [PRIZE_FIELDS[k], input[k] !== null && input[k] <= best ? input[k] : 0])) };
  if (Object.keys(fields).some((k) => fields[k] !== c.profile[k])) {
    const { committed } = await deps.commitPrivateWrites(env, [{ mode: "update", path: c.profilePath, updateTime: c.profileDocument.updateTime, fields: deps.firestoreFields(fields) }]);
    if (!committed) return { ok: false, status: 409 };
  }
  const now = { ...c.profile, ...fields };
  return { ok: true, premios: prizesOf(now), look: lookOf(now) };
}
