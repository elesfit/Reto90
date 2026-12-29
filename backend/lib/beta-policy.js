// Reglas de corte y cuenta regresiva para la beta anticipada en staging.
// Solo actúa cuando ELESFIT_STAGING_BETA_END tiene valor en staging;
// vacía, todo funciona igual que hoy. En producción falla cerrado.
const AR_OFFSET_MS = 3 * 3600000;
const DAY_MS = 86400000;
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TZ_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

export function parseBetaEndValue(raw) {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") throw new Error("Invalid ELESFIT_STAGING_BETA_END");
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (DATE_ONLY_RE.test(trimmed)) {
    const startAr = Date.parse(`${trimmed}T03:00:00.000Z`);
    if (!Number.isFinite(startAr) || new Date(startAr - AR_OFFSET_MS).toISOString().slice(0, 10) !== trimmed) {
      throw new Error("Invalid ELESFIT_STAGING_BETA_END date");
    }
    const cutoffMs = startAr + DAY_MS; // 00:00:00 AR del día siguiente
    return Object.freeze({ raw: trimmed, cutoffMs, cutoffAt: new Date(cutoffMs).toISOString() });
  }
  if (ISO_TZ_RE.test(trimmed)) {
    const cutoffMs = Date.parse(trimmed);
    if (!Number.isFinite(cutoffMs)) throw new Error("Invalid ELESFIT_STAGING_BETA_END timestamp");
    return Object.freeze({ raw: trimmed, cutoffMs, cutoffAt: new Date(cutoffMs).toISOString() });
  }
  throw new Error("Invalid ELESFIT_STAGING_BETA_END format");
}

export function resolveBetaCutoff(env) {
  const raw = env?.ELESFIT_STAGING_BETA_END;
  if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) return null;
  if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging") {
    throw new Error("ELESFIT_STAGING_BETA_END is only allowed in staging");
  }
  return parseBetaEndValue(raw);
}

const arDayIndex = (ms) => Math.floor((ms - AR_OFFSET_MS) / DAY_MS);

export function betaWindowStatus(env, now = Date.now()) {
  const parsed = resolveBetaCutoff(env);
  if (!parsed) return null;
  if (!Number.isFinite(now)) throw new Error("Invalid server clock");
  const ended = now >= parsed.cutoffMs;
  const lastAllowedDay = arDayIndex(parsed.cutoffMs - 1);
  const daysLeft = ended ? 0 : Math.max(0, lastAllowedDay - arDayIndex(now));
  return Object.freeze({
    active: !ended,
    ended,
    endsAt: parsed.cutoffAt,
    daysLeft,
  });
}
