import test from "node:test";
import assert from "node:assert/strict";
import {
  finishRafiGuide, registerParticipant, loginWithUsername, requestPasswordReset, authorizeParticipantEdition, getPlatformAccess, authorizeInitialControl, authorizeCurrentGoal,
} from "../lib/account-service.js";
import { CURRENT_LEGAL_VERSION } from "../lib/account-policy.js";

const legal = { legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION };
const env = { FIREBASE_WEB_API_KEY: "public-test-key" };
const doc = (fields) => ({ fields: Object.fromEntries(Object.entries(fields).map(([k,v]) => [k, typeof v === "string" ? { stringValue: v } : { booleanValue: v }])) });
function baseDeps(overrides = {}) {
  return {
    createAuthUser: async () => ({ ok: true, data: { localId: "uid-1", idToken: "id-token" } }),
    deleteAuthUser: async () => ({ ok: true }),
    commitPrivateWrites: async () => ({ committed: true }),
    firestoreFields: (v) => v,
    getPrivateDocument: async () => null,
    signInWithEmailAndPassword: async () => ({ ok: true, data: { localId: "uid-1", idToken: "id-token" } }),
    sendPasswordReset: async () => ({ ok: true }),
    sendEmailVerification: async () => ({ ok: true }),
    createFirebaseCustomToken: async () => "custom-token",
    verifyFirebaseIdToken: async () => ({ ok: true, uid: "uid-1", emailVerified: true }),
    ...overrides,
  };
}

test("registration creates a pending enrollment, persists legal date/version and never returns private identifiers", async () => {
  const writes = [];
  const deps = baseDeps({ commitPrivateWrites: async (_env, batch) => { writes.push(...batch); return { committed: true }; } });
  const result = await registerParticipant(env, {
    username: "Test.User", email: "PRIVATE@example.com", password: "password123", ...legal,
    role: "admin", accountStatus: "suspended", status: "approved", uid: "attacker",
  }, { editionId: "ELESFIT_90", dependencies: deps });
  assert.deepEqual(result, { ok: true, enrollmentStatus: "pending" });
  assert.deepEqual(writes.map(x => x.path), [
    "usernames/test.user", "privateAccounts/uid-1", "participants/uid-1", "enrollments/ELESFIT_90_uid-1",
  ]);
  assert.equal(writes[1].fields.email, "private@example.com");
  assert.equal(writes[1].fields.legalVersion, CURRENT_LEGAL_VERSION);
  assert.ok(writes[1].fields.legalAcceptedAt instanceof Date);
  assert.equal(writes[2].fields.accountStatus, "active");
  assert.equal(writes[2].fields.rafiGuidePending, true);
  assert.equal("legalVersion" in writes[2].fields, false);
  assert.equal(writes[3].fields.status, "pending");
  assert.equal("role" in writes[2].fields, false);
  assert.ok(writes.every(write => write.mode === "create"));
});

test("registration without legal acceptance fails before creating an Auth user", async () => {
  let called = false;
  const deps = baseDeps({ createAuthUser: async () => { called = true; return { ok: true, data: { localId: "uid", idToken: "token" } }; } });
  await assert.rejects(registerParticipant(env, {
    username: "test.user", email: "test@example.com", password: "password123",
  }, { editionId: "ELESFIT_90", dependencies: deps }), /Legal acceptance is required/);
  assert.equal(called, false);
});

test("staging registration refuses the production Firebase API key before creating an Auth user", async () => {
  let called = false;
  const deps = baseDeps({ createAuthUser: async () => { called = true; return { ok: true, data: { localId: "uid", idToken: "token" } }; } });
  const stagingEnv = {
    ELESFIT_ENVIRONMENT: "staging",
    FIREBASE_PROJECT_ID: "elesfit-90-staging",
    FIREBASE_WEB_API_KEY: "AIzaSyDomvtDYTUvj4f6aowv85oWQHi9zkGjWBk",
  };
  await assert.rejects(registerParticipant(stagingEnv, {
    username: "test.user", email: "test@example.com", password: "password123", ...legal,
  }, { editionId: "ELESFIT_90", dependencies: deps }), /Authentication is not configured/);
  assert.equal(called, false);
});

