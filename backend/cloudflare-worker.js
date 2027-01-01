import { featureEnabled, servedByDeployment } from "./lib/deployment.js";
import { dailyEnabled, refreshDaily } from "./lib/eps-daily.js";
/**
 * ELESFIT 90 API.
 * Routes are implemented but remain dormant until external secrets and
 * shared Cloudflare rate-limit bindings are configured. No deployment here.
 */
import { pushEnabled, sendDuePush } from "./lib/push-service.js";
import { retryErasures } from "./lib/delete-account.js";
import { queueRegistrationNotice } from "./lib/registration-notice.js";
import { buildServerErrorEvent, queueErrorAlert } from "./lib/error-notice.js";
import { handleApiRequest } from "./routes.js";
import { corsPreflight, jsonResponse } from "./lib/http-boundary.js";
import { purgeExpiredCommunityMembers, drainCommunityCleanup, purgeExpiredChispas } from "./lib/community-purge.js";

export default {
  async fetch(request, env, ctx) {
    const betaRaw = env?.ELESFIT_STAGING_BETA_END;
    if (betaRaw !== undefined && betaRaw !== null && String(betaRaw).trim() !== "" &&
        (env?.ELESFIT_ENVIRONMENT !== "staging" || env?.FIREBASE_PROJECT_ID !== "elesfit-90-staging")) {
      return new Response("Production configuration mismatch", { status: 503 });
    }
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
    let result;
    try {
      result = await handleApiRequest(request, env, ctx);
    } catch (error) {
      queueErrorAlert(env, ctx, buildServerErrorEvent({
        kind: "uncaught", route: url.pathname, method: request.method, status: 500, errorName: error?.name,
      }));
      return jsonResponse({ ok: false, error: "Internal server error" }, 500, origin);
    }
    if (result.status >= 500 && url.pathname !== "/v1/errors/report" && url.pathname !== "/health") {
      queueErrorAlert(env, ctx, buildServerErrorEvent({
        kind: "http-5xx", route: url.pathname, method: request.method, status: result.status, errorName: "HttpError",
      }));
    }
    if (url.protocol === "https:" && servedByDeployment(env, url.hostname) &&
        (url.pathname === "/auth/register" || url.pathname === "/auth/google/register") &&
        request.method === "POST" && result.status === 201) {
      queueRegistrationNotice(env, ctx);
    }
    return result;
  },
  // Tarea diaria: borrado definitivo de la comunidad a los 30 días de salir.
  // W0: explícitamente deshabilitada hasta la aprobación de W2 e IAM.
  async scheduled(_event, env, ctx) {
    if(_event?.cron==="0 9 * * *"){
      if(dailyEnabled(env))ctx.waitUntil(refreshDaily(env));
      return;
    }
    if(_event?.cron==="1 * * * *"){
      if(pushEnabled(env))ctx.waitUntil(sendDuePush(env));
      return;
    }
    if (!featureEnabled(env, "COMMUNITY_PURGE_ENABLED")) return;
    ctx.waitUntil(retryErasures(env).then(()=>purgeExpiredChispas(env)).then(()=>drainCommunityCleanup(env)).then(()=>purgeExpiredCommunityMembers(env)));
  },
};
