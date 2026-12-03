import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareReviewCommand} from '../lib/eps-review-commands.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
const scope={editionId:'ELESFIT_90',cohortId:'ene27',uid:'qa'};
const now=new Date('2027-02-02T03:00:00Z');
const record={...scope,accountActive:true,enrollmentApproved:true,startDate:'2027-02-01',throughDay:1,planRevision:'plan1',snapshotRef:'snapshot1',plan:createTrackingPlan({trainingDays:[1,8]}),events:[]};
const evidence={...scope,category:'training',day:1,ref:'ev1',planRevision:'plan1',current:true,scopeConfirmed:true,sourceConfirmed:true};
const command={type:'submit',category:'training',day:1,eventId:'event1',reason:'source linked',expectedRevision:0,expectedPlanRevision:'plan1',expectedSnapshotRef:'snapshot1'};
const context={...scope,actorRef:'qa',actorRole:'participant'};
const args={context,record,evidence,command,now};
const submit=()=>prepareReviewCommand(args);
function reviewArgs(overrides={}){return {...args,context:{...scope,actorRef:'coach',actorRole:'reviewer'},record:{...record,events:[submit().event]},command:{...command,type:'review',eventId:'event2',expectedRevision:1,verdict:'confirm'},...overrides};}
test('submission is pending regardless of supplied credit and carries compare-and-set preconditions',()=>{
  const result=prepareReviewCommand({...args,command:{...command,credit:10000,status:'verified'}});
  assert.equal(result.event.status,'pending');assert.equal(result.event.credit,0);assert.equal(result.snapshot.total,0);assert.equal(result.official,false);
  assert.deepEqual(result.preconditions,{planRevision:'plan1',snapshotRef:'snapshot1',slotRevision:0});
  assert.equal(prepareReviewCommand({...args,record:{...record,events:[result.event]},command:{...command,eventId:'retry',expectedRevision:1}}).action,'no-change');
});
test('independent review confirms exactly one slot and reopening removes confirmed credit',()=>{
  const r=prepareReviewCommand(reviewArgs());assert.equal(r.event.credit,1);assert.equal(r.snapshot.total,1500);
  const reopen=reviewArgs();reopen.record.events.push(r.event);reopen.command={...reopen.command,eventId:'event3',expectedRevision:2,verdict:'reopen'};reopen.evidence={...evidence,current:false};
  const revoked=prepareReviewCommand(reopen);assert.equal(revoked.snapshot.total,0);assert.equal(revoked.event.status,'pending');
});
test('stale source, revision, cutoff, wrong scope and self-review are rejected',()=>{
  for(const patch of [{evidence:{...evidence,current:false}},{evidence:{...evidence,uid:'other'}},{record:{...reviewArgs().record,throughDay:0}},{command:{...reviewArgs().command,expectedRevision:0}},{context:{...scope,actorRef:'qa',actorRole:'reviewer'}},{command:{...reviewArgs().command,verdict:'partial'}}])assert.throws(()=>prepareReviewCommand(reviewArgs(patch)));
});
test('late submission ends on May 2; deadlines never imply automatic review',()=>{
  const full={...record,throughDay:90};
  assert.equal(prepareReviewCommand({...args,record:full,now:new Date('2027-05-03T02:59:59Z')}).event.status,'pending');
  assert.throws(()=>prepareReviewCommand({...args,record:full,now:new Date('2027-05-03T03:00:00Z')}),/closed/);
  assert.throws(()=>prepareReviewCommand(reviewArgs({record:{...reviewArgs().record,throughDay:90},now:new Date('2027-05-25T03:00:00Z')})),/closed/);
});
test('evaluation requires checklist and sport partial credit requires matching prospective rubric',()=>{
  const e={...evidence,category:'evaluation'};const c={...command,category:'evaluation'};const submitted=prepareReviewCommand({...args,evidence:e,command:c}).event;
  const review=reviewArgs({record:{...record,events:[submitted]},evidence:e,command:{...c,type:'review',eventId:'event2',expectedRevision:1,verdict:'confirm'}});
  assert.throws(()=>prepareReviewCommand(review),/checklist/);
  assert.equal(prepareReviewCommand({...review,evidence:{...e,checklistComplete:true}}).event.credit,1);
  const plan=createTrackingPlan({trainingDays:[1,8],goalRefs:{'sport:30':'approved-goal'}});
  const r={...record,plan,throughDay:30};const day30=new Date('2027-03-03T03:00:00Z');
  const ev={...evidence,category:'sport',day:30,goalRef:'approved-goal',rubricOutcome:'partial'};
  const cmd={...command,category:'sport',day:30};const s=prepareReviewCommand({...args,record:r,evidence:ev,command:cmd,now:day30}).event;
  const a=reviewArgs({record:{...r,events:[s]},evidence:ev,command:{...cmd,type:'review',eventId:'event2',expectedRevision:1,verdict:'partial'},now:day30});
  assert.equal(prepareReviewCommand(a).event.credit,0.5);
  assert.throws(()=>prepareReviewCommand({...a,evidence:{...ev,goalRef:'other'}}),/rubric/);
});
