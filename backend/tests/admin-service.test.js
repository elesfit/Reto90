import test from "node:test";
import assert from "node:assert/strict";
import { getAdminSandboxPaymentReadiness } from "../lib/admin-service.js";
import { listAdminWithdrawals } from "../lib/admin-service.js";
import { approveAdminEnrollment, rejectAdminEnrollment, listAdminEnrollments, saveAdminRankingReview, changeEditionStatus, getAdminInitialControl, getAdminInitialPhoto, getAdminRankingReview } from "../lib/admin-service.js";

const env = { FIREBASE_WEB_API_KEY: "test", ADMIN_UID_ALLOWLIST: "admin-uid" };
const adminIdentity = { ok: true, uid: "admin-uid", emailVerified: true };
const doc = (fields, updateTime = "2026-11-30T12:00:00.000000Z") => ({
  updateTime, fields: Object.fromEntries(Object.entries(fields).map(([key, value]) => [
    key, typeof value === "string" ? { stringValue: value } : typeof value === "number" ? (Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value }) : { booleanValue: value },
  ])),
});
function deps(overrides = {}) {
  const customGet = overrides.getPrivateDocument;
  const adminAccessDocument = overrides.adminAccessDocument || doc({ enabled: true });
  const {
    adminAccessDocument: _adminAccessDocument,
    getPrivateDocument: _customGetPrivateDocument,
    ...rest
  } = overrides;
  return {
    verifyFirebaseIdToken: async () => adminIdentity,
    getFirebaseAdminClaim: async () => true,
    getPrivateDocument: async (_env, path) => {
      if (path === "adminAccess/admin-uid") return adminAccessDocument;
      if (customGet) return customGet(_env, path);
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "pending" });
      return doc({ accountStatus: "active", usernameLower: "test.user" });
    },
    listPrivateDocuments: async () => ({ documents: [], nextPageToken: null }),
    commitPrivateWrites: async () => ({ committed: true }),
    firestoreFields: (fields) => fields,
    now: () => new Date("2027-02-12T03:00:00.000Z"),
    ...rest,
  };
}

