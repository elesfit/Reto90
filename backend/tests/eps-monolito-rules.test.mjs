import test from 'node:test';
import assert from 'node:assert/strict';
import {progressMilestoneCandidates,companionCandidates} from '../lib/eps-monolito-rules.mjs';
import {createTrackingPlan,trackingDashboard} from '../lib/eps-tracking.mjs';
test('period adherence is independent of frequency, no bonus for extra sessions, and phase two is separate',()=>{
  for(const frequency of [2,5]){
    const plan=createTrackingPlan({trainingDays:Array.from({length:90},(_,i)=>i+1).filter(day=>(day-1)%7<frequency)});
    const decisions=plan.filter(s=>s.day<=28&&['training','discipline'].includes(s.category)).map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:`${s.category}-${s.day}`}));
    const dashboard=trackingDashboard({plan,decisions,throughDay:56,today:57});
    assert.deepEqual(progressMilestoneCandidates(dashboard).map(x=>x.qualifies),[true,true,false]);
  }
});
test('unreviewed or missing discipline is not confirmed and calendar alone never qualifies',()=>{
  const plan=createTrackingPlan({trainingDays:[1,29]});const decisions=[{category:'training',day:1,status:'verified',credit:1,revision:1,evidenceRef:'a'}];
  assert.equal(progressMilestoneCandidates(trackingDashboard({plan,decisions,throughDay:7,today:8}))[0].qualifies,false);
});
const scope={editionId:'ELESFIT_90',cohortId:'ene27',rosterRevision:'r1'};
const roster=['a','b','c','d'].map(uid=>({...scope,uid,active:true,approved:true,nominationAllowed:true}));
const ballot=(voterUid,nomineeUid)=>({...scope,voterUid,nomineeUid,receivedAt:'2027-04-20T03:00:00Z',review:'accepted',reviewRef:'private-review'});
const input={...scope,roster,ballots:[ballot('a','b'),ballot('b','a')],now:new Date('2027-04-26T03:00:00Z')};
test('community vote shares ties, no count or score, only private candidates after close',()=>{
  const r=companionCandidates(input);assert.deepEqual(r.candidateUids,['a','b']);assert.equal(r.bonusPoints,0);assert.equal(r.official,false);assert.doesNotMatch(JSON.stringify(r),/private-review|count|voterUid/);
  assert.deepEqual(companionCandidates({...input,now:new Date('2027-04-25T22:00:00Z')}).candidateUids,[]);
  assert.deepEqual(companionCandidates({...input,roster:roster.map(p=>p.uid==='b'?{...p,nominationAllowed:false}:p)}).candidateUids,['a']);
});
test('no self vote, duplication, stale roster, late ballot or unresolved review',()=>{
  for(const ballots of [[ballot('a','a')],[ballot('a','b'),ballot('a','c')],[{...ballot('a','b'),rosterRevision:'r0'}],[{...ballot('a','b'),receivedAt:'2027-04-26T03:00:00Z'}]])assert.throws(()=>companionCandidates({...input,ballots}));
  const pending=companionCandidates({...input,ballots:[{...ballot('a','b'),review:'pending'}]});assert.equal(pending.reviewReady,false);assert.deepEqual(pending.candidateUids,[]);
});
