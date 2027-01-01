import { registerParticipant, loginWithUsername, requestPasswordReset, resendEmailVerification, authorizeParticipantEdition, getPlatformAccess } from "./lib/account-service.js";
import { CURRENT_LEGAL_VERSION } from "./lib/account-policy.js";
import { ownDemo, publishDemo } from "./lib/eps-demo-result.js";
import { afterSync, dailyEnabled, privateAlerts, readDaily } from "./lib/eps-daily.js";
import { setRankingConsent, getRankingConsent } from "./lib/ranking-service.js";
import { enforceRateLimit } from "./lib/rate-limit.js";
import { listAdminEnrollments, approveAdminEnrollmentWithCapacity, holdAdminEnrollmentLink, releaseAdminEnrollmentLink, findAdminEnrollmentByUsername, withdrawAdminEnrollment, reinstateAdminEnrollment, getAdminCapacity, rejectAdminEnrollment, changeAdminAccountStatus, listAdminAudit, changeEditionStatus, getAdminInitialControl, getAdminInitialPhoto } from "./lib/admin-service.js";
import { corsPreflight, jsonResponse, readJsonBody, readBearerToken, isAllowedOrigin } from "./lib/http-boundary.js";
import { getInitialControl, saveInitialControl } from "./lib/initial-control-service.js";
import { participantPhoto, initialPhotosEnabled } from "./lib/initial-photo-service.js";
import { readWeeklyProgress, writeWeeklyProgress } from "./lib/weekly-progress-service.js";
import { readCurrentGoal,saveCurrentGoal } from "./lib/current-goal-service.js";
import { ownChanges, listChanges } from "./lib/change-photos.js";
import { deleteOwnAccount, retryErasures } from "./lib/delete-account.js";
import { readGuideState, saveGuideState } from "./lib/guide-state-service.js";
import { readPremios, savePremios } from "./lib/premios-service.js";
import { pushEnabled, pushKey, savePush } from "./lib/push-service.js";
import { readAssessment,saveAssessment } from "./lib/assessment-service.js";
import { createSandboxRetoOrder,getSandboxRetoOrder,refreshSandboxRetoOrder,handleSandboxOrderWebhook } from "./lib/mercadopago-orders-service.js";
import { getAdminSandboxPaymentReadiness } from "./lib/admin-service.js";
import { readPrivateEps } from "./lib/eps-private-service.js";
import { productionOpen, servedByDeployment } from "./lib/deployment.js";
import { prepareClosing, readClosing, saveClosingReview, publishClosing, readClosingTable } from "./lib/eps-closing-service.js";
// Only known administrative errors may reach the panel.
const REINSTATEMENT_PATH = "/admin/enrollments/reinstate";
const REINSTATEMENT_ERRORS = Object.freeze({
  "not-withdrawn": "La inscripción no está retirada",
  "account-suspended": "La cuenta está suspendida",
  "account-unavailable": "No se pudo verificar la cuenta",
  "missing-reason": "Falta el motivo",
  "invalid-reason": "Ingresá un motivo de 3 a 120 caracteres, sin datos de contacto.",
  "enrollment-changed": "La cuenta o la inscripción cambió. Volvé a buscarla.",
});
const PUBLIC_CAPACITY_REASONS = Object.freeze(["capacity-full", "payment-order-exists", "link-hold-exists", "link-hold-tier-mismatch", "no-link-hold", "not-pending", "founder-closed", "not-approved"]);
import {readAdminEpsQueue} from "./lib/eps-admin-queue-service.js";
import { submitWithdrawal, withdrawalEnabled } from "./lib/withdrawal-service.js";
import { listAdminWithdrawals } from "./lib/admin-service.js";
import { listCommunityReports, resolveCommunityReport, listCommunityPhotos, readCommunityPhotoForReview, decideCommunityPhoto } from "./lib/community-admin-service.js";
import { getCommunityProfile, setCommunityProfile, setCommunityFace, readCommunityFace, readCommunityFeed, readCommunityChispas, createCommunityPost, deleteCommunityPost, readCommunityComments, addCommunityComment, editCommunityComment, deleteCommunityComment, setCommunityFuerza, setChannelReaction, readCommunityPhoto, reportCommunityContent, readCommunityFriends, readCommunityPerson, listCommunityPeople, changeCommunityRelation } from "./lib/community-service.js";
import { readFollowup } from "./lib/coach-followup.js";
import { setCommunityPrizes } from "./lib/community-prizes.js";
import { latestChannelMessage, readCommunityChannel, listChannelMessages, publishChannelMessage, deleteChannelMessage } from "./lib/community-channel-service.js";
import { validateClientErrorPayload, queueErrorAlert, recordAndAlertError } from "./lib/error-notice.js";
import { getBetaSocialConsent, setBetaSocialConsent, listAdminBetaSocialConsents } from "./lib/beta-consent-service.js";
import { getGoogleAuthStatus, confirmGoogleAccountLink, registerGoogleParticipant } from "./lib/google-account-service.js";