test("sandbox readiness is read-only and restricted to verified staging administrators", async () => {
  const staging={...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",MP_SANDBOX_ENABLED:"false"};
  let calls=0;
  const validateSeller=async()=>{calls++;return {ok:true,sellerMatches:true,testAccount:true,privateData:"not returned"};};
  for(const e of [{...staging,ELESFIT_ENVIRONMENT:"production"},{...staging,MP_SANDBOX_ENABLED:"true"}]) assert.equal((await getAdminSandboxPaymentReadiness(e,"token",{dependencies:deps(),validateSeller})).status,503);
  assert.equal((await getAdminSandboxPaymentReadiness(staging,"token",{dependencies:deps({getFirebaseAdminClaim:async()=>false}),validateSeller})).status,403);
  assert.equal(calls,0);
  assert.deepEqual(await getAdminSandboxPaymentReadiness(staging,"token",{dependencies:deps(),validateSeller}),{ok:true,sellerVerified:true,sellerMatches:true,testAccount:true,applicationVerified:false,webhookConfigured:false,diagnostic:"seller-confirmed"});
  assert.equal(calls,1);
});
test("withdrawal inbox is limited to the authorized staging administrator",async()=>{
  const staging={...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",WITHDRAWAL_FORM_ENABLED:"true"};
  const dependencies=deps({listPrivateDocuments:async()=>({documents:[doc({editionId:"ELESFIT_90",number:"EF-QA",name:"QA",contact:"qa@example.invalid",status:"received",internal:"not returned"})]})});
  const r=await listAdminWithdrawals(staging,"token",{dependencies});assert.equal(r.items[0].number,"EF-QA");assert.equal(r.items[0].internal,undefined);
  assert.equal((await listAdminWithdrawals({...staging,WITHDRAWAL_FORM_ENABLED:"false"},"token",{dependencies})).status,503);
});
test("sandbox diagnostics never return raw provider reason or identity",async()=>{
  const staging={...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",MP_SANDBOX_ENABLED:"false"};
  const r=await getAdminSandboxPaymentReadiness(staging,"token",{dependencies:deps(),validateSeller:async()=>({ok:false,reason:"private-response",id:123})});
  assert.equal(r.diagnostic,"provider-unavailable");assert.equal(r.id,undefined);assert.equal(r.sellerVerified,false);
});

test("edition status requires admin and commits status and audit atomically",async()=>{
  let batch;const dependencies=deps({getPrivateDocument:async(_env,path)=>path==="editions/ELESFIT_90"?doc({status:"upcoming"}):doc({accountStatus:"active"}),commitPrivateWrites:async(_env,writes)=>{batch=writes;return {committed:true}}});
  assert.deepEqual(await changeEditionStatus(env,"token",{status:"paused",reason:"Revisión operativa"},{dependencies:{...dependencies,getFirebaseAdminClaim:async()=>false}}),{ok:false,status:403});
  assert.equal(batch,undefined);
  assert.deepEqual(await changeEditionStatus(env,"token",{status:"paused",reason:"Revisión operativa"},{dependencies}),{ok:true,editionStatus:"paused"});
  assert.equal(batch[0].path,"editions/ELESFIT_90");assert.deepEqual(batch[0].fields,{status:"paused"});assert.equal(batch[1].fields.action,"edition.status.changed");
});

test("sensitive initial control is returned only after verified admin access and audit",async()=>{
  let batch;const accessEnv={...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true"};
  const dependencies=deps({getPrivateDocument:async(_env,path)=>{
    if(path==="usernames/test.user")return doc({uid:"uid-1"});
    if(path==="enrollments/ELESFIT_90_uid-1")return doc({uid:"uid-1",editionId:"ELESFIT_90",status:"approved",groupId:"ene27"});
    if(path.endsWith("/initial-control-v1"))return doc({name:"Synthetic",lugar:"gym",peso:"75",cin:"80",cad:"90",groupId:"ene27",shareConsent:true});
    return doc({accountStatus:"active"});
  },commitPrivateWrites:async(_env,writes)=>{batch=writes;return {committed:true}}});
  assert.equal((await getAdminInitialControl(accessEnv,"token","test.user",{dependencies:{...dependencies,getFirebaseAdminClaim:async()=>false}})).status,403);
  assert.equal((await getAdminInitialControl(accessEnv,"token","test.user",{dependencies:{...dependencies,commitPrivateWrites:async()=>({committed:false})}})).status,503);
  const result=await getAdminInitialControl(accessEnv,"token","test.user",{dependencies});assert.equal(result.baseline.peso,"75");assert.equal(batch[0].fields.action,"initial-control.viewed");assert.equal(batch[0].fields.peso,undefined);
});

test("private photo admin read requires admin and audit before returning bytes",async()=>{
  let accessed=0,batch;const body=new Uint8Array([1,2,3]);
  const accessEnv={...env,ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",BASELINE_SYNC_ENABLED:"true",BASELINE_PHOTOS_ENABLED:"true",PRIVATE_PHOTOS:{put:async()=>{},delete:async()=>{},get:async()=>{accessed++;return {body}}}};
  const dependencies=deps({getPrivateDocument:async(_env,path)=>{
    if(path==="usernames/test.user")return doc({uid:"uid-1"});
    if(path==="enrollments/ELESFIT_90_uid-1")return doc({uid:"uid-1",editionId:"ELESFIT_90",status:"approved",groupId:"ene27"});
    if(path.endsWith("/initial-control-v1"))return doc({groupId:"ene27",shareConsent:true,photoNamespace:"12345678-1234-1234-1234-123456789abc"});
    return doc({accountStatus:"active"});
  },commitPrivateWrites:async(_env,writes)=>{batch=writes;return {committed:true}}});
  assert.equal((await getAdminInitialPhoto(accessEnv,"token","test.user","fr",{dependencies:{...dependencies,getFirebaseAdminClaim:async()=>false}})).status,403);assert.equal(accessed,0);
  assert.equal((await getAdminInitialPhoto(accessEnv,"token","test.user","fr",{dependencies:{...dependencies,commitPrivateWrites:async()=>({committed:false})}})).status,503);
  const result=await getAdminInitialPhoto(accessEnv,"token","test.user","fr",{dependencies});assert.deepEqual(result.body,body);assert.equal(batch[0].fields.action,"initial-photo.viewed");
});

test("administrator API access requires the server-managed adminAccess registry", async () => {
  let commits = 0;
  const disabled = deps({
    adminAccessDocument: doc({ enabled: false }),
    commitPrivateWrites: async () => { commits++; return { committed: true }; },
  });
  assert.deepEqual(await listAdminEnrollments(env, "id-token", { dependencies: disabled }), { ok: false, status: 403 });
  assert.equal(commits, 0);
});

test("participant without verified admin claim cannot list or mutate enrollments", async () => {
  let commits = 0;
  const dependencies = deps({ getFirebaseAdminClaim: async () => false, commitPrivateWrites: async () => { commits++; return { committed: true }; } });
  assert.deepEqual(await listAdminEnrollments(env, "id-token", { dependencies }), { ok: false, status: 403 });
  assert.deepEqual(await approveAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "ene27", { dependencies }), { ok: false, status: 403 });
  assert.equal(commits, 0);
});

test("administrator approval assigns only the requested closed cohort and atomically writes audit", async () => {
  let committedWrites;
  const result = await approveAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "abr27", {
    dependencies: deps({ commitPrivateWrites: async (_env, writes) => { committedWrites = writes; return { committed: true }; } }),
  });
  assert.deepEqual(result, { ok: true, status: "approved", groupId: "abr27" });
  assert.equal(committedWrites.length, 2);
  assert.equal(committedWrites[0].mode, "update");
  assert.equal(committedWrites[0].path, "enrollments/ELESFIT_90_uid-1");
  assert.equal(committedWrites[0].updateTime, "2026-11-30T12:00:00.000000Z");
  assert.equal(committedWrites[0].fields.groupId, "abr27");
  assert.equal(committedWrites[0].fields.status, "approved");
  assert.equal(committedWrites[1].mode, "create");
  assert.match(committedWrites[1].path, /^adminAudit\//);
  assert.equal(committedWrites[1].fields.actorUid, "admin-uid");
  assert.equal(committedWrites[1].fields.targetUid, "uid-1");
  assert.equal(committedWrites[1].fields.targetUsername, "test.user");
  assert.equal(committedWrites[1].fields.groupId, "abr27");
});

test("approval rejects non-allowlisted cohort and never writes", async () => {
  let commits = 0;
  await assert.rejects(approveAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "other", {
    dependencies: deps({ commitPrivateWrites: async () => { commits++; return { committed: true }; } }),
  }), /cohort/);
  assert.equal(commits, 0);
});

test("approval uses Firestore updateTime precondition to prevent concurrent decisions", async () => {
  const result = await approveAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "ene27", {
    dependencies: deps({ commitPrivateWrites: async () => ({ committed: false }) }),
  });
  assert.deepEqual(result, { ok: false, status: 409 });
});

test("rejection requires a reason and writes status plus audit atomically", async () => {
  let writes;
  const result = await rejectAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "Inscripción incompleta", {
    dependencies: deps({ commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; } }),
  });
  assert.deepEqual(result, { ok: true, status: "rejected" });
  assert.equal(writes.length, 2);
  assert.equal(writes[0].fields.status, "rejected");
  assert.equal(writes[0].fields.rejectionReason, "Inscripción incompleta");
  assert.equal(writes[1].fields.action, "enrollment.rejected");
  assert.equal(writes[1].fields.reason, "Inscripción incompleta");
});

