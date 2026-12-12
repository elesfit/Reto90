import test from "node:test";
import assert from "node:assert/strict";
import { firestoreFields } from "../lib/firestore-rest.js";

test("Firestore field encoder preserves strings, booleans, integers, decimals and dates", () => {
  const date = new Date("2027-01-04T03:00:00.000Z");
  assert.deepEqual(firestoreFields({
    username: "alumno", active: true, count: 3, weight: 72.5, createdAt: date
  }), {
    username: { stringValue: "alumno" },
    active: { booleanValue: true },
    count: { integerValue: "3" },
    weight: { doubleValue: 72.5 },
    createdAt: { timestampValue: "2027-01-04T03:00:00.000Z" }
  });
});

test("Firestore field encoder rejects unsupported values and unsafe field names", () => {
  assert.throws(() => firestoreFields({ bad: undefined }));
  assert.throws(() => firestoreFields({ "nested.field": "x" }));
  assert.throws(() => firestoreFields({ n: Number.NaN }));
  assert.throws(() => firestoreFields({ n: Number.MAX_SAFE_INTEGER + 1 }), /Unsafe Firestore integer/);
  assert.throws(() => firestoreFields([]));
});
