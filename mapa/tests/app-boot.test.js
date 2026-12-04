import test from "node:test";
import assert from "node:assert/strict";
import { createProtectedBoot } from "../app-boot.js";

function setup({ user = { uid: "user-a" }, authorization, authorizeError = false } = {}) {
  const calls = [];
  let listener;
  const auth = { currentUser: user };
  const boot = createProtectedBoot({
    auth,
    onIdTokenChanged: (_auth, next) => { listener = next; return () => calls.push("unsubscribe"); },
    authorizeEdition: async () => {
      calls.push("authorize");
      if (authorizeError) throw new Error("network");
      return authorization ?? { authorized: true, editionId: "ELESFIT_90", access: "read-write", groupId: "ene27" };
    },
    mountApp: async context => calls.push(["mount", context.uid, context.authorization.access]),
    unmountApp: () => calls.push("unmount"),
    renderGate: ({ state }) => calls.push(["gate", state]),
  });
  return { boot, auth, calls, emit: value => listener(value) };
}

test("map mounts only after successful Worker authorization", async () => {
  const h = setup();
  h.boot.start();
  h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.calls.find(x => Array.isArray(x) && x[0] === "mount"), ["mount", "user-a", "read-write"]);
  assert.equal(h.boot.getState().mounted, true);
});

test("pending or malformed authorization never mounts map", async () => {
  const h = setup({ authorization: { authorized: false, editionId: "ELESFIT_90", access: "read-write" } });
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls.some(x => Array.isArray(x) && x[0] === "mount"), false);
  assert.equal(h.boot.getState().mounted, false);
});

test("Worker/network error fails closed", async () => {
  const h = setup({ authorizeError: true });
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.boot.getState().mounted, false);
  assert.ok(h.calls.some(x => Array.isArray(x) && x[1] === "blocked"));
});

test("finished edition mounts in read-only state", async () => {
  const h = setup({ authorization: { authorized: true, editionId: "ELESFIT_90", access: "read-only", groupId: "abr27" } });
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.boot.getState().access, "read-only");
  assert.ok(h.calls.some(x => Array.isArray(x) && x[1] === "read-only"));
});

test("account switch unmounts previous user before authorizing next", async () => {
  const h = setup();
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  h.auth.currentUser = { uid: "user-b" };
  h.emit(h.auth.currentUser);
  assert.equal(h.boot.getState().mounted, false, "old UI is locked synchronously");
  await new Promise(resolve => setImmediate(resolve));
  const unmountIndex = h.calls.indexOf("unmount");
  const secondMountIndex = h.calls.findIndex(x => Array.isArray(x) && x[0] === "mount" && x[1] === "user-b");
  assert.ok(unmountIndex >= 0 && secondMountIndex > unmountIndex);
});

test("stop unsubscribes, unmounts and invalidates pending callbacks", async () => {
  const h = setup();
  h.boot.start(); h.emit(h.auth.currentUser);
  h.boot.stop();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(h.calls.includes("unsubscribe"));
  assert.equal(h.boot.getState().mounted, false);
});


test("authorization for a different edition never mounts the map", async () => {
  const h = setup({ authorization: { authorized: true, editionId: "ABR27", access: "read-write" } });
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.boot.getState().mounted, false);
  assert.equal(h.calls.some(x => Array.isArray(x) && x[0] === "mount"), false);
});


test("same authenticated user token refresh revalidates without remounting the map", async () => {
  const h = setup();
  h.boot.start();
  h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  const mountsBefore = h.calls.filter(x => Array.isArray(x) && x[0] === "mount").length;
  h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  const mountsAfter = h.calls.filter(x => Array.isArray(x) && x[0] === "mount").length;
  assert.equal(mountsBefore, 1);
  assert.equal(mountsAfter, 1);
  assert.equal(h.calls.includes("unmount"), false);
  assert.equal(h.boot.getState().mounted, true);
});

test("authorization without a server-assigned cohort never mounts the map", async () => {
  const h = setup({ authorization: { authorized: true, editionId: "ELESFIT_90", access: "read-write" } });
  h.boot.start(); h.emit(h.auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.boot.getState().mounted, false);
  assert.equal(h.calls.some(x => Array.isArray(x) && x[0] === "mount"), false);
});


test("account switch waits for asynchronous native cleanup before mounting next participant", async () => {
  const calls = [];
  let listener, releaseCleanup;
  const cleanupGate = new Promise(resolve => { releaseCleanup = resolve; });
  const auth = { currentUser: { uid: "user-a" } };
  const boot = createProtectedBoot({
    auth,
    onIdTokenChanged: (_auth, next) => { listener = next; return () => {}; },
    authorizeEdition: async () => ({ authorized: true, editionId: "ELESFIT_90", access: "read-write", groupId: "ene27" }),
    mountApp: async ({ uid }) => calls.push("mount:" + uid),
    unmountApp: async () => { calls.push("cleanup:start"); await cleanupGate; calls.push("cleanup:done"); },
    renderGate: () => {},
  });
  boot.start();
  listener(auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.includes("mount:user-a"));

  auth.currentUser = { uid: "user-b" };
  listener(auth.currentUser);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.includes("cleanup:start"));
  assert.equal(calls.includes("mount:user-b"), false);

  releaseCleanup();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(calls.indexOf("cleanup:done") < calls.indexOf("mount:user-b"));
});
