// Cierre del ranking: el entrenador calcula en privado, revisa y publica.
// Solo entra quien aceptó participar. Ninguna ruta acepta puntos del cliente.
import { authorizeWeeklyProgress } from "./account-service.js";
import { authorizeAdministrator } from "./admin-service.js";
import { normalizeUsername } from "./account-policy.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields, listPrivateDocuments, batchGetPrivateDocuments } from "./firestore-rest.js";
import { featureEnabled } from "./deployment.js";
import { COHORT_STARTS } from "./platform-policy.js";
import { weeklyProgressPath, storedWeeklyProgress } from "./weekly-progress-service.js";
import { assessmentPath, storedAssessment } from "./assessment-service.js";
import { computeClosing, rankClosing, validateReviews, isClosingSlot, elapsedDays, lastClosedDay, PUBLISH_FROM_DAY, CLOSING_VERSION } from "./eps-closing.mjs";

const EDITION_ID = "ELESFIT_90";
const PAGE = 10; // Un lote de Firestore admite 10 escrituras.
const MAX_PAGES = 20;
const defaults = { authorize: authorizeWeeklyProgress, authorizeAdmin: authorizeAdministrator, getPrivateDocument, commitPrivateWrites, firestoreFields, listPrivateDocuments, batchGetPrivateDocuments, now: () => Date.now() };
export const epsRankingEnabled = (env) => featureEnabled(env, "EPS_RANKING_ENABLED");
const PROFILE_FIELDS = ["accountStatus", "rankingConsent", "rankingDisplayName", "usernameLower"];
const fail = (status, reason) => ({ ok: false, status, ...(reason ? { reason } : {}) });
const validUid = (uid) => typeof uid === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const validGroup = (groupId) => typeof groupId === "string" && Object.hasOwn(COHORT_STARTS, groupId);
const text = (doc, key) => doc?.fields?.[key]?.stringValue;
const flag = (doc, key) => doc?.fields?.[key]?.booleanValue === true;

export const closingPath = (groupId) => `editions/${EDITION_ID}/epsClosings/${groupId}`;
export const closingEntryPath = (groupId, uid) => `${closingPath(groupId)}/entries/${uid}`;
export const epsReviewPath = (uid) => `editions/${EDITION_ID}/epsReviews/${uid}`;
const conditional = (path, doc, fields) => (doc ? { mode: "update", path, updateTime: doc.updateTime, fields } : { mode: "create", path, fields });
const auditWrite = (deps, now, values) => ({ mode: "create", path: `adminAudit/${crypto.randomUUID()}`, fields: deps.firestoreFields({ editionId: EDITION_ID, ...values, createdAt: new Date(now) }) });

function readReviews(doc, groupId) {
  if (!doc) return {};
  if (text(doc, "groupId") !== groupId) throw new Error("EPS review requires attention");
  return validateReviews(JSON.parse(text(doc, "payload")));
}
const participates = (profile) => text(profile, "accountStatus") === "active" && flag(profile, "rankingConsent") && !!text(profile, "rankingDisplayName");
const approvedIn = (enrollment, groupId) => text(enrollment, "status") === "approved" && text(enrollment, "groupId") === groupId && text(enrollment, "editionId") === EDITION_ID && validUid(text(enrollment, "uid"));

async function pages(env, deps, path) {
  const documents = []; let pageToken = "";
  for (let i = 0; i < MAX_PAGES; i++) {
    const page = await deps.listPrivateDocuments(env, path, 100, pageToken);
    documents.push(...(page.documents || []));
    pageToken = page.nextPageToken || "";
    if (!pageToken) return documents;
  }
  throw new Error("EPS closing capacity exceeded"); // Nunca una tabla incompleta.
}
async function participants(env, deps, groupId) {
  const uids = (await pages(env, deps, "enrollments")).filter((d) => approvedIn(d, groupId)).map((d) => text(d, "uid"));
  const profiles = await deps.batchGetPrivateDocuments(env, uids.map((uid) => `participants/${uid}`), PROFILE_FIELDS);
  return new Map(uids.filter((uid) => participates(profiles.get(`participants/${uid}`))).map((uid) => { const profile = profiles.get(`participants/${uid}`); return [uid, { name: text(profile, "rankingDisplayName"), username: text(profile, "usernameLower") || "" }]; }));
}

