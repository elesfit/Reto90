// Pure W1 refund-obligation ledger for E02. No provider calls, no routes, no
// automatic execution: every state change is an explicit, persisted step.
// Persistence contract: one document per obligation at
//   commercialRefunds/{obligationId}
// written only by the Worker with an updateTime precondition, so two
// concurrent attempts on the same revision cannot both commit.
const ACTOR = /^[A-Za-z0-9_-]{1,128}$/, REF = /^[A-Za-z0-9_-]{1,64}$/;
const KINDS = new Set(['award-difference', 'duplicate-charge']);
const sum = (refunds) => refunds.reduce((total, r) => total + r.amountMinor, 0);
function check(ob) {
  if (!ob || typeof ob.obligationId !== 'string' || !KINDS.has(ob.kind) || !Number.isSafeInteger(ob.totalMinor) || ob.totalMinor <= 0 || !Array.isArray(ob.refunds)) throw Error('Invalid obligation');
  const refunded = sum(ob.refunds);
  if (!Number.isSafeInteger(refunded) || refunded < 0 || refunded > ob.totalMinor) throw Error('Invalid refund history');
  return ob.totalMinor - refunded;
}
export const remainingMinor = (ob) => check(ob);
// From planE02Difference(...) or transitionE02Seat(...).duplicateCharge.
export function openObligation(plan, { now }) {
  if (!plan || !KINDS.has(plan.kind) || plan.status !== 'review-required' || !Number.isSafeInteger(plan.remainingMinor) || plan.remainingMinor <= 0 || !Number.isFinite(now)) throw Error('Invalid obligation plan');
  return { obligationId: plan.obligationId, editionId: plan.editionId, uid: plan.uid, paymentId: plan.paymentId, kind: plan.kind,
    ...(plan.awardRevision ? { awardRevision: plan.awardRevision } : {}),
    totalMinor: plan.remainingMinor, refunds: [], status: 'review-required', lock: null, openedAt: now, history: [{ at: now, event: 'opened' }] };
}
export function approveObligation(ob, { actor, now }) {
  check(ob);
  if (ob.status !== 'review-required' || !ACTOR.test(actor || '') || !Number.isFinite(now)) throw Error('Obligation cannot be approved');
  return { ...ob, status: 'approved', approvedBy: actor, history: [...ob.history, { at: now, event: 'approved', actor }] };
}
// Takes the lock for one manual refund attempt. A second attempt is refused
// while executing or uncertain: the provider must be consulted first.
export function beginRefundAttempt(ob, { attemptId, actor, amountMinor, now }) {
  const left = check(ob);
  if (ob.status !== 'approved' || ob.lock) throw Error('Refund attempt not allowed in current state');
  if (!REF.test(attemptId || '') || !ACTOR.test(actor || '') || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > left || !Number.isFinite(now)) throw Error('Invalid refund attempt');
  return { ...ob, status: 'executing', lock: { attemptId, actor, amountMinor, startedAt: now }, history: [...ob.history, { at: now, event: 'attempt-started', attemptId, actor, amountMinor }] };
}
// outcome: 'verified' (provider shows the refund), 'failed' (provider shows no
// refund), 'unknown' (no reliable answer: stays locked as 'uncertain').
export function recordRefundOutcome(ob, { attemptId, outcome, refundId, amountMinor, now }) {
  check(ob);
  if (!['executing', 'uncertain'].includes(ob.status) || ob.lock?.attemptId !== attemptId || !Number.isFinite(now)) throw Error('No matching refund attempt');
  if (outcome === 'unknown') return { ...ob, status: 'uncertain', history: [...ob.history, { at: now, event: 'outcome-unknown', attemptId }] };
  if (outcome === 'failed') return { ...ob, status: 'approved', lock: null, history: [...ob.history, { at: now, event: 'attempt-failed', attemptId }] };
  if (outcome !== 'verified' || !REF.test(refundId || '') || !Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > ob.lock.amountMinor) throw Error('Invalid refund outcome');
  if (ob.refunds.some((r) => r.refundId === refundId)) throw Error('Refund already recorded');
  const refunds = [...ob.refunds, { refundId, attemptId, amountMinor, verifiedAt: now }];
  const next = { ...ob, refunds, lock: null, history: [...ob.history, { at: now, event: 'refund-verified', attemptId, refundId, amountMinor }] };
  return { ...next, status: check(next) === 0 ? 'settled' : 'approved' };
}
