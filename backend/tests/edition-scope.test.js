import test from "node:test";
import assert from "node:assert/strict";
import {EDITIONS,editionScope,editionDocumentPaths,scopedEditionAccess} from "../lib/edition-scope.js";
import {authorizeSecondEdition,getPlatformAccess} from "../lib/account-service.js";
import {firestoreFields} from "../lib/firestore-rest.js";
const first=EDITIONS.ELESFIT_90,second=EDITIONS.ELESFIT_90_2027_E02;
function fixture(scope,at){
  return {editionId:scope.editionId,cohortId:scope.cohortId,uid:"qa",account:{accountStatus:"active"},enrollment:{uid:"qa",editionId:scope.editionId,groupId:scope.cohortId,status:"approved"},editionDocument:{...scope,status:"active"},now:Date.parse(at)};
}
test("official second edition is 90 days from June 7 through September 4 Argentina",()=>{
  assert.equal(second.startAt,"2027-06-07T03:00:00.000Z");
  assert.equal(second.endAt,"2027-09-05T03:00:00.000Z");
  assert.equal(first.endAt,"2027-05-02T03:00:00.000Z");
  assert.throws(()=>editionScope(first.editionId,"abr27"));
  assert.throws(()=>editionScope(second.editionId,"ene27"));
});
test("same permanent account has distinct enrollment, data, EPS and award paths",()=>{
  const a=editionDocumentPaths({...first,uid:"qa"}),b=editionDocumentPaths({...second,uid:"qa"});
  assert.equal(a.enrollment,"enrollments/ELESFIT_90_qa");
  for(const k of Object.keys(a))assert.notEqual(a[k],b[k]);
  assert.throws(()=>editionDocumentPaths({...second,uid:"../qa"}));
});
test("E02 sale period does not grant training access; E01 history stays read-only",()=>{
  assert.equal(scopedEditionAccess(fixture(second,"2027-05-03T03:00:00Z")).state,"prelaunch");
  assert.equal(scopedEditionAccess(fixture(first,"2027-06-07T03:00:00Z")).state,"read-only");
  assert.equal(scopedEditionAccess(fixture(second,"2027-06-07T03:00:00Z")).state,"read-write");
  assert.equal(scopedEditionAccess(fixture(second,"2027-09-05T03:00:00Z")).state,"read-only");
});
test("E01 approval never authorizes E02; wrong calendar, identity and suspension fail closed",()=>{
  const f=fixture(second,"2027-06-07T03:00:00Z");
  for(const patch of [{enrollment:fixture(first,"2027-06-07T03:00:00Z").enrollment},{uid:"other"},{account:{accountStatus:"suspended"}},{editionDocument:{...f.editionDocument,startAt:"2027-05-10T03:00:00Z"}},{editionDocument:{...f.editionDocument,status:"finished"}},{cohortId:"abr27"}]){
    assert.equal(scopedEditionAccess({...f,...patch}).state,"blocked");
  }
  assert.equal(scopedEditionAccess({...f,enrollment:{...f.enrollment,status:"pending"}}).state,"pending");
});
test("internal E02 gate resolves actual authenticated account and only E02 enrollment",async()=>{
  const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",FIREBASE_WEB_API_KEY:"synthetic-public-key",ELESFIT_E02_ENABLED:"true"};
  const f=fixture(second,"2027-06-07T03:00:00Z"),paths=editionDocumentPaths({...second,uid:"qa"});
  const docs=new Map([["participants/qa",f.account],[paths.enrollment,f.enrollment],[paths.edition,f.editionDocument]]);
  const reads=[];
  const dependencies={verifyFirebaseIdToken:async()=>({ok:true,emailVerified:true,uid:"qa"}),now:()=>f.now,getPrivateDocument:async(_,p)=>{reads.push(p);return docs.has(p)?{fields:firestoreFields(docs.get(p))}:null;}};
  const options={editionId:second.editionId,cohortId:second.cohortId,dependencies,write:true};
  assert.equal((await authorizeSecondEdition(env,"token",options)).ok,true);
  assert.deepEqual(reads,["participants/qa",paths.enrollment,paths.edition]);
  docs.delete(paths.enrollment);
  docs.set(editionDocumentPaths({...first,uid:"qa"}).enrollment,fixture(first,"2027-06-07T03:00:00Z").enrollment);
  assert.equal((await authorizeSecondEdition(env,"token",options)).status,403);
  assert.equal((await authorizeSecondEdition({...env,ELESFIT_E02_ENABLED:"false"},"token",options)).status,503);
});
test("platform catalog is optional, scoped to current user and never enables the E02 map",async()=>{
  const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",FIREBASE_WEB_API_KEY:"synthetic-public-key",ELESFIT_E02_ENABLED:"true"};
  const a=fixture(first,"2027-06-07T03:00:00Z"),b=fixture(second,"2027-06-07T03:00:00Z");
  const ap=editionDocumentPaths({...first,uid:"qa"}),bp=editionDocumentPaths({...second,uid:"qa"});
  const docs=new Map([["participants/qa",a.account],[ap.enrollment,a.enrollment],[ap.edition,a.editionDocument],[bp.enrollment,b.enrollment],[bp.edition,b.editionDocument]]);
  let failure=false;
  const dependencies={verifyFirebaseIdToken:async()=>({ok:true,emailVerified:true,uid:"qa"}),now:()=>a.now,getPrivateDocument:async(_,p)=>{if(failure&&p===bp.edition)throw Error("offline");return docs.has(p)?{fields:firestoreFields(docs.get(p))}:null;}};
  const opts={dependencies,includeSecondEdition:true};
  let result=await getPlatformAccess(env,"token",opts);
  assert.equal(result.modules.reto90.state,"read-only");
  assert.deepEqual(result.modules.reto90Editions,[{editionId:second.editionId,groupId:"jun27",state:"read-write",startAt:second.startAt,endAt:second.endAt,mapAvailable:false}]);
  assert.equal((await getPlatformAccess(env,"token",{dependencies})).modules.reto90Editions,undefined);
  assert.equal((await getPlatformAccess({...env,ELESFIT_E02_ENABLED:"false"},"token",opts)).modules.reto90Editions,undefined);
  docs.delete(bp.enrollment);
  assert.equal((await getPlatformAccess(env,"token",opts)).modules.reto90Editions[0].state,"blocked");
  failure=true;
  result=await getPlatformAccess(env,"token",opts);
  assert.equal(result.modules.reto90.state,"read-only");
  assert.equal(result.modules.reto90Editions,undefined);
});
