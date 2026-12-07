import test from 'node:test';
import assert from 'node:assert/strict';
import {E02,quoteE02,reserveE02,planE02Difference} from '../lib/commercial-e02.js';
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
    assert.equal(planE02Difference({...args,payment:{...payment,paidAt:now}}),null);
  }
});
