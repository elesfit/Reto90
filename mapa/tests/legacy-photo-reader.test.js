import test from "node:test";
import assert from "node:assert/strict";
import { createLegacyPhotoReader } from "../data/legacy-photo-reader.js";

function fakeIndexedDB({ entries = [["c1-fr", new Blob(["photo"]) ]], exists = true } = {}) {
  const calls = { mode: null, openArgs: null, closed: false, writes: 0, limit: null };
  const database = {
    objectStoreNames: { contains: name => name === "f" },
    close() { calls.closed = true; },
    transaction(name, mode) {
      calls.mode = mode;
      assert.equal(name, "f");
      return {
        error: null,
        objectStore() {
          return {
            getAllKeys(_query, limit) {
              calls.limit = limit;
              const req = {};
              queueMicrotask(() => { req.result = entries.slice(0, limit).map(([key]) => key); req.onsuccess?.(); });
              return req;
            },
            get(key) {
              const req = {};
              queueMicrotask(() => { req.result = entries.find(([k]) => k === key)?.[1]; req.onsuccess?.(); });
              return req;
            }
          };
        },
        abort() {},
        set oncomplete(fn) { queueMicrotask(() => fn?.()); },
        set onabort(_fn) {},
        set onerror(_fn) {}
      };
    }
  };
  const idb = {
    databases: async () => exists ? [{ name: "elesfit-fotos" }] : [],
    open(name, ...args) {
      calls.openArgs = [name, ...args];
      const req = {};
      queueMicrotask(() => { req.result = database; req.onsuccess?.(); });
      return req;
    }
  };
  return { idb, calls };
}

test("reads legacy photos with readonly transaction and closes the database", async () => {
  const { idb, calls } = fakeIndexedDB();
  const entries = await createLegacyPhotoReader({ indexedDB: idb }).readEntries();
  assert.equal(entries.length, 1);
  assert.equal(entries[0].key, "c1-fr");
  assert.equal(calls.mode, "readonly");
  assert.deepEqual(calls.openArgs, ["elesfit-fotos"]);
  assert.equal(calls.limit, 65);
  assert.equal(calls.closed, true);
  assert.equal(calls.writes, 0);
});

test("does not open or create a missing database", async () => {
  const { idb, calls } = fakeIndexedDB({ exists: false });
  await assert.rejects(() => createLegacyPhotoReader({ indexedDB: idb }).readEntries(), /No se encontró/);
  assert.equal(calls.openArgs, null);
});

test("rejects databases exceeding the inspection cap and closes them", async () => {
  const entries = Array.from({ length: 65 }, (_, i) => [`sc-${i+1}`, new Blob(["x"])]);
  const { idb, calls } = fakeIndexedDB({ entries });
  await assert.rejects(() => createLegacyPhotoReader({ indexedDB: idb }).readEntries(), /límite/);
  assert.equal(calls.closed, true);
});
