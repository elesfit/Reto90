/**
 * ELESFIT 90 API — Cloudflare Worker (scaffold)
 *
 * This is only a connectivity/CORS scaffold. It does NOT authenticate users,
 * read or write Firestore, approve enrollments, or authorize map access.
 * Do not treat /health as proof of participant access.
 */

const ALLOWED_ORIGINS = new Set([
  "https://elesfit.com.ar",
]);

function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(origin),
    },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      const headers = corsHeaders(origin);
      if (!headers["Access-Control-Allow-Origin"]) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json(
        { ok: true, service: "elesfit-90-api", stage: "scaffold" },
        200,
        origin
      );
    }

    return json({ error: "Not found" }, 404, origin);
  },
};