test("administrator enrollment listing returns minimal pending data only", async () => {
  const result = await listAdminEnrollments(env, "id-token", {
    dependencies: deps({
      listPrivateDocuments: async () => ({
        documents: [{
          name: "projects/elesfit-90/databases/(default)/documents/enrollments/ELESFIT_90_uid-1",
          fields: {
            uid: { stringValue: "uid-1" }, editionId: { stringValue: "ELESFIT_90" },
            status: { stringValue: "pending" }, createdAt: { stringValue: "2026-11-29T10:00:00Z" },
          },
        }],
        nextPageToken: "next-page",
      }),
    }),
  });
  assert.deepEqual(result, {
    ok: true,
    items: [{ enrollmentId: "ELESFIT_90_uid-1", username: "test.user", status: "pending", createdAt: "2026-11-29T10:00:00Z" }],
    nextPageToken: "next-page",
  });
  assert.equal(JSON.stringify(result).includes("email"), false);
});

test("suspended or missing participant account cannot be approved", async () => {
  let commits = 0;
  const result = await approveAdminEnrollment(env, "id-token", "ELESFIT_90_uid-1", "ene27", {
    dependencies: deps({
      getPrivateDocument: async (_env, path) => {
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "pending" });
        if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
        return doc({ accountStatus: "suspended" });
      },
      commitPrivateWrites: async () => { commits++; return { committed: true }; },
    }),
  });
  assert.deepEqual(result, { ok: false, status: 403 });
  assert.equal(commits, 0);
});

