import test from "node:test";
import assert from "node:assert/strict";
import { readJsonBody, readBearerToken, isAllowedOrigin } from "../lib/http-boundary.js";

test("JSON body parser accepts objects and rejects arrays or malformed JSON", async () => {
  const request = (body, headers = {}) => new Request("https://api.elesfit.com.ar/test", {
    method: "POST", headers, body
  });
  assert.deepEqual(await readJsonBody(request('{"username":"alumno"}')), { username: "alumno" });
  await assert.rejects(readJsonBody(request('["not","object"]')), /Invalid JSON body/);
  await assert.rejects(readJsonBody(request("{")), /Invalid JSON body/);
});

test("JSON body parser enforces byte limits including multibyte text", async () => {
  const req = new Request("https://api.elesfit.com.ar/test", {
    method: "POST", body: JSON.stringify({ value: "á".repeat(20) })
  });
  await assert.rejects(readJsonBody(req, 20), /Request body too large/);
});

test("bearer token parser rejects malformed authorization headers", () => {
  const make = (value) => new Request("https://api.elesfit.com.ar/test", {
    headers: value ? { Authorization: value } : {}
  });
  assert.equal(readBearerToken(make("Bearer " + "a".repeat(120))), "a".repeat(120));
  assert.equal(readBearerToken(make("bearer " + "a".repeat(120))), null);
  assert.equal(readBearerToken(make("Bearer short")), null);
});

test("only the canonical site origin is allowed", () => {
  assert.equal(isAllowedOrigin("https://elesfit.com.ar"), true);
  assert.equal(isAllowedOrigin("https://www.elesfit.com.ar"), false);
  assert.equal(isAllowedOrigin("null"), false);
});

test("JSON body parser rejects malformed Content-Length headers", async () => {
  const req = new Request("https://api.elesfit.com.ar/test", {
    method: "POST", headers: { "Content-Length": "not-a-number" }, body: "{}"
  });
  await assert.rejects(readJsonBody(req), /Request body too large/);
});
