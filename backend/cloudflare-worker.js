/**
 * ELESFIT 90 API.
 * Routes are implemented but remain dormant until external secrets and
 * shared Cloudflare rate-limit bindings are configured. No deployment here.
 */
import { handleApiRequest } from "./routes.js";
import { corsPreflight, jsonResponse } from "./lib/http-boundary.js";
import { purgeExpiredCommunityMembers, drainCommunityCleanup } from "./lib/community-purge.js";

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
  // Tarea diaria: borrado definitivo de la comunidad a los 30 días de salir.
  // Como el resto de la comunidad, por ahora solo corre en staging.
  async scheduled(_event, env, ctx) {
    if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging") return;
    ctx.waitUntil(drainCommunityCleanup(env).then(()=>purgeExpiredCommunityMembers(env)));
  },
};
