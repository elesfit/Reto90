import test from 'node:test';
import assert from 'node:assert/strict';
import { E02, planE02Difference } from '../lib/commercial-e02.js';
import { openObligation, approveObligation, beginRefundAttempt, recordRefundOutcome, remainingMinor } from '../lib/e02-refund-ledger.js';
// Synthetic data only. No provider, no money moves.
const uid = 'ficticio-1', now = Date.parse('2027-05-25T15:00:00Z');
const enrollment = { uid, editionId: 'ELESFIT_90', groupId: 'ene27', status: 'approved' };
const award = { uid, editionId: 'ELESFIT_90', cohortId: 'ene27', status: 'official', revision: 'r1', releasedAt: Date.parse('2027-05-24T15:00:00Z'), recognitions: ['FINISHER', 'ELITE'] };
const payment = { uid, editionId: E02.editionId, id: 'pago-ficticio-1', status: 'approved', currency: 'ARS', offer: 'participant', amountMinor: 3300000, paidAt: Date.parse('2027-05-05T15:00:00Z') };
const opened = () => openObligation(planE02Difference({ uid, now, enrollment, award, payment }), { now });

test('ELITE difference opens one review obligation and settles only through verified refunds', () => {
  let ob = opened();
  assert.equal(ob.status, 'review-required'); assert.equal(ob.totalMinor, 1200000); assert.equal(remainingMinor(ob), 1200000);
  assert.throws(() => beginRefundAttempt(ob, { attemptId: 'a1', actor: 'admin-ficticio', amountMinor: 1, now }), /not allowed/);
  ob = approveObligation(ob, { actor: 'admin-ficticio', now });
  ob = beginRefundAttempt(ob, { attemptId: 'a1', actor: 'admin-ficticio', amountMinor: 1000000, now });
  assert.equal(ob.status, 'executing');
  ob = recordRefundOutcome(ob, { attemptId: 'a1', outcome: 'verified', refundId: 'dev-1', amountMinor: 1000000, now });
  assert.equal(ob.status, 'approved'); assert.equal(remainingMinor(ob), 200000);
  ob = beginRefundAttempt(ob, { attemptId: 'a2', actor: 'admin-ficticio', amountMinor: 200000, now });
  ob = recordRefundOutcome(ob, { attemptId: 'a2', outcome: 'verified', refundId: 'dev-2', amountMinor: 200000, now });
  assert.equal(ob.status, 'settled'); assert.equal(remainingMinor(ob), 0);
  assert.throws(() => beginRefundAttempt(ob, { attemptId: 'a3', actor: 'admin-ficticio', amountMinor: 1, now }), /not allowed/);
  // Already-refunded amounts feed back into the planner: nothing more is owed.
  assert.equal(planE02Difference({ uid, now, enrollment, award, payment, alreadyRefundedMinor: 1200000 }), null);
});

test('concurrent or blind retries are refused until the provider is consulted', () => {
  let ob = approveObligation(opened(), { actor: 'admin-ficticio', now });
  ob = beginRefundAttempt(ob, { attemptId: 'a1', actor: 'admin-ficticio', amountMinor: 1200000, now });
  assert.throws(() => beginRefundAttempt(ob, { attemptId: 'a2', actor: 'otro-admin', amountMinor: 1200000, now }), /not allowed/);
  ob = recordRefundOutcome(ob, { attemptId: 'a1', outcome: 'unknown', now });
  assert.equal(ob.status, 'uncertain'); assert.equal(ob.lock.attemptId, 'a1');
  assert.throws(() => beginRefundAttempt(ob, { attemptId: 'a2', actor: 'admin-ficticio', amountMinor: 1200000, now }), /not allowed/);
  assert.throws(() => recordRefundOutcome(ob, { attemptId: 'a2', outcome: 'failed', now }), /No matching/);
  ob = recordRefundOutcome(ob, { attemptId: 'a1', outcome: 'failed', now });
  assert.equal(ob.status, 'approved'); assert.equal(ob.lock, null); assert.equal(remainingMinor(ob), 1200000);
});

test('refund outcomes cannot exceed the attempt, repeat a refund id or the obligation total', () => {
  let ob = approveObligation(opened(), { actor: 'admin-ficticio', now });
  ob = beginRefundAttempt(ob, { attemptId: 'a1', actor: 'admin-ficticio', amountMinor: 500000, now });
  assert.throws(() => recordRefundOutcome(ob, { attemptId: 'a1', outcome: 'verified', refundId: 'dev-1', amountMinor: 500001, now }), /Invalid refund outcome/);
  ob = recordRefundOutcome(ob, { attemptId: 'a1', outcome: 'verified', refundId: 'dev-1', amountMinor: 500000, now });
  ob = beginRefundAttempt(ob, { attemptId: 'a2', actor: 'admin-ficticio', amountMinor: 700000, now });
  assert.throws(() => recordRefundOutcome(ob, { attemptId: 'a2', outcome: 'verified', refundId: 'dev-1', amountMinor: 700000, now }), /already recorded/);
  assert.throws(() => beginRefundAttempt({ ...ob, status: 'approved', lock: null }, { attemptId: 'a3', actor: 'admin-ficticio', amountMinor: 700001, now }), /Invalid refund attempt/);
  assert.throws(() => remainingMinor({ ...ob, refunds: [...ob.refunds, { refundId: 'x', amountMinor: 2000000 }] }), /history/);
});

test('duplicate charges use the same ledger and open only from a review plan', () => {
  const dup = { editionId: E02.editionId, uid, paymentId: 'pago-ficticio-2', obligationId: `${E02.editionId}__${uid}__pago-ficticio-2`, kind: 'duplicate-charge', totalDifferenceMinor: 4200000, remainingMinor: 4200000, status: 'review-required' };
  const ob = openObligation(dup, { now });
  assert.equal(ob.kind, 'duplicate-charge'); assert.equal(ob.totalMinor, 4200000);
  assert.throws(() => openObligation({ ...dup, status: 'approved' }, { now }), /Invalid obligation plan/);
  assert.throws(() => openObligation({ ...dup, kind: 'refund-anything' }, { now }), /Invalid obligation plan/);
  assert.throws(() => approveObligation(ob, { actor: 'bad actor!', now }), /cannot be approved/);
});
