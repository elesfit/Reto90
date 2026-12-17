import test from 'node:test';
import assert from 'node:assert/strict';
import {closureWindow,epsLeaderboard,privateAwardDraft,reviewedProvisionalResult} from '../lib/eps-release.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {prepareFinalClassification} from '../lib/eps-final-review.mjs';
import {monolitoProjection} from '../lib/eps-monolito.mjs';
import {scoreEPS} from '../lib/eps-policy.mjs';
import {badgesOf} from '../lib/community-service.js';

const scope={editionId:'ELESFIT_90',cohortId:'ene27'};
const at=iso=>closureWindow({...scope,now:new Date(iso)});
test('initial cohort boundaries use Buenos Aires midnight and keep day 91 outside activity',()=>{
  for(const [timestamp,phase] of [
    ['2027-02-01T02:59:59Z','prelaunch'],['2027-02-01T03:00:00Z','active'],
    ['2027-05-02T02:59:59Z','active'],['2027-05-02T03:00:00Z','late-submission'],
    ['2027-05-03T02:59:59Z','late-submission'],['2027-05-03T03:00:00Z','review'],
    ['2027-05-10T02:59:59Z','review'],['2027-05-10T03:00:00Z','claims'],
    ['2027-05-16T02:59:59Z','claims'],['2027-05-16T03:00:00Z','final-review'],
    ['2027-05-25T02:59:59Z','final-review'],['2027-05-25T03:00:00Z','deadline-reached']]){
    const w=at(timestamp);assert.equal(w.phase,phase);assert.equal(w.official,false);assert.equal(w.activityOpen,phase==='active');
  }
  assert.throws(()=>closureWindow({...scope,cohortId:'abr27',now:new Date()}),/not configured/);
});
const now=new Date('2027-02-02T03:00:00Z');
const record={...scope,uid:'qa',alias:'QA',accountActive:true,enrollmentApproved:true,rankingConsent:true,snapshotRef:'private-revision',planRevision:'p1',rosterRevision:'roster1',startDate:'2027-02-01',throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
const context={...scope,actorUid:'qa',permission:'eps:ranking'};
const args={context,roster:{uids:['qa'],revision:'roster1'},records:[record],now};
test('audit #74: community badge counters cannot change EPS or add a scoring category',()=>{
  const badges=badgesOf({postsCount:1,commentsCount:10,fuerzaGiven:25,featuredComments:1,weeklyWins:1,badge_primera:true,badge_voz:true,badge_alentador:true,badge_comentario:true,badge_semana:true});
  assert.equal(badges.length,5);assert.ok(badges.every(x=>x.earned));
  const before=scoreEPS({plan:record.plan,decisions:[],throughDay:1});
  assert.deepEqual(scoreEPS({plan:record.plan,decisions:[],throughDay:1,communityBadges:badges}),before);
  assert.throws(()=>scoreEPS({plan:record.plan,throughDay:1,decisions:[{category:'community',day:1,status:'verified',credit:1,revision:1,evidenceRef:'synthetic-community'}]}),/unknown/);
});
test('EPS leaderboard never falls back to legacy score or accepts a partial roster',()=>{
  const r=epsLeaderboard({...args,records:[{...record,score:100,total:10000}]});
  assert.equal(r.rows[0].total,0);assert.equal(r.official,false);
  assert.throws(()=>epsLeaderboard({...args,records:[]}),/roster/);
  assert.throws(()=>epsLeaderboard({...args,records:[{...record,rosterRevision:'old'}]}),/roster/);
  assert.throws(()=>epsLeaderboard({...args,records:[{...record,cohortId:'abr27'}]}),/roster/);
  assert.equal(epsLeaderboard({...args,records:[{...record,rankingConsent:false}]}).rows.length,0);
});
test('review windows do not expose a mutable ranking or auto-publish after deadline',()=>{
  for(const date of ['2027-05-02T03:00:00Z','2027-05-10T03:00:00Z','2027-05-25T03:00:00Z']){
    const r=epsLeaderboard({...args,now:new Date(date)});assert.deepEqual(r.rows,[]);assert.equal(r.releaseRequired,true);assert.equal(r.official,false);
  }
});
test('private draft is participant-only and never issues certificate or reveals identifiers',()=>{
  const input={context:{...scope,actorUid:'qa',subjectUid:'qa',permission:'eps:self'},record:{...record,rankingConsent:false},now};
  const result=privateAwardDraft(input);assert.equal(result.certificate.issued,false);assert.equal(result.certificate.eligibleForReview,false);assert.equal(result.official,false);
  assert.doesNotMatch(JSON.stringify(result),/private-revision|roster1/);
  assert.throws(()=>privateAwardDraft({...input,context:{...input.context,actorUid:'other'}}));
});
test('reviewed result requires closing window, complete frozen roster and current revision',()=>{
  const bundle={...scope,rosterRevision:'r1',roster:['qa'],records:[]};
  const input={context,bundle,now:new Date('2027-05-10T03:00:00Z')};
  assert.equal(reviewedProvisionalResult({...input,now:new Date('2027-05-10T02:59:59Z')}).available,false);
  assert.equal(reviewedProvisionalResult(input).available,false);
  assert.throws(()=>reviewedProvisionalResult({...input,bundle:{...bundle,records:[{uid:'qa',rosterRevision:'old'}]}}),/Stale/);
  const empty=reviewedProvisionalResult({...input,bundle:{...bundle,roster:[]}});
  assert.equal(empty.available,true);assert.deepEqual(empty.rows,[]);assert.equal(empty.official,false);
});
test('a complete reviewed record yields provisional rank but no awards or private metadata',()=>{
  const goals=['sport','functional'].flatMap(category=>[30,60,90].map(day=>({category,day,goalRef:`${category}-${day}`,kind:'maintenance',approvedThroughDay:0,approvalRef:'approved',fullCriterionRef:'full',partialCriterionRef:'partial'})));
  const plan=createTrackingPlan({trainingDays:[1,8],goalRefs:Object.fromEntries(goals.map(g=>[`${g.category}:${g.day}`,g.goalRef]))});
  const decisions=plan.map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:`ev-${s.category}-${s.day}`}));
  const observations=goals.map(g=>({...g,status:'verified',outcome:'full',reviewerRef:'coach',reason:'reviewed',evidenceRef:`ev-${g.category}-${g.day}`}));
  const evaluations=[1,30,60,90].map(day=>({day,status:'verified',completed:true,reviewerRef:'coach',evidenceRef:`ev-evaluation-${day}`}));
  const evidence=decisions.map(d=>({ref:d.evidenceRef,category:d.category,day:d.day,scopeConfirmed:true,sourceConfirmed:true}));
  const r={...record,active:true,approved:true,consent:true,throughDay:90,reviewClosed:true,reviewRef:'private-review',plan,decisions,goals,observations,evaluations,evidence};
  const bundle={...scope,rosterRevision:'roster1',roster:['qa'],records:[r]};
  const input={context,bundle,now:new Date('2027-05-10T03:00:00Z')};
  const result=reviewedProvisionalResult(input);assert.deepEqual(result.rows,[{alias:'QA',rank:1,total:10000}]);assert.equal(result.official,false);
  assert.doesNotMatch(JSON.stringify(result),/CHAMPION|private-review|private-revision|roster1/);
  assert.equal(reviewedProvisionalResult({...input,bundle:{...bundle,records:[{...r,reviewClosed:false}]}}).available,false);
  // Retained historical evidence is not deleted. The fresh enrollment state
  // must override old approval flags before classification and awards review.
  const withdrawn={...r,approved:false,enrollmentApproved:false};
  const withdrawnBundle={...bundle,records:[withdrawn]};
  assert.deepEqual(reviewedProvisionalResult({...input,bundle:withdrawnBundle}).rows,[]);
  const final=prepareFinalClassification({...withdrawnBundle,manifest:{...scope,rosterRevision:'roster1',approvalRef:'synthetic'}});
  assert.deepEqual(final.rows,[]);assert.deepEqual(final.special,[]);assert.equal(final.official,false);
  // Deliberately report the residual risk when an old, still-approved snapshot
  // is passed rather than a freshly authorized roster. No route exposes this.
  assert.equal(prepareFinalClassification({...bundle,manifest:undefined}).rows.length,1);
  assert.throws(()=>monolitoProjection({context:{...scope,subjectUid:'qa',actorUid:'qa',permission:'eps:self'},record:withdrawn,now:new Date('2027-05-16T03:00:00Z')}),/Private projection unavailable/);
});
