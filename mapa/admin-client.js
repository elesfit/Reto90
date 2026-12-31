const API_BASE = "https://api.elesfit.com.ar";
const REASON_MESSAGES = Object.freeze({
  "not-withdrawn": "La inscripción no está retirada",
  "account-suspended": "La cuenta está suspendida",
  "account-unavailable": "No se pudo verificar la cuenta",
  "missing-reason": "Falta el motivo",
  "invalid-reason": "Ingresá un motivo de 3 a 120 caracteres, sin datos de contacto.",
  "enrollment-changed": "La cuenta o la inscripción cambió. Volvé a buscarla.",
  "capacity-full": "No quedan cupos en ese precio. No se guardó el cambio.",
  "payment-order-exists": "Esta persona tiene una orden de pago de prueba con cupo reservado. Resolvela por ese camino; no se guardó el cambio.",
  "link-hold-exists": "Esta persona ya tiene un cupo reservado por link. Liberalo antes de reservar otro.",
  "link-hold-tier-mismatch": "El cupo reservado por link es de otro precio. Liberalo primero o aprobá con el precio del link.",
  "no-link-hold": "Esta persona no tiene un cupo reservado por link.",
  "not-pending": "La solicitud ya no está pendiente. Actualizá la lista.",
  "founder-closed": "La preventa fundador cerró el 18/1 a las 23:59. No se reservan links fundador; ofrecé el precio General.",
  "closing-too-early": "Todavía no hay semanas cerradas para calcular o revisar.",
  "publish-too-early": "La tabla provisional se puede publicar desde el día 98 de la edición (10/5 para la de febrero).",
  "closing-incomplete": "Faltan participantes o hay cambios sin calcular. Tocá Calcular y volvé a intentar.",
  "reviews-pending": "Quedan metas por decidir antes de publicar.",
  "not-approved": "La inscripción ya no está aprobada (puede que ya se haya retirado). Buscala de nuevo antes de seguir.",
});
async function parse(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true) {
    const error = new Error(response.status === 403
      ? "Esta cuenta no tiene permisos administrativos."
      : REASON_MESSAGES[data?.reason] || "No se pudo completar la operación. Intentá nuevamente.");
    if (Object.hasOwn(REASON_MESSAGES, data?.reason ?? "")) error.reason = data.reason;
    error.status = response.status;
    throw error;
  }
  return data;
}
export function createAdminClient({ firebaseAuth, fetchImpl = globalThis.fetch, apiBase = API_BASE } = {}) {
  const api = new URL(apiBase);
  if (api.protocol !== "https:" || !["api.elesfit.com.ar", "api-staging.elesfit.com.ar"].includes(api.hostname) ||
      api.pathname !== "/" || api.search || api.hash || api.username || api.password) {
    throw new Error("Invalid admin API origin");
  }
  const base = api.origin;
  async function token() {
    const user = firebaseAuth?.currentUser;
    if (!user || typeof user.getIdToken !== "function") throw new Error("Iniciá sesión para continuar.");
    return user.getIdToken();
  }
  async function request(path, method = "GET", body) {
    const idToken = await token();
    const headers = { Authorization: `Bearer ${idToken}` };
    const init = { method, mode: "cors", credentials: "omit", cache: "no-store", redirect: "error", headers };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }
    return parse(await fetchImpl(`${base}${path}`, init));
  }
  return Object.freeze({
    getEpsSourceQueue(username) {
      if(api.hostname!=="api-staging.elesfit.com.ar")throw new Error("Solo disponible en el ambiente de prueba.");
      return request(`/admin/eps/source-queue?${new URLSearchParams({username})}`);
    },
    publishDemo(body){return request("/admin/eps/demo-result","POST",body);},
    alerts(groupId,review) {
      const url = "/admin/eps/alerts?" + new URLSearchParams({groupId});
      return review ? request(url,"POST",review) : request(url);
    },
    getFollowup(groupId) { return request(`/admin/followup?${new URLSearchParams({ groupId })}`); },
    getClosing(groupId) { return request(`/admin/eps/closing?${new URLSearchParams({ groupId })}`); },
    prepareClosing(groupId, pageToken = "") { return request("/admin/eps/closing/prepare", "POST", { groupId, pageToken }); },
    saveClosingReview({ username, category, day, outcome, reason }) { return request("/admin/eps/closing/review", "POST", { username, category, day, outcome, reason }); },
    publishClosing(groupId, reason) { return request("/admin/eps/closing/publish", "POST", { groupId, reason }); },
    listCommunityReports() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/reports");
    },
    resolveCommunityReport(key, decision, reason) {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/resolve", "POST", { key, decision, reason });
    },
    listChannelMessages() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/channel");
    },
    publishChannelMessage(text, groupId = "") {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/channel", "POST", { text, groupId });
    },
    deleteChannelMessage(id) {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/channel-delete", "POST", { id });
    },
    listChanges(cursor="") {
      return request("/admin/changes"+(cursor?"?"+new URLSearchParams({cursor}):""));
    },
    listCommunityPhotos() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/photos");
    },
    getCommunityPhoto(post) {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request(`/admin/community/photo?${new URLSearchParams({ post })}`);
    },
    decideCommunityPhoto(post, decision, reason) {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/photo-decision", "POST", { post, decision, reason });
    },
    listWithdrawals({pageToken=""}={}) {
      if(api.hostname!=="api-staging.elesfit.com.ar")throw new Error("Solo disponible en el ambiente de prueba.");
      const query=new URLSearchParams();if(pageToken)query.set("pageToken",pageToken);
      return request(`/admin/withdrawals?${query}`);
    },
    listBetaSocialConsents() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/beta/social-consents");
    },
    getSandboxPaymentReadiness() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/payments/sandbox/readiness");
    },
    getCapacity() {
      return request("/admin/capacity");
    },
    listPending({ pageToken = "" } = {}) {
      const query = new URLSearchParams({ pageSize: "50" });
      if (pageToken) query.set("pageToken", pageToken);
      return request(`/admin/enrollments?${query}`);
    },
    approve(enrollmentId, groupId, tier) {
      if (!["founder", "normal"].includes(tier)) return Promise.reject(new Error("Elegí el precio pagado antes de aprobar."));
      return request("/admin/enrollments/approve", "POST", { enrollmentId, groupId, tier });
    },
    holdLink(enrollmentId, tier) {
      if (!["founder", "normal"].includes(tier)) return Promise.reject(new Error("Elegí el precio del link antes de reservar el cupo."));
      return request("/admin/enrollments/hold-link", "POST", { enrollmentId, tier });
    },
    releaseLink(enrollmentId) {
      return request("/admin/enrollments/release-link", "POST", { enrollmentId });
    },
    findEnrollment(username) {
      return request(`/admin/enrollments/lookup?${new URLSearchParams({ username })}`);
    },
    withdraw(enrollmentId, reason) {
      if (typeof reason !== "string" || reason.trim().length < 3) return Promise.reject(new Error("Ingresá el motivo del retiro (al menos 3 caracteres)."));
      return request("/admin/enrollments/withdraw", "POST", { enrollmentId, reason: reason.trim() });
    },
    async reinstate(enrollmentId, reason) {
      if (base !== "https://api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      const trimmed = typeof reason === "string" ? reason.trim() : "";
      if (!trimmed) throw new Error(REASON_MESSAGES["missing-reason"]);
      if (trimmed.length < 3 || trimmed.length > 120) throw new Error(REASON_MESSAGES["invalid-reason"]);
      return request("/admin/enrollments/reinstate", "POST", { enrollmentId, reason: trimmed });
    },
    reject(enrollmentId, reason) {
      return request("/admin/enrollments/reject", "POST", { enrollmentId, reason });
    },
    listAudit({ pageToken = "" } = {}) {
      const query = new URLSearchParams({ pageSize: "50" });
      if (pageToken) query.set("pageToken", pageToken);
      return request(`/admin/audit?${query}`);
    },
    suspend(username, reason) {
      return request("/admin/accounts/suspend", "POST", { username, reason });
    },
    activate(username, reason) {
      return request("/admin/accounts/activate", "POST", { username, reason });
    },
    saveRankingReview(review) {
      return request("/admin/ranking/review", "POST", review);
    },
    getRankingReview(username){return request(`/admin/ranking/review?${new URLSearchParams({username})}`);},
    changeEditionStatus(status, reason) {
      return request("/admin/edition/status", "POST", {status,reason});
    },
    getInitialControl(username){
      return request(`/admin/initial-control?${new URLSearchParams({username})}`);
    },
    async getInitialPhoto(username,pose){
      const result=await fetchImpl(`${base}/admin/initial-photo?${new URLSearchParams({username,pose})}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${await token()}`}});
      if(!result.ok||result.headers.get("Content-Type")!=="image/jpeg")throw Error("No hay una foto disponible o no se pudo autorizar la consulta.");return result.blob();
    },
  });
}