test("account suspension updates the participant and creates audit in one atomic commit", async () => {
  let writes;
  const result = await (await import("../lib/admin-service.js")).changeAdminAccountStatus(
    env, "id-token", "Test.User", "suspended", "Solicitud de revisión",
    { dependencies: deps({
      getPrivateDocument: async (_env, path) => {
        if (path === "usernames/test.user") return doc({ uid: "uid-1" });
        if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
        if (path === "participants/uid-1") return doc({ accountStatus: "active" }, "2026-11-30T12:00:00.000000Z");
        return null;
      },
      commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; },
    }) },
  );
  assert.deepEqual(result, { ok: true, accountStatus: "suspended" });
  assert.equal(writes.length, 2);
  assert.equal(writes[0].path, "participants/uid-1");
  assert.equal(writes[0].updateTime, "2026-11-30T12:00:00.000000Z");
  assert.equal(writes[0].fields.accountStatus, "suspended");
  assert.equal(writes[1].mode, "create");
  assert.equal(writes[1].fields.action, "account.suspended");
  assert.equal(writes[1].fields.targetUsername, "test.user");
});

test("suspending a privileged account revokes adminAccess in the same atomic commit", async () => {
  let writes;
  const service = await import("../lib/admin-service.js");
  const result = await service.changeAdminAccountStatus(env, "id-token", "athlete", "suspended", "Revisión de seguridad", {
    dependencies: deps({
      getPrivateDocument: async (_env, path) => {
        if (path === "usernames/athlete") return doc({ uid: "uid-1" });
        if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
        if (path === "participants/uid-1") return doc({ accountStatus: "active" });
        if (path === "adminAccess/uid-1") return doc({ enabled: true }, "2026-11-30T12:00:00.000000Z");
        return null;
      },
      commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; },
    }),
  });
  assert.deepEqual(result, { ok: true, accountStatus: "suspended" });
  assert.equal(writes.length, 3);
  assert.equal(writes[2].path, "adminAccess/uid-1");
  assert.equal(writes[2].mode, "update");
  assert.equal(writes[2].updateTime, "2026-11-30T12:00:00.000000Z");
  assert.equal(writes[2].fields.enabled, false);
});

test("reactivating a suspended account never restores its admin registry", async () => {
  let writes;
  const service = await import("../lib/admin-service.js");
  const result = await service.changeAdminAccountStatus(env, "id-token", "athlete", "active", "Revisión completada", {
    dependencies: deps({
      getPrivateDocument: async (_env, path) => {
        if (path === "usernames/athlete") return doc({ uid: "uid-1" });
        if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
        if (path === "participants/uid-1") return doc({ accountStatus: "suspended" });
        if (path === "adminAccess/uid-1") return doc({ enabled: false });
        return null;
      },
      commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; },
    }),
  });
  assert.deepEqual(result, { ok: true, accountStatus: "active" });
  assert.equal(writes.length, 2);
  assert.equal(writes.some(write => write.path === "adminAccess/uid-1"), false);
});

test("account status transition requires a reason and refuses duplicate state", async () => {
  const service = await import("../lib/admin-service.js");
  const dependencies = deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
      if (path === "participants/uid-1") return doc({ accountStatus: "suspended" });
      return null;
    },
  });
  await assert.rejects(service.changeAdminAccountStatus(env, "id-token", "test.user", "suspended", "Motivo", { dependencies }), /already/);
  await assert.rejects(service.changeAdminAccountStatus(env, "id-token", "test.user", "active", " ", { dependencies }), /reason/);
});

