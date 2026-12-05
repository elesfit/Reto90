// Dormant server-side commercial contract. All money is ARS cents.
export const E02 = Object.freeze({
  editionId: 'ELESFIT_90_2027_E02', cohortId: 'jun27',
  opensAt: '2027-05-03T03:00:00Z', generalAt: '2027-05-17T03:00:00Z',
  awardsAt: '2027-05-24T03:00:00Z', closesAt: '2027-06-07T03:00:00Z',
  startsAt: '2027-06-07T03:00:00Z', endsAt: '2027-09-05T03:00:00Z',
  founderLimit: 30, generalLimit: 70,
});
const price = Object.freeze({ founder:3300000, general:4200000,
  participant:3300000, FINISHER:3000000, TOP_5:2940000, ELITE:2100000, CHAMPION:0 });
const uidOk = uid => typeof uid === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(uid);
const at = key => Date.parse(E02[key]);
const paymentIdOk = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id);
// Deterministic Firestore-safe document ID: one obligation per edition/UID/payment.
export function obligationIdFor(uid, paymentId) {
  if (!uidOk(uid) || !paymentIdOk(paymentId)) throw Error('Invalid obligation scope');
  return `${E02.editionId}__${uid}__${paymentId}`;
}
// Inputs are authoritative records loaded by the server, never submitted eligibility.
function prior(uid, enrollment) {
  return enrollment?.uid === uid && enrollment.editionId === 'ELESFIT_90' &&
    enrollment.groupId === 'ene27' && enrollment.status === 'approved';
}
function benefit(uid, enrollment, award, now) {
  if (!prior(uid,enrollment)) return null;
  if (now < at('awardsAt') || award == null) return 'participant';
  if (award.uid !== uid || award.editionId !== 'ELESFIT_90' ||
      award.cohortId !== 'ene27' || award.status !== 'official' ||
      typeof award.revision !== 'string' || !award.revision ||
      !Number.isFinite(award.releasedAt) || award.releasedAt<at('awardsAt') || award.releasedAt>now ||
      !Array.isArray(award.recognitions)) throw Error('Unverified award');
  return ['CHAMPION','ELITE','TOP_5','FINISHER'].find(x=>award.recognitions.includes(x)) ?? 'participant';
}
export function quoteE02({uid, now, enrollment, award}) {
  if (!uidOk(uid) || !Number.isFinite(now)) throw Error('Invalid quote scope');
  if (now < at('opensAt') || now >= at('closesAt')) return null;
  const personal = benefit(uid,enrollment,award,now);
  const tier = personal ? 'general' : now < at('generalAt') ? 'founder' : 'general';
  const offer = personal ?? tier;
  return {editionId:E02.editionId,cohortId:E02.cohortId,uid,tier,offer,amountMinor:price[offer]};
}
// Caller atomically persists counter, UID-indexed seat and payment reference.
// No network, no provider calls. Personal offers (participant and every
// recognition price) use the general allocation of 70, never the founder 30.
// Decided by the owner on 5/12/2026.
export function reserveE02({counter, existing, uid, now, enrollment, award}) {
  const quote = quoteE02({uid,now,enrollment,award});
  if (!quote) return null;
  if (counter?.editionId !== E02.editionId) throw Error('Wrong edition counter');
  for(const [field,limit] of [['founder',30],['general',70]]) {
    if (!Number.isSafeInteger(counter[field]) || counter[field]<0 || counter[field]>limit)
      throw Error('Invalid capacity');
  }
  if (existing != null) {
    if(existing.uid!==uid || existing.editionId!==E02.editionId) throw Error('Wrong seat scope');
    return null; // no second reservation, including free seats
  }
  const limit=quote.tier==='founder'?30:70;
  if(counter[quote.tier]>=limit) return null;
  return {counter:{...counter,[quote.tier]:counter[quote.tier]+1},
    seat:{...quote,status:quote.amountMinor===0?'awaiting-free-confirmation':'held'}};
}
// Paid only from trusted provider reconciliation. Output is an idempotent
// manual review obligation, never a refund instruction to Mercado Pago.
export function planE02Difference({uid,now,enrollment,award,payment,alreadyRefundedMinor=0}) {
  if (!uidOk(uid)||!Number.isFinite(now)||now<at('awardsAt')||!prior(uid,enrollment)) return null;
  if (award == null) return null;
  const offer=benefit(uid,enrollment,award,now);
  if(payment?.uid!==uid ||payment.editionId!==E02.editionId ||
    payment.status!=='approved'||payment.currency!=='ARS'||payment.offer!=='participant'||
    payment.amountMinor!==price.participant||!paymentIdOk(payment.id)||
    !Number.isFinite(payment.paidAt)||payment.paidAt<at('opensAt')||payment.paidAt>=at('closesAt')) return null;
  // A participant-priced payment made after the official release (stale quote
  // or checkout race) still overpaid: the difference is owed, never dropped.
  const totalDifferenceMinor=payment.amountMinor-price[offer];
  if(!Number.isSafeInteger(alreadyRefundedMinor)||alreadyRefundedMinor<0||alreadyRefundedMinor>totalDifferenceMinor)
    throw Error('Invalid refund ledger');
  const remainingMinor=totalDifferenceMinor-alreadyRefundedMinor;
  return remainingMinor>0?{editionId:E02.editionId,uid,paymentId:payment.id,
    obligationId:obligationIdFor(uid,payment.id),kind:'award-difference',awardRevision:award.revision,
    totalDifferenceMinor,remainingMinor,status:'review-required'}:null;
}