test("registration compensates Auth identity when username reservation collides", async () => {
  const deleted = [];
  const deps = baseDeps({
    commitPrivateWrites: async () => ({ committed: false }),
    deleteAuthUser: async (_key, token) => { deleted.push(token); return { ok: true }; },
  });
  await assert.rejects(registerParticipant(env, {
    username: "test.user", email: "test@example.com", password: "password123", ...legal,
  }, { editionId: "ELESFIT_90", dependencies: deps }), /could not be completed/);
  assert.deepEqual(deleted, ["id-token"]);
});

test("registration preserves Auth on an ambiguous atomic commit result for reconciliation", async () => {
  let batch;
  let deleted = false;
  const deps = baseDeps({
    commitPrivateWrites: async (_env, writes) => {
      batch = writes;
      throw new Error("provider failure");
    },
    deleteAuthUser: async () => { deleted = true; },
  });
  await assert.rejects(registerParticipant(env, {
    username: "test.user", email: "test@example.com", password: "password123", ...legal,
  }, { editionId: "ELESFIT_90", dependencies: deps }), /could not be completed/);
  assert.equal(batch.length, 4);
  assert.equal(deleted, false);
});

test("login resolves username privately and returns only a custom token (existing accounts without legal fields still sign in)", async () => {
  const lookedUp = [];
  let signInEmail;
  const deps = baseDeps({
    getPrivateDocument: async (_env, path) => {
      lookedUp.push(path);
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "privateAccounts/uid-1") return doc({ email: "private@example.com" });
      if (path === "participants/uid-1") return doc({ accountStatus: "active" });
      return null;
    },
    signInWithEmailAndPassword: async (_key, email) => { signInEmail = email; return { ok: true, data: { localId: "uid-1", idToken: "id-token" } }; },
    verifyFirebaseIdToken: async (_key, token) => { assert.equal(token, "id-token"); return { ok: true, uid: "uid-1", emailVerified: true }; },
  });
  const result = await loginWithUsername(env, "Test.User", "password123", { dependencies: deps });
  assert.deepEqual(result, { ok: true, customToken: "custom-token" });
  assert.equal(signInEmail, "private@example.com");
  assert.deepEqual(lookedUp, ["usernames/test.user", "privateAccounts/uid-1", "participants/uid-1"]);
  assert.equal(JSON.stringify(result).includes("private@example.com"), false);
});

test("login rejects valid credentials until Firebase email verification is complete", async () => {
  const deps = baseDeps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "privateAccounts/uid-1") return doc({ email: "private@example.com" });
      return doc({ accountStatus: "active" });
    },
    verifyFirebaseIdToken: async () => ({ ok: true, uid: "uid-1", emailVerified: false }),
  });
  await assert.rejects(loginWithUsername(env, "test.user", "password123", { dependencies: deps }), /Invalid username or password/);
});

test("login requires canonical token identity to match the stored participant", async () => {
  for (const identity of [{ok:false}, {ok:true,uid:"different-uid",emailVerified:true}]) {
    const deps=baseDeps({
      getPrivateDocument:async (_env,path)=>path==="usernames/test.user"?doc({uid:"uid-1"}):path==="privateAccounts/uid-1"?doc({email:"private@example.com"}):doc({accountStatus:"active"}),
      verifyFirebaseIdToken:async()=>identity,
      createFirebaseCustomToken:async()=>{throw Error("Must not mint token");},
    });
    await assert.rejects(loginWithUsername(env,"test.user","password123",{dependencies:deps}),/Invalid username or password/);
  }
});

test("registration rejects and compensates if verification email cannot be sent", async () => {
  const deleted = [];
  const deps = baseDeps({
    sendEmailVerification: async () => ({ ok: false }),
    deleteAuthUser: async (_key, token) => { deleted.push(token); },
  });
  await assert.rejects(registerParticipant(env, {
    username: "new.user", email: "new@example.com", password: "password123", ...legal,
  }, { editionId: "ELESFIT_90", dependencies: deps }), /could not be completed/);
  assert.deepEqual(deleted, ["id-token"]);
});

