import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, Timestamp } from "firebase/firestore";
import fs from "node:fs";
import { patchStagingCalendar,resolveStagingTestCalendar } from "../../scripts/staging-calendar.mjs";

const PROJECT_ID = "demo-elesfit-90";
const EDITION = "ELESFIT_90";
let testEnv;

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

test("isolated staging calendar verifies actual active and prelaunch cohort access in emulator",async()=>{
  // Always use the previous Monday in Argentina; no device clock overrides.
  const now=new Date(Date.now()-3*3600000),weekday=(now.getUTCDay()+6)%7;
  const first=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-(weekday+7)*86400000);
  const second=new Date(first.getTime()+98*86400000);
  const calendar=resolveStagingTestCalendar({ELESFIT_ENVIRONMENT:"staging",ELESFIT_STAGING_TEST_START_1:first.toISOString().slice(0,10),ELESFIT_STAGING_TEST_START_2:second.toISOString().slice(0,10)});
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
