import test from 'node:test';
import assert from 'node:assert/strict';
import {E02,quoteE02,reserveE02,planE02Difference,transitionE02Seat,obligationIdFor} from '../lib/commercial-e02.js';
const uid='member', now=Date.parse('2027-05-24T22:00:00Z');
const enrollment={uid,editionId:'ELESFIT_90',groupId:'ene27',status:'approved'};
const award=(...recognitions)=>({uid,editionId:'ELESFIT_90',cohortId:'ene27',status:'official',revision:'r1',releasedAt:now,recognitions});
const counter={editionId:E02.editionId,founder:0,general:0};
const quote=(overrides={})=>quoteE02({uid,now,...overrides});
test('public dates in Argentina, exact boundaries',()=>{
  assert.equal(quote({now:Date.parse(E02.opensAt)-1}),null);
  assert.equal(quote({now:Date.parse(E02.opensAt)}).amountMinor,3300000);
  assert.equal(quote({now:Date.parse(E02.generalAt)-1}).offer,'founder');
  assert.equal(quote({now:Date.parse(E02.generalAt)}).amountMinor,4200000);
  assert.equal(quote({now:Date.parse(E02.closesAt)}),null);
});
test('all personal prices and best award only',()=>{
  for(const [type,amountMinor] of [['FINISHER',3000000],['TOP_5',2940000],['ELITE',2100000],['CHAMPION',0]]) {
    assert.equal(quote({enrollment,award:award('FINISHER',type)}).amountMinor,amountMinor);
  }
  assert.equal(quote({enrollment}).amountMinor,3300000);
  assert.equal(quote({enrollment,award:award('CHAMPION'),now:Date.parse(E02.opensAt)}).amountMinor,3300000);
});
test('personal entitlement scope and official publication',()=>{
  assert.equal(quote({enrollment:{...enrollment,uid:'other'},award:award('CHAMPION')}).offer,'general');
  assert.throws(()=>quote({enrollment,award:{...award('CHAMPION'),uid:'other'}}));
  assert.throws(()=>quote({enrollment,award:{...award('CHAMPION'),status:'provisional'}}));
  assert.throws(()=>quote({enrollment,award:{...award('CHAMPION'),releasedAt:now+1}}));
});
test('independent capacity and duplicate/free seat',()=>{
  const args={uid,now,enrollment,award:award('CHAMPION'),counter};
  const result=reserveE02(args);
  assert.equal(result.seat.status,'awaiting-free-confirmation');
  assert.equal(result.counter.general,1);
  assert.equal(counter.general,0);
  assert.equal(reserveE02({...args,existing:result.seat}),null);
  assert.equal(reserveE02({...args,counter:{...counter,general:70}}),null);
  assert.throws(()=>reserveE02({...args,counter:{...counter,editionId:'ELESFIT_90'}}));
  assert.equal(reserveE02({uid,now:Date.parse(E02.opensAt),counter:{...counter,founder:30}}),null);
});
test('personal prices consume the general allocation of 70, never founder',()=>{
  const openNow=Date.parse(E02.opensAt);
  const participant=reserveE02({uid,now:openNow,enrollment,counter});
  assert.equal(participant.seat.offer,'participant');
  assert.equal(participant.seat.tier,'general');
  assert.deepEqual([participant.counter.founder,participant.counter.general],[0,1]);
  assert.equal(reserveE02({uid,now:openNow,enrollment,counter:{...counter,general:70}}),null);
  assert.equal(reserveE02({uid,now:openNow,counter:{...counter,general:70}}).seat.tier,'founder');
  for(const type of ['FINISHER','TOP_5','ELITE','CHAMPION']) {
    const r=reserveE02({uid,now,enrollment,award:award(type),counter:{...counter,founder:5}});
    assert.equal(r.seat.tier,'general');
    assert.deepEqual([r.counter.founder,r.counter.general],[5,1]);
    assert.equal(reserveE02({uid,now,enrollment,award:award(type),counter:{...counter,general:70}}),null);
  }
});
test('refund amounts, same-day early payment, replay and scope',()=>{
  const payment={uid,editionId:E02.editionId,id:'p1',status:'approved',currency:'ARS',offer:'participant',amountMinor:3300000,paidAt:now-1};
  for(const [type,delta] of [['FINISHER',300000],['TOP_5',360000],['ELITE',1200000],['CHAMPION',3300000]]) {
    const args={uid,now,enrollment,award:award(type),payment};
    const result=planE02Difference(args);
    assert.equal(result.remainingMinor,delta);
    assert.equal(planE02Difference({...args,alreadyRefundedMinor:delta}),null);
    assert.equal(planE02Difference({...args,alreadyRefundedMinor:1}).remainingMinor,delta-1);
    assert.equal(planE02Difference({...args,payment:{...payment,uid:'other'}}),null);
    assert.equal(planE02Difference({...args,payment:{...payment,status:'pending'}}),null);
    // Paid at/after the official release with a stale participant quote: still owed.
    assert.equal(planE02Difference({...args,payment:{...payment,paidAt:now}}).remainingMinor,delta);
  }
});

