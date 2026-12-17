import test from 'node:test';
import assert from 'node:assert/strict';
import {monolitoCheckpointPaths,readMonolitoCheckpointGrants} from '../lib/monolito-grant-store.js';
import {monolitoProjection} from '../lib/eps-monolito.mjs';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {firestoreFields} from '../lib/firestore-rest.js';
const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',EPS_MONOLITO_GRANTS_ENABLED:'true'};
const scope={uid:'qa',editionId:'ELESFIT_90',cohortId:'ene27'},context={...scope,actorUid:'qa',subjectUid:'qa',permission:'eps:self'};
const snapshotRef='2027-02-02T03:00:01Z',approvalRevision='2027-02-02T03:00:02Z',ruleRevision='2027-02-01T03:00:00Z',grantRevision='2027-02-02T03:00:03Z',now=new Date('2027-02-02T15:00:00Z');
const event={...scope,eventId:'sub',category:'evaluation',day:1,type:'submit',actorRole:'participant',actorRef:'qa',reason:'submitted',evidenceRef:'private-evidence',status:'pending',credit:0,revision:1,expectedRevision:0};
const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:false,snapshotRef,planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[event,{...event,eventId:'review',type:'review',actorRole:'reviewer',actorRef:'coach',status:'verified',credit:1,revision:2,expectedRevision:1}],goals:[],observations:[],evaluations:[{day:1,status:'verified',completed:true,reviewerRef:'coach',evidenceRef:'private-evidence'}],measurements:[],workouts:[],activity:[],evidence:[]};
const assetId='day-01',ruleRef='checkpoint-v1',approvalRef='approval-01',paths=monolitoCheckpointPaths(scope.uid,assetId,{ruleRef,approvalRef});
const doc=(fields,updateTime)=>({fields:firestoreFields({schemaVersion:1,...fields}),updateTime});
function fixture({mutate=false}={}){
  const records=new Map(),reads=[];let n=0;
  records.set(paths.grant,doc({...scope,assetId,state:'approved',snapshotRef,criteriaConfirmed:true,approvalRef,approvalRevision,ruleRef,ruleRevision},grantRevision));
  records.set(paths.approval,doc({...scope,assetId,state:'approved',snapshotRef,ruleRef,ruleRevision,reviewerUid:'coach'},approvalRevision));
  records.set(paths.rule,doc({editionId:scope.editionId,cohortId:scope.cohortId,assetId,ruleRef,state:'approved',approvedBy:'owner'},ruleRevision));
  return {records,reads,dependencies:{getPrivateDocument:async(_,path)=>{reads.push(path);const d=records.get(path)||null;if(path===paths.grant&&mutate&&++n>1)return {...d,updateTime:'2027-02-02T03:01:00Z'};return d;}}};
}
const row=(projection,id)=>projection.badges.find(x=>x.id===id);
test('only an exact current checkpoint grant, approval and approved rule can feed W3 projection',async()=>{
  const f=fixture(),grants=await readMonolitoCheckpointGrants(env,{context,record},f);assert.equal(grants.length,1);assert.equal(grants[0].assetId,'day-01');
  const p=monolitoProjection({context,record,now,grants});assert.equal(row(p,'day-01').state,'earned');assert.equal(p.bonusPoints,0);assert.equal(p.official,false);assert.doesNotMatch(JSON.stringify(p),/approval-01|private-evidence|snapshotRef/);
  assert.equal(f.reads.some(p=>p.endsWith('/champion')),false);
});
test('missing, revoked, stale, unapproved or concurrently changed records never yield a grant',async()=>{
  for(const [path,key,value] of [[paths.grant,'state','revoked'],[paths.grant,'snapshotRef','2027-02-01T03:00:00Z'],[paths.rule,'state','draft'],[paths.approval,'reviewerUid','qa'],[paths.approval,'state','revoked']]){
    const f=fixture();f.records.get(path).fields[key]={stringValue:value};assert.deepEqual(await readMonolitoCheckpointGrants(env,{context,record},f),[]);
  }
  const missing=fixture();missing.records.delete(paths.approval);assert.deepEqual(await readMonolitoCheckpointGrants(env,{context,record},missing),[]);
  assert.deepEqual(await readMonolitoCheckpointGrants(env,{context,record},fixture({mutate:true})),[]);
});
test('default-off and scope mismatch cannot read another participant or final award',async()=>{
  const f=fixture();assert.deepEqual(await readMonolitoCheckpointGrants({...env,EPS_MONOLITO_GRANTS_ENABLED:'false'},{context,record},f),[]);assert.equal(f.reads.length,0);
  await assert.rejects(readMonolitoCheckpointGrants(env,{context:{...context,actorUid:'other'},record},f),/scope/);assert.equal(f.reads.length,0);
  assert.throws(()=>monolitoCheckpointPaths('qa','champion'));assert.throws(()=>monolitoCheckpointPaths('qa','day-01',{approvalRef:'../x',ruleRef:'rule'}));
});

