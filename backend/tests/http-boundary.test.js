import test from "node:test";
import assert from "node:assert/strict";
import {
  readJsonBody, readBearerToken, isAllowedOrigin, corsPreflight, assertJsonContentType,
} from "../lib/http-boundary.js";

test("JSON body parser accepts objects and rejects arrays or malformed JSON", async () => {
  const request = (body, headers = {}) => new Request("https://api.elesfit.com.ar/test", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body
  });
  assert.deepEqual(await readJsonBody(request('{"username":"alumno"}')), { username: "alumno" });
  await assert.rejects(readJsonBody(request('["not","object"]')), /Invalid JSON body/);
  await assert.rejects(readJsonBody(request("{")), /Invalid JSON body/);
});

test("JSON body parser enforces byte limits including multibyte text", async () => {
  const req = new Request("https://api.elesfit.com.ar/test", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: "á".repeat(20) })
  });
  await assert.rejects(readJsonBody(req, 20), /Request body too large/);
});

test("JSON body parser requires application/json and accepts UTF-8 parameters", () => {
  const request = (contentType) => new Request("https://api.elesfit.com.ar/test", {
    method: "POST", headers: contentType ? { "Content-Type": contentType } : {}, body: "{}"
  });
  assert.doesNotThrow(() => assertJsonContentType(request("Application/JSON; charset=utf-8")));
  assert.throws(() => assertJsonContentType(request("text/plain")), /Content-Type/);
  assert.throws(() => assertJsonContentType(request(null)), /Content-Type/);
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

test("CORS preflight allows only canonical origin, POST and approved headers", () => {
  const make = (origin, method, headers = "content-type, authorization") => new Request(
    "https://api.elesfit.com.ar/register", {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": method,
        "Access-Control-Request-Headers": headers,
      },
    }
  );
  const ok = corsPreflight(make("https://elesfit.com.ar", "POST"));
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get("Access-Control-Allow-Origin"), "https://elesfit.com.ar");
  assert.equal(ok.headers.get("Access-Control-Allow-Methods"), "POST");
  assert.equal(corsPreflight(make("https://evil.example", "POST")).status, 403);
  assert.equal(corsPreflight(make("https://elesfit.com.ar", "DELETE")).status, 403);
  assert.equal(corsPreflight(make("https://elesfit.com.ar", "POST", "x-custom")).status, 403);
  assert.equal(corsPreflight(new Request("https://api.elesfit.com.ar/test", { method: "GET" })), null);
});

test("JSON body parser rejects malformed Content-Length headers", async () => {
  const req = new Request("https://api.elesfit.com.ar/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": "not-a-number" },
    body: "{}"
  });
  await assert.rejects(readJsonBody(req), /Request body too large/);
  const valid = new Request("https://api.elesfit.com.ar/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Content-Length": "2" },
    body: "{}"
  });
  assert.deepEqual(await readJsonBody(valid), {});
});
