import test from "node:test";
import assert from "node:assert/strict";
import { createProgressRepository, validateProgress } from "../data/progress-repository.js";

function harness({ access = "read-write", authorized = true, uid = "uid-1" } = {}) {
  const calls = [];
  const auth = { currentUser: { uid } };
  const firestore = {};
  const sdk = {
    doc: (...path) => ({ path }),
    getDoc: async ref => { calls.push(["get", ref.path]); return { exists: () => false, data: () => null }; },
    setDoc: async (ref, data, options) => calls.push(["set", ref.path, data, options]),
    deleteDoc: async ref => calls.push(["delete", ref.path]),
    serverTimestamp: () => "SERVER_TIMESTAMP",
  };
  const repository = createProgressRepository({
    auth, firestore, sdk,
    authorization: { authorized, editionId: "ELESFIT_90", access },
  });
  return { repository, calls, auth };
}

test("progress document path is derived from authenticated UID and authorized edition", async () => {
  const { repository, calls } = harness();
  await repository.save("day-01", { day: 1, completed: true, notes: "ok" });
  assert.deepEqual(calls[0][1].slice(1), ["editions", "ELESFIT_90", "participants", "uid-1", "progress", "day-01"]);
  assert.equal(calls[0][2].updatedAt, "SERVER_TIMESTAMP");
});

test("authorization is snapshotted and cannot be escalated by mutating caller object", async () => {
  const authorization = { authorized: true, editionId: "ELESFIT_90", access: "read-only" };
  const auth = { currentUser: { uid: "uid-1" } };
  const sdk = { doc: (...path) => ({ path }), getDoc: async () => ({ exists: () => false }), setDoc: async () => {}, deleteDoc: async () => {}, serverTimestamp: () => 1 };
  const repo = createProgressRepository({ auth, firestore: {}, sdk, authorization });
  authorization.access = "read-write";
  await assert.rejects(repo.save("day-01", { day: 1 }), /solo lectura/);
});

test("read-only historic enrollment cannot save or delete", async () => {
  const { repository, calls } = harness({ access: "read-only" });
  await assert.rejects(repository.save("day-01", { day: 1 }), /solo lectura/);
  await assert.rejects(repository.remove("day-01"), /solo lectura/);
  assert.equal(calls.length, 0);
});

test("unapproved authorization and missing session fail closed", async () => {
  const denied = harness({ authorized: false });
  await assert.rejects(denied.repository.get("day-01"), /autorizado/);
  const signedOut = harness();
  signedOut.repository && (signedOut.repository); 
  const auth = { currentUser: null };
  const sdk = { doc: (...path) => path, getDoc: async () => ({ exists: () => false }), setDoc: async () => {}, deleteDoc: async () => {}, serverTimestamp: () => 1 };
  const repo = createProgressRepository({ auth, firestore: {}, sdk, authorization: { authorized: true, editionId: "ELESFIT_90", access: "read-write" } });
  await assert.rejects(repo.get("day-01"), /iniciar sesión/);
});

test("progress validation rejects unknown fields, oversized notes and invalid day", () => {
  assert.throws(() => validateProgress({ day: 0 }), /día/i);
  assert.throws(() => validateProgress({ admin: true }), /campos no permitidos/);
  assert.throws(() => validateProgress({ notes: "x".repeat(2001) }), /notas/);
  assert.throws(() => validateProgress({ loads: { weight: Number.POSITIVE_INFINITY } }), /número/);
  const tooDeep = { a: { b: { c: { d: { e: { f: true } } } } } };
  assert.throws(() => validateProgress({ sessions: tooDeep }), /niveles/);
});

test("list only accepts bounded, safe progress IDs", async () => {
  const { repository } = harness();
  await assert.rejects(repository.list(["../private"]), /consulta/);
  await assert.rejects(repository.list(Array(91).fill("day-01")), /consulta/);
});


test("delete permission uses the immutable authorization snapshot", async () => {
  const authorization = { authorized: true, editionId: "ELESFIT_90", access: "read-only" };
  const auth = { currentUser: { uid: "uid-1" } };
  const calls = [];
  const sdk = {
    doc: (...path) => ({ path }),
    getDoc: async () => ({ exists: () => false }),
    setDoc: async () => {},
    deleteDoc: async ref => calls.push(ref.path),
    serverTimestamp: () => 1,
  };
  const repo = createProgressRepository({ auth, firestore: {}, sdk, authorization });
  authorization.access = "read-write";
  await assert.rejects(repo.remove("day-01"), /solo lectura/);
  assert.equal(calls.length, 0);
});

test("changing accounts invalidates all operations on the old progress repository", async () => {
  const { repository, calls, auth } = harness();
  auth.currentUser = { uid: "uid-2" };
  await assert.rejects(repository.get("day-01"), /sesión cambió/);
  await assert.rejects(repository.list(["day-01"]), /sesión cambió/);
  await assert.rejects(repository.save("day-01", { day: 1 }), /sesión cambió/);
  await assert.rejects(repository.remove("day-01"), /sesión cambió/);
  assert.equal(calls.length, 0);
});

test("a read completing after account change must not return the previous account data", async () => {
  const auth = { currentUser: { uid: "uid-1" } };
  let finish;
  const sdk = { doc: (...path) => path, getDoc: () => new Promise(resolve => { finish = resolve; }), setDoc: async () => {}, deleteDoc: async () => {}, serverTimestamp: () => 1 };
  const repo = createProgressRepository({ auth, firestore: {}, sdk, authorization: { authorized: true, editionId: "ELESFIT_90", access: "read-write" } });
  const request = repo.get("day-01");
  auth.currentUser = { uid: "uid-2" };
  finish({ exists: () => true, data: () => ({ notes: "private" }) });
  await assert.rejects(request, /sesión cambió/);
});

test("sensitive initial control is reserved for the Worker and never touched by generic progress repository", async () => {
  const { repository, calls } = harness();
  await assert.rejects(repository.get("initial-control-v1"), /identificador/);
  await assert.rejects(repository.list(["day-01", "initial-control-v1"]), /consulta/);
  await assert.rejects(repository.save("initial-control-v1", { day: 1 }), /identificador/);
  await assert.rejects(repository.remove("initial-control-v1"), /identificador/);
  assert.equal(calls.length, 0);
});

test("weekly revisioned backups cannot be modified via the generic client repository",async()=>{
  const {repository,calls}=harness();await assert.rejects(repository.get("week-01"));await assert.rejects(repository.save("week-13",{day:85}));await assert.rejects(repository.remove("week-03"));assert.equal(calls.length,0);
});