import {epsPrivatePaths,readPrivateEps} from '../lib/eps-private-service.js';

async function participant({flags={},mutate=false,revoke=false,invalidate=false,outage=false,missingControl=false}={}){
  const f=fixture({mutate});
  const canonical=epsPrivatePaths(scope.uid);
  const payload=missingControl?{...record,events:[],evaluations:[]}:record;
  f.records.set(canonical.head,doc({...scope,state:'ready',snapshotRevision:snapshotRef,planRevision:'p1'},grantRevision));
  f.records.set(canonical.snapshot,doc({...scope,payload:JSON.stringify(payload)},snapshotRef));
  const read=f.dependencies.getPrivateDocument;
  let queried=false;
  f.dependencies.getPrivateDocument=async(e,path)=>{
    if(path===paths.grant){
      queried=true;
      if(invalidate)f.records.get(canonical.head).updateTime=approvalRevision;
      if(outage)throw Error('private outage');
    }
    return read(e,path);
  };
  f.dependencies.authorize=async()=>queried&&revoke?{ok:false,status:403}:{ok:true,uid:scope.uid,groupId:scope.cohortId,now:+now};
  const result=await readPrivateEps({...env,EPS_CANONICAL_READ_ENABLED:'true',EPS_MONOLITO_PREVIEW_ENABLED:'true',...flags},'test',f);
  return {result,queried};
}
test('self shows only a verified approved checkpoint and keeps private references server-side',async()=>{
  const {result}=await participant();
  assert.equal(result.ok,true);
  assert.deepEqual(result.monolito.badges.filter(b=>b.assetState==='earned').map(b=>b.id),['day-01']);
  assert.doesNotMatch(JSON.stringify(result),/approval-01|checkpoint-v1|private-evidence|reviewerUid|snapshotRef/);
  for(const opts of [{mutate:true},{missingControl:true}]){
    const {result:r}=await participant(opts);
    assert.equal(row(r.monolito,'day-01').assetState,'locked');
  }
});
test('self checks access and canonical revisions after reading awards',async()=>{
  assert.deepEqual((await participant({revoke:true})).result,{ok:false,status:403});
  assert.deepEqual((await participant({invalidate:true})).result,{ok:false,status:503});
});
test('optional gallery respects both switches and isolates storage outages from EPS',async()=>{
  const off=await participant({flags:{EPS_MONOLITO_PREVIEW_ENABLED:'false'}});
  assert.equal(off.queried,false);
  assert.equal(off.result.monolito,undefined);
  const preview=await participant({flags:{EPS_MONOLITO_GRANTS_ENABLED:'false'}});
  assert.equal(preview.queried,false);
  assert.equal(row(preview.result.monolito,'day-01').assetState,'locked');
  const {result}=await participant({outage:true});
  assert.equal(result.ok,true);
  assert.deepEqual(result.dashboard,preview.result.dashboard);
  assert.equal(result.monolito,undefined);
});
