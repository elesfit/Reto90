const API_BASE = "https://api.elesfit.com.ar";
async function parse(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.ok !== true) {
    const error = new Error(response.status === 403
      ? "Esta cuenta no tiene permisos administrativos."
      : "No se pudo completar la operación. Intentá nuevamente.");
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
    listCommunityReports() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/reports");
    },
    resolveCommunityReport(key, decision, reason) {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/community/resolve", "POST", { key, decision, reason });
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
    getSandboxPaymentReadiness() {
      if (api.hostname !== "api-staging.elesfit.com.ar") throw new Error("Solo disponible en el ambiente de prueba.");
      return request("/admin/payments/sandbox/readiness");
    },
    listPending({ pageToken = "" } = {}) {
      const query = new URLSearchParams({ pageSize: "50" });
      if (pageToken) query.set("pageToken", pageToken);
      return request(`/admin/enrollments?${query}`);
    },
    approve(enrollmentId, groupId) {
      return request("/admin/enrollments/approve", "POST", { enrollmentId, groupId });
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
