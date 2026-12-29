import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, Timestamp } from "firebase/firestore";
import fs from "node:fs";
import { APPROVED_STAGING_CALENDARS,patchStagingCalendar,resolveStagingTestCalendar } from "../../scripts/staging-calendar.mjs";
import { authorizeWeeklyProgress,getPlatformAccess } from "../lib/account-service.js";
import { firestoreFields,validateDocumentPath } from "../lib/firestore-rest.js";
import { readWeeklyProgress,writeWeeklyProgress } from "../lib/weekly-progress-service.js";
import { readAssessment,saveAssessment } from "../lib/assessment-service.js";
import { projectTrainingWeek,restoreTrainingWeek } from "../../mapa/data/weekly-progress-sync.js";
import {persistCanonicalEps} from "../lib/eps-canonical-store.js";
import {readPrivateEps} from "../lib/eps-private-service.js";
import {createTrackingPlan} from "../lib/eps-tracking.mjs";

const PROJECT_ID = "demo-elesfit-90";
const EDITION = "ELESFIT_90";
let testEnv;

test("community is server-only, including cleanup queues and private photos",async()=>{
  const paths=["communityMembers/fixture","communityMembers/fixture/trail/entry","communityGroups/comunidad/posts/post1234","communityGroups/comunidad/photos/post1234","communityReview/key","communityPhotoReview/post1234","communityLeaving/fixture","communityCleanup/key"].map(p=>`editions/${EDITION}/${p}`);
  paths.push("instagramChanges/fixture","accountErasure/fixture");
  await testEnv.withSecurityRulesDisabled(async ctx=>{for(const path of paths)await setDoc(doc(ctx.firestore(),path),{fixture:true});});
  for(const ctx of [testEnv.unauthenticatedContext(),testEnv.authenticatedContext("fixture",{email_verified:true}),testEnv.authenticatedContext("admin",{admin:true,email_verified:true})]){
    for(const path of paths){const d=doc(ctx.firestore(),path);await assertFails(getDoc(d));await assertFails(setDoc(d,{fixture:false}));await assertFails(deleteDoc(d));}
  }
});

// Explicitly isolated integration fixture. The REST adapter talks only to the
// loopback emulator's demo project, never a deployed Worker or Firebase project.
// This exercises Firestore's real document revisions and atomic commit API;
// the identity verifier and clock remain synthetic/injected.
function activeCalendarEmulator(){
  const host=process.env.FIRESTORE_EMULATOR_HOST;
  if(!/^(?:127\.0\.0\.1|localhost):8080$/.test(host??""))throw Error("Local Firestore emulator required");
  const root=`http://${host}/v1/projects/${PROJECT_ID}/databases/(default)/documents`,headers={Authorization:"Bearer owner","Content-Type":"application/json"};
  const getPrivateDocument=async(_env,path)=>{const response=await fetch(`${root}/${validateDocumentPath(path)}`,{headers});if(response.status===404)return null;if(!response.ok)throw Error(`Emulator read ${response.status}`);return response.json();};
  const commitPrivateWrites=async(_env,writes)=>{
    const encoded=writes.map(write=>{const name=`projects/${PROJECT_ID}/databases/(default)/documents/${validateDocumentPath(write.path)}`,update={name,fields:write.fields};if(write.mode==="delete")return {delete:name,...(write.updateTime?{currentDocument:{updateTime:write.updateTime}}:{})};if(write.mode==="create")return {update,currentDocument:{exists:false}};if(write.mode==="update")return {update,updateMask:{fieldPaths:[...Object.keys(write.fields),...(write.deleteFields||[])]},currentDocument:{updateTime:write.updateTime}};throw Error("Unexpected fixture mode");});
    const response=await fetch(`${root}:commit`,{method:"POST",headers,body:JSON.stringify({writes:encoded})});if([400,409,412].includes(response.status))return {committed:false};if(!response.ok)throw Error(`Emulator commit ${response.status}`);return {committed:true,result:await response.json()};
  };
  const listPrivateDocuments=async(_,collection,pageSize=100,token="",showMissing=false)=>{
    const params=new URLSearchParams({pageSize:String(pageSize),showMissing:String(showMissing)});
    if(token)params.set("pageToken",token);
    const response=await fetch(root+"/"+collection+"?"+params,{headers});
    if(!response.ok)throw Error("Emulator list "+response.status);
    return response.json();
  };
  const queryPrivateDocuments=async(env,collection,{equal})=>{
    const page=await listPrivateDocuments(env,collection);
    return {documents:(page.documents||[]).filter(d=>d.fields[equal.field]?.stringValue===equal.value)};
  };
  return {getPrivateDocument,commitPrivateWrites,firestoreFields,listPrivateDocuments,queryPrivateDocuments};
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: fs.readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8") },
  });
});

