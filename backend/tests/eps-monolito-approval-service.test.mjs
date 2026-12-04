import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareCheckpointApproval} from '../lib/monolito-approval-service.js';
import {epsPrivatePaths} from '../lib/eps-private-service.js';
import {firestoreFields} from '../lib/firestore-rest.js';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {INITIAL_CLOSURE} from '../lib/eps-release.mjs';

const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',EPS_MONOLITO_APPROVAL_ENABLED:'true'};
const scope={uid:'qa',editionId:'ELESFIT_90',cohortId:'ene27'};
const revision='2027-02-02T03:00:01Z',later='2027-02-02T03:00:02Z';
const command={username:'qa',assetId:'day-01',ruleRef:'rule-v1',expectedSnapshotRevision:revision,expectedRuleRevision:revision};
const event={...scope,eventId:'sub',category:'evaluation',day:1,type:'submit',actorRole:'participant',actorRef:'qa',reason:'submitted',evidenceRef:'private-evidence',status:'pending',credit:0,revision:1,expectedRevision:0};
const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:false,planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[event,{...event,eventId:'review',type:'review',actorRole:'reviewer',actorRef:'coach',status:'verified',credit:1,revision:2,expectedRevision:1}],goals:[],observations:[],evaluations:[{day:1,status:'verified',completed:true,reviewerRef:'coach',evidenceRef:'private-evidence'}],measurements:[],workouts:[],activity:[],evidence:[]};
function fixture({patch={},rulePatch={},headPatch={},changed=false,revoked=false,self=false}={}){
  const paths=epsPrivatePaths('qa'),rule='editions/ELESFIT_90/privateAwardRules/rule-v1';
  const doc=fields=>({updateTime:revision,fields:firestoreFields({schemaVersion:1,...fields})});
  const records=new Map([[paths.head,doc({...scope,state:'ready',snapshotRevision:revision,planRevision:'p1',...headPatch})],[paths.snapshot,doc({...scope,payload:JSON.stringify({...record,...patch})})],[rule,doc({editionId:scope.editionId,cohortId:scope.cohortId,assetId:'day-01',ruleRef:'rule-v1',state:'approved',approvedBy:'owner',...rulePatch})]]);
  let checks=0,reads=0;
  return {dependencies:{authorize:async()=>++checks>1&&revoked?{ok:false}:{ok:true,uid:'qa',actorUid:self?'qa':'coach',groupId:'ene27',startAt:INITIAL_CLOSURE.start,endAt:INITIAL_CLOSURE.activityEnds,now:Date.parse('2027-02-02T15:00:00Z')},getPrivateDocument:async(_,p)=>{const d=records.get(p);return ++reads>3&&changed?{...d,updateTime:later}:d;}},reads:()=>reads};
}
test('administrator can prepare a verified checkpoint with exact revisions, without committing',async()=>{
  const result=await prepareCheckpointApproval(env,'token',command,fixture());
  assert.equal(result.ok,true);assert.equal(result.committed,false);assert.equal(result.approval.reviewerUid,'coach');assert.equal(result.approval.snapshotRef,revision);
  assert.doesNotMatch(JSON.stringify(result),/private-evidence/);
});
test('unverified, stale or unapproved checkpoint cannot be prepared',async()=>{
  for(const options of [{patch:{events:[],evaluations:[]}},{headPatch:{state:'invalidated'}},{rulePatch:{state:'draft'}},{changed:true},{patch:{uid:'different'}}]){
    assert.equal((await prepareCheckpointApproval(env,'token',command,fixture(options))).ok,false);
  }
  for(const options of [{revoked:true},{self:true}])assert.equal((await prepareCheckpointApproval(env,'token',command,fixture(options))).status,403);
});
test('feature disabled, award type and revision validation precede storage reads',async()=>{
  const f=fixture();
  assert.equal((await prepareCheckpointApproval({...env,EPS_MONOLITO_APPROVAL_ENABLED:'false'},'token',command,f)).status,503);
  for(const patch of [{assetId:'champion'},{ruleRef:'../rule'},{expectedRuleRevision:'invalid'}])assert.equal((await prepareCheckpointApproval(env,'token',{...command,...patch},f)).status,400);
  assert.equal(f.reads(),0);
});
