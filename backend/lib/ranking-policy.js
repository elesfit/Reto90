/**
 * Pure ranking policy. All inputs are validated; administrative review score
 * is supplied by the server, never by the participant request.
 */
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

export function validateProgressInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid progress");
  const allowed = new Set([
    "workouts", "plannedWorkouts", "completedControls",
    "stepDays", "plannedStepDays", "strengthScore",
  ]);
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new Error("Unexpected progress field");
  const workouts = finiteInt(input.workouts, 0, 100, "workouts");
  const plannedWorkouts = finiteInt(input.plannedWorkouts, 0, 100, "planned workouts");
  const completedControls = finiteInt(input.completedControls, 0, 4, "completed controls");
  const plannedStepDays = finiteInt(input.plannedStepDays, 0, 100, "planned step days");
  const stepDays = finiteInt(input.stepDays, 0, plannedStepDays, "step days");
  const strengthScore = score(input.strengthScore, "strength score");
  if (workouts > plannedWorkouts) throw new Error("Workouts exceed plan");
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