/** Calcula de a una página. Es privado: no cambia lo que ven los participantes. */
export async function prepareClosing(env, token, { groupId, pageToken = "" } = {}, { dependencies = defaults } = {}) {
  if (!epsRankingEnabled(env)) return fail(503);
  const actorUid = await dependencies.authorizeAdmin(env, token); if (!actorUid) return fail(403);
  if (!validGroup(groupId) || typeof pageToken !== "string" || pageToken.length > 2048) return fail(400);
  const now = dependencies.now(), throughDay = lastClosedDay(elapsedDays(COHORT_STARTS[groupId], now));
  if (throughDay < 7) return fail(409, "closing-too-early");
  const page = await dependencies.listPrivateDocuments(env, "enrollments", PAGE, pageToken);
  const uids = (page.documents || []).filter((d) => approvedIn(d, groupId)).map((d) => text(d, "uid"));
  const weeks = Array.from({ length: Math.ceil(throughDay / 7) }, (_, i) => i + 1), milestones = [1, 30, 60, 90].filter((m) => m <= throughDay);
  const documents = await dependencies.batchGetPrivateDocuments(env, uids.flatMap((uid) => [
    `participants/${uid}`, epsReviewPath(uid), closingEntryPath(groupId, uid),
    ...weeks.map((w) => weeklyProgressPath(uid, w)), ...milestones.map((m) => assessmentPath(uid, m))]));
  const writes = []; let prepared = 0; const failed = [];
  for (const uid of uids) {
    const profile = documents.get(`participants/${uid}`), entry = documents.get(closingEntryPath(groupId, uid));
    if (!participates(profile)) { if (entry) writes.push({ mode: "delete", path: closingEntryPath(groupId, uid) }); continue; }
    try {
      const reviewDoc = documents.get(epsReviewPath(uid)), reviews = readReviews(reviewDoc, groupId);
      const result = computeClosing({ throughDay, reviews,
        weeks: weeks.map((week) => ({ week, response: { ok: true, enabled: true, ...storedWeeklyProgress(documents.get(weeklyProgressPath(uid, week)), groupId, week) } })),
        assessments: milestones.map((milestone) => ({ milestone, response: { ok: true, ...storedAssessment(documents.get(assessmentPath(uid, milestone)), groupId, milestone) } })) });
      writes.push(conditional(closingEntryPath(groupId, uid), entry, dependencies.firestoreFields({
        schemaVersion: 1, uid, groupId, throughDay, reviewRevision: reviewDoc?.updateTime || "", payload: JSON.stringify(result), updatedAt: new Date(now) })));
      prepared++;
    } catch { failed.push(text(profile, "rankingDisplayName")); }
  }
  if (writes.length && !(await dependencies.commitPrivateWrites(env, writes)).committed) return fail(409);
  return { ok: true, groupId, throughDay, prepared, failed, nextPageToken: page.nextPageToken || "" };
}

async function closingState(env, deps, groupId) {
  const [entries, people] = await Promise.all([pages(env, deps, `${closingPath(groupId)}/entries`), participants(env, deps, groupId)]);
  const rows = entries.filter((d) => people.has(text(d, "uid"))).map((d) => {
    const payload = JSON.parse(text(d, "payload"));
    if (payload.version !== CLOSING_VERSION) throw new Error("EPS entry requires recalculation");
    return { uid: text(d, "uid"), ...people.get(text(d, "uid")), throughDay: payload.throughDay, total: payload.total, training: payload.points.training, discipline: payload.points.discipline,
      points: payload.points, awaiting: payload.awaiting, missingWeeks: payload.missingWeeks, reviewRevision: text(d, "reviewRevision") };
  });
  // Una corrección posterior al cálculo obliga a recalcular antes de publicar.
  const reviews = await deps.batchGetPrivateDocuments(env, rows.map((r) => epsReviewPath(r.uid)), ["groupId"]);
  for (const row of rows) row.stale = (reviews.get(epsReviewPath(row.uid))?.updateTime || "") !== row.reviewRevision;
  return { rows: rankClosing(rows), missing: [...people].filter(([uid]) => !rows.some((r) => r.uid === uid)).map(([, person]) => person.name) };
}

