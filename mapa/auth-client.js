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

// Mismas reglas que valida el Worker (backend/lib/account-policy.js). El
// servidor sigue siendo la autoridad: acá solo se explica qué corregir.
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mensajes por campo. Un objeto vacío significa que se puede enviar. */
export function registrationErrors({ username = "", email = "", password = "", confirm = "", legalAccepted = false } = {}) {
  const errors = {}, user = String(username).trim().normalize("NFKC").toLowerCase(), mail = String(email).trim();
  if (!user) errors.username = "Elegí un usuario.";
  else if (user.includes("@")) errors.username = "Acá va un usuario, no tu correo. Por ejemplo: ana.perez";
  else if (/\s/.test(user)) errors.username = "El usuario no puede tener espacios. Probá con un punto: ana.perez";
  else if (/[^a-z0-9._-]/.test(user)) errors.username = "Usá solo letras sin tilde ni ñ, números, punto o guion.";
  else if (user.length < 3 || user.length > 24) errors.username = "El usuario tiene que tener entre 3 y 24 caracteres.";
  else if (!USERNAME_RE.test(user)) errors.username = "El usuario tiene que empezar con una letra o un número.";
  if (!mail) errors.email = "Escribí tu correo.";
  else if (mail.length > 254 || !EMAIL_RE.test(mail)) errors.email = "Revisá el correo: tiene que ser como nombre@gmail.com";
  if (password.length < 8) errors.password = "La contraseña tiene que tener al menos 8 caracteres.";
  else if (password.length > 128) errors.password = "La contraseña puede tener hasta 128 caracteres.";
  if (!confirm) errors.confirm = "Repetí la contraseña.";
  else if (confirm !== password) errors.confirm = "Las contraseñas no coinciden.";
  if (legalAccepted !== true) errors.legalAccepted = "Tenés que aceptar los Términos y condiciones y la Política de Privacidad.";
  return errors;
}

/** Explica la respuesta del servidor sin confirmar si un usuario o un correo existen. */
export function authErrorMessage(mode, error) {
  const status = error?.status;
  if (status === 429) return "Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (status >= 500) return "El servicio no responde en este momento. Probá de nuevo en unos minutos.";
  if (error instanceof TypeError) return "No pudimos conectarnos. Revisá tu conexión y probá de nuevo.";
  if (mode === "register" && status === 400) return "No pudimos crear la cuenta. Puede que ese usuario o ese correo ya estén en uso: probá con otro usuario o, si ya te registraste, ingresá.";
  if (mode === "login" && (status === 400 || status === 401)) return "Usuario o contraseña incorrectos, o falta verificar tu correo. Buscá el mensaje de verificación, también en spam.";
  return error?.message || "No se pudo completar la operación. Intentá nuevamente.";
}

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
    async getEpsRanking(uid){
      if(!uid||firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");
      const token=await currentIdToken();
      const result=await parseResponse(await fetchImpl(`${base}/v1/reto90/eps/ranking`,{method:"GET",mode:"cors",credentials:"omit",cache:"no-store",redirect:"error",headers:{Authorization:`Bearer ${token}`}}));
      if(firebaseAuth?.currentUser?.uid!==uid)throw Error("La sesión cambió.");return result;
    },
    async saveCurrentGoal(uid,{goal,revision,shareConsent}){return goalRequest(uid,{goal,revision,shareConsent});},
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
      const routes = { profile: 1, feed: 1, chispas: 1, post: 1, "post/delete": 1, comments: 1, "comments/edit": 1, "comments/delete": 1, photo: 1, face: 1, channel: 1, "channel/react": 1, fuerza: 1, report: 1, friends: 1, person: 1, relation: 1 };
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
