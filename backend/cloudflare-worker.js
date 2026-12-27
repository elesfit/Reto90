/**
 * ELESFIT 90 API.
 * Routes are implemented but remain dormant until external secrets and
 * shared Cloudflare rate-limit bindings are configured. No deployment here.
 */
import { handleApiRequest } from "./routes.js";
import { corsPreflight, jsonResponse } from "./lib/http-boundary.js";
import { purgeExpiredCommunityMembers, drainCommunityCleanup, purgeExpiredChispas } from "./lib/community-purge.js";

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
  // W0: explícitamente deshabilitada hasta la aprobación de W2 e IAM.
  async scheduled(_event, env, ctx) {
    if (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging" || env?.COMMUNITY_PURGE_ENABLED !== "true") return;
    ctx.waitUntil(purgeExpiredChispas(env).then(()=>drainCommunityCleanup(env)).then(()=>purgeExpiredCommunityMembers(env)));
  },
};