after(async () => {
  await testEnv?.cleanup();
});

async function seed({ accountStatus = "active", enrollmentStatus = "approved", editionStatus = "active",
  startAt = "2027-02-01T03:00:00.000Z", endAt = "2027-08-08T03:00:00.000Z", groupId = "ene27" } = {}) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "participants/user-1"), { accountStatus });
    await setDoc(doc(db, `enrollments/${EDITION}_user-1`), {
      uid: "user-1", editionId: EDITION, status: enrollmentStatus, groupId,
    });
    await setDoc(doc(db, `editions/${EDITION}`), {
      status: editionStatus,
      startAt: Timestamp.fromDate(new Date(startAt)),
      endAt: Timestamp.fromDate(new Date(endAt)),
    });
  });
}

function participantDb(uid = "user-1") {
  return testEnv.authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: true }).firestore();
}

test("withdrawal receipts with contact data are Worker-only, including for admin clients", async () => {
  const path = "withdrawalRequests/qa-fixture";
  await seed();
  await testEnv.withSecurityRulesDisabled(async context => {
    const db = context.firestore();
    await setDoc(doc(db, path), { editionId: EDITION, status: "received", contact: "qa@example.invalid" });
    await setDoc(doc(db, "adminAccess/user-1"), { enabled: true });
  });
  const admin = testEnv.authenticatedContext("user-1", { email: "user-1@example.test", email_verified: true, admin: true }).firestore();
  for (const db of [testEnv.unauthenticatedContext().firestore(), participantDb(), admin]) {
    const ref = doc(db, path);
    await assertFails(getDoc(ref));
    await assertFails(setDoc(ref, { status: "approved" }));
    await assertFails(deleteDoc(ref));
  }
});

test("canonical EPS round-trip uses actual emulator commit revisions",async()=>{
  const deps=activeCalendarEmulator(),scope={uid:"qa-store",editionId:EDITION,cohortId:"ene27"},now=new Date("2027-02-02T03:00:00Z");
  const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",EPS_CANONICAL_WRITE_ENABLED:"true",EPS_CANONICAL_READ_ENABLED:"true"};
  const record={...scope,accountActive:true,enrollmentApproved:true,rankingConsent:false,planRevision:"p1",startDate:"2027-02-01",throughDay:1,plan:createTrackingPlan({trainingDays:[1,8]}),events:[],goals:[],observations:[],evaluations:[],measurements:[],workouts:[],activity:[],evidence:[]};
  const input={scope,record,actorRef:"coach-fixture",reason:"Canonical emulator fixture",operationId:"initial",expectedHeadRevision:null,expectedSnapshotRevision:null,now};
  const saved=await persistCanonicalEps(env,input,{dependencies:deps});assert.equal(saved.ok,true);
  const projection=await readPrivateEps(env,"synthetic",{dependencies:{...deps,authorize:async()=>({ok:true,uid:scope.uid,groupId:scope.cohortId,now:+now})}});
  assert.equal(projection.ok,true);assert.equal(projection.dashboard.snapshot.total,0);assert.equal(projection.official,false);
  assert.deepEqual(await persistCanonicalEps(env,input,{dependencies:deps}),{ok:false,status:409});
});

