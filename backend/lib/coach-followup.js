/**
 * Seguimiento del entrenador: a quién le conviene escribirle.
 * Lee solo las semanas que cada persona respaldó y devuelve cuántos entrenos
 * seguidos le faltan. No guarda nada, no toca puntos y no muestra pesos ni medidas.
 */
import { authorizeAdministrator } from "./admin-service.js";
import { epsPrivatePaths } from "./eps-private-service.js";
import { dailyEnabled } from "./eps-daily.js";
import { approvedIn, pages } from "./eps-closing-service.js";
import { elapsedDays } from "./eps-closing.mjs";
import { COHORT_STARTS } from "./platform-policy.js";
import { weeklyProgressPath, storedWeeklyProgress, stageOf } from "./weekly-progress-service.js";
import { batchGetPrivateDocuments, listPrivateDocuments } from "./firestore-rest.js";
import { adelantado, dificil, entreno, puedeSerDificil } from "../../mapa/data/racha.js";

const defaults = { authorizeAdmin: authorizeAdministrator, batchGetPrivateDocuments, listPrivateDocuments, now: Date.now };
const fail = (status) => ({ ok: false, status }), text = (doc, key) => doc?.fields?.[key]?.stringValue;
const SEMANAS = 3, LOTE = 25; // hasta dónde se mira para atrás y cuántas personas por lectura

export async function readFollowup(env, token, groupId, deps = defaults) {
  if (!dailyEnabled(env) || !env.EPS_REVIEWER_UID) return fail(404);
  const actor = await deps.authorizeAdmin(env, token);
  if (!actor || actor !== env.EPS_REVIEWER_UID) return fail(403);
  if (!Object.hasOwn(COHORT_STARTS, groupId)) return fail(400);
  const now = deps.now(), hoy = elapsedDays(COHORT_STARTS[groupId], now), stage = stageOf(env, now);
  // Solo días ya cerrados: el entreno de hoy todavía se puede hacer.
  const cerrados = Array.from({ length: Math.max(0, Math.min(90, hoy)) }, (_, j) => j);
  if (!cerrados.length) return { ok: true, day: Math.max(0, hoy + 1), people: [], withoutBackup: [], onTrack: 0 };
  const ultima = Math.floor(cerrados.at(-1) / 7) + 1, weeks = Array.from({ length: SEMANAS }, (_, i) => ultima - i).filter((n) => n > 0);
  const mirados = cerrados.filter((j) => weeks.includes(Math.floor(j / 7) + 1)).reverse();
  const enrolled = [...new Set((await pages(env, deps, "enrollments")).filter((d) => approvedIn(d, groupId)).map((d) => text(d, "uid")))];
  const people = [], withoutBackup = []; let onTrack = 0;
  for (let i = 0; i < enrolled.length; i += LOTE) {
    const lote = enrolled.slice(i, i + LOTE), head = (uid) => epsPrivatePaths(uid).head;
    const [profiles, docs] = await Promise.all([
      deps.batchGetPrivateDocuments(env, lote.map((uid) => `participants/${uid}`), ["accountStatus", "usernameLower"]),
      deps.batchGetPrivateDocuments(env, lote.flatMap((uid) => [head(uid), ...weeks.map((n) => weeklyProgressPath(uid, n))]))]);
    for (const uid of lote) {
      const profile = profiles.get(`participants/${uid}`);
      if (text(profile, "accountStatus") !== "active") continue;
      const name = text(profile, "usernameLower") || "Sin nombre", read = new Map(); let lastSync = null, damaged = false;
      for (const n of weeks) {
        const doc = docs.get(weeklyProgressPath(uid, n)); if (!doc) continue;
        try { const { data } = storedWeeklyProgress(doc, groupId, n, stage); if (data) read.set(n, { s: data.sessions, dificil: data.habits.hard, plan: data.trainingDays, sd: data.sessionDays }); if (!lastSync || doc.updateTime > lastSync) lastSync = doc.updateTime; }
        catch { damaged = true; }
      }
      if (damaged || (!read.size && !docs.get(head(uid)))) { withoutBackup.push({ name, damaged }); continue; }
      const leer = (n) => read.get(n), dias = mirados.filter((j) => puedeSerDificil(leer, j) || entreno(leer, j));
      const hecho = dias.findIndex((j) => entreno(leer, j) || dificil(leer, j) || adelantado(leer, j)), missed = hecho < 0 ? dias.length : hecho;
      if (!missed) onTrack++;
      else people.push({ name, missed, more: hecho < 0 && weeks.at(-1) > 1, lastDay: hecho < 0 ? null : dias[hecho] + 1, lastSync });
    }
  }
  people.sort((a, b) => b.missed - a.missed || a.name.localeCompare(b.name));
  return { ok: true, day: hoy + 1, people, withoutBackup, onTrack };
}