function validCounter(counter){
  if(counter?.editionId!==E02.editionId)throw Error('Wrong edition counter');
  for(const [field,limit] of [['founder',E02.founderLimit],['general',E02.generalLimit]])
    if(!Number.isSafeInteger(counter[field])||counter[field]<0||counter[field]>limit)throw Error('Invalid capacity');
}
// Pure seat transition after a trusted provider observation (W2 loads the
// seat/counter and persists the result atomically with revision checks).
// Returns null when nothing changes (idempotent replay). Never frees a seat
// by time, never re-grants a released seat, never calls the provider.
// Free-seat confirmation stays with W2 (explicit administrator action).
export function transitionE02Seat({counter, seat, uid, event}) {
  validCounter(counter);
  if(!uidOk(uid)||seat?.uid!==uid||seat.editionId!==E02.editionId||!['founder','general'].includes(seat.tier)||!Number.isSafeInteger(seat.amountMinor))throw Error('Wrong seat scope');
  if(event?.type==='provider-approved'){
    if(!paymentIdOk(event.paymentId)||event.currency!=='ARS'||!Number.isSafeInteger(event.amountMinor)||event.amountMinor<=0)throw Error('Invalid provider observation');
    if(seat.status==='held'){
      if(event.amountMinor!==seat.amountMinor)return {counter,seat:{...seat,status:'review',reviewReason:'amount-mismatch',paymentId:event.paymentId}};
      return {counter,seat:{...seat,status:'paid',paymentId:event.paymentId}};
    }
    if(seat.status==='paid'&&seat.paymentId===event.paymentId)return null;
    // Second charge for one seat, or any charge on a free seat: full amount
    // becomes a refund obligation for review; the seat itself is unchanged.
    if(['paid','awaiting-free-confirmation','confirmed-free'].includes(seat.status))
      return {counter,seat,duplicateCharge:{editionId:E02.editionId,uid,paymentId:event.paymentId,obligationId:obligationIdFor(uid,event.paymentId),kind:'duplicate-charge',totalDifferenceMinor:event.amountMinor,remainingMinor:event.amountMinor,status:'review-required'}};
    if(seat.status==='released')return {counter,seat:{...seat,status:'review',reviewReason:'paid-after-release',paymentId:event.paymentId}};
    if(seat.status==='review')return null;
    throw Error('Unknown seat state');
  }
  if(event?.type==='provider-canceled-unpaid'){
    if(seat.status!=='held')return null;
    if(counter[seat.tier]<1)throw Error('Invalid capacity');
    return {counter:{...counter,[seat.tier]:counter[seat.tier]-1},seat:{...seat,status:'released'}};
  }
  throw Error('Unsupported seat event');
}
