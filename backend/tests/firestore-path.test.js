import test from "node:test";
import assert from "node:assert/strict";
import { validateDocumentPath } from "../lib/firestore-rest.js";

test("accepts document paths with an even number of segments", () => {
  assert.equal(validateDocumentPath("participants/user_123"), "participants/user_123");
  assert.equal(
    validateDocumentPath("editions/reto90/participants/user_123/progress/week_1"),
    "editions/reto90/participants/user_123/progress/week_1"
  );
});

test("encodes individual path segments", () => {
  assert.equal(validateDocumentPath("privateAccounts/user name"), "privateAccounts/user%20name");
});

test("rejects collection paths and malformed document paths", () => {
  for (const path of ["participants", "/participants/user", "participants/", "participants//user", "participants/../user", "participants/./user"]) {
    assert.throws(() => validateDocumentPath(path), /Invalid internal Firestore document path/);
  }
});

test("rejects non-string and oversized paths", () => {
  assert.throws(() => validateDocumentPath(null), /Invalid internal Firestore document path/);
  assert.throws(() => validateDocumentPath("a/".repeat(257)), /Invalid internal Firestore document path/);
});
