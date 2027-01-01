/**
 * Browser-side client for the ELESFIT 90 authentication API.
 *
 * This module deliberately does not persist credentials or tokens itself.
 * Firebase Auth owns the session persistence; the Worker remains the
 * authority for username lookup, account state, enrollment and edition access.
 */
const API_BASE = "https://api.elesfit.com.ar";
const EDITION_ID = "ELESFIT_90";
export const CURRENT_LEGAL_VERSION = "2026-12-e01-v1";

function normalizeApiBase(value) {
  const url = new URL(value || API_BASE);
  if (url.protocol !== "https:" || !["api.elesfit.com.ar", "api-staging.elesfit.com.ar"].includes(url.hostname) || url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error("Invalid authentication API origin");
  }
  return url.origin;
}

async function parseResponse(response) {
  let data;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok || !data || data.ok !== true) {
    const error = new Error("No se pudo completar la operación. Revisá los datos e intentá nuevamente.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export function createAuthClient({
  firebaseAuth,
  signInWithCustomToken,
  fetchImpl = globalThis.fetch,
  apiBase = API_BASE,
} = {}) {
  const base = normalizeApiBase(apiBase);
  if (typeof fetchImpl !== "function") throw new Error("Fetch is unavailable");

  async function post(path, body, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetchImpl(`${base}${path}`, {
      method: "POST", mode: "cors", credentials: "omit", cache: "no-store",
      redirect: "error", headers, body: JSON.stringify(body),
    });
    return parseResponse(response);
  }

  async function currentIdToken() {
    const user = firebaseAuth?.currentUser;
    if (!user || typeof user.getIdToken !== "function") throw new Error("Necesitás iniciar sesión.");
    return user.getIdToken();
  }

  async function orderRequest(uid,action){
    if(base!=="https://api-staging.elesfit.com.ar"||!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Pago de prueba no disponible.");
    const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    const path="/v1/reto90/payment/order"+(action==="reconcile"?"/reconcile":"");
    const result=action==="status"?await parseResponse(await fetchImpl(`${base}${path}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}})):await post(path,{},token);
    if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    if(result.checkoutUrl){const url=new URL(result.checkoutUrl);if(url.origin!=="https://www.mercadopago.com.ar"||url.pathname!=="/checkout/v1/redirect"||!/^ORDTST[A-Z0-9]{10,64}$/.test(url.searchParams.get("order_id")||"")||url.hash||url.username||url.password)throw Error("Enlace de prueba no válido.");}
    return result;
  }

  async function weeklyRequest(week, uid, body) {
    if(!Number.isInteger(week)||week<1||week>13||typeof uid!=="string"||!uid)throw Error("Sincronización no disponible.");
    const user=firebaseAuth?.currentUser;
    if(user?.uid!==uid)throw Error("La sesión cambió.");
    const token=await user.getIdToken();
    if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    const url=`/v1/reto90/weekly-progress?week=${week}`;
    const result=body===undefined?await parseResponse(await fetchImpl(`${base}${url}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}})):await post(url,body,token);
    if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    return result;
  }

  async function goalRequest(uid,body){
    if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Objetivo remoto no disponible.");
    const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    const path="/v1/reto90/current-goal";
    const result=body===undefined?await parseResponse(await fetchImpl(`${base}${path}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}})):await post(path,body,token);
    if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    return result;
  }
  async function assessmentRequest(day,uid,body){
    if(![1,30,60,90].includes(day)||!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Control remoto no disponible.");
    const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
    const path=`/v1/reto90/assessment?day=${day}`;
    const result=body===undefined?await parseResponse(await fetchImpl(`${base}${path}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}})):await post(path,body,token);
    if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");return result;
  }

  return Object.freeze({
    async getSandboxOrder(uid){return orderRequest(uid,"status");},
    async createSandboxOrder(uid){return orderRequest(uid,"create");},
    async reconcileSandboxOrder(uid){return orderRequest(uid,"reconcile");},
    async register({ username, email, password, legalAccepted, legalVersion = CURRENT_LEGAL_VERSION }) {
      if (typeof username !== "string" || typeof email !== "string" || typeof password !== "string") {
        throw new Error("Completá usuario, correo y contraseña.");
      }
      if (legalAccepted !== true || typeof legalVersion !== "string" || !legalVersion) {
        throw new Error("Tenés que aceptar los Términos y condiciones y la Política de Privacidad.");
      }
      return post("/auth/register", { username, email, password, legalAccepted: true, legalVersion });
    },

    async login({ username, password }) {
      if (!firebaseAuth || typeof signInWithCustomToken !== "function") {
        throw new Error("La autenticación de Firebase no está inicializada.");
      }
      const result = await post("/auth/login", { username, password });
      if (typeof result.customToken !== "string" || !result.customToken) {
        throw new Error("No se pudo iniciar sesión.");
      }
      // Firebase Auth persists the session according to its configured
      // persistence. The custom token is never written to local/session storage.
      await signInWithCustomToken(firebaseAuth, result.customToken);
      return { ok: true };
    },

    async recover(username) {
      if (typeof username !== "string") throw new Error("Ingresá tu usuario.");
      const result = await post("/auth/recovery", { username });
      return { ok: true, message: result.message };
    },

    async resendVerification({ username, password }) {
      await post("/auth/verification", { username, password });
      return { ok: true };
    },

    async getGoogleStatus() {
      if (base !== "https://api-staging.elesfit.com.ar") throw new Error("Acceso con Google disponible solo en prueba.");
      return post("/auth/google/status", {}, await currentIdToken());
    },

    async confirmGoogleLink({ password }) {
      if (base !== "https://api-staging.elesfit.com.ar") throw new Error("Acceso con Google disponible solo en prueba.");
      if (typeof password !== "string" || !password) throw new Error("Ingresá tu contraseña actual.");
      return post("/auth/google/confirm-link", { password }, await currentIdToken());
    },

    async registerGoogle({ username, legalAccepted, legalVersion = CURRENT_LEGAL_VERSION }) {
      if (base !== "https://api-staging.elesfit.com.ar") throw new Error("Acceso con Google disponible solo en prueba.");
      if (typeof username !== "string" || !username.trim()) throw new Error("Elegí un nombre de usuario.");
      if (legalAccepted !== true || typeof legalVersion !== "string" || !legalVersion) {
        throw new Error("Tenés que aceptar los Términos y condiciones y la Política de Privacidad.");
      }
      return post("/auth/google/register", { username: username.trim().toLowerCase(), legalAccepted: true, legalVersion }, await currentIdToken());
    },

    async authorizeEdition({ write = false } = {}) {
      const user = firebaseAuth?.currentUser;
      if (!user || typeof user.getIdToken !== "function") {
        throw new Error("Necesitás iniciar sesión.");
      }
      const idToken = await user.getIdToken();
      const result = await post("/edition/authorize", {}, idToken);
      if (result.authorized !== true || result.editionId !== EDITION_ID ||
          !["read-write", "read-only"].includes(result.access) ||
          !["ene27", "abr27"].includes(result.groupId)) {
        throw new Error("No se pudo validar el acceso a esta edición.");
      }
      if (write && result.access !== "read-write") {
        return { ok: false, access: "read-only", editionId: result.editionId, groupId: result.groupId };
      }
      return { ok: true, access: result.access, editionId: result.editionId, groupId: result.groupId };
    },

    async getPlatformAccess() {
      const token = await currentIdToken();
      const response = await fetchImpl(`${base}/v1/platform/access`, {
        method: "GET", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error",
        headers: { Authorization: `Bearer ${token}` },
      });
      return parseResponse(response);
    },
    async getBetaSocialConsent() {
      const token = await currentIdToken();
      const response = await fetchImpl(`${base}/v1/reto90/beta/social-consent`, {
        method: "GET", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error",
        headers: { Authorization: `Bearer ${token}` },
      });
      return parseResponse(response);
    },
    async setBetaSocialConsent(allow) {
      return post("/v1/reto90/beta/social-consent", { allow: allow === true }, await currentIdToken());
    },

    async getInitialControl(){
      const token=await currentIdToken();
      return parseResponse(await fetchImpl(`${base}/v1/reto90/initial-control`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
    },
    async saveInitialControl(data){
      return post("/v1/reto90/initial-control",data,await currentIdToken());
    },
    async getCurrentGoal(uid){return goalRequest(uid);},
    async getPrivateEps(uid){
      if(base!=="https://api-staging.elesfit.com.ar")throw Error("Solo disponible en el ambiente de prueba.");
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const result=await parseResponse(await fetchImpl(`${base}/v1/reto90/eps/self`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");return result;
    },
    // Tabla provisional del grupo: solo nombre elegido, puntaje y puesto.
    async demoResult(uid,seen=false){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid||base!=="https://api-staging.elesfit.com.ar")throw Error("Sesión no válida.");
      const token=await currentIdToken();
      const result=await parseResponse(await fetchImpl(base+"/v1/reto90/eps/demo-result",{
        method:seen?"POST":"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+token}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      return result;
    },
    async getEpsRanking(uid){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const token=await currentIdToken();
      const result=await parseResponse(await fetchImpl(`${base}/v1/reto90/eps/ranking`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");return result;
    },
    async saveCurrentGoal(uid,{goal,revision,shareConsent}){return goalRequest(uid,{goal,revision,shareConsent});},
    async changes(uid,body) {
      const token = await currentIdToken();
      if (!uid || firebaseAuth.currentUser?.uid !== uid) throw Error("La sesión cambió.");
      const path="/v1/reto90/changes";
      const result = body ? await post(path,body,token) : await parseResponse(await fetchImpl(base+path,{
        method:"GET",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:"Bearer "+token}
      }));
      if (firebaseAuth.currentUser?.uid !== uid) throw Error("La sesión cambió.");
      return result;
    },
    async deleteAccount(uid) {
      const token = await currentIdToken();
      if (!uid || firebaseAuth.currentUser?.uid !== uid) throw Error("La sesión cambió.");
      return post("/v1/account/delete",{confirm:"BORRAR"},token);
    },
    async getGuideState(uid){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Estado de guía no disponible.");
      const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const result=await parseResponse(await fetchImpl(`${base}/v1/reto90/guide-state`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      return result;
    },
    async saveGuideState(uid){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Estado de guía no disponible.");
      const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const result=await post("/v1/reto90/guide-state",{seen:true},token);
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      return result;
    },
    get apiBase(){return base;},
    // Regalos de Rafi y cofres abiertos: sin cuerpo los lee, con cuerpo los suma.
    async premios(uid,body){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Regalos no disponibles.");
      const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const result=body?await post("/v1/reto90/premios",body,token):await parseResponse(await fetchImpl(`${base}/v1/reto90/premios`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      return result;
    },
    // Horarios de los avisos de iPhone: el texto no sale del celular.
    async push(uid,body){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("Avisos no disponibles.");
      const token=await currentIdToken();if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      return post("/v1/reto90/push",body,token);
    },
    async getAssessment(day,uid){return assessmentRequest(day,uid);},
    async saveAssessment(day,uid,{data,revision,shareConsent}){return assessmentRequest(day,uid,{data,revision,shareConsent});},
    async getWeeklyProgress(week,uid){return weeklyRequest(week,uid);},
    async saveWeeklyProgress(week,uid,{data,revision}){return weeklyRequest(week,uid,{data,revision});},
    async shareInitialPhoto(pose,blob){
      if(!["fr","pe","es"].includes(pose)||blob?.type!=="image/jpeg"||blob.size>2*1024*1024)throw Error("La foto supera el límite de 2 MB o no es JPEG.");
      const token=await currentIdToken();return parseResponse(await fetchImpl(`${base}/v1/reto90/initial-photo?${new URLSearchParams({pose,consent:"true"})}`,{method:"POST",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`,"Content-Type":"image/jpeg"},body:blob}));
    },
    async removeInitialPhoto(pose,expectedUid){if(!["fr","pe","es"].includes(pose))throw Error("Foto no válida.");if(expectedUid!==undefined&&firebaseAuth?.currentUser?.uid!==expectedUid)throw Error("La sesión cambió.");const token=await currentIdToken();if(expectedUid!==undefined&&firebaseAuth?.currentUser?.uid!==expectedUid)throw Error("La sesión cambió.");const result=await post(`/v1/reto90/initial-photo/remove?${new URLSearchParams({pose})}`,{},token);if(expectedUid!==undefined&&firebaseAuth?.currentUser?.uid!==expectedUid)throw Error("La sesión cambió.");return result;},
    async getInitialPhoto(pose){const res=await fetchImpl(`${base}/v1/reto90/initial-photo?${new URLSearchParams({pose})}`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${await currentIdToken()}`}});if(!res.ok||res.headers.get("Content-Type")!=="image/jpeg")throw Error("No se encontró una foto compartida.");return res.blob();},

    // Comunidad del reto (muro, comentarios, fuerza, amigos). Todo pasa por el Worker.
    async community(action, { query = {}, body } = {}) {
      const routes = { profile: 1, feed: 1, chispas: 1, post: 1, "post/delete": 1, comments: 1, "comments/edit": 1, "comments/delete": 1, photo: 1, face: 1, channel: 1, "channel/react": 1, fuerza: 1, report: 1, friends: 1, person: 1, people: 1, premios: 1, relation: 1 };
      if (!Object.hasOwn(routes, action)) throw new Error("Acción inválida.");
      for (const value of Object.values(query)) if (!/^[A-Za-z0-9_-]{8,40}$/.test(String(value))) throw new Error("Dato inválido.");
      const qs = Object.keys(query).length ? `?${new URLSearchParams(query)}` : "";
      const token = await currentIdToken();
      if (body !== undefined) return post(`/v1/reto90/community/${action}${qs}`, body, token);
      return parseResponse(await fetchImpl(`${base}/v1/reto90/community/${action}${qs}`, { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error", headers: { Authorization: `Bearer ${token}` } }));
    },

    async setRankingConsent({ consent, displayName } = {}) {
      if (typeof consent !== "boolean") throw new Error("Consentimiento inválido.");
      const token = await currentIdToken();
      return post("/v1/ranking/consent", { consent, displayName }, token);
    },

    async syncRankingProgress(progress) {
      if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
        throw new Error("Progreso inválido.");
      }
      const token = await currentIdToken();
      return post("/v1/ranking/progress", progress, token);
    },

    async getRankingConsent() {
      const token = await currentIdToken();
      const response = await fetchImpl(`${base}/v1/ranking/consent`, {
        method: "GET", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error",
        headers: { Authorization: `Bearer ${token}` },
      });
      return parseResponse(response);
    },

    async getRankingLeaderboard() {
      const token = await currentIdToken();
      const response = await fetchImpl(`${base}/v1/ranking/leaderboard`, {
        method: "GET", mode: "cors", credentials: "omit", cache: "no-store", redirect: "error",
        headers: { Authorization: `Bearer ${token}` },
      });
      return parseResponse(response);
    },

    async signOut(signOutFunction) {
      if (!firebaseAuth || typeof signOutFunction !== "function") {
        throw new Error("La autenticación de Firebase no está inicializada.");
      }
      await signOutFunction(firebaseAuth);
    },
  });
}
