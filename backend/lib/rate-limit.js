/**
 * Fail-closed adapter for Cloudflare Rate Limiting bindings.
 * Bind separate namespaces for login, registration and password recovery.
 * Never replace this with isolate-local counters.
 */
export async function enforceRateLimit(binding, key) {
  if (!binding || typeof binding.limit !== "function") {
    throw new Error("Rate limiting is not configured");
  }
  if (typeof key !== "string" || key.length < 1 || key.length > 256) {
    throw new Error("Invalid rate-limit key");
  }
  const result = await binding.limit({ key });
  if (!result || typeof result.success !== "boolean") {
    throw new Error("Rate limiting is unavailable");
  }
  return { allowed: result.success };
}
