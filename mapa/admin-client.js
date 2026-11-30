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
export function createAdminClient({ firebaseAuth, fetchImpl = globalThis.fetch } = {}) {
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
    return parse(await fetchImpl(`${API_BASE}${path}`, init));
  }
  return Object.freeze({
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
  });
}
