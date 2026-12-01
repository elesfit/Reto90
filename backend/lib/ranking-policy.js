/**
 * Pure ranking policy. All inputs are validated; administrative review score
 * is supplied by the server, never by the participant request.
 */
import { COHORT_STARTS } from "./platform-policy.js";
const finiteInt = (value, min, max, name) => {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`Invalid ${name}`);
  }
  return value;
};
const score = (value, name) => {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`Invalid ${name}`);
  }
  return Math.round(value * 100) / 100;
};

function argentinaDate(now) {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error("Invalid ranking date");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
  return Date.UTC(values.year, values.month - 1, values.day);
}

/** Server-authoritative calendar window; the browser cannot advance the plan with a forged date. */
export function calculateProgressWindow(groupId, now = new Date()) {
  const start = Object.hasOwn(COHORT_STARTS, groupId) ? COHORT_STARTS[groupId].slice(0,10) : null;
  if (!start) throw new Error("Invalid ranking cohort");
  const [year, month, day] = start.split("-").map(Number);
  const elapsedDays = Math.max(0, Math.min(90,
    Math.floor((argentinaDate(now) - Date.UTC(year, month - 1, day)) / 86400000)));
  let plannedWorkouts = 0;
  for (let absoluteDay = 0; absoluteDay < elapsedDays; absoluteDay++) {
    const week = Math.floor(absoluteDay / 7);
    const weekday = absoluteDay % 7;
    if ((weekday === 0 || weekday === 2 || (weekday === 4 && week < 12))) plannedWorkouts++;
  }
  return Object.freeze({ elapsedDays, plannedWorkouts, plannedStepDays: elapsedDays });
}

export function validateProgressInput(input, authoritativeWindow = null) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid progress");
  const allowed = new Set([
    "workouts", "plannedWorkouts", "completedControls",
    "stepDays", "plannedStepDays", "strengthScore",
  ]);
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new Error("Unexpected progress field");
  const clientPlannedWorkouts = finiteInt(input.plannedWorkouts, 0, 100, "planned workouts");
  const clientPlannedStepDays = finiteInt(input.plannedStepDays, 0, 100, "planned step days");
  const plannedWorkouts = authoritativeWindow
    ? finiteInt(authoritativeWindow.plannedWorkouts, 0, 38, "authoritative planned workouts")
    : clientPlannedWorkouts;
  const plannedStepDays = authoritativeWindow
    ? finiteInt(authoritativeWindow.plannedStepDays, 0, 90, "authoritative planned step days")
    : clientPlannedStepDays;
  const workouts = finiteInt(input.workouts, 0, plannedWorkouts, "workouts");
  const completedControls = finiteInt(input.completedControls, 0, 4, "completed controls");
  const stepDays = finiteInt(input.stepDays, 0, plannedStepDays, "step days");
  const strengthScore = score(input.strengthScore, "strength score");
  return { workouts, plannedWorkouts, completedControls, stepDays, plannedStepDays, strengthScore };
}

/**
 * Weights: 40% coach-reviewed photos/measurements, 30% strength,
 * 30% adherence (80% workouts + 20% achieved step-goal days).
 */
export function calculateRankingScore(progress, measureReviewScore = 0) {
  const p = validateProgressInput(progress);
  const measures = score(measureReviewScore, "measure review score");
  const training = p.plannedWorkouts
    ? Math.min(100, p.workouts / p.plannedWorkouts * 100) : 0;
  const steps = p.plannedStepDays
    ? Math.min(100, p.stepDays / p.plannedStepDays * 100) : 0;
  const compliance = Math.round(training * 0.8 + steps * 0.2);
  const total = Math.round(measures * 0.4 + p.strengthScore * 0.3 + compliance * 0.3);
  const eligible = p.plannedWorkouts > 0 &&
    p.workouts / p.plannedWorkouts >= 0.8 &&
    p.completedControls === 4;
  return { ...p, measures, training: Math.round(training), steps: Math.round(steps), compliance, total, eligible };
}

/** Independent trainer-reviewed candidate, NEVER a final award decision. */
export function validateReviewedAdherence(input, groupId, now) {
  if (input?.adherenceReviewed !== true) throw new Error("Explicit adherence review required");
  const window = calculateProgressWindow(groupId, now);
  if (window.elapsedDays < 1) throw new Error("No completed challenge days to review");
  const verifiedWorkouts = finiteInt(input.verifiedWorkouts, 0, window.plannedWorkouts, "verified workouts");
  const verifiedStepDays = finiteInt(input.verifiedStepDays, 0, window.plannedStepDays, "verified step days");
  return { adherenceReviewed: true, verifiedWorkouts, verifiedStepDays, reviewedThroughDay: window.elapsedDays, adherenceGroupId: groupId, adherenceReviewedAt: now };
}

export function calculateReviewedCandidate(review, groupId, now = new Date()) {
  if (review?.adherenceReviewed !== true || review.adherenceGroupId !== groupId) return null;
  try {
    const window = calculateProgressWindow(groupId, now);
    const through = finiteInt(review.reviewedThroughDay, 1, window.elapsedDays, "reviewed through day");
    // A review's denominator is its server-stamped cutoff, not today's
    // window; it becomes stale when new days have elapsed.
    const start = Date.parse(COHORT_STARTS[groupId]);
    const cutoff = calculateProgressWindow(groupId, new Date(start + through * 86400000));
    const result = calculateRankingScore({ workouts: review.verifiedWorkouts, plannedWorkouts: cutoff.plannedWorkouts,
      stepDays: review.verifiedStepDays, plannedStepDays: cutoff.plannedStepDays,
      strengthScore: review.strengthScore, completedControls: review.completedControls }, review.score);
    return { score: result.total, reviewedThroughDay: through, current: through === window.elapsedDays,
      criteriaMet: through === 90 && window.elapsedDays === 90 && result.eligible, official: false };
  } catch { return null; }
}
