const CONTROL_WEEKS = [1, 5, 9, 13];
const STRENGTH_TESTS = ["flex", "sent", "pla", "gob", "gkg"];

export function createRankingProgressSnapshot({
  weeks = {},
  elapsedDays = 0,
  slotsForWeek,
  stepGoalForWeek,
  completedControls = 0,
  controls = {},
} = {}) {
  if (typeof slotsForWeek !== "function" || typeof stepGoalForWeek !== "function") {
    throw new Error("Ranking progress requires workout and step-goal definitions");
  }
  const elapsed = Number.isInteger(elapsedDays) ? Math.max(0, Math.min(90, elapsedDays)) : 0;
  let plannedWorkouts = 0;
  for (let day = 0; day < elapsed; day++) if ([0, 2, 4].includes(day % 7)) plannedWorkouts++;

  let completedWorkouts = 0;
  let stepDays = 0;
  for (let week = 1; week <= 13; week++) {
    const record = weeks[week] || weeks[String(week)] || {};
    const sessions = slotsForWeek(week) || [];
    sessions.forEach((session, index) => {
      if (!session.opt && record.s?.[index]) completedWorkouts++;
    });
    const goal = Number(stepGoalForWeek(week)) || 0;
    for (let day = 0; day < 7; day++) {
      const absoluteDay = (week - 1) * 7 + day;
      if (absoluteDay < elapsed && absoluteDay < 90 && goal > 0 &&
          Number(record.p?.[day]) >= goal) stepDays++;
    }
  }

  const workouts = Math.min(plannedWorkouts, completedWorkouts);
  const completed = Math.max(0, Math.min(4, Number.isInteger(completedControls) ? completedControls : 0));
  const baseline = controls[1] || controls["1"] || {};
  let strengthTotal = 0, strengthCount = 0;
  for (const key of STRENGTH_TESTS) {
    const first = Number(baseline[key]);
    let latest = 0;
    for (const week of [...CONTROL_WEEKS].reverse()) {
      const value = Number((controls[week] || controls[String(week)] || {})[key]);
      if (value > 0) { latest = value; break; }
    }
    if (first > 0 && latest > 0) {
      strengthTotal += Math.max(0, Math.min(100, (latest / first - 1) * 100));
      strengthCount++;
    }
  }
  const strengthScore = strengthCount ? Math.round(strengthTotal / strengthCount) : 0;

  return {
    workouts,
    plannedWorkouts,
    completedControls: completed,
    stepDays: Math.min(stepDays, elapsed),
    plannedStepDays: elapsed,
    strengthScore,
  };
}
