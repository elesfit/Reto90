import test from "node:test";
import assert from "node:assert/strict";
import { validateProgressInput, calculateRankingScore } from "../lib/ranking-policy.js";

const valid = {
  workouts: 8, plannedWorkouts: 10, completedControls: 4,
  stepDays: 8, plannedStepDays: 10, strengthScore: 80,
};

test("ranking score applies 40/30/30 weights and the 80/20 compliance split", () => {
  const result = calculateRankingScore(valid, 90);
  assert.equal(result.compliance, 80);
  assert.equal(result.total, 84);
  assert.equal(result.eligible, true);
});

test("eligibility requires 80 percent training and all four controls", () => {
  assert.equal(calculateRankingScore({ ...valid, workouts: 7 }, 100).eligible, false);
  assert.equal(calculateRankingScore({ ...valid, completedControls: 3 }, 100).eligible, false);
  assert.equal(calculateRankingScore(valid, 100).eligible, true);
});

test("review score defaults to zero and is not accepted from participant input", () => {
  assert.equal(calculateRankingScore(valid).measures, 0);
  assert.throws(() => validateProgressInput({ ...valid, measureReviewScore: 100 }), /Unexpected/);
  assert.throws(() => validateProgressInput({ ...valid, groupId: "other" }), /Unexpected/);
  assert.throws(() => validateProgressInput({ ...valid, participantId: "other" }), /Unexpected/);
});

test("rejects malformed, out-of-range and inconsistent progress", () => {
  for (const input of [
    null, [], { ...valid, workouts: 11 }, { ...valid, stepDays: 11 },
    { ...valid, completedControls: 5 }, { ...valid, strengthScore: 101 },
    { ...valid, plannedWorkouts: -1 }, { ...valid, workouts: 1.5 },
  ]) assert.throws(() => validateProgressInput(input));
});

test("zero planned workouts is never eligible", () => {
  const result = calculateRankingScore({
    workouts: 0, plannedWorkouts: 0, completedControls: 4,
    stepDays: 0, plannedStepDays: 0, strengthScore: 0,
  });
  assert.equal(result.eligible, false);
});
