import test from 'node:test';
import assert from 'node:assert/strict';
import {epsSourceInvalidationWrite} from '../lib/eps-source-invalidation.js';
import {epsPrivatePaths} from '../lib/eps-private-service.js';
import {writeWeeklyProgress,weeklyProgressPath} from '../lib/weekly-progress-service.js';
import {saveAssessment,assessmentPath} from '../lib/assessment-service.js';
import {saveCurrentGoal,currentGoalPath} from '../lib/current-goal-service.js';
import {projectTrainingWeek} from '../../mapa/data/weekly-progress-sync.js';
import {firestoreFields} from '../lib/firestore-rest.js';
const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',BASELINE_SYNC_ENABLED:'true',WEEKLY_SYNC_ENABLED:'true'};
const access={ok:true,uid:'qa',groupId:'ene27',now:Date.parse('2027-02-01T15:00:00Z'),startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'};
const headPath=epsPrivatePaths(access.uid).head,revision='2027-02-01T15:00:00Z';
function fixture({conflict=false,existing=true}={}){
  const docs=new Map(),batches=[];let n=0;
  if(existing)docs.set(headPath,{updateTime:revision,fields:firestoreFields({schemaVersion:1,uid:'qa',editionId:'ELESFIT_90',cohortId:'ene27',state:'ready',snapshotRevision:revision,planRevision:'p1'})});
  const dependencies={authorize:async()=>access,firestoreFields,getPrivateDocument:async(_,path)=>docs.get(path)||null,commitPrivateWrites:async(_,writes)=>{
    batches.push(writes);if(conflict)return {committed:false};
    for(const w of writes){const old=docs.get(w.path);if(w.mode==='create'?!!old:old?.updateTime!==w.updateTime)return {committed:false};}
    for(const w of writes)docs.set(w.path,{fields:{...docs.get(w.path)?.fields,...w.fields},updateTime:new Date(access.now+(++n)*1000).toISOString()});return {committed:true};
  }};return {docs,batches,dependencies};
}
const week=projectTrainingWeek({w:{1:{s:[1,0,0,0],h:[1,0,0,0,0,0,0],p:[8000,0,0,0,0,0,0],ci:0}},L:{},sets:{}},1);
const cases=[
  ['weekly-progress',weeklyProgressPath('qa',1),f=>writeWeeklyProgress(env,'token',1,{revision:null,data:week},f)],
  ['assessment',assessmentPath('qa',1),f=>saveAssessment(env,'token',1,{revision:null,shareConsent:true,data:{modality:'gym',metrics:{peso:'75'}}},f)],
  ['current-goal',currentGoalPath('qa'),f=>saveCurrentGoal(env,'token',{revision:null,shareConsent:true,goal:'fitness'},f)],
];
test('all source mutations invalidate the current EPS generation in the same commit, even with flags off',async()=>{
  for(const [kind,path,run] of cases){const f=fixture();assert.equal((await run(f)).ok,true);assert.equal(f.batches.length,1);const [source,head]=f.batches[0];assert.equal(source.path,path);assert.equal(head.path,headPath);assert.equal(head.updateTime,revision);assert.equal(head.fields.invalidatedBy.stringValue,kind);assert.equal(f.docs.get(headPath).fields.state.stringValue,'invalidated');assert.equal(f.docs.get(headPath).fields.snapshotRevision.stringValue,'');}
});
test('a first source write creates an invalidated sentinel; conflict leaves both records unchanged',async()=>{
  const f=fixture({existing:false});assert.equal((await cases[0][2](f)).ok,true);assert.equal(f.batches[0][1].mode,'create');assert.equal(f.docs.get(headPath).fields.state.stringValue,'invalidated');
  for(const [,path,run] of cases){const x=fixture({conflict:true});assert.equal((await run(x)).status,409);assert.equal(x.docs.has(path),false);assert.equal(x.docs.get(headPath).fields.state.stringValue,'ready');}
});
test('no-op goal save preserves head revision and non-staging does not prepare invalidation',async()=>{
  const f=fixture(),first=await cases[2][2](f),head=f.docs.get(headPath).updateTime;
  assert.deepEqual(await saveCurrentGoal(env,'token',{revision:first.revision,shareConsent:true,goal:'fitness'},f),first);assert.equal(f.docs.get(headPath).updateTime,head);assert.equal(f.batches.length,1);
  assert.deepEqual(await epsSourceInvalidationWrite({...env,FIREBASE_PROJECT_ID:'elesfit-90'},access,'current-goal',f),[]);
});
test('wrong-scope or malformed head fails closed before any source commit',async()=>{
  const f=fixture();f.docs.get(headPath).fields.cohortId={stringValue:'abr27'};await assert.rejects(cases[0][2](f),/requires review/);assert.equal(f.batches.length,0);
});