test("admin audit listing returns only sanitized administrative event fields", async () => {
  const service = await import("../lib/admin-service.js");
  const result = await service.listAdminAudit(env, "id-token", {
    dependencies: deps({
      listPrivateDocuments: async () => ({
        documents: [
          { fields: { action: { stringValue: "enrollment.approved" }, targetUsername: { stringValue: "athlete" }, groupId: { stringValue: "ene27" }, createdAt: { stringValue: "2026-11-29T10:00:00Z" }, email: { stringValue: "private@example.com" } } },
          { fields: { action: { stringValue: "ranking.review.saved" }, targetUsername: { stringValue: "athlete" }, previousScore: { integerValue: "70" }, score: { doubleValue: 82.5 }, previousStrengthScore: { integerValue: "65" }, strengthScore: { integerValue: "75" }, previousCompletedControls: { integerValue: "2" }, completedControls: { integerValue: "4" }, reason: { stringValue: "Control revisado" }, createdAt: { stringValue: "2026-11-30T10:00:00Z" } } },
        ],
        nextPageToken: "next",
      }),
    }),
  });
  assert.equal(result.events.length, 2);
  assert.equal(result.events[0].action, "ranking.review.saved");
  assert.equal(result.events[0].score, 82.5);
  assert.equal(result.events[0].previousScore, 70);
  assert.equal(result.events[0].completedControls, 4);
  assert.equal(result.events[1].groupId, "ene27");
  assert.equal(JSON.stringify(result).includes("private@example.com"), false);
  assert.equal(result.nextPageToken, "next");
});

test("suspended administrator cannot access admin routes", async () => {
  const result = await listAdminEnrollments(env, "id-token", {
    dependencies: deps({ getPrivateDocument: async () => doc({ accountStatus: "suspended" }) }),
  });
  assert.deepEqual(result, { ok: false, status: 403 });
});

test("administrator cannot suspend their own account", async () => {
  let commits = 0;
  const result = await (await import("../lib/admin-service.js")).changeAdminAccountStatus(
    env, "id-token", "admin.user", "suspended", "Cambio de rol",
    { dependencies: deps({
      getPrivateDocument: async (_env, path) => {
        if (path === "usernames/admin.user") return doc({ uid: "admin-uid" });
        if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
        return null;
      },
      commitPrivateWrites: async () => { commits++; return { committed: true }; },
    }) },
  );
  assert.deepEqual(result, { ok: false, status: 409 });
  assert.equal(commits, 0);
});


test("trainer review requires verified administrator and allowlisted UID", async () => {
  let commits = 0;
  const result = await saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 80, strengthScore: 75, completedControls: 4, reason: "Control mensual revisado",
  }, { dependencies: deps({
    getFirebaseAdminClaim: async () => false,
    commitPrivateWrites: async () => { commits++; return { committed: true }; },
  }) });
  assert.deepEqual(result, { ok: false, status: 403 });
  assert.equal(commits, 0);
});

test("trainer review verifies approved participant and atomically stores private review plus audit", async () => {
  let writes;
  const result = await saveAdminRankingReview(env, "id-token", {
    username: "Test.User", score: 82.5, strengthScore: 76, completedControls: 4,
    reason: "Fotos y controles verificados",
  }, { dependencies: deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active", usernameLower: "test.user", rankingConsent: true });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
      if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return null;
      if (path === "editions/ELESFIT_90/rankingProgress/uid-1") return doc({ workouts: 4, plannedWorkouts: 10, stepDays: 1, plannedStepDays: 10, groupId: "ene27", displayName: "Atleta" });
      return doc({ accountStatus: "active" });
    },
    commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; },
    now: () => new Date("2027-02-12T03:00:00.000Z"),
  }) });
  assert.equal(result.ok, true);
  assert.equal(result.score, 82.5);
  assert.equal(result.rankingUpdated, true);
  assert.equal(writes.length, 3);
  assert.equal(writes[0].mode, "create");
  assert.equal(writes[0].path, "editions/ELESFIT_90/rankingReviews/uid-1");
  assert.equal(writes[0].fields.score, 82.5);
  assert.equal(writes[0].fields.strengthScore, 76);
  assert.equal(writes[0].fields.completedControls, 4);
  assert.equal(writes[1].mode, "create");
  assert.equal(writes[1].fields.action, "ranking.review.saved");
  assert.equal(writes[1].fields.actorUid, "admin-uid");
  assert.equal(writes[1].fields.targetUid, "uid-1");
  assert.equal(writes[2].mode, "update");
  assert.equal(writes[2].path, "editions/ELESFIT_90/rankingProgress/uid-1");
  assert.equal(writes[2].fields.total, 76);
  assert.equal(writes[2].fields.strengthScore, 76);
  assert.equal(writes[2].fields.plannedWorkouts, 5);
  assert.equal(writes[2].fields.plannedStepDays, 11);
  assert.equal(writes[2].fields.training, 80);
  assert.equal(writes[2].fields.steps, 9);
});

