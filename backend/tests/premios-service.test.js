import test from "node:test";
import assert from "node:assert/strict";
import { premiosPath, readPremios, savePremios } from "../lib/premios-service.js";
import { firestoreFields } from "../lib/firestore-rest.js";

function memoria({ ok = true, carrera = 0 } = {}) {
  const docs = new Map(); let t = 0;
  return { docs, d: { dependencies: {
    authorize: async () => ok ? { ok: true, uid: "user-ficticio-1", groupId: "ene27" } : { ok: false, status: 403 },
    getPrivateDocument: async (_e, p) => docs.get(p) ? structuredClone(docs.get(p)) : null,
    commitPrivateWrites: async (_e, ws) => {
      if (carrera-- > 0) return { committed: false };
      for (const w of ws) { const c = docs.get(w.path); if ((w.mode === "create" && c) || (w.mode === "update" && c?.updateTime !== w.updateTime)) return { committed: false }; docs.set(w.path, { updateTime: `t${++t}`, fields: w.fields }); }
      return { committed: true };
    }, firestoreFields, now: () => Date.parse("2027-02-20T12:00:00Z") } } };
}
const base = { abiertos: [], podio: [], diasPodio: [], cofres: [], puesto: null };
test("premios: se guardan y otro celular los recibe", async () => {
  const { docs, d } = memoria();
  assert.deepEqual(await readPremios({}, "t", d), { ok: true, guardado: false, ...base });
  const r = await savePremios({}, "t", { ...base, abiertos: [1, 2], podio: ["laurel"], diasPodio: [9], cofres: [7], puesto: "gorra" }, d);
  assert.equal(r.ok, true); assert.ok(docs.has(premiosPath("user-ficticio-1")));
  assert.deepEqual(await readPremios({}, "t", d), { ok: true, guardado: true, abiertos: [1, 2], podio: ["laurel"], diasPodio: [9], cofres: [7], puesto: "gorra" });
});
test("premios: un celular viejo no borra lo ganado y un choque se reintenta", async () => {
  const { d } = memoria({ carrera: 1 });
  await savePremios({}, "t", { ...base, abiertos: [1, 2, 3], podio: ["corona", "laurel"], diasPodio: [10, 9] }, d);
  const r = await savePremios({}, "t", { ...base, abiertos: [1], diasPodio: [11], puesto: null }, d);
  assert.deepEqual(r.abiertos, [1, 2, 3]); assert.deepEqual(r.podio, ["laurel", "corona"]); assert.deepEqual(r.diasPodio, [9, 10, 11]);
  const choca = memoria({ carrera: 9 }); assert.deepEqual(await savePremios({}, "t", base, choca.d), { ok: false, status: 409 });
});
test("premios: rechaza datos raros y cuentas sin permiso", async () => {
  const { d, docs } = memoria();
  for (const mal of [null, [], {}, { ...base, extra: 1 }, { ...base, abiertos: [13] }, { ...base, abiertos: ["1"] }, { ...base, podio: ["copa"] }, { ...base, diasPodio: [0] }, { ...base, cofres: [8] }, { ...base, puesto: "capa" }, { ...base, puesto: undefined }])
    assert.deepEqual(await savePremios({}, "t", mal, d), { ok: false, status: 400 });
  assert.equal(docs.size, 0);
  const no = memoria({ ok: false }); assert.equal((await readPremios({}, "t", no.d)).status, 403); assert.equal((await savePremios({}, "t", base, no.d)).status, 403);
});
