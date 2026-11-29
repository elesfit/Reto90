import test from "node:test";
import assert from "node:assert/strict";
import { enforceRateLimit } from "../lib/rate-limit.js";

test("allows a request only when the configured Cloudflare binding allows it", async () => {
  const calls = [];
  const binding = { async limit(input) { calls.push(input); return { success: true }; } };
  assert.deepEqual(await enforceRateLimit(binding, "login:192.0.2.1"), { allowed: true });
  assert.deepEqual(calls, [{ key: "login:192.0.2.1" }]);
});

test("returns a denied decision when Cloudflare rate limit rejects the request", async () => {
  assert.deepEqual(await enforceRateLimit({ async limit() { return { success: false }; } }, "register:192.0.2.1"), { allowed: false });
});

test("fails closed when binding, key or provider response is invalid", async () => {
  await assert.rejects(enforceRateLimit(undefined, "login:x"), /not configured/);
  await assert.rejects(enforceRateLimit({ limit() {} }, ""), /Invalid rate-limit key/);
  await assert.rejects(enforceRateLimit({ async limit() { return {}; } }, "login:x"), /unavailable/);
});