test("registration compensates Auth if verification email request throws before Firestore write", async () => {
  let deleted = false, committed = false;
  const deps = baseDeps({
    sendEmailVerification: async () => { throw new Error("provider unavailable"); },
    deleteAuthUser: async () => { deleted = true; },
    commitPrivateWrites: async () => { committed = true; return { committed: true }; },
  });
  await assert.rejects(registerParticipant(env, {
    username: "new.user", email: "new@example.com", password: "password123", ...legal,
  }, { editionId: "ELESFIT_90", dependencies: deps }), /could not be completed/);
  assert.equal(deleted, true);
  assert.equal(committed, false);
});

test("login rejects suspended accounts after valid credentials", async () => {
  const deps = baseDeps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-1" });
      if (path === "privateAccounts/uid-1") return doc({ email: "private@example.com" });
      return doc({ accountStatus: "suspended" });
    },
  });
  await assert.rejects(loginWithUsername(env, "test.user", "password123", { dependencies: deps }), /Invalid username or password/);
});

test("password recovery returns the same public response for unknown usernames", async () => {
  const result = await requestPasswordReset(env, "unknown.user", {
    dependencies: baseDeps({ getPrivateDocument: async () => null }),
  });
  assert.deepEqual(result, { ok: true, message: "If the account exists, recovery instructions will be sent." });
});

test("password recovery sends reset only to the private email and never returns it", async () => {
  let resetEmail = null;
  const result = await requestPasswordReset(env, "test.user", {
    dependencies: baseDeps({
      getPrivateDocument: async (_env, path) => {
        if (path === "usernames/test.user") return doc({ uid: "uid-1" });
        if (path === "privateAccounts/uid-1") return doc({ email: "private@example.com" });
        return null;
      },
      sendPasswordReset: async (_key, email) => { resetEmail = email; return { ok: true }; },
    }),
  });
  assert.equal(resetEmail, "private@example.com");
  assert.equal(JSON.stringify(result).includes("private@example.com"), false);
  assert.deepEqual(result, { ok: true, message: "If the account exists, recovery instructions will be sent." });
});

test("edition authorization denies invalid identity and pending enrollment", async () => {
  const invalid = await authorizeParticipantEdition(env, "token", "ELESFIT_90", {
    dependencies: baseDeps({ verifyFirebaseIdToken: async () => ({ ok: false }) }),
  });
  assert.deepEqual(invalid, { ok: false, status: 401 });

  const pending = await authorizeParticipantEdition(env, "token", "ELESFIT_90", {
    dependencies: baseDeps({
      getPrivateDocument: async (_env, path) => {
        if (path === "participants/uid-1") return doc({ accountStatus: "active" });
        if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "pending" });
        return doc({ status: "active", startAt: new Date(Date.now()-1000).toISOString(), endAt: new Date(Date.now()+100000).toISOString() });
      },
    }),
  });
  assert.deepEqual(pending, { ok: false, status: 403 });
});

test("edition authorization permits approved active participants but only writes in the active window", async () => {
  const dependencies = baseDeps({
    now: () => Date.parse("2027-02-02T03:00:00Z"),
    getPrivateDocument: async (_env, path) => {
      if (path === "participants/uid-1") return doc({ accountStatus: "active" });
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid: "uid-1", editionId: "ELESFIT_90", status: "approved", groupId: "ene27" });
      return doc({ status: "upcoming", startAt: "2027-02-01T03:00:00Z", endAt: "2027-08-08T03:00:00Z" });
    },
  });
  assert.deepEqual(await authorizeParticipantEdition(env, "token", "ELESFIT_90", { dependencies }), { ok: true, uid: "uid-1", groupId: "ene27" });
  assert.deepEqual(await authorizeParticipantEdition(env, "token", "ELESFIT_90", { write: true, dependencies }), { ok: true, uid: "uid-1", groupId: "ene27" });
});