test('obligation IDs are deterministic Firestore-safe document IDs',()=>{
  assert.equal(obligationIdFor(uid,'p1'),'ELESFIT_90_2027_E02__member__p1');
  for(const bad of ['a/b','',' ','x'.repeat(65)])assert.throws(()=>obligationIdFor(uid,bad));
  const payment={uid,editionId:E02.editionId,id:'p/1',status:'approved',currency:'ARS',offer:'participant',amountMinor:3300000,paidAt:now-1};
  assert.equal(planE02Difference({uid,now,enrollment,award:award('ELITE'),payment}),null);
});
test('seat transitions: payment, idempotent replay, double charge, cancel and late payment',()=>{
  const held={...reserveE02({uid,now:Date.parse(E02.opensAt),counter}).seat};
  const c1={...counter,founder:1};
  const ok={type:'provider-approved',paymentId:'pay1',currency:'ARS',amountMinor:held.amountMinor};
  const paid=transitionE02Seat({counter:c1,seat:held,uid,event:ok});
  assert.equal(paid.seat.status,'paid');assert.deepEqual(paid.counter,c1);
  assert.equal(transitionE02Seat({counter:c1,seat:paid.seat,uid,event:ok}),null);
  const dup=transitionE02Seat({counter:c1,seat:paid.seat,uid,event:{...ok,paymentId:'pay2'}});
  assert.deepEqual(dup.seat,paid.seat);
  assert.deepEqual(dup.duplicateCharge,{editionId:E02.editionId,uid,paymentId:'pay2',obligationId:obligationIdFor(uid,'pay2'),kind:'duplicate-charge',totalDifferenceMinor:3300000,remainingMinor:3300000,status:'review-required'});
  assert.equal(transitionE02Seat({counter:c1,seat:held,uid,event:{...ok,amountMinor:100}}).seat.reviewReason,'amount-mismatch');
  const released=transitionE02Seat({counter:c1,seat:held,uid,event:{type:'provider-canceled-unpaid'}});
  assert.equal(released.seat.status,'released');assert.equal(released.counter.founder,0);
  assert.equal(transitionE02Seat({counter:released.counter,seat:released.seat,uid,event:{type:'provider-canceled-unpaid'}}),null);
  const late=transitionE02Seat({counter:released.counter,seat:released.seat,uid,event:ok});
  assert.equal(late.seat.status,'review');assert.equal(late.seat.reviewReason,'paid-after-release');assert.equal(late.counter.founder,0);
  assert.equal(transitionE02Seat({counter:c1,seat:paid.seat,uid,event:{type:'provider-canceled-unpaid'}}),null);
});
test('seat transitions: free seats never accept a charge and scope is enforced',()=>{
  const free=reserveE02({uid,now,enrollment,award:award('CHAMPION'),counter});
  const charge=transitionE02Seat({counter:free.counter,seat:free.seat,uid,event:{type:'provider-approved',paymentId:'pay9',currency:'ARS',amountMinor:3300000}});
  assert.equal(charge.duplicateCharge.kind,'duplicate-charge');assert.equal(charge.seat.status,'awaiting-free-confirmation');
  assert.throws(()=>transitionE02Seat({counter:free.counter,seat:free.seat,uid:'other',event:{type:'provider-canceled-unpaid'}}),/scope/);
  assert.throws(()=>transitionE02Seat({counter:{...free.counter,editionId:'ELESFIT_90'},seat:free.seat,uid,event:{type:'provider-canceled-unpaid'}}),/edition/);
  assert.throws(()=>transitionE02Seat({counter:free.counter,seat:free.seat,uid,event:{type:'provider-approved',paymentId:'pay9',currency:'USD',amountMinor:1}}),/observation/);
  assert.throws(()=>transitionE02Seat({counter:{...counter,founder:0},seat:{...free.seat,tier:'founder',status:'held'},uid,event:{type:'provider-canceled-unpaid'}}),/capacity/);
});