// Comunidad: ruta → [método, parámetros obligatorios de la URL, tamaño máximo del cuerpo, parámetros opcionales].
const COMMUNITY_ROUTES = {
  "profile:GET": [[], 0], "profile:POST": [[], 1024], "feed:GET": [[], 0, ["after"]], "chispas:GET": [[], 0],
  // Una publicación puede traer una foto JPEG en base64 (máximo 350 KB de imagen).
  "post:POST": [[], 480 * 1024], "post/delete:POST": [["post"], 64], "photo:GET": [["post"], 0], "face:POST": [[], 256 * 1024], "face:GET": [["who"], 0],
  "comments:GET": [["post"], 0], "comments:POST": [["post"], 2048], "comments/delete:POST": [["post", "comment"], 64],
  "comments/edit:POST": [["post", "comment"], 2048],
  "fuerza:POST": [["post"], 128], "channel:GET": [[], 0], "channel/react:POST": [["message"], 128], "report:POST": [[], 256], "friends:GET": [[], 0], "person:GET": [["who"], 0, ["after"]], "relation:POST": [[], 256], "people:POST": [[], 256], "premios:POST": [[], 128],
};
async function communityAction(env, token, action, q, body) {
  switch (action) {
    case "profile:GET": return getCommunityProfile(env, token);
    case "profile:POST": return setCommunityProfile(env, token, body);
    case "face:POST": return setCommunityFace(env, token, body);
    case "face:GET": return readCommunityFace(env, token, q.who);
    case "feed:GET": return readCommunityFeed(env, token, { after: q.after });
    case "chispas:GET": return readCommunityChispas(env, token);
    case "post:POST": return createCommunityPost(env, token, body);
    case "post/delete:POST": return deleteCommunityPost(env, token, q.post);
    case "photo:GET": return readCommunityPhoto(env, token, q.post);
    case "comments:GET": return readCommunityComments(env, token, q.post);
    case "comments:POST": return addCommunityComment(env, token, q.post, body);
    case "comments/edit:POST": return editCommunityComment(env, token, q.post, q.comment, body);
    case "comments/delete:POST": return deleteCommunityComment(env, token, q.post, q.comment);
    case "fuerza:POST": return setCommunityFuerza(env, token, q.post, body);
    case "channel:GET": return readCommunityChannel(env, token);
    case "channel/react:POST": return setChannelReaction(env, token, q.message, body);
    case "report:POST": return reportCommunityContent(env, token, body);
    case "person:GET": return readCommunityPerson(env, token, q.who, { after: q.after });
    case "friends:GET": return readCommunityFriends(env, token);
    case "people:POST": return listCommunityPeople(env, token, body);
    case "premios:POST": return setCommunityPrizes(env, token, body);
    case "relation:POST": return changeCommunityRelation(env, token, body);
  }
  return { ok: false, status: 404 };
}

const EDITION_ID = "ELESFIT_90";
const USERNAME_RE = /^[a-z0-9._-]{3,24}$/;

function response(data, status, origin) { return jsonResponse(data, status, origin); }
function validString(value, min, max) { return typeof value === "string" && value.length >= min && value.length <= max; }
async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function limitRequest(env, bindingName, purpose, request, identity = "") {
  const binding = env[bindingName];
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipKey = await digest(`${purpose}:ip:${ip}`);
  const ipResult = await enforceRateLimit(binding, ipKey);
  if (!ipResult.allowed) return false;
  if (identity) {
    const identityKey = await digest(`${purpose}:identity:${identity.toLowerCase()}`);
    const identityResult = await enforceRateLimit(binding, identityKey);
    if (!identityResult.allowed) return false;
  }
  return true;
}
function genericFailure(origin, status = 400) {
  return response({ ok: false, error: "Request could not be completed" }, status, origin);
}
function rateLimitUnavailable(origin) {
  return response({ ok: false, error: "Service temporarily unavailable" }, 503, origin);
}
function rateLimited(origin) {
  return response({ ok: false, error: "Too many requests" }, 429, origin);
}

// Las builds de prueba pueden no tener cron. Reanudar también con actividad
// autenticada, sin agregar trabajo al tiempo de respuesta del ingreso.
let nextRetry=0;
function retryInBackground(env,ctx) {
  if (!ctx?.waitUntil || Date.now()<nextRetry) return;
  nextRetry=Date.now()+60000;
  ctx.waitUntil(retryErasures(env).catch(()=>{}));
}

