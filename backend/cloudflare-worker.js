/**
 * ELESFIT 90 API.
 * Routes are implemented but remain dormant until external secrets and
 * shared Cloudflare rate-limit bindings are configured. No deployment here.
 */
import { handleApiRequest } from "./routes.js";
import { corsPreflight, jsonResponse } from "./lib/http-boundary.js";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const preflight = corsPreflight(request);
    if (preflight) return preflight;
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return jsonResponse({
        ok: true, service: "elesfit-90-api",
        stage: "routes-implemented-not-configured",
      }, 200, origin);
    }
    return handleApiRequest(request, env);
  },
};