test("trainer review correction uses updateTime and writes audit in same commit", async () => {
  let writes;
  await saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 90, strengthScore: 88, completedControls: 3, reason: "Corrección tras nueva evidencia",
  }, { dependencies: deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active", rankingConsent: true });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
      if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({ score: 82, strengthScore: 70, completedControls: 2 });
      return doc({ accountStatus: "active" });
    },
    commitPrivateWrites: async (_env, value) => { writes = value; return { committed: true }; },
  }) });
  assert.equal(writes[0].mode, "update");
  assert.equal(writes[0].updateTime, "2026-11-30T12:00:00.000000Z");
  assert.equal(writes[1].fields.previousScore, 82);
  assert.equal(writes[1].fields.score, 90);
});

test("trainer review rejects invalid ranges and non-sensitive reason requirements", async () => {
  let commits = 0;
  await assert.rejects(saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 101, strengthScore: 50, completedControls: 4, reason: "Revisión correcta",
  }, { dependencies: deps({ commitPrivateWrites: async () => { commits++; return { committed: true }; } }) }), /Invalid trainer review values/);
  await assert.rejects(saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 80, strengthScore: 50, completedControls: 4, reason: "a@b.com",
  }, { dependencies: deps() }), /Invalid review reason/);
  assert.equal(commits, 0);
});

test("admin verifies adherence independently of participant declarations, records cutoff and never awards officially",async()=>{
  let writes;const dependencies=deps({getPrivateDocument:async(_env,path)=>{
    if(path==="usernames/test.user")return doc({uid:"uid-1"});
    if(path==="enrollments/ELESFIT_90_uid-1")return doc({uid:"uid-1",editionId:"ELESFIT_90",status:"approved",groupId:"ene27"});
    if(path.endsWith("/rankingProgress/uid-1")||path.endsWith("/rankingReviews/uid-1"))return null;
    return doc({accountStatus:"active",rankingConsent:true});
  },commitPrivateWrites:async(_env,batch)=>{writes=batch;return {committed:true}}});
  const review={username:"test.user",score:80,strengthScore:70,completedControls:1,reason:"Evidencia revisada",adherenceReviewed:true,verifiedWorkouts:4,verifiedStepDays:8,expectedRevision:null};
  const result=await saveAdminRankingReview(env,"token",review,{dependencies});
  assert.equal(result.verifiedCandidate.reviewedThroughDay,11);assert.equal(result.verifiedCandidate.official,false);assert.equal(result.verifiedCandidate.criteriaMet,false);
  assert.equal(writes[0].fields.adherenceGroupId,"ene27");assert.equal(writes[1].fields.verifiedWorkouts,4);
  assert.equal(writes[2].path,"participants/uid-1");assert.equal(writes[3].path,"enrollments/ELESFIT_90_uid-1");
  const {expectedRevision,...withoutRevision}=review;
  await assert.rejects(saveAdminRankingReview(env,"token",withoutRevision,{dependencies}),/Load prior review/);
  await assert.rejects(saveAdminRankingReview(env,"token",{...review,verifiedWorkouts:6},{dependencies}),/verified workouts/);
  assert.equal((await saveAdminRankingReview(env,"token",{...review,expectedRevision:"stale"},{dependencies})).status,409);
  const removed=await saveAdminRankingReview(env,"token",{username:"test.user",score:80,strengthScore:70,completedControls:1,reason:"Revisión retirada",adherenceReviewed:false,expectedRevision:null},{dependencies});
  assert.equal(removed.verifiedCandidate,undefined);assert.equal(writes[0].fields.adherenceReviewed,false);
});
test("admin review consultation requires authorized admin and audited access",async()=>{
  let writes;const dependencies=deps({getPrivateDocument:async(_env,path)=>{
    if(path==="usernames/test.user")return doc({uid:"uid-1"});
    if(path==="enrollments/ELESFIT_90_uid-1")return doc({uid:"uid-1",editionId:"ELESFIT_90",status:"approved",groupId:"ene27"});
    if(path.endsWith("/rankingReviews/uid-1"))return doc({score:80,strengthScore:70,completedControls:1,adherenceReviewed:true,adherenceGroupId:"ene27",verifiedWorkouts:4,verifiedStepDays:8,reviewedThroughDay:11});
    return doc({accountStatus:"active",rankingConsent:true});
  },commitPrivateWrites:async(_env,batch)=>{writes=batch;return {committed:true}}});
  assert.equal((await getAdminRankingReview(env,"token","test.user",{dependencies:{...dependencies,getFirebaseAdminClaim:async()=>false}})).status,403);
  assert.equal((await getAdminRankingReview(env,"token","test.user",{dependencies:{...dependencies,commitPrivateWrites:async()=>({committed:false})}})).status,503);
  const result=await getAdminRankingReview(env,"token","test.user",{dependencies});assert.equal(result.review.verifiedWorkouts,4);assert.equal(result.verifiedCandidate.official,false);assert.equal(writes[0].fields.action,"ranking.review.viewed");
});