/** Vista privada del entrenador, con lo que falta decidir. */
export async function readClosing(env, token, groupId, { dependencies = defaults } = {}) {
  if (!epsRankingEnabled(env)) return fail(503);
  const actorUid = await dependencies.authorizeAdmin(env, token); if (!actorUid) return fail(403);
  if (!validGroup(groupId)) return fail(400);
  const now = dependencies.now(), elapsed = elapsedDays(COHORT_STARTS[groupId], now);
  const [{ rows, missing }, release] = await Promise.all([closingState(env, dependencies, groupId), dependencies.getPrivateDocument(env, closingPath(groupId))]);
  const audit = await dependencies.commitPrivateWrites(env, [auditWrite(dependencies, now, { actorUid, action: "eps.closing.viewed", groupId })]);
  if (!audit.committed) return fail(503);
  return { ok: true, version: CLOSING_VERSION, official: false, groupId, throughDay: lastClosedDay(elapsed), canPublish: elapsed >= PUBLISH_FROM_DAY,
    publishedAt: release?.fields?.publishedAt?.timestampValue || null, missing,
    rows: rows.map(({ uid, reviewRevision, training, discipline, ...row }) => row) };
}

/** El entrenador decide una meta (30/60/90) o corrige un registro, con motivo. */
export async function saveClosingReview(env, token, input, { dependencies = defaults } = {}) {
  if (!epsRankingEnabled(env)) return fail(503);
  const actorUid = await dependencies.authorizeAdmin(env, token); if (!actorUid) return fail(403);
  const { username, category, day, outcome, reason } = input || {};
  if (!input || Object.keys(input).length !== 5 || !isClosingSlot(category, day) || !["full", "partial", "none", "clear"].includes(outcome) ||
      typeof reason !== "string" || reason.trim().length < 3 || reason.length > 120) return fail(400);
  let name; try { name = normalizeUsername(username); } catch { return fail(400); }
  const uid = text(await dependencies.getPrivateDocument(env, `usernames/${name}`), "uid");
  if (!validUid(uid)) return fail(404);
  if (uid === actorUid) return fail(403); // Nadie revisa su propio puntaje.
  const enrollment = await dependencies.getPrivateDocument(env, `enrollments/${EDITION_ID}_${uid}`), groupId = text(enrollment, "groupId");
  if (!validGroup(groupId) || !approvedIn(enrollment, groupId) || text(enrollment, "uid") !== uid) return fail(404);
  const now = dependencies.now();
  if (day > lastClosedDay(elapsedDays(COHORT_STARTS[groupId], now))) return fail(409, "closing-too-early");
  const path = epsReviewPath(uid), previous = await dependencies.getPrivateDocument(env, path), reviews = readReviews(previous, groupId), key = `${category}:${day}`;
  const before = reviews[key]?.outcome || "clear";
  if (outcome === "clear") delete reviews[key]; else reviews[key] = { outcome };
  try { validateReviews(reviews); } catch { return fail(400); }
  const result = await dependencies.commitPrivateWrites(env, [
    conditional(path, previous, dependencies.firestoreFields({ schemaVersion: 1, uid, groupId, payload: JSON.stringify(reviews), updatedAt: new Date(now) })),
    auditWrite(dependencies, now, { actorUid, action: "eps.closing.reviewed", targetUid: uid, targetUsername: name, groupId, fromStatus: `${key} ${before}`, toStatus: `${key} ${outcome}`, reason: reason.trim() }),
  ]);
  return result.committed ? { ok: true, category, day, outcome } : fail(409);
}

