import test from "node:test";
import assert from "node:assert/strict";
import { guideStatePath, readGuideState, saveGuideState } from "../lib/guide-state-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";

function memoryDeps({ authorized = true, uid = "user-ficticio-1", groupId = "ene27" } = {}) {
  const docs = new Map();
  let tick = 0;
  return {
    docs,
    deps: {
      authorize: async () => (authorized ? { ok: true, uid, groupId } : { ok: false, status: 403 }),
      getPrivateDocument: async (_env, p) => (docs.has(p) ? structuredClone(docs.get(p)) : null),
      commitPrivateWrites: async (_env, writes) => {
        for (const w of writes) {
          const cur = docs.get(w.path);
          if (w.mode === "create" && cur) return { committed: false };
          if (w.mode === "update" && cur?.updateTime !== w.updateTime) return { committed: false };
        }
        for (const w of writes) {
          docs.set(w.path, { name: `x/${w.path}`, updateTime: `2027-02-01T12:00:0${++tick}Z`, fields: w.fields });
        }
        return { committed: true };
      },
      firestoreFields,
      now: () => Date.parse("2027-02-01T12:00:00.000Z"),
    },
  };
}

test("guide-state: usuario nuevo arranca con seen=false y al guardar persiste para otro teléfono", async () => {
  const { docs, deps } = memoryDeps();
  const initial = await readGuideState({}, "token-ok", { dependencies: deps });
  assert.deepEqual(initial, { ok: true, seen: false, seenAt: null });

  const saved = await saveGuideState({}, "token-ok", { seen: true }, { dependencies: deps });
  assert.equal(saved.ok, true);
  assert.equal(saved.seen, true);
  assert.ok(docs.has(guideStatePath("user-ficticio-1")));

  // Al cambiar de teléfono lee seen=true.
  const again = await readGuideState({}, "token-ok", { dependencies: deps });
  assert.equal(again.ok, true);
  assert.equal(again.seen, true);
  assert.ok(again.seenAt);

  // Guardar otra vez es idempotente.
  const idempotent = await saveGuideState({}, "token-ok", { seen: true }, { dependencies: deps });
  assert.equal(idempotent.ok, true);
  assert.equal(idempotent.seen, true);
});

test("guide-state: rechaza cuerpo inválido y usuarios sin autorización", async () => {
  const { deps } = memoryDeps();
  assert.deepEqual(await saveGuideState({}, "token-ok", { seen: false }, { dependencies: deps }), { ok: false, status: 400 });
  assert.deepEqual(await saveGuideState({}, "token-ok", { seen: true, extra: 1 }, { dependencies: deps }), { ok: false, status: 400 });

  const unauth = memoryDeps({ authorized: false });
  assert.deepEqual(await readGuideState({}, "bad", { dependencies: unauth.deps }), { ok: false, status: 403 });
  assert.deepEqual(await saveGuideState({}, "bad", { seen: true }, { dependencies: unauth.deps }), { ok: false, status: 403 });
});