test("trainer review refuses unapproved enrollments", async () => {
  let commits = 0;
  const result = await saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 80, strengthScore: 50, completedControls: 4, reason: "Revisión correcta",
  }, { dependencies: deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active", rankingConsent: true });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "pending", groupId: "ene27" });
      return null;
    },
    commitPrivateWrites: async () => { commits++; return { committed: true }; },
  }) });
  assert.deepEqual(result, { ok: false, status: 404 });
  assert.equal(commits, 0);
});


test("trainer review is unavailable when participant has not consented to ranking", async () => {
  let commits = 0;
  const result = await saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 80, strengthScore: 70, completedControls: 4, reason: "Control revisado",
  }, { dependencies: deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active", rankingConsent: false });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
      return null;
    },
    commitPrivateWrites: async () => { commits++; return { committed: true }; },
  }) });
  assert.deepEqual(result, { ok: false, status: 404 });
  assert.equal(commits, 0);
});


test("trainer review reports a conflict when another write changes the review or ranking snapshot", async () => {
  let writes;
  const result = await saveAdminRankingReview(env, "id-token", {
    username: "test.user", score: 88, strengthScore: 82, completedControls: 4,
    reason: "Nueva evaluación verificada",
  }, { dependencies: deps({
    getPrivateDocument: async (_env, path) => {
      if (path === "participants/admin-uid") return doc({ accountStatus: "active" });
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active", rankingConsent: true });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
      if (path === "editions/ELESFIT_90/rankingReviews/uid-1") return doc({ score: 82, strengthScore: 76, completedControls: 3 });
      if (path === "editions/ELESFIT_90/rankingProgress/uid-1") return doc({ workouts: 4, plannedWorkouts: 10, stepDays: 8, plannedStepDays: 10 });
      return null;
    },
    commitPrivateWrites: async (_env, value) => { writes = value; return { committed: false }; },
    now: () => new Date("2027-02-12T03:00:00.000Z"),
  }) });
  assert.equal(writes.length, 3);
  assert.deepEqual(result, { ok: false, status: 409 });
});


test("admin API rejects non-allowlisted UID, unverified email and inactive administrator profile", async () => {
  const cases = [
    ["UID outside the exact allowlist", deps({
      verifyFirebaseIdToken: async () => ({ ok: true, uid: "other-admin", emailVerified: true }),
    })],
    ["unverified administrator email", deps({
      verifyFirebaseIdToken: async () => ({ ok: true, uid: "admin-uid", emailVerified: false }),
    })],
    ["suspended administrator profile", deps({
      getPrivateDocument: async (_env, path) => path === "participants/admin-uid"
        ? doc({ accountStatus: "suspended" })
        : doc({ accountStatus: "active", usernameLower: "test.user" }),
    })],
  ];
  for (const [label, dependencies] of cases) {
    let commits = 0;
    const guarded = {
      ...dependencies,
      commitPrivateWrites: async () => { commits++; return { committed: true }; },
    };
    const result = await approveAdminEnrollment(
      env, "id-token", "ELESFIT_90_uid-1", "ene27", { dependencies: guarded },
    );
    assert.deepEqual(result, { ok: false, status: 403 }, label);
    assert.equal(commits, 0, label);
  }
});