/** Publica la tabla provisional del grupo. No confirma premios ni el resultado final. */
export async function publishClosing(env, token, { groupId, reason } = {}, { dependencies = defaults } = {}) {
  if (!epsRankingEnabled(env)) return fail(503);
  const actorUid = await dependencies.authorizeAdmin(env, token); if (!actorUid) return fail(403);
  if (!validGroup(groupId) || typeof reason !== "string" || reason.trim().length < 3 || reason.length > 120) return fail(400);
  const now = dependencies.now();
  if (elapsedDays(COHORT_STARTS[groupId], now) < PUBLISH_FROM_DAY) return fail(409, "publish-too-early");
  const previous = await dependencies.getPrivateDocument(env, closingPath(groupId));
  const { rows, missing } = await closingState(env, dependencies, groupId);
  if (!rows.length || missing.length || rows.some((r) => r.stale || r.throughDay !== 90)) return fail(409, "closing-incomplete");
  if (rows.some((r) => r.awaiting.length)) return fail(409, "reviews-pending");
  const payload = JSON.stringify(rows.map(({ uid, total, training, discipline }) => ({ uid, total, training, discipline })));
  const result = await dependencies.commitPrivateWrites(env, [
    conditional(closingPath(groupId), previous, dependencies.firestoreFields({ schemaVersion: 1, groupId, stage: "provisional", payload, publishedAt: new Date(now) })),
    auditWrite(dependencies, now, { actorUid, action: "eps.closing.published", groupId, reason: reason.trim() }),
  ]);
  return result.committed ? { ok: true, groupId, stage: "provisional", official: false, participants: rows.length } : fail(409);
}

function releaseRows(doc, groupId) {
  if (text(doc, "groupId") !== groupId || text(doc, "stage") !== "provisional") throw new Error("EPS release requires attention");
  const rows = JSON.parse(text(doc, "payload"));
  if (!Array.isArray(rows) || rows.some((r) => !validUid(r.uid) || ![r.total, r.training, r.discipline].every(Number.isInteger))) throw new Error("Invalid EPS release");
  return rows;
}
/** Tabla del grupo: solo nombre elegido, puntaje y puesto de quienes siguen aceptando. */
export async function readClosingTable(env, token, { dependencies = defaults } = {}) {
  if (!epsRankingEnabled(env)) return { ok: true, enabled: false, published: false, rows: [] };
  const access = await dependencies.authorize(env, token); if (!access.ok) return access;
  const release = await dependencies.getPrivateDocument(env, closingPath(access.groupId));
  if (!release) return { ok: true, enabled: true, published: false, rows: [] };
  const rows = releaseRows(release, access.groupId);
  const profiles = await dependencies.batchGetPrivateDocuments(env, rows.map((r) => `participants/${r.uid}`), PROFILE_FIELDS);
  const visible = rows.filter((r) => participates(profiles.get(`participants/${r.uid}`))).map((r) => ({ ...r, name: text(profiles.get(`participants/${r.uid}`), "rankingDisplayName") }));
  return { ok: true, enabled: true, published: true, stage: "provisional", official: false, publishedAt: release.fields.publishedAt?.timestampValue || null,
    rows: rankClosing(visible).map(({ uid, name, total, rank }) => ({ rank, name, total, me: uid === access.uid })) };
}

/** Al salir del ranking se borra el cálculo y la fila publicada, en el mismo guardado que el retiro. */
export async function closingWithdrawalWrites(env, target, options) {
  if (!epsRankingEnabled(env)) return [];
  return eraseClosingWrites(env,target,options);
}

// El borrado de cuenta también limpia cierres previos si el ranking está apagado.
export async function eraseClosingWrites(env, { uid, groupId }, { dependencies = defaults } = {}) {
  if (!validGroup(groupId)) return [];
  const writes = [{ mode: "delete", path: closingEntryPath(groupId, uid) }], release = await dependencies.getPrivateDocument(env, closingPath(groupId));
  if (release) {
    const rows = releaseRows(release, groupId), kept = rows.filter((r) => r.uid !== uid);
    if (kept.length !== rows.length) writes.push({ mode: "update", path: closingPath(groupId), updateTime: release.updateTime, fields: dependencies.firestoreFields({ payload: JSON.stringify(kept) }) });
  }
  return writes;
}

export { approvedIn, readReviews, participates, pages };