test("platform access separates prelaunch from activity and denies coaching", async () => {
  let now = Date.parse("2027-02-01T02:59:59Z"), status = "approved";
  const dependencies = baseDeps({ now:()=>now, getPrivateDocument:async(_env,path)=>{
    if(path==="participants/uid-1")return doc({accountStatus:"active"});
    if(path==="enrollments/ELESFIT_90_uid-1")return doc({uid:"uid-1",editionId:"ELESFIT_90",status,groupId:"ene27"});
    return doc({status:"upcoming",startAt:"2027-02-01T03:00:00Z",endAt:"2027-08-08T03:00:00Z"});
  }});
  const pre = await getPlatformAccess(env,"token",{dependencies});
  assert.equal(pre.modules.reto90.state,"prelaunch");
  assert.equal((await authorizeInitialControl(env,"token",{write:true,dependencies})).ok,true);
  assert.equal((await authorizeCurrentGoal(env,"token",{write:true,dependencies})).ok,true);
  assert.deepEqual(pre.modules.coaching,{state:"development",allowed:false});
  assert.equal((await authorizeParticipantEdition(env,"token","ELESFIT_90",{write:true,dependencies})).ok,false);
  now+=1000;
  assert.equal((await authorizeInitialControl(env,"token",{write:true,dependencies})).ok,false);
  assert.equal((await authorizeCurrentGoal(env,"token",{write:true,dependencies})).ok,true);
  assert.equal((await authorizeInitialControl(env,"token",{dependencies})).ok,true);
  assert.equal((await getPlatformAccess(env,"token",{dependencies})).modules.reto90.state,"read-write");
  now=Date.parse("2027-05-02T03:00:00Z");
  assert.equal((await authorizeCurrentGoal(env,"token",{write:true,dependencies})).ok,false);
  assert.equal((await authorizeCurrentGoal(env,"token",{dependencies})).ok,true);
  assert.equal((await authorizeParticipantEdition(env,"token","COACHING",{write:true,dependencies})).ok,false);
  status="pending";
  assert.equal((await getPlatformAccess(env,"token",{dependencies})).modules.reto90.state,"pending");
});

test("login rejects a valid password if Firebase identity differs from username index UID", async () => {
  const deps = baseDeps({
    getPrivateDocument: async (_env, path) => {
      if (path === "usernames/test.user") return doc({ uid: "uid-index" });
      if (path === "privateAccounts/uid-index") return doc({ email: "private@example.com" });
      return doc({ accountStatus: "active" });
    },
    signInWithEmailAndPassword: async () => ({ ok: true, data: { localId: "uid-authenticated" } }),
  });
  await assert.rejects(loginWithUsername(env, "test.user", "password123", { dependencies: deps }), /Invalid username or password/);
});

test("edition authorization rejects an unverified email even with an otherwise valid identity", async () => {
  const result = await authorizeParticipantEdition(env, "token", "ELESFIT_90", {
    dependencies: baseDeps({ verifyFirebaseIdToken: async () => ({ ok: true, uid: "uid-1", emailVerified: false }) }),
  });
  assert.deepEqual(result, { ok: false, status: 403 });
});

test("la guía es de la cuenta, se cierra una sola vez y no aparece para cuentas anteriores", async () => {
  let status = "pending", accountStatus = "active", pending, writes = 0;
  const dependencies = baseDeps({
    now: () => Date.parse("2027-02-05T12:00:00Z"),
    getPrivateDocument: async (_env, path) => {
      if (path === "participants/uid-1") return { updateTime: "v1",
        ...doc({ accountStatus, ...(pending === undefined ? {} : { rafiGuidePending: pending }) }) };
      if (path === "enrollments/ELESFIT_90_uid-1") return doc({ uid:"uid-1", editionId:"ELESFIT_90", status, groupId:"ene27" });
      return doc({ status:"upcoming", startAt:"2027-02-01T03:00:00Z", endAt:"2027-08-08T03:00:00Z" });
    },
    commitPrivateWrites: async (_, batch) => {
      assert.deepEqual(batch, [{ mode:"update", path:"participants/uid-1", updateTime:"v1", fields:{ rafiGuidePending:false } }]);
      writes++;
      pending = false;
      return { committed:true };
    }
  });
  const read = async () => (await getPlatformAccess(env,"token",{dependencies})).modules.reto90.rafiGuidePending;
  const finish = () => finishRafiGuide(env,"token",{dependencies});
  assert.equal(await read(), false);
  pending = true;
  assert.equal((await finish()).status, 403);
  status = "approved";
  accountStatus = "suspended";
  assert.equal((await finish()).status, 403);
  accountStatus = "active";
  assert.equal(await read(), true);
  assert.equal((await finish()).ok, true);
  assert.equal(await read(), false);
  assert.equal((await finish()).ok, true);
  assert.equal(writes, 1);
});
