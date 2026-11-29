/**
 * Small HTTP boundary helpers for future Worker routes.
 * These helpers do not implement rate limiting or authorization by themselves.
 */
export const MAX_JSON_BODY_BYTES = 16 * 1024;

export function jsonResponse(data, status = 200, origin = "") {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  if (origin === "https://elesfit.com.ar") {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export async function readJsonBody(request, maxBytes = MAX_JSON_BODY_BYTES) {
  const lengthHeader = request.headers.get("Content-Length");
  if (lengthHeader !== null) {
    if (!/^\\d+$/.test(lengthHeader) || Number(lengthHeader) > maxBytes) {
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

export function isAllowedOrigin(origin) {
  return origin === "https://elesfit.com.ar";
}
