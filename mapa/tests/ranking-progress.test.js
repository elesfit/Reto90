// Regression coverage for the ranking snapshot consumed by the authenticated map.
import test from "node:test";
import assert from "node:assert/strict";
import { createRankingProgressSnapshot } from "../ranking-progress.js";

const slotsForWeek = week => week === 13
  ? [{ d: "Lunes", r: "f3a" }, { d: "Miércoles", r: "f3b" }, { d: "Viernes", r: null }]
  : [{ d: "Lunes", r: "f1a" }, { d: "Miércoles", r: "f1b" }, { d: "Viernes", r: "f1a" },
    ...(week >= 9 && week <= 12 ? [{ d: "Sábado · opcional", r: "fc", opt: 1 }] : [])];

test("ranking snapshot excludes optional workouts and only counts elapsed planned days", () => {
  const weeks = {
    1: { s: [1, 1, 1, 1], p: [7000, 7000, 7000, 7000, 7000, 7000, 7000] },
    2: { s: [1, 0, 0], p: [8000, 8000, 8000, 8000, 8000, 8000, 8000] },
  };
  const snapshot = createRankingProgressSnapshot({
    weeks, elapsedDays: 8, slotsForWeek, stepGoalForWeek: () => 7000,
    completedControls: 1, controls: {},
  });
  assert.equal(snapshot.plannedWorkouts, 4);
  assert.equal(snapshot.workouts, 4);
  assert.equal(snapshot.plannedStepDays, 8);
  assert.equal(snapshot.stepDays, 8);
  assert.equal(snapshot.completedControls, 1);
});

test("ranking snapshot caps completed sessions to plan and excludes day 91", () => {
  const weeks = {
    1: { s: [1, 1, 1, 1], p: [7000, 7000, 7000, 7000, 7000, 7000, 7000] },
    13: { s: [1, 1, 1], p: [9000, 9000, 9000, 9000, 9000, 9000, 9000] },
  };
  const snapshot = createRankingProgressSnapshot({
    weeks, elapsedDays: 90, slotsForWeek, stepGoalForWeek: () => 9000,
    completedControls: 4, controls: {},
  });
  assert.equal(snapshot.plannedWorkouts, 38);
  assert.equal(snapshot.workouts, 5);
  assert.equal(snapshot.plannedStepDays, 90);
  assert.equal(snapshot.stepDays, 6);
});

test("strength score averages positive improvements against day-one tests and caps at 100", () => {
  const snapshot = createRankingProgressSnapshot({
    weeks: {}, elapsedDays: 90, slotsForWeek, stepGoalForWeek: () => 9000,
    completedControls: 4,
    controls: {
      1: { flex: 10, sent: 20, pla: 30, gob: 10, gkg: 10 },
      5: { flex: 12, sent: 18, pla: 60, gob: 20, gkg: 30 },
      13: { flex: 20, sent: 40, pla: 90, gob: 10, gkg: 30 },
    },
  });
  // Improvements: 100%, 100%, 200% capped to 100%, 0%, 200% capped to 100%.
  assert.equal(snapshot.strengthScore, 80);
});

test("missing baseline tests produce a neutral zero strength score", () => {
  const snapshot = createRankingProgressSnapshot({
    weeks: {}, elapsedDays: 0, slotsForWeek, stepGoalForWeek: () => 7000,
    controls: { 13: { flex: 20 } },
  });
  assert.equal(snapshot.strengthScore, 0);
});

test("ranking snapshot ignores future check-ins and the final control-only slot", () => {
  const weeks = {
    1: { s: [1, 1, 1], p: [7000, 7000, 7000, 7000, 7000, 7000, 7000] },
    2: { s: [1, 1, 1], p: [7000, 7000, 7000, 7000, 7000, 7000, 7000] },
  };
  const result = createRankingProgressSnapshot({
    weeks, elapsedDays: 8, slotsForWeek, stepGoalForWeek: () => 7000,
    completedControls: 0, controls: {},
  });
  assert.equal(result.plannedWorkouts, 4);
  assert.equal(result.workouts, 4);
  assert.equal(result.stepDays, 8);
});
