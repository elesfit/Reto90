/**
 * HTTP boundary helpers used by the Worker routes.
 * These helpers do not implement rate limiting or authorization by themselves;
 * routes must apply their dedicated shared limiter and service authorization.
 */
export const MAX_JSON_BODY_BYTES = 16 * 1024;
export const ALLOWED_ORIGIN = "https://elesfit.com.ar";
const ALLOWED_METHODS = new Set(["GET", "POST", "OPTIONS"]);
const ALLOWED_HEADERS = new Set(["authorization", "content-type"]);

export function isAllowedOrigin(origin) {
  return origin === ALLOWED_ORIGIN;
}

export function jsonResponse(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (isAllowedOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

/**
 * Handle CORS preflight without reflecting arbitrary origins, methods or headers.
 * Returns null when the request is not an OPTIONS preflight.
 */
export function corsPreflight(request) {
  if (request.method !== "OPTIONS") return null;
  const origin = request.headers.get("Origin") || "";
  const method = (request.headers.get("Access-Control-Request-Method") || "").toUpperCase();
  const requestedHeaders = (request.headers.get("Access-Control-Request-Headers") || "")
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  const allowed = isAllowedOrigin(origin)
    && ALLOWED_METHODS.has(method)
    && requestedHeaders.every((header) => ALLOWED_HEADERS.has(header));
  if (!allowed) return new Response(null, { status: 403, headers: { "Cache-Control": "no-store" } });
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": method,
      "Access-Control-Allow-Headers": requestedHeaders.join(", "),
      "Access-Control-Max-Age": "600",
      "Vary": "Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
      "Cache-Control": "no-store",
    },
  });
}

export function assertJsonContentType(request) {
  const value = request.headers.get("Content-Type") || "";
  const mediaType = value.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") throw new Error("Content-Type must be application/json");
}

export async function readJsonBody(request, maxBytes = MAX_JSON_BODY_BYTES) {
  assertJsonContentType(request);
  const lengthHeader = request.headers.get("Content-Length");
  if (lengthHeader !== null) {
    if (!/^\d+$/.test(lengthHeader) || Number(lengthHeader) > maxBytes) {
      throw new Error("Request body too large");
    }
  }
  if (!request.body) throw new Error("Invalid JSON body");
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Request body too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let raw;
  try { raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error("Invalid JSON body"); }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Invalid JSON body");
    }
    return parsed;
  } catch {
    throw new Error("Invalid JSON body");
  }
}

export function readBearerToken(request) {
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._-]{100,10000})$/.exec(header);
  return match ? match[1] : null;
}
