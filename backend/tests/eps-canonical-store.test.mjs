import test from 'node:test';
import assert from 'node:assert/strict';
import {persistCanonicalEps} from '../lib/eps-canonical-store.js';
import {epsPrivatePaths,readPrivateEps} from '../lib/eps-private-service.js';
import {firestoreFields} from '../lib/firestore-rest.js';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',EPS_CANONICAL_WRITE_ENABLED:'true',EPS_CANONICAL_READ_ENABLED:'true'};
const scope={uid:'qa',editionId:'ELESFIT_90',cohortId:'ene27'},now=new Date('2027-02-02T03:00:00Z'),paths=epsPrivatePaths(scope.uid);
const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:false,planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
const input={scope,record,actorRef:'coach',reason:'Initial canonical plan',operationId:'op1',expectedHeadRevision:null,expectedSnapshotRevision:null,now};
function fixture({failReady=false,interleave=false}={}){
  const docs=new Map(),batches=[];let counter=0;
  const getPrivateDocument=async(_,p)=>docs.get(p)??null;
  const commitPrivateWrites=async(_,writes)=>{
    batches.push(writes);
    if(failReady&&batches.length===2)return {committed:false};
    if(interleave&&batches.length===2){const doc=docs.get(paths.head);docs.set(paths.head,{...doc,updateTime:'2027-02-02T03:02:00Z'});}
    for(const w of writes){const old=docs.get(w.path);if(w.mode==='create'?!!old:old?.updateTime!==w.updateTime)return {committed:false};}
    const writeResults=writes.map(w=>{const updateTime=new Date(+now+(++counter)*1000).toISOString();docs.set(w.path,{updateTime,fields:{...docs.get(w.path)?.fields,...w.fields}});return {updateTime};});return {committed:true,result:{writeResults}};
  };
  return {docs,batches,dependencies:{getPrivateDocument,commitPrivateWrites,firestoreFields}};
}
test('canonical write persists pending head, snapshot and audit atomically, then publishes exact revision',async()=>{
  const f=fixture(),res=await persistCanonicalEps(env,{...input,record:{...record,score:10000,snapshotRef:'client-value'}},f);
  assert.equal(res.ok,true);assert.equal(res.official,false);assert.equal(f.batches.length,2);assert.equal(f.batches[0].length,3);
  assert.equal(f.batches[0][0].fields.state.stringValue,'pending');assert.equal(f.docs.get(paths.head).fields.state.stringValue,'ready');
  assert.equal(f.docs.get(paths.head).fields.snapshotRevision.stringValue,f.docs.get(paths.snapshot).updateTime);
  assert.equal(f.docs.get(`${paths.head}/operations/op1`).fields.actorRef.stringValue,'coach');
  const payload=JSON.parse(f.docs.get(paths.snapshot).fields.payload.stringValue);assert.equal(payload.score,undefined);assert.equal(payload.snapshotRef,undefined);
  const self=await readPrivateEps(env,'fixture',{dependencies:{...f.dependencies,authorize:async()=>({ok:true,uid:scope.uid,groupId:scope.cohortId,now:+now})}});assert.equal(self.ok,true);assert.equal(self.dashboard.snapshot.total,0);
});
test('stale callers and duplicate audit operation cannot overwrite existing generation',async()=>{
  const f=fixture();assert.equal((await persistCanonicalEps(env,input,f)).ok,true);
  assert.deepEqual(await persistCanonicalEps(env,input,f),{ok:false,status:409});
  const latest={...input,expectedHeadRevision:f.docs.get(paths.head).updateTime,expectedSnapshotRevision:f.docs.get(paths.snapshot).updateTime};
  assert.deepEqual(await persistCanonicalEps(env,latest,f),{ok:false,status:409});
  assert.equal((await persistCanonicalEps(env,{...latest,operationId:'op2'},f)).ok,true);
});
test('failed ready commit and concurrent invalidation keep projection unavailable',async()=>{
  for(const options of [{failReady:true},{interleave:true}]){
    const f=fixture(options);assert.deepEqual(await persistCanonicalEps(env,input,f),{ok:false,status:409});
    assert.equal(f.docs.get(paths.head).fields.state.stringValue,'pending');
    const self=await readPrivateEps(env,'fixture',{dependencies:{...f.dependencies,authorize:async()=>({ok:true,uid:scope.uid,groupId:scope.cohortId,now:+now})}});assert.deepEqual(self,{ok:false,status:503});
  }
});
test('default off, invalid scope and stale ledger make no writes',async()=>{
  const f=fixture();assert.deepEqual(await persistCanonicalEps({...env,EPS_CANONICAL_WRITE_ENABLED:'false'},input,f),{ok:false,status:503});
  assert.deepEqual(await persistCanonicalEps(env,{...input,record:{...record,uid:'other'}},f),{ok:false,status:400});
  assert.deepEqual(await persistCanonicalEps(env,{...input,record:{...record,throughDay:0}},f),{ok:false,status:503});assert.equal(f.batches.length,0);
});
