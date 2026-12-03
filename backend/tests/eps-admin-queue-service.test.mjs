import test from 'node:test';
import assert from 'node:assert/strict';
import {readAdminEpsQueue} from '../lib/eps-admin-queue-service.js';
import {authorizeEpsAdminTarget} from '../lib/admin-service.js';
import {epsPrivatePaths} from '../lib/eps-private-service.js';
import {weeklyProgressPath} from '../lib/weekly-progress-service.js';
import {assessmentPath} from '../lib/assessment-service.js';
import {createTrackingPlan} from '../lib/eps-tracking.mjs';
import {projectTrainingWeek} from '../../mapa/data/weekly-progress-sync.js';
import {firestoreFields} from '../lib/firestore-rest.js';
import {handleApiRequest} from '../routes.js';
const env={ELESFIT_ENVIRONMENT:'staging',FIREBASE_PROJECT_ID:'elesfit-90-staging',EPS_ADMIN_REVIEW_ENABLED:'true',WEEKLY_SYNC_ENABLED:'true',BASELINE_SYNC_ENABLED:'true',ADMIN_UID_ALLOWLIST:'coach',FIREBASE_WEB_API_KEY:'fixture'};
const now=Date.parse('2027-02-02T15:00:00Z'),rev='2027-02-02T14:00:00Z',scope={uid:'athlete',editionId:'ELESFIT_90',cohortId:'ene27'},paths=epsPrivatePaths(scope.uid);
const access={ok:true,actorUid:'coach',uid:scope.uid,username:'athlete',groupId:'ene27',now,startAt:'2027-02-01T03:00:00.000Z',endAt:'2027-05-02T03:00:00.000Z'};
const doc=fields=>({updateTime:rev,fields:firestoreFields(fields)});
function fixture({authorize=async()=>access,changeHead=false,auditFail=false}={}){
  const records=new Map(),reads=[],writes=[];let headReads=0;
  records.set(paths.head,doc({...scope,schemaVersion:1,state:'invalidated',planRevision:'p1',snapshotRevision:''}));
  records.set(paths.snapshot,doc({...scope,schemaVersion:1,payload:JSON.stringify({...scope,planRevision:'p1',startDate:'2027-02-01',plan:createTrackingPlan({trainingDays:[1,8]})})}));
  const week=projectTrainingWeek({w:{1:{s:[1,0,0,0],h:[1,0,0,0,0,0,0],p:[8000,0,0,0,0,0,0],ci:0}},L:{},sets:{}},1);
  records.set(weeklyProgressPath(scope.uid,1),doc({schemaVersion:1,groupId:'ene27',payload:JSON.stringify(week)}));
  records.set(assessmentPath(scope.uid,1),doc({schemaVersion:1,groupId:'ene27',day:1,shareConsent:true,payload:JSON.stringify({modality:'gym',metrics:{peso:'75'}})}));
  const dependencies={authorize,firestoreFields,getPrivateDocument:async(_,path)=>{reads.push(path);const result=records.get(path)||null;if(path===paths.head&&changeHead&&++headReads>1)return {...result,updateTime:'2027-02-02T14:01:00Z'};return result;},commitPrivateWrites:async(_,batch)=>{writes.push(batch);return {committed:!auditFail};}};
  return {records,dependencies,reads,writes};
}
test('authorized review queue reads complete source inventory, returns no raw health values and awards no credit',async()=>{
  const f=fixture(),result=await readAdminEpsQueue(env,'token','athlete',f);assert.equal(result.ok,true);assert.equal(result.official,false);assert.deepEqual(result.candidates.map(c=>c.category),['activity','evaluation','training']);assert.ok(result.candidates.every(c=>c.credit===0&&!c.verified));
  assert.doesNotMatch(JSON.stringify(result),/"8000"|"75"|"uid"/);assert.equal(f.writes.length,1);assert.equal(f.writes[0][0].fields.action.stringValue,'eps.source-queue.viewed');
});
test('missing plan, stale head, failed audit or revoked admin cannot expose the queue',async()=>{
  const missing=fixture();missing.records.delete(paths.snapshot);assert.deepEqual(await readAdminEpsQueue(env,'token','athlete',missing),{ok:false,status:503});
  for(const o of [{changeHead:true},{auditFail:true}])assert.deepEqual(await readAdminEpsQueue(env,'token','athlete',fixture(o)),{ok:false,status:503});
  let n=0;const revoked=fixture({authorize:async()=>++n===1?access:{ok:false,status:403}});assert.deepEqual(await readAdminEpsQueue(env,'token','athlete',revoked),{ok:false,status:403});assert.equal(revoked.writes.length,0);
  const off=fixture();assert.deepEqual(await readAdminEpsQueue({...env,EPS_ADMIN_REVIEW_ENABLED:'false'},'token','athlete',off),{ok:false,status:503});assert.equal(off.reads.length,0);
});
test('admin scope uses existing verified claim, registry, active target and approved enrollment',async()=>{
  const docs=new Map([['participants/coach',doc({accountStatus:'active'})],['adminAccess/coach',doc({enabled:true})],['usernames/athlete',doc({uid:'athlete'})],['participants/athlete',doc({accountStatus:'active'})],['enrollments/ELESFIT_90_athlete',doc({uid:'athlete',editionId:'ELESFIT_90',status:'approved',groupId:'ene27'})],['editions/ELESFIT_90',doc({status:'active',startAt:new Date(access.startAt),endAt:new Date(access.endAt)})]]);
  const dependencies={verifyFirebaseIdToken:async()=>({ok:true,uid:'coach',emailVerified:true}),getFirebaseAdminClaim:async()=>true,getPrivateDocument:async(_,path)=>docs.get(path)||null,now:()=>new Date(now)};
  assert.deepEqual(await authorizeEpsAdminTarget(env,'token','athlete',{dependencies}),access);
  assert.equal((await authorizeEpsAdminTarget(env,'token','athlete',{dependencies:{...dependencies,getFirebaseAdminClaim:async()=>false}})).status,403);
  docs.set('participants/athlete',doc({accountStatus:'suspended'}));assert.equal((await authorizeEpsAdminTarget(env,'token','athlete',{dependencies})).status,404);
});
test('HTTP gate requires exact staging, bearer, limiter and one username',async()=>{
  const base='https://api-staging.elesfit.com.ar/admin/eps/source-queue',headers={Origin:'https://elesfit.com.ar',Authorization:'Bearer '+'a'.repeat(120)},req=(url,h=headers)=>new Request(url,{headers:h});
  assert.equal((await handleApiRequest(req(base.replace('api-staging','api')+'?username=athlete'),env)).status,404);
  assert.equal((await handleApiRequest(req(base+'?username=athlete',{Origin:headers.Origin}),env)).status,401);
  assert.equal((await handleApiRequest(req(base+'?username=athlete'),env)).status,503);
  const allowed={...env,ADMIN_LIMITER:{limit:async()=>({success:true})}};assert.equal((await handleApiRequest(req(base+'?username=athlete&uid=other'),allowed)).status,400);
  assert.equal((await handleApiRequest(req(base+'?username=athlete'),{...allowed,EPS_ADMIN_REVIEW_ENABLED:'false'})).status,503);
});