test("canonical EPS head and snapshot remain Worker-only even for admin clients",async()=>{
  await seed();const base=`editions/${EDITION}/participants/user-1/privateEps`;
  await testEnv.withSecurityRulesDisabled(async context=>{const db=context.firestore();for(const name of ["head-v1","snapshot-v1"])await setDoc(doc(db,`${base}/${name}`),{schemaVersion:1});await setDoc(doc(db,"adminAccess/user-1"),{enabled:true});});
  const admin=testEnv.authenticatedContext("user-1",{email:"user-1@example.test",email_verified:true,admin:true}).firestore();
  for(const client of [participantDb(),participantDb("other"),admin,testEnv.unauthenticatedContext().firestore()])for(const name of ["head-v1","snapshot-v1"]){const ref=doc(client,`${base}/${name}`);await assertFails(getDoc(ref));await assertFails(setDoc(ref,{schemaVersion:2}));await assertFails(deleteDoc(ref));}
});

test("weekly backup documents are inaccessible through direct clients including admins", async()=>{
  await seed();
  const path=`editions/${EDITION}/participants/user-1/progress/week-01`;
  await testEnv.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,path),{schemaVersion:1,payload:"{}"});await setDoc(doc(db,"adminAccess/user-1"),{enabled:true});});
  const admin=testEnv.authenticatedContext("user-1",{email:"user-1@example.test",email_verified:true,admin:true}).firestore();
  for(const db of [participantDb(),admin]){const ref=doc(db,path);await assertFails(getDoc(ref));await assertFails(setDoc(ref,{payload:"{}"}));await assertFails(deleteDoc(ref));}
});

test("approved participant's progress is gated by the real server cohort window", async () => {
  await seed();
  const own = doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`);
  const other = doc(participantDb(), `editions/${EDITION}/participants/user-2/progress/day-1`);
  const now = Date.now(), start = Date.parse("2027-02-01T03:00:00Z"), end = Date.parse("2027-05-02T03:00:00Z");
  if (now >= start && now < end) await assertSucceeds(setDoc(own, { completed: true }));
  else await assertFails(setDoc(own, { completed: true }));
  if (now >= start) await assertSucceeds(getDoc(own));
  else await assertFails(getDoc(own));
  await assertFails(getDoc(other));
  await assertFails(setDoc(other, { completed: true }));
});

test("pending enrollment and suspended account cannot access progress", async () => {
  await seed({ enrollmentStatus: "pending" });
  const pendingDb = participantDb();
  await assertFails(getDoc(doc(pendingDb, `editions/${EDITION}/participants/user-1/progress/day-1`)));
  await testEnv.clearFirestore();
  await seed({ accountStatus: "suspended" });
  await assertFails(getDoc(doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`)));
});