export async function handleApiRequest(request, env, ctx) {
  const origin = request.headers.get("Origin") || "";
  const requestUrl = new URL(request.url);
  const path = requestUrl.pathname;
  function updateDaily(token,result,source,duplicate=false){
    if(!dailyEnabled(env)||(!result.ok&&result.status!==409))return;
    // Un fallo de la proyección no invalida una sincronización ya confirmada.
    // La tabla siempre lee las fuentes actuales, incluso durante el recálculo.
    const task=afterSync(env,token,{source,duplicate,conflict:result.status===409})
      .catch(()=>console.warn("eps-daily-refresh-failed"));
    ctx?.waitUntil?.(task);
  }
  // Provider server-to-server notifications have no browser Origin. This
  // exception is restricted to the staging host, exact path, and POST.
  if(path==="/v1/payments/mercadopago/orders/webhook"&&request.method==="POST"){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging")return response({ok:false},404,"");
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","mp-orders-webhook",request);}catch{return rateLimitUnavailable("");}if(!allowed)return rateLimited("");
    try{const result=await handleSandboxOrderWebhook(env,request);return result.ok?response({ok:true},200,""):response({ok:false},result.status,"");}catch{return genericFailure("",503);}
  }
  // Lo consulta el teléfono con la app cerrada, sin navegador ni sesión: solo dice cuál es el último mensaje del canal.
  if(path==="/v1/reto90/avisos/ultimo"&&request.method==="GET"){
    if(!servedByDeployment(env,requestUrl.hostname)||!productionOpen(env,"community"))return response({ok:false},404,"");
    const params=[...requestUrl.searchParams];if(params.length!==1||params[0][0]!=="grupo")return genericFailure("",400);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","avisos-ultimo",request);}catch{return rateLimitUnavailable("");}if(!allowed)return rateLimited("");
    try{const result=await latestChannelMessage(env,params[0][1]);return result.ok?response(result,200,""):response({ok:false},result.status,"");}catch{return genericFailure("",503);}
  }
  const preflight = corsPreflight(request);
  if (preflight) return preflight;
  if (!isAllowedOrigin(origin)) return response({ ok: false, error: "Forbidden" }, 403, origin);

  if (path === "/v1/errors/report" && request.method === "POST") {
    if (requestUrl.search) return genericFailure(origin, 400);
    let allowed;
    try { allowed = await limitRequest(env, "EDITION_LIMITER", "error-report", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    let body;
    try { body = await readJsonBody(request, 1024); }
    catch { return genericFailure(origin, 400); }
    let event;
    try { event = validateClientErrorPayload(body); }
    catch { return genericFailure(origin, 400); }
    if (typeof ctx?.waitUntil === "function") queueErrorAlert(env, ctx, event);
    else { try { await recordAndAlertError(env, event); } catch {} }
    return response({ ok: true }, 202, origin);
  }

  if(path==="/admin/eps/source-queue"&&request.method==="GET"){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","eps-source-queue",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    const params=[...requestUrl.searchParams.entries()];if(params.length!==1||params[0][0]!=="username"||!USERNAME_RE.test(params[0][1].toLowerCase()))return genericFailure(origin,400);
    const result=await readAdminEpsQueue(env,token,params[0][1]);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
  }
  if (path === "/v1/reto90/withdrawal" && request.method === "POST") {
    if (requestUrl.hostname !== "api-staging.elesfit.com.ar" || !withdrawalEnabled(env)) return response({ok:false},503,origin);
    let allowed; try { allowed = await limitRequest(env,"REGISTER_LIMITER","withdrawal",request); } catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    let body; try { body = await readJsonBody(request,4096); } catch { return genericFailure(origin,400); }
    try { const result = await submitWithdrawal(env,body); return result.ok ? response(result,201,origin) : response({ok:false},result.status,origin); } catch { return genericFailure(origin,503); }
  }

  if (path === "/admin/withdrawals" && request.method === "GET") {
    if (requestUrl.hostname !== "api-staging.elesfit.com.ar" || !withdrawalEnabled(env)) return response({ok:false},503,origin);
    const token = readBearerToken(request); if (!token) return response({ok:false},401,origin);
    let allowed; try { allowed = await limitRequest(env,"ADMIN_LIMITER","withdrawal-inbox",request); } catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    const pageToken = requestUrl.searchParams.get("pageToken") || ""; if (pageToken.length > 2048) return genericFailure(origin,400);
    try { const result = await listAdminWithdrawals(env,token,{pageToken}); return result.ok ? response(result,200,origin) : response({ok:false},result.status,origin); } catch { return genericFailure(origin,503); }
  }

  if((path==="/admin/community/photos"&&request.method==="GET")||(path==="/admin/community/photo"&&request.method==="GET")||(path==="/admin/community/photo-decision"&&request.method==="POST")){
    if(!servedByDeployment(env,requestUrl.hostname)||!productionOpen(env,"community"))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-community",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    const params=[...requestUrl.searchParams.entries()];
    if(path==="/admin/community/photo"?(params.length!==1||params[0][0]!=="post"||!/^[A-Za-z0-9_-]{8,40}$/.test(params[0][1])):requestUrl.search)return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,512);}catch{return genericFailure(origin,400);}}
    try{const result=path==="/admin/community/photos"?await listCommunityPhotos(env,token):path==="/admin/community/photo"?await readCommunityPhotoForReview(env,token,params[0][1]):await decideCommunityPhoto(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}
    catch(error){return genericFailure(origin,/inválid/i.test(String(error?.message))?400:503);}
  }

  if((path==="/admin/community/channel"&&(request.method==="GET"||request.method==="POST"))||(path==="/admin/community/channel-delete"&&request.method==="POST")){
    if(!servedByDeployment(env,requestUrl.hostname)||!productionOpen(env,"community"))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-community",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,4096);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await listChannelMessages(env,token):path==="/admin/community/channel"?await publishChannelMessage(env,token,body):await deleteChannelMessage(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}
    catch(error){return genericFailure(origin,/inválid/i.test(String(error?.message))?400:503);}
  }

  if((path==="/admin/community/reports"&&request.method==="GET")||(path==="/admin/community/resolve"&&request.method==="POST")){
    if(!servedByDeployment(env,requestUrl.hostname)||!productionOpen(env,"community"))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-community",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,512);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await listCommunityReports(env,token):await resolveCommunityReport(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}
    catch(error){return genericFailure(origin,/inválid/i.test(String(error?.message))?400:503);}
  }

  if(path.startsWith("/v1/reto90/community/")){
    const action=path.slice("/v1/reto90/community/".length)+":"+request.method,spec=COMMUNITY_ROUTES[action];
    if(!spec)return response({ok:false},404,origin);
    if(!servedByDeployment(env,requestUrl.hostname)||!productionOpen(env,"community"))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","community-"+(request.method==="GET"?"read":"write"),request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    // Seguir y buscar tienen además su propio tope por sesión, para que nadie recorra la lista ni siga en masa.
    if(action==="people:POST"||action==="relation:POST"){try{allowed=await limitRequest(env,"ADMIN_LIMITER","community-"+action,request,token);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);}
    const [names,max,extra=[]]=spec,params=[...requestUrl.searchParams.entries()],q={};
    for(const [k,v] of params){if(!(names.includes(k)||extra.includes(k))||Object.hasOwn(q,k)||!/^[A-Za-z0-9_-]{8,40}$/.test(v))return genericFailure(origin,400);q[k]=v;}
    if(names.some(k=>!Object.hasOwn(q,k)))return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,Math.max(max,2));}catch{return genericFailure(origin,400);}}
    try{const result=await communityAction(env,token,action,q,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}
    catch(error){return genericFailure(origin,/inválid|requerido|permitido|contacto/i.test(String(error?.message))?400:503);}
  }

  // Cierre del ranking: el participante lee la tabla publicada; el resto es del entrenador.
  if(path==="/v1/reto90/eps/ranking"&&request.method==="GET"){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"RANKING_LIMITER","eps-ranking",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    try{const result=await (dailyEnabled(env)?readDaily:readClosingTable)(env,token);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }
  if((path==="/admin/eps/demo-result"&&request.method==="POST")||
    (path==="/v1/reto90/eps/demo-result"&&["GET","POST"].includes(request.method))){
    if(!dailyEnabled(env)||!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    const admin=path.startsWith("/admin/");
    try{if(!await limitRequest(env,admin?"ADMIN_LIMITER":"RANKING_LIMITER","eps-demo",request))return rateLimited(origin);}catch{return rateLimitUnavailable(origin);}
    let body;
    if(admin){try{body=await readJsonBody(request,1024);}catch{return genericFailure(origin,400);}}
    try{
      const result=admin?await publishDemo(env,token,body):await ownDemo(env,token,request.method==="POST");
      return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
    }catch{return genericFailure(origin,503);}
  }
  if(path==="/admin/followup"&&request.method==="GET"){
    if(!servedByDeployment(env,requestUrl.hostname)||!dailyEnabled(env))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    try{if(!await limitRequest(env,"ADMIN_LIMITER","followup",request))return rateLimited(origin);}catch{return rateLimitUnavailable(origin);}
    const params=[...requestUrl.searchParams];
    if(params.length!==1||params[0][0]!=="groupId")return genericFailure(origin,400);
    try{const result=await readFollowup(env,token,params[0][1]);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}
    catch{return genericFailure(origin,503);}
  }
  if(path==="/admin/eps/alerts"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname)||!dailyEnabled(env))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    try{if(!await limitRequest(env,"ADMIN_LIMITER","eps-alerts",request))return rateLimited(origin);}catch{return rateLimitUnavailable(origin);}
    const params=[...requestUrl.searchParams];
    if(params.length!==1||params[0][0]!=="groupId")return genericFailure(origin,400);
    let review;
    if(request.method==="POST"){try{review=await readJsonBody(request,2048);}catch{return genericFailure(origin,400);}}
    try{
      const result=await privateAlerts(env,token,params[0][1],review);
      return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
    }catch{return genericFailure(origin,503);}
  }
  const closingAction={"GET /admin/eps/closing":"read","POST /admin/eps/closing/prepare":"prepare","POST /admin/eps/closing/review":"review","POST /admin/eps/closing/publish":"publish"}[`${request.method} ${path}`];
  if(closingAction){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-eps-closing",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    const params=[...requestUrl.searchParams.entries()];
    if(closingAction==="read"?(params.length!==1||params[0][0]!=="groupId"):params.length)return genericFailure(origin,400);
    let body;if(closingAction!=="read"){try{body=await readJsonBody(request,4096);}catch{return genericFailure(origin,400);}}
    try{
      const result=closingAction==="read"?await readClosing(env,token,params[0][1]):closingAction==="prepare"?await prepareClosing(env,token,body):closingAction==="review"?await saveClosingReview(env,token,body):await publishClosing(env,token,body);
      return result.ok?response(result,200,origin):response({ok:false,...(result.reason?{reason:result.reason}:{})},result.status,origin);
    }catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/beta/social-consent"&&["GET","POST"].includes(request.method)){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","beta-social-consent",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,256);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await getBetaSocialConsent(env,token):await setBetaSocialConsent(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/admin/beta/social-consents"&&request.method==="GET"){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-beta-consents",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    try{const result=await listAdminBetaSocialConsents(env,token);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(["/auth/google/status","/auth/google/confirm-link","/auth/google/register"].includes(path)&&request.method==="POST"){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return response({ok:false},404,origin);
    if(requestUrl.search)return genericFailure(origin,400);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    const limiter=path==="/auth/google/register"?"REGISTER_LIMITER":"LOGIN_LIMITER";
    let allowed;try{allowed=await limitRequest(env,limiter,`google-${path.split("/").pop()}`,request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    let body;try{body=await readJsonBody(request,1024);}catch{return genericFailure(origin,400);}
    try{
      if(path==="/auth/google/status"){
        const result=await getGoogleAuthStatus(env,token);
        return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
      }
      if(path==="/auth/google/confirm-link"){
        if(!validString(body.password,1,128))return genericFailure(origin,400);
        const result=await confirmGoogleAccountLink(env,token,{password:body.password});
        return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
      }
      if(!validString(body.username,3,24)||!USERNAME_RE.test(body.username.toLowerCase()))return genericFailure(origin,400);
      if(body.legalAccepted!==true||body.legalVersion!==CURRENT_LEGAL_VERSION){
        return response({ok:false,error:"Request could not be completed",reason:"legal-acceptance-required"},400,origin);
      }
      const result=await registerGoogleParticipant(env,token,{username:body.username,legalAccepted:true,legalVersion:body.legalVersion},{editionId:EDITION_ID});
      return result.ok?response(result,201,origin):response({ok:false,...(result.reason?{reason:result.reason}:{})},result.status,origin);
    }catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/eps/self"&&request.method==="GET"){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging"||env?.FIREBASE_PROJECT_ID!=="elesfit-90-staging")return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","eps-self",request);}catch{return rateLimitUnavailable(origin);}
    if(!allowed)return rateLimited(origin);
    if(requestUrl.search)return genericFailure(origin,400);
    const result=await readPrivateEps(env,token);
    return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
  }

  if (path === "/admin/payments/sandbox/readiness" && request.method === "GET") {
    if (requestUrl.hostname !== "api-staging.elesfit.com.ar" || env?.ELESFIT_ENVIRONMENT !== "staging") return response({ok:false},404,origin);
    const token = readBearerToken(request); if (!token) return response({ok:false},401,origin);
    let allowed; try { allowed = await limitRequest(env,"ADMIN_LIMITER","mp-sandbox-readiness",request); } catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    try { const result = await getAdminSandboxPaymentReadiness(env,token); return result.ok ? response(result,200,origin) : response({ok:false},result.status,origin); } catch { return genericFailure(origin,503); }
  }

  if((path==="/v1/reto90/payment/order"&&["GET","POST"].includes(request.method))||(path==="/v1/reto90/payment/order/reconcile"&&request.method==="POST")){
    if(requestUrl.hostname!=="api-staging.elesfit.com.ar"||env?.ELESFIT_ENVIRONMENT!=="staging")return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","mp-orders-checkout",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(request.method==="POST"){try{const body=await readJsonBody(request,1024);if(Object.keys(body).length)return genericFailure(origin,400);}catch{return genericFailure(origin,400);}}
    try{const result=path.endsWith('/reconcile')?await refreshSandboxRetoOrder(env,token):request.method==="POST"?await createSandboxRetoOrder(env,token):await getSandboxRetoOrder(env,token);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/assessment"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","assessment",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    const days=requestUrl.searchParams.getAll("day");if(days.length!==1||! /^(?:1|30|60|90)$/.test(days[0]))return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,4096);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await readAssessment(env,token,Number(days[0])):await saveAssessment(env,token,Number(days[0]),body);
      if(request.method==="POST")updateDaily(token,result,"Control del día "+Number(days[0]),result.ok&&result.revision===body.revision);
      return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/current-goal"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","current-goal",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,1024);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await readCurrentGoal(env,token):await saveCurrentGoal(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if ((path === "/v1/reto90/changes" && ["GET","POST"].includes(request.method)) ||
      (path === "/admin/changes" && request.method === "GET")) {
    if (!servedByDeployment(env,requestUrl.hostname)) return response({ok:false},404,origin);
    const admin = path === "/admin/changes";
    const token = readBearerToken(request);
    if (!token) return response({ok:false},401,origin);
    if (requestUrl.search && (!admin || [...requestUrl.searchParams].length!==1 || !requestUrl.searchParams.has("cursor"))) return genericFailure(origin,400);
    let allowed;
    try { allowed = await limitRequest(env,admin?"ADMIN_LIMITER":"EDITION_LIMITER","changes",request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    let body;
    if (request.method==="POST") {
      try { body=await readJsonBody(request,441000); } catch { return genericFailure(origin,400); }
    }
    const result = admin ? await listChanges(env,token,requestUrl.searchParams.get("cursor")||"") : await ownChanges(env,token,body);
    return response(result,result.status||200,origin);
  }

  if (path === "/v1/account/delete" && request.method === "POST") {
    if (!servedByDeployment(env,requestUrl.hostname)) return response({ok:false},404,origin);
    if (requestUrl.search) return genericFailure(origin,400);
    const token = readBearerToken(request);
    if (!token) return response({ok:false},401,origin);
    let allowed;
    try { allowed = await limitRequest(env,"EDITION_LIMITER","erase-account",request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    let body;
    try { body = await readJsonBody(request,128); } catch { return genericFailure(origin,400); }
    const result = await deleteOwnAccount(env,token,body);
    if (result.pending) retryInBackground(env,ctx);
    return response(result,result.status || (result.pending ? 202 : 200),origin);
  }

  if(path==="/v1/reto90/guide-state"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    if(requestUrl.search)return genericFailure(origin,400);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","guide-state",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,256);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await readGuideState(env,token):await saveGuideState(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/premios"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname))return response({ok:false},404,origin);
    if(requestUrl.search)return genericFailure(origin,400);
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","premios",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,1024);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await readPremios(env,token):await savePremios(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  // Avisos de iPhone: sin cuerpo da la clave pública; con cuerpo guarda los horarios.
  if(path==="/v1/reto90/push"&&["GET","POST"].includes(request.method)){
    if(!servedByDeployment(env,requestUrl.hostname)||!pushEnabled(env))return response({ok:false},404,origin);
    if(requestUrl.search)return genericFailure(origin,400);
    const token=readBearerToken(request);if(request.method==="POST"&&!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","push",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    if(request.method==="GET")return response(pushKey(env),200,origin);
    let body;try{body=await readJsonBody(request,2048);}catch{return genericFailure(origin,400);}
    try{const result=await savePush(env,token,body);return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/weekly-progress"&&["GET","POST"].includes(request.method)){
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","weekly-progress",request);}catch{return rateLimitUnavailable(origin);}
    if(!allowed)return rateLimited(origin);
    const values=requestUrl.searchParams.getAll("week");
    if(values.length!==1||! /^(?:[1-9]|1[0-3])$/.test(values[0]))return genericFailure(origin,400);
    let body;if(request.method==="POST"){try{body=await readJsonBody(request,30*1024);}catch{return genericFailure(origin,400);}}
    try{const week=Number(values[0]);let duplicate=false;const result=request.method==="GET"?await readWeeklyProgress(env,token,week):await writeWeeklyProgress(env,token,week,body,{onDuplicate:()=>{duplicate=true}});
      if(request.method==="POST")updateDaily(token,result,"Semana "+week,duplicate);
      return result.ok?response(result,200,origin):response({ok:false},result.status,origin);}catch{return genericFailure(origin,503);}
  }

  if(path==="/v1/reto90/initial-control"&&["GET","POST"].includes(request.method)){
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","initial-control",request);}catch{return rateLimitUnavailable(origin);}
    if(!allowed)return rateLimited(origin);
    let body;
    if(request.method==="POST"){try{body=await readJsonBody(request);}catch{return genericFailure(origin,400);}}
    try{const result=request.method==="GET"?await getInitialControl(env,token):await saveInitialControl(env,token,body);return result.ok?response({...result,photosEnabled:initialPhotosEnabled(env)},200,origin):response({ok:false},result.status,origin);}
    catch{return genericFailure(origin,request.method==="GET"?503:400);}
  }
  if(["/v1/reto90/initial-photo","/v1/reto90/initial-photo/remove"].includes(path)&&["GET","POST"].includes(request.method)){
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"EDITION_LIMITER","initial-photo",request);}catch{return rateLimitUnavailable(origin);}if(!allowed)return rateLimited(origin);
    const action=path.endsWith("/remove")?(request.method==="POST"?"remove":null):request.method==="GET"?"read":"write";
    if(!action)return genericFailure(origin,400);
    try{const result=await participantPhoto(env,token,requestUrl.searchParams.get("pose"),{action,request,consent:requestUrl.searchParams.get("consent")==="true"});if(!result.ok)return response({ok:false},result.status,origin);
      if(action==="read"){const headers=response({},200,origin).headers;headers.set("Content-Type","image/jpeg");headers.set("Content-Disposition","attachment; filename=control-inicial.jpg");return new Response(result.body,{status:200,headers});}
      return response({ok:true},200,origin);
    }catch{return genericFailure(origin,400);}
  }
  if(["/admin/initial-control","/admin/initial-photo","/admin/ranking/review"].includes(path)&&request.method==="GET"){
    const token=readBearerToken(request);if(!token)return response({ok:false},401,origin);
    let allowed;try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-initial-control",request);}catch{return rateLimitUnavailable(origin);}
    if(!allowed)return rateLimited(origin);
    const username=requestUrl.searchParams.get("username")||"";
    if(!USERNAME_RE.test(username.toLowerCase()))return genericFailure(origin,400);
    if(path.endsWith("/ranking/review"))return rateLimitUnavailable(origin);
    try{const result=path.endsWith("/initial-photo")?await getAdminInitialPhoto(env,token,username,requestUrl.searchParams.get("pose")):await getAdminInitialControl(env,token,username);
      if(!result.ok)return response({ok:false},result.status,origin);
      if(path.endsWith("/initial-photo")){const headers=response({},200,origin).headers;headers.set("Content-Type","image/jpeg");headers.set("Content-Disposition","attachment; filename=control-inicial.jpg");return new Response(result.body,{status:200,headers});}
      return response(result,200,origin);
    }catch{return genericFailure(origin,503);}
  }

  if (request.method === "GET" && path === "/v1/platform/access") {
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    let allowed;
    try { allowed = await limitRequest(env, "EDITION_LIMITER", "platform-access", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    try {
      const result = await getPlatformAccess(env, token,{includeSecondEdition:requestUrl.hostname==="api-staging.elesfit.com.ar"});
      if (result.ok && servedByDeployment(env,requestUrl.hostname)) retryInBackground(env,ctx);
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/admin/enrollments") {
    let allowed;
    try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-read", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    const rawSize = requestUrl.searchParams.get("pageSize") || "50";
    if (!/^\d{1,2}$/.test(rawSize)) return genericFailure(origin, 400);
    const pageSize = Math.min(50, Math.max(1, Number(rawSize)));
    const pageToken = requestUrl.searchParams.get("pageToken") || "";
    if (pageToken.length > 2048) return genericFailure(origin, 400);
    try {
      const result = await listAdminEnrollments(env, token, { pageSize, pageToken });
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/admin/enrollments/lookup") {
    let allowed;
    try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-read", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    const username = requestUrl.searchParams.get("username") || "";
    if (!USERNAME_RE.test(username.toLowerCase())) return genericFailure(origin, 400);
    try {
      const result = await findAdminEnrollmentByUsername(env, token, username);
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/admin/capacity") {
    let allowed;
    try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-read", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    try {
      const result = await getAdminCapacity(env, token);
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/admin/audit") {
    let allowed;
    try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-audit", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    const rawSize = requestUrl.searchParams.get("pageSize") || "50";
    if (!/^\d{1,2}$/.test(rawSize)) return genericFailure(origin, 400);
    const pageSize = Math.min(50, Math.max(1, Number(rawSize)));
    const pageToken = requestUrl.searchParams.get("pageToken") || "";
    if (pageToken.length > 2048) return genericFailure(origin, 400);
    try {
      const result = await listAdminAudit(env, token, { pageSize, pageToken });
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/v1/ranking/consent") {
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    let allowed;
    try { allowed = await limitRequest(env, "RANKING_LIMITER", "ranking-read", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    try {
      const result = await getRankingConsent(env, token);
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    } catch { return genericFailure(origin, 503); }
  }

  if (request.method === "GET" && path === "/v1/ranking/leaderboard") {
    const token = readBearerToken(request);
    if (!token) return response({ ok: false }, 401, origin);
    let allowed;
    try { allowed = await limitRequest(env, "RANKING_LIMITER", "ranking-read", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!allowed) return rateLimited(origin);
    // Legacy 40/30/30 rankings must never be served during EPS cutover.
    return rateLimitUnavailable(origin);
  }

  if (request.method !== "POST") return response({ ok: false, error: "Not found" }, 404, origin);
  if (path === REINSTATEMENT_PATH && (env?.ELESFIT_ENVIRONMENT !== "staging" || !servedByDeployment(env, requestUrl.hostname))) {
    return response({ ok: false }, 404, origin);
  }
  if (![
    "/auth/register", "/auth/login", "/auth/recovery", "/auth/verification", "/edition/authorize",
    "/v1/ranking/consent", "/v1/ranking/progress",
    "/admin/enrollments/approve", "/admin/enrollments/reject",
    "/admin/enrollments/hold-link", "/admin/enrollments/release-link", "/admin/enrollments/withdraw", REINSTATEMENT_PATH,
    "/admin/accounts/suspend", "/admin/accounts/activate", "/admin/ranking/review", "/admin/edition/status",
  ].includes(path)) return response({ ok: false, error: "Not found" }, 404, origin);

  let body;
  try { body = await readJsonBody(request); }
  catch { return genericFailure(origin, 400); }

  try {
    if (path === "/auth/register") {
      if (!validString(body.username, 3, 24) || !validString(body.email, 5, 254) ||
          !validString(body.password, 8, 128) || !USERNAME_RE.test(body.username.toLowerCase())) {
        return genericFailure(origin, 400);
      }
      if (body.legalAccepted !== true || body.legalVersion !== CURRENT_LEGAL_VERSION) {
        return response({ ok: false, error: "Request could not be completed", reason: "legal-acceptance-required" }, 400, origin);
      }
      let allowed;
      try { allowed = await limitRequest(env, "REGISTER_LIMITER", "register", request, body.username); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      const result = await registerParticipant(env, {
        username: body.username, email: body.email, password: body.password,
        legalAccepted: body.legalAccepted, legalVersion: body.legalVersion,
      }, { editionId: EDITION_ID });
      return response(result, 201, origin);
    }

    if (path === "/auth/login") {
      if (!validString(body.username, 3, 24) || !validString(body.password, 1, 128)) return genericFailure(origin, 401);
      let allowed;
      try { allowed = await limitRequest(env, "LOGIN_LIMITER", "login", request, body.username); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      return response(await loginWithUsername(env, body.username, body.password), 200, origin);
    }

    if (path === "/auth/verification") {
      if (!validString(body.username, 3, 24) || !validString(body.password, 1, 128)) return genericFailure(origin, 400);
      let allowed;
      // Comparte el cupo de "login": este camino también prueba una contraseña.
      try { allowed = await limitRequest(env, "LOGIN_LIMITER", "login", request, body.username) &&
        await limitRequest(env, "RECOVERY_LIMITER", "verification", request, body.username); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      return response(await resendEmailVerification(env, body.username, body.password), 200, origin);
    }

    if (path === "/auth/recovery") {
      if (!validString(body.username, 3, 24)) return genericFailure(origin, 400);
      let allowed;
      try { allowed = await limitRequest(env, "RECOVERY_LIMITER", "recovery", request, body.username); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      return response(await requestPasswordReset(env, body.username), 200, origin);
    }

    const token = readBearerToken(request);
    if (!token) return response({ ok: false, authorized: false }, 401, origin);

    if(path==="/admin/edition/status"){
      let allowed;
      try{allowed=await limitRequest(env,"ADMIN_LIMITER","admin-edition-status",request);}catch{return rateLimitUnavailable(origin);}
      if(!allowed)return rateLimited(origin);
      if(!["upcoming","active","paused","finished"].includes(body.status)||!validString(body.reason,3,120))return genericFailure(origin,400);
      const result=await changeEditionStatus(env,token,body);
      return result.ok?response(result,200,origin):response({ok:false},result.status,origin);
    }

    if (path === "/admin/enrollments/approve" || path === "/admin/enrollments/reject") {
      let allowed;
      try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-write", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (!validString(body.enrollmentId, 1, 180)) return genericFailure(origin, 400);
      // E01 plan B: every administrator approval must name the verified price
      // tier and consume one seat; there is no tierless approval route.
      if (path.endsWith("/approve") && !["founder", "normal"].includes(body.tier)) return genericFailure(origin, 400);
      const result = path.endsWith("/approve")
        ? await approveAdminEnrollmentWithCapacity(env, token, body.enrollmentId, body.groupId, body.tier)
        : await rejectAdminEnrollment(env, token, body.enrollmentId, body.reason);
      return result.ok ? response(result, 200, origin) : response({ ok: false, ...(PUBLIC_CAPACITY_REASONS.includes(result.reason) ? { reason: result.reason } : {}) }, result.status, origin);
    }

    if (path === "/admin/enrollments/hold-link" || path === "/admin/enrollments/release-link") {
      let allowed;
      try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-write", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (!validString(body.enrollmentId, 1, 180)) return genericFailure(origin, 400);
      if (path.endsWith("/hold-link") && !["founder", "normal"].includes(body.tier)) return genericFailure(origin, 400);
      const result = path.endsWith("/hold-link")
        ? await holdAdminEnrollmentLink(env, token, body.enrollmentId, body.tier)
        : await releaseAdminEnrollmentLink(env, token, body.enrollmentId);
      return result.ok ? response(result, 200, origin) : response({ ok: false, ...(PUBLIC_CAPACITY_REASONS.includes(result.reason) ? { reason: result.reason } : {}) }, result.status, origin);
    }

    if (path === "/admin/enrollments/withdraw" || path === REINSTATEMENT_PATH) {
      let allowed;
      try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-write", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (path === REINSTATEMENT_PATH) {
        if (!validString(body.enrollmentId, 1, 180)) return genericFailure(origin, 400);
        const result = await reinstateAdminEnrollment(env, token, body.enrollmentId, body.reason);
        if (result.ok) return response(result, 200, origin);
        const error = REINSTATEMENT_ERRORS[result.reason];
        return response({ ok: false, ...(error ? { reason: result.reason, error } : {}) }, result.status, origin);
      }
      if (!validString(body.enrollmentId, 1, 180) || !validString(body.reason, 3, 120)) return genericFailure(origin, 400);
      const result = await withdrawAdminEnrollment(env, token, body.enrollmentId, body.reason);
      return result.ok ? response(result, 200, origin) : response({ ok: false, ...(PUBLIC_CAPACITY_REASONS.includes(result.reason) ? { reason: result.reason } : {}) }, result.status, origin);
    }

    if (path === "/admin/ranking/review") {
      let allowed;
      try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-ranking-review", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (!validString(body.username, 3, 24) || !validString(body.reason, 3, 120) ||
          typeof body.score !== "number" || !Number.isFinite(body.score) || body.score < 0 || body.score > 100 ||
          typeof body.strengthScore !== "number" || !Number.isFinite(body.strengthScore) ||
          body.strengthScore < 0 || body.strengthScore > 100 ||
          !Number.isInteger(body.completedControls) || body.completedControls < 0 || body.completedControls > 4) {
        return genericFailure(origin, 400);
      }
      return rateLimitUnavailable(origin);
    }

    if (path === "/admin/accounts/suspend" || path === "/admin/accounts/activate") {
      let allowed;
      try { allowed = await limitRequest(env, "ADMIN_LIMITER", "admin-account", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (!validString(body.username, 3, 24) || !validString(body.reason, 3, 120)) return genericFailure(origin, 400);
      const nextStatus = path.endsWith("/suspend") ? "suspended" : "active";
      const result = await changeAdminAccountStatus(env, token, body.username, nextStatus, body.reason);
      return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
    }

    if (path === "/v1/ranking/consent" || path === "/v1/ranking/progress") {
      let allowed;
      try { allowed = await limitRequest(env, "RANKING_LIMITER", "ranking", request); }
      catch { return rateLimitUnavailable(origin); }
      if (!allowed) return rateLimited(origin);
      if (path === "/v1/ranking/consent") {
        const result = await setRankingConsent(env, token, body.consent, body.displayName);
        if(result.ok)updateDaily(token,result,"Participación");
        return result.ok ? response(result, 200, origin) : response({ ok: false }, result.status, origin);
      }
      return rateLimitUnavailable(origin);
    }

    let editionAllowed;
    try { editionAllowed = await limitRequest(env, "EDITION_LIMITER", "edition-authorize", request); }
    catch { return rateLimitUnavailable(origin); }
    if (!editionAllowed) return rateLimited(origin);

    const readable = await authorizeParticipantEdition(env, token, EDITION_ID);
    if (!readable.ok) return response({ ok: false, authorized: false }, readable.status, origin);
    const writable = await authorizeParticipantEdition(env, token, EDITION_ID, { write: true });
    return response({
      ok: true, authorized: true, editionId: EDITION_ID, groupId: readable.groupId,
      access: writable.ok ? "read-write" : "read-only",
    }, 200, origin);
  } catch {
    if (path === "/auth/login") return genericFailure(origin, 401);
    if (path === "/auth/recovery") return response({ ok: true, message: "If the account exists, recovery instructions will be sent." }, 200, origin);
    return genericFailure(origin, 400);
  }
}
