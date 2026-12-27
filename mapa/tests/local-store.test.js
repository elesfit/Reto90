import test from "node:test";
import assert from "node:assert/strict";
import { createLocalStore, storageNamespace, databaseName } from "../data/local-store.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    keys: () => [...values.keys()],
  };
}

test("local state namespaces are isolated by both edition and authenticated UID", () => {
  const a = storageNamespace("uid-A", "ELESFIT_90");
  const b = storageNamespace("uid-B", "ELESFIT_90");
  const c = storageNamespace("uid-A", "ELESFIT_120");
  assert.notEqual(a, b);
  assert.notEqual(a, c);
  assert.notEqual(databaseName("uid-A", "ELESFIT_90"), databaseName("uid-B", "ELESFIT_90"));
});

test("store reads and writes only its UID+edition namespace", () => {
  const storage = memoryStorage();
  storage.setItem("elesfit-mapa-v1", JSON.stringify({ participant: "legacy" }));
  const a = createLocalStore({ uid: "uid-A", editionId: "ELESFIT_90", storage, indexedDB: null });
  const b = createLocalStore({ uid: "uid-B", editionId: "ELESFIT_90", storage, indexedDB: null });
  a.set("progress", { sessions: 3 });
  assert.deepEqual(a.get("progress"), { sessions: 3 });
  assert.equal(b.get("progress"), null);
  assert.deepEqual(JSON.parse(storage.getItem("elesfit-mapa-v1")), { participant: "legacy" });
  assert.equal(storage.keys().some(key => key === "elesfit-mapa-v1"), true);
});

test("store isolates identical UID between different editions", () => {
  const storage = memoryStorage();
  const first = createLocalStore({ uid: "uid-A", editionId: "ELESFIT_90", storage, indexedDB: null });
  const second = createLocalStore({ uid: "uid-A", editionId: "ELESFIT_120", storage, indexedDB: null });
  first.set("progress", { day: 12 });
  assert.equal(second.get("progress"), null);
});

test("namespace rejects untrusted or malformed identity components", () => {
  assert.throws(() => storageNamespace("", "ELESFIT_90"));
  assert.throws(() => storageNamespace("../other", "ELESFIT_90"));
  assert.throws(() => databaseName("uid-A", "edition/other"));
  assert.throws(() => createLocalStore({ uid: null, editionId: "ELESFIT_90" }));
});

test("store fails closed when private photo storage is unavailable", async () => {
  const store = createLocalStore({ uid: "uid-A", editionId: "ELESFIT_90", storage: memoryStorage(), indexedDB: null });
  await assert.rejects(store.getPhoto("photo-1"), /unavailable/);
});
