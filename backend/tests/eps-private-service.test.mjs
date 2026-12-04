import test from 'node:test';
import assert from 'node:assert/strict';
import {readPrivateEps,epsPrivatePaths} from '../lib/eps-private-service.js';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {firestoreFields} from '../lib/firestore-rest.js';
import {handleApiRequest} from '../routes.js';

const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',EPS_CANONICAL_READ_ENABLED:'true'};
const scope={editionId:'ELESFIT_90',cohortId:'ene27',uid:'qa'};
const now=Date.parse('2027-02-02T03:00:00Z'),rev='2027-02-02T03:01:00Z',headRev='2027-02-02T03:01:01Z';
const plan=createTrackingPlan({trainingDays:[1,8]});
const submitted={...scope,eventId:'private-submit',category:'training',day:1,type:'submit',actorRole:'participant',actorRef:'qa',reason:'submitted',evidenceRef:'private-evidence',status:'pending',credit:0,revision:1,expectedRevision:0};
const review={...submitted,eventId:'private-review',type:'review',actorRole:'reviewer',actorRef:'coach',reason:'verified',status:'verified',credit:1,revision:2,expectedRevision:1};
const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:false,planRevision:'p1',startDate:'2027-02-01',throughDay:1,plan,events:[submitted,review],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[{ref:'private-evidence',category:'training',day:1,scopeConfirmed:true,sourceConfirmed:true}]};
const access={ok:true,uid:'qa',groupId:'ene27',now};
function fixture({payload=record,headPatch={},snapshotPatch={},authorize=async()=>access,headChange=false,snapshotChange=false}={}){
  const paths=epsPrivatePaths('qa'),calls=[];let headReads=0,snapshotReads=0;
  const head={updateTime:headRev,fields:firestoreFields({...scope,state:'ready',schemaVersion:1,snapshotRevision:rev,planRevision:'p1',...headPatch})};
  const snapshot={updateTime:rev,fields:firestoreFields({...scope,schemaVersion:1,payload:JSON.stringify(payload),...snapshotPatch})};
  const dependencies={authorize,getPrivateDocument:async(_,path)=>{calls.push(path);if(path===paths.head){headReads++;return headChange&&headReads>1?{...head,updateTime:'2027-02-02T03:01:02Z'}:head;}if(path===paths.snapshot){snapshotReads++;return snapshotChange&&snapshotReads>1?{...snapshot,updateTime:headRev}:snapshot;}throw Error('unexpected path');}};
  return {dependencies,calls};
}
test('authenticated self projection calculates verified EPS and never returns private evidence',async()=>{
  const {dependencies,calls}=fixture();const result=await readPrivateEps(env,'token',{dependencies});
  assert.equal(result.ok,true);assert.equal(result.version,'eps-projection-v1');assert.equal(result.official,false);assert.ok(result.dashboard.snapshot.total>0);
  assert.doesNotMatch(JSON.stringify(result),/private-evidence|private-submit|private-review|actorRef/);
  assert.deepEqual(calls,[epsPrivatePaths('qa').head,epsPrivatePaths('qa').snapshot,epsPrivatePaths('qa').head,epsPrivatePaths('qa').snapshot]);
});
test('MONOLITO QA preview is opt-in and uses only canonical projection without grants',async()=>{
  const a=fixture();const off=await readPrivateEps(env,'token',a);assert.equal(off.monolito,undefined);
  const b=fixture(),on=await readPrivateEps({...env,EPS_MONOLITO_PREVIEW_ENABLED:'true'},'token',b);assert.equal(on.ok,true);assert.equal(on.monolito.badges.length,15);assert.equal(on.monolito.bonusPoints,0);assert.ok(on.monolito.badges.every(x=>x.state!=='earned'&&x.assetState==='locked'));assert.doesNotMatch(JSON.stringify(on.monolito),/private-evidence|actorRef|snapshotRef/);
});
test('unready, stale, missing, wrong scope and revision changes fail closed',async()=>{
  for(const opts of [{headPatch:{state:'pending'}},{headPatch:{snapshotRevision:headRev}},{headPatch:{planRevision:'p2'}},{payload:{...record,uid:'other'}},{payload:{...record,throughDay:0}},{payload:{...record,startDate:'2026-11-30'}},{snapshotPatch:{cohortId:'abr27'}},{headChange:true},{snapshotChange:true}]){
    const {dependencies}=fixture(opts);assert.deepEqual(await readPrivateEps(env,'token',{dependencies}),{ok:false,status:503});
  }
  const {dependencies}=fixture();dependencies.getPrivateDocument=async()=>null;assert.deepEqual(await readPrivateEps(env,'token',{dependencies}),{ok:false,status:503});
});
test('flag and authorization cannot be bypassed, revoked access fails closed',async()=>{
  const {dependencies,calls}=fixture();assert.deepEqual(await readPrivateEps({...env,EPS_CANONICAL_READ_ENABLED:'false'},'token',{dependencies}),{ok:false,status:503});assert.equal(calls.length,0);
  let checks=0;const revoked=fixture({authorize:async()=>++checks===1?access:{ok:false,status:403}});assert.deepEqual(await readPrivateEps(env,'token',revoked),{ok:false,status:403});
  const forbidden=fixture({authorize:async()=>({ok:false,status:403})});assert.deepEqual(await readPrivateEps(env,'token',forbidden),{ok:false,status:403});assert.equal(forbidden.calls.length,0);
});
test('EPS self route is isolated, rate limited and rejects caller-selected identities',async()=>{
  const origin='https://elesfit.com.ar',url='https://api-staging.elesfit.com.ar/v1/reto90/eps/self';
  const headers={Origin:origin,Authorization:'Bearer '+'a'.repeat(120)};
  const req=(target=url,h=headers)=>new Request(target,{headers:h});
  assert.equal((await handleApiRequest(req(url.replace('api-staging','api')),env)).status,404);
  assert.equal((await handleApiRequest(req(url,{Origin:origin}),env)).status,401);
  assert.equal((await handleApiRequest(req(),env)).status,503);
  const limited={...env,EDITION_LIMITER:{limit:async()=>({success:false})}};assert.equal((await handleApiRequest(req(),limited)).status,429);
  const allowed={...env,EDITION_LIMITER:{limit:async()=>({success:true})}};assert.equal((await handleApiRequest(req(url+'?uid=other'),allowed)).status,400);
  assert.equal((await handleApiRequest(req(),{...allowed,EPS_CANONICAL_READ_ENABLED:'false'})).status,503);
});