test("paused and out-of-window editions deny new progress writes", async () => {
  await seed({ editionStatus: "paused" });
  await assertFails(getDoc(doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`)));
  await testEnv.clearFirestore();
  await seed({ startAt: "2099-02-02T00:00:00.000Z", endAt: "2099-03-02T00:00:00.000Z" });
  await assertFails(getDoc(doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`)));
  await testEnv.clearFirestore();
  await seed({ endAt: "2026-11-29T00:00:00.000Z" });
  await assertFails(getDoc(doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`)));
});

test("finished edition remains readable but is read-only", async () => {
  await seed({ editionStatus: "finished" });
  const progress = doc(participantDb(), `editions/${EDITION}/participants/user-1/progress/day-1`);
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `editions/${EDITION}/participants/user-1/progress/day-1`), { completed: true });
  });
  if (Date.now() >= Date.parse("2027-02-01T03:00:00Z")) await assertSucceeds(getDoc(progress));
  else await assertFails(getDoc(progress));
  await assertFails(setDoc(progress, { completed: false }));
});

test("participant enrollment self-read exposes only safe status fields", async () => {
  await seed();
  const db = participantDb();
  const enrollment = doc(db, `enrollments/${EDITION}_user-1`);
  await assertSucceeds(getDoc(enrollment));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `enrollments/${EDITION}_user-1`), {
      uid: "user-1", editionId: EDITION, status: "approved",
      groupId: "ene27", reviewedBy: "admin-uid",
      createdAt: Timestamp.fromDate(new Date("2026-11-01T00:00:00.000Z")),
    });
  });
  await assertFails(getDoc(enrollment));
});

test("initial control is never accessible via direct Firestore SDK",async()=>{
  await seed();const path=`editions/${EDITION}/participants/user-1/progress/initial-control-v1`;
  await testEnv.withSecurityRulesDisabled(async context=>{await setDoc(doc(context.firestore(),path),{peso:"75",shareConsent:true});await setDoc(doc(context.firestore(),"adminAccess/user-1"),{enabled:true});});
  const owner=participantDb(),admin=testEnv.authenticatedContext("user-1",{email_verified:true,admin:true}).firestore();
  for(const db of [owner,admin,participantDb("user-2")]){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{peso:"80"}));}
});

test("private account data is never readable from client SDK", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "privateAccounts/user-1"), { email: "private@example.test" });
    await setDoc(doc(context.firestore(), "usernames/learner"), { uid: "user-1" });
  });
  const db = participantDb();
  await assertFails(getDoc(doc(db, "privateAccounts/user-1")));
  await assertFails(getDoc(doc(db, "usernames/learner")));
});

test("current goal is stored outside the general progression path and remains private",async()=>{
  await seed();const path=`editions/${EDITION}/participants/user-1/privateProfile/current-goal-v1`;
  await testEnv.withSecurityRulesDisabled(async context=>{await setDoc(doc(context.firestore(),path),{goal:"fitness",shareConsent:true});await setDoc(doc(context.firestore(),"adminAccess/user-1"),{enabled:true});});
  const owner=participantDb(),admin=testEnv.authenticatedContext("user-1",{email_verified:true,admin:true}).firestore();
  for(const db of [owner,admin,participantDb("user-2")]){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{goal:"muscle"}));}
});
test("physical assessment documents remain inaccessible via the direct client SDK",async()=>{
  await seed();const path=`editions/${EDITION}/participants/user-1/privateAssessments/day-30`;
  await testEnv.withSecurityRulesDisabled(async context=>{await setDoc(doc(context.firestore(),path),{payload:"synthetic",shareConsent:true});await setDoc(doc(context.firestore(),"adminAccess/user-1"),{enabled:true});});
  const owner=participantDb(),admin=testEnv.authenticatedContext("user-1",{email_verified:true,admin:true}).firestore();
  for(const db of [owner,admin,participantDb("user-2")]){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{payload:"synthetic"}));}
});

test("participant profile self-read fails closed if an unapproved private field is present", async () => {
  await seed();
  const db = participantDb();
  const profile = doc(db, "participants/user-1");
  await assertSucceeds(getDoc(profile));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "participants/user-1"), {
      usernameLower: "user-1", accountStatus: "active",
      createdAt: Timestamp.fromDate(new Date("2026-11-01T00:00:00.000Z")),
      updatedAt: Timestamp.fromDate(new Date("2026-11-02T00:00:00.000Z")),
      rankingConsent: true, rankingDisplayName: "Participante",
      rankingUpdatedAt: Timestamp.fromDate(new Date("2026-11-03T00:00:00.000Z")),
    });
  });
  await assertSucceeds(getDoc(profile));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "participants/user-1"), {
      accountStatus: "active",
      usernameLower: "user-1",
      privateNote: "must not be exposed through the client profile",
    });
  });
  await assertFails(getDoc(profile));
});

test("participant cannot edit account or enrollment approval state", async () => {
  await seed();
  const db = participantDb();
  await assertFails(setDoc(doc(db, "participants/user-1"), { accountStatus: "active" }));
  await assertFails(setDoc(doc(db, `enrollments/${EDITION}_user-1`), {
    uid: "user-1", editionId: EDITION, status: "approved",
  }));
});

test("unverified email cannot read or write progress even after approval", async () => {
  await seed();
  const db = testEnv.authenticatedContext("user-1", {
    email: "user-1@example.test", email_verified: false,
  }).firestore();
  const progress = doc(db, `editions/${EDITION}/participants/user-1/progress/day-1`);
  await assertFails(getDoc(progress));
  await assertFails(setDoc(progress, { completed: true }));
});

test("public edition reads are limited to an explicit safe metadata allowlist", async () => {
  await seed();
  await assertSucceeds(getDoc(doc(testEnv.unauthenticatedContext().firestore(), `editions/${EDITION}`)));
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), `editions/${EDITION}`), {
      status: "active",
      startAt: Timestamp.fromDate(new Date("2026-11-01T03:00:00.000Z")),
      endAt: Timestamp.fromDate(new Date("2027-05-02T03:00:00.000Z")),
      internalAdminNote: "private",
    });
  });
  await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), `editions/${EDITION}`)));
});


test("Firestore admin access requires claim, verified email, active profile and server registry", async () => {
  await seed();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "adminAccess/user-1"), { enabled: true });
  });
  const verifiedAdmin = testEnv.authenticatedContext("user-1", {
    email: "user-1@example.test", email_verified: true, admin: true,
  }).firestore();
  await assertSucceeds(setDoc(doc(verifiedAdmin, "participants/user-2"), { accountStatus: "active" }));
  await assertFails(setDoc(doc(verifiedAdmin, `editions/${EDITION}`), {status:"active"}, {merge:true}));

  const unverifiedAdmin = testEnv.authenticatedContext("user-1", {
    email: "user-1@example.test", email_verified: false, admin: true,
  }).firestore();
  await assertFails(setDoc(doc(unverifiedAdmin, "participants/user-3"), { accountStatus: "active" }));

  await testEnv.clearFirestore();
  await seed();
  const claimWithoutRegistry = testEnv.authenticatedContext("user-1", {
    email: "user-1@example.test", email_verified: true, admin: true,
  }).firestore();
  await assertFails(setDoc(doc(claimWithoutRegistry, "participants/user-3"), { accountStatus: "active" }));

  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "adminAccess/user-1"), { enabled: false });
  });
  await assertFails(setDoc(doc(claimWithoutRegistry, "participants/user-4"), { accountStatus: "active" }));

  await testEnv.clearFirestore();
  await seed({ accountStatus: "suspended" });
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "adminAccess/user-1"), { enabled: true });
  });
  const suspendedAdmin = testEnv.authenticatedContext("user-1", {
    email: "user-1@example.test", email_verified: true, admin: true,
  }).firestore();
  await assertFails(setDoc(doc(suspendedAdmin, "participants/user-5"), { accountStatus: "active" }));
});

test("admin access registry is private and cannot be self-enabled by a client", async () => {
  await seed();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "adminAccess/user-1"), { enabled: false });
  });
  const db = participantDb();
  await assertFails(getDoc(doc(db, "adminAccess/user-1")));
  await assertFails(setDoc(doc(db, "adminAccess/user-1"), { enabled: true }));
  await assertFails(setDoc(doc(db, "adminAccess/user-2"), { enabled: true }));
});

test("active calendar integration persists independent training sessions, daily activity and physical milestones in Firestore emulator",async()=>{
  const uid="integration-qa-active",token="fixture-active",env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",FIREBASE_WEB_API_KEY:"fixture-only",BASELINE_SYNC_ENABLED:"true",WEEKLY_SYNC_ENABLED:"true"};
  const db=activeCalendarEmulator();let now=Date.parse("2027-02-05T15:00:00Z");
  await testEnv.withSecurityRulesDisabled(async context=>{const store=context.firestore();await setDoc(doc(store,`participants/${uid}`),{accountStatus:"active"});await setDoc(doc(store,`enrollments/${EDITION}_${uid}`),{uid,editionId:EDITION,status:"approved",groupId:"ene27"});await setDoc(doc(store,`editions/${EDITION}`),{status:"upcoming",startAt:Timestamp.fromDate(new Date("2027-02-01T03:00:00Z")),endAt:Timestamp.fromDate(new Date("2027-08-08T03:00:00Z"))});});
  const accountDeps={getPrivateDocument:db.getPrivateDocument,now:()=>now,verifyFirebaseIdToken:async(_apiKey,value)=>value===token?{ok:true,uid,emailVerified:true}:{ok:false}};
  const dependencies={...db,authorize:(e,t,options={})=>authorizeWeeklyProgress(e,t,{...options,dependencies:accountDeps})};
  assert.equal((await getPlatformAccess(env,token,{dependencies:accountDeps})).modules.reto90.state,"read-write");
  const local={w:{1:{s:[1,0,1,0],h:[1,0,0,0,0,0,0],p:[7900,0,0,0,8200,0,0],ci:0,stepSources:["manual",null,"manual",null,"android-sensor",null,null],habitRecorded:[true,false,true,false,false,false,false]}},L:{"f1a|0|1|0":"20 kg × 8","f1a|0|1|2":"22 kg × 9"},sets:{"f1a|0|1|0":[{kg:"20",reps:"8",done:1}],"f1a|0|1|2":[{kg:"22",reps:"9",done:1}]}};
  const data=projectTrainingWeek(local,1);const first=await writeWeeklyProgress(env,token,1,{data,revision:null},{dependencies});assert.equal(first.ok,true);assert.ok(first.revision);
  const fetched=await readWeeklyProgress(env,token,1,{dependencies});assert.deepEqual(fetched.data,first.data);assert.equal(fetched.revision,first.revision);
  const restored=restoreTrainingWeek({name:"Synthetic local",c:{1:{peso:"75"}},f:{1:{fr:1}}},1,fetched.data);assert.equal(restored.sets["f1a|0|1|0"][0].kg,"20");assert.equal(restored.sets["f1a|0|1|2"][0].kg,"22");assert.equal(restored.w[1].stepSources[4],"android-sensor");assert.equal(restored.w[1].stepSources[2],"manual");assert.equal(restored.w[1].p[2],0);assert.equal(restored.c[1].peso,"75");assert.equal(restored.f[1].fr,1);
  const corrected=structuredClone(fetched.data);corrected.habits.steps[4]=8400;const updated=await writeWeeklyProgress(env,token,1,{data:corrected,revision:fetched.revision},{dependencies});assert.equal(updated.ok,true);assert.notEqual(updated.revision,first.revision);assert.equal((await readWeeklyProgress(env,token,1,{dependencies})).data.habits.steps[4],8400);
  const initial=await saveAssessment(env,token,1,{data:{modality:"gym",metrics:{peso:"75",flex:"8"}},revision:null,shareConsent:true},{dependencies});assert.equal(initial.ok,true);
  now=Date.parse("2027-03-03T15:00:00Z");const intermediate=await saveAssessment(env,token,30,{data:{modality:"gym",metrics:{peso:"74.5",flex:"10"}},revision:null,shareConsent:true},{dependencies});assert.equal(intermediate.ok,true);
  assert.deepEqual(await readAssessment(env,token,1,{dependencies}),initial);assert.deepEqual(await readAssessment(env,token,30,{dependencies}),intermediate);
  now=Date.parse("2027-05-02T03:00:00Z");assert.equal((await getPlatformAccess(env,token,{dependencies:accountDeps})).modules.reto90.state,"read-only");assert.equal((await readWeeklyProgress(env,token,1,{dependencies})).revision,updated.revision);assert.equal((await readAssessment(env,token,30,{dependencies})).revision,intermediate.revision);
});

test("isolated staging calendar verifies actual active and prelaunch cohort access in emulator",async()=>{
  // Fechas admitidas por el build: primera cohorte activa y segunda aún sin acceso.
  const [first,second]=APPROVED_STAGING_CALENDARS.find(([start,end])=>
    Date.parse(start+"T03:00:00Z")<=Date.now() && Date.now()<Date.parse(end+"T03:00:00Z")
  ) || APPROVED_STAGING_CALENDARS[0];
  const calendar=resolveStagingTestCalendar({ELESFIT_ENVIRONMENT:"staging",ELESFIT_STAGING_TEST_START_1:first,ELESFIT_STAGING_TEST_START_2:second});
  const rules=patchStagingCalendar({rules:fs.readFileSync(new URL("../../firestore.rules",import.meta.url),"utf8")},calendar).rules;
  const staging=await initializeTestEnvironment({projectId:"demo-elesfit-90-calendar",firestore:{rules}});
  try{
    await staging.withSecurityRulesDisabled(async context=>{const db=context.firestore();await setDoc(doc(db,`editions/${EDITION}`),{status:"upcoming",startAt:Timestamp.fromDate(new Date(calendar.ene27.start)),endAt:Timestamp.fromDate(new Date(calendar.abr27.end))});for(const [uid,groupId] of [["first","ene27"],["second","abr27"]]){await setDoc(doc(db,`participants/${uid}`),{accountStatus:"active"});await setDoc(doc(db,`enrollments/${EDITION}_${uid}`),{uid,editionId:EDITION,groupId,status:"approved"});}});
    const db=uid=>staging.authenticatedContext(uid,{email_verified:true}).firestore();
    const own=doc(db("first"),`editions/${EDITION}/participants/first/progress/day-1`);
    await assertSucceeds(setDoc(own,{completed:true}));await assertSucceeds(getDoc(own));
    await assertFails(getDoc(doc(db("second"),`editions/${EDITION}/participants/second/progress/day-1`)));
    await assertFails(setDoc(doc(db("second"),`editions/${EDITION}/participants/second/progress/day-1`),{completed:true}));
    await assertFails(setDoc(doc(db("first"),`editions/${EDITION}/participants/first/progress/week-01`),{payload:"{}"}));
  }finally{await staging.cleanup();}
});

test("E01 manual seat counter is server-only: no client, admin claim included, can read or write it", async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), "commercialCapacity/ELESFIT_90"), { founderHeld: 0, founderSold: 29, normalHeld: 0, normalSold: 0 });
  });
  const clients = [
    testEnv.unauthenticatedContext().firestore(),
    participantDb("user-1"),
    testEnv.authenticatedContext("admin-uid", { email: "admin@example.test", email_verified: true, admin: true }).firestore(),
  ];
  for (const db of clients) {
    await assertFails(getDoc(doc(db, "commercialCapacity/ELESFIT_90")));
    await assertFails(setDoc(doc(db, "commercialCapacity/ELESFIT_90"), { founderHeld: 0, founderSold: 0, normalHeld: 0, normalSold: 0 }));
  }
});

test("privacidad: dos fotos, revocación independiente y borrado de cuenta sobre Firestore local",async()=>{
  const {ownChanges}=await import("../lib/change-photos.js");
  const {deleteOwnAccount}=await import("../lib/delete-account.js");
  const {jpeg}=await import("./photo-fixture.js");
  const uid="fixture-privacy", profile="participants/"+uid, pair="instagramChanges/"+uid;
  const enrollment="enrollments/"+EDITION+"_"+uid;
  const assessment="editions/"+EDITION+"/participants/"+uid+"/privateAssessments/day-01";
  const env={FIREBASE_PROJECT_ID:"elesfit-90-staging",ELESFIT_ENVIRONMENT:"staging",FIREBASE_WEB_API_KEY:"fake"};
  const deps={...activeCalendarEmulator(),authorizeParticipantEdition:async()=>({ok:true,uid}),
    verifyFirebaseIdToken:async()=>({ok:true,uid}),deleteAuthUser:async()=>({ok:true})};
  await deps.commitPrivateWrites(env,[{mode:"create",path:profile,fields:firestoreFields({accountStatus:"active"})},
    {mode:"create",path:assessment,fields:firestoreFields({payload:"demo"})},
    {mode:"create",path:enrollment,fields:firestoreFields({uid})}]);
  const read=path=>deps.getPrivateDocument(env,path);
  const change=body=>ownChanges(env,"demo",body,{dependencies:deps});
  const add={jpeg:Buffer.from(jpeg).toString("base64"),consent:true};
  const first=await change({...add,slot:"start",revision:null});
  const second=await change({...add,slot:"now",revision:first.revision});
  assert.deepEqual(Object.keys(second.photos),["start","now"]);
  const withdrawn=await change({consent:false,slot:"start",revision:second.revision});
  assert.deepEqual(Object.keys(withdrawn.photos),["now"]);
  assert.equal((await read(pair)).fields.start,undefined);
  assert.deepEqual(await deleteOwnAccount(env,"demo",{confirm:"BORRAR"},{dependencies:deps}),{ok:true,pending:false});
  for (const path of [profile,pair,enrollment,assessment,"accountErasure/"+uid]) assert.equal(await read(path),null,path);
});
