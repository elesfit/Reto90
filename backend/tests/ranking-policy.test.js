import test from "node:test";
import assert from "node:assert/strict";
import { validateProgressInput, calculateRankingScore, calculateProgressWindow, validateReviewedAdherence, calculateReviewedCandidate } from "../lib/ranking-policy.js";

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

test("server ranking calendar uses Argentina dates and the assigned cohort", () => {
  const beforeStart = calculateProgressWindow("ene27", new Date("2027-01-04T02:59:00.000Z"));
  assert.deepEqual(beforeStart, { elapsedDays: 0, plannedWorkouts: 0, plannedStepDays: 0 });
  const firstDayElapsed = calculateProgressWindow("ene27", new Date("2027-01-05T03:00:00.000Z"));
  assert.deepEqual(firstDayElapsed, { elapsedDays: 1, plannedWorkouts: 1, plannedStepDays: 1 });
  const otherCohort = calculateProgressWindow("abr27", new Date("2027-04-13T03:00:00.000Z"));
  assert.deepEqual(otherCohort, { elapsedDays: 1, plannedWorkouts: 1, plannedStepDays: 1 });
  const finalWindow = calculateProgressWindow("ene27", new Date("2027-04-04T03:00:00.000Z"));
  assert.deepEqual(finalWindow, { elapsedDays: 90, plannedWorkouts: 38, plannedStepDays: 90 });
  assert.throws(() => calculateProgressWindow("unknown", new Date("2027-01-05T03:00:00.000Z")), /cohort/);
});

test("authoritative progress window ignores client-supplied future denominators", () => {
  const result = validateProgressInput({
    workouts: 1, plannedWorkouts: 90, completedControls: 0,
    stepDays: 1, plannedStepDays: 90, strengthScore: 0,
  }, { plannedWorkouts: 1, plannedStepDays: 1 });
  assert.deepEqual(result, {
    workouts: 1, plannedWorkouts: 1, completedControls: 0,
    stepDays: 1, plannedStepDays: 1, strengthScore: 0,
  });
  assert.throws(() => validateProgressInput({
    ...valid, workouts: 2, plannedWorkouts: 90, stepDays: 8, plannedStepDays: 90,
  }, { plannedWorkouts: 1, plannedStepDays: 1 }), /workouts/);
});

test("reviewed adherence requires explicit review and respects completed calendar days",()=>{
  const now=new Date("2027-01-05T03:00:00Z");
  assert.throws(()=>validateReviewedAdherence({verifiedWorkouts:1,verifiedStepDays:1},"ene27",now));
  assert.throws(()=>validateReviewedAdherence({adherenceReviewed:true,verifiedWorkouts:2,verifiedStepDays:1},"ene27",now));
  assert.throws(()=>validateReviewedAdherence({adherenceReviewed:true,verifiedWorkouts:0,verifiedStepDays:0},"abr27",now));
  const result=validateReviewedAdherence({adherenceReviewed:true,verifiedWorkouts:1,verifiedStepDays:1},"ene27",now);
  assert.equal(result.reviewedThroughDay,1);assert.equal(result.adherenceGroupId,"ene27");
});
test("verified internal candidate preserves cutoff and can meet criteria only after full 90 days",()=>{
  const day1=new Date("2027-01-05T03:00:00Z"), day2=new Date("2027-01-06T03:00:00Z"),final=new Date("2027-04-04T03:00:00Z");
  const first={score:100,strengthScore:100,completedControls:4,...validateReviewedAdherence({adherenceReviewed:true,verifiedWorkouts:1,verifiedStepDays:1},"ene27",day1)};
  assert.deepEqual(calculateReviewedCandidate(first,"ene27",day2),{score:100,reviewedThroughDay:1,current:false,criteriaMet:false,official:false});
  assert.equal(calculateReviewedCandidate(first,"abr27",final),null);
  const reviewed={score:100,strengthScore:100,completedControls:4,...validateReviewedAdherence({adherenceReviewed:true,verifiedWorkouts:31,verifiedStepDays:90},"ene27",final)};
  assert.equal(calculateReviewedCandidate(reviewed,"ene27",final).criteriaMet,true);assert.equal(calculateReviewedCandidate(reviewed,"ene27",final).official,false);
  assert.equal(calculateReviewedCandidate({...reviewed,verifiedWorkouts:30},"ene27",final).criteriaMet,false);
});
