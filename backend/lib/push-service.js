/**
 * Avisos con la app cerrada en iPhone (Web Push). Apagado salvo PUSH_ENABLED === "true" y la clave PUSH_VAPID_JWK.
 * El aviso viaja vacío: el texto lo arma el celular. Acá solo quedan la dirección de avisos y los horarios.
 * pushSubscriptions/{uid}: un celular por cuenta, el último que los prendió.
 */
import { authorizeParticipantEdition } from "./account-service.js";
import { featureEnabled } from "./deployment.js";
import { latestChannelMessage } from "./community-channel-service.js";
import { getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const COLLECTION = "pushSubscriptions", HORA = 36e5, TARDE = 3 * HORA, JUNTOS = 6;
// Solo los servicios de avisos de los navegadores: el Worker nunca llama a otra dirección.
const SERVICIOS = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
const defaults = {
  authorize: (env, token) => authorizeParticipantEdition(env, token, "ELESFIT_90"),
  getPrivateDocument, listPrivateDocuments, commitPrivateWrites, firestoreFields, latestChannelMessage,
  fetchImpl: (...a) => fetch(...a), now: () => Date.now(),
};
const fail = (status) => ({ ok: false, status });
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const texto = (v) => b64(new TextEncoder().encode(JSON.stringify(v)));
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function clave(env) {
  if (!featureEnabled(env, "PUSH_ENABLED")) return null;
  try {
    const j = JSON.parse(env.PUSH_VAPID_JWK); if (j.kty !== "EC" || j.crv !== "P-256" || !j.d) return null;
    const x = bytes(j.x), y = bytes(j.y); if (x.length !== 32 || y.length !== 32) return null;
    return { jwk: { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d }, publica: b64(new Uint8Array([4, ...x, ...y])) };
  } catch { return null; }
}
export const pushEnabled = (env) => clave(env) !== null;
export const pushKey = (env) => { const k = clave(env); return k ? { ok: true, clave: k.publica } : fail(404); };
export function pushPath(uid) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error("Invalid UID");
  return `${COLLECTION}/${uid}`;
}
export function validEndpoint(v) {
  if (typeof v !== "string" || v.length > 1000) return false;
  try { const u = new URL(v); return u.protocol === "https:" && !u.port && !u.username && !u.password && SERVICIOS.some((r) => r.test(u.hostname)); } catch { return false; }
}
function limpio(x, ahora) {
  if (!x || typeof x !== "object" || Object.keys(x).sort().join() !== "canal,endpoint,horas,visto") return null;
  if (!validEndpoint(x.endpoint) || typeof x.canal !== "boolean" || typeof x.visto !== "string" || !/^[A-Za-z0-9_-]{0,64}$/.test(x.visto)) return null;
  if (!Array.isArray(x.horas) || x.horas.length > 24 || !x.horas.every((h) => Number.isInteger(h) && h > ahora - 24 * HORA && h < ahora + 15 * 24 * HORA)) return null;
  return { ...x, horas: [...new Set(x.horas)].sort((a, b) => a - b) };
}
/** Guarda los horarios de este celular. Con { borrar: true } no queda nada. */
export async function savePush(env, token, input, { dependencies = {} } = {}) {
  if (!pushEnabled(env)) return fail(404);
  const deps = { ...defaults, ...dependencies }, access = await deps.authorize(env, token); if (!access.ok) return access;
  const path = pushPath(access.uid);
  if (input?.borrar === true && Object.keys(input).length === 1) return (await deps.commitPrivateWrites(env, [{ mode: "delete", path }])).committed ? { ok: true } : fail(409);
  const d = limpio(input, deps.now()); if (!d) return fail(400);
  const fields = deps.firestoreFields({ groupId: access.groupId, endpoint: d.endpoint, horas: JSON.stringify(d.horas), canal: d.canal, visto: d.visto, updatedAt: new Date(deps.now()) });
  for (let i = 0; i < 2; i++) {
    const previo = await deps.getPrivateDocument(env, path);
    if ((await deps.commitPrivateWrites(env, [previo ? { mode: "update", path, updateTime: previo.updateTime, fields } : { mode: "create", path, fields }])).committed) return { ok: true };
  }
  return fail(409);
}

async function firma(k, endpoint, ahora) {
  const cuerpo = `${texto({ typ: "JWT", alg: "ES256" })}.${texto({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 6 * 3600, sub: "https://elesfit.com.ar" })}`;
  const key = await crypto.subtle.importKey("jwk", k.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${cuerpo}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(cuerpo)))}, k=${k.publica}`;
}
/** Una vez por hora: avisa a quien le toca. Primero anota y después manda, para no repetir un aviso. */
export async function sendDuePush(env, { dependencies = {} } = {}) {
  const k = clave(env); if (!k) return { enviados: 0, borrados: 0 };
  const deps = { ...defaults, ...dependencies }, ahora = deps.now(), ultimos = new Map(), firmas = new Map(), total = { enviados: 0, borrados: 0 };
  const ultimo = async (grupo) => { if (!ultimos.has(grupo)) ultimos.set(grupo, await deps.latestChannelMessage(env, grupo).then((r) => r.ok ? r.id : "", () => "")); return ultimos.get(grupo); };
  const firmaDe = (endpoint) => { const o = new URL(endpoint).origin; if (!firmas.has(o)) firmas.set(o, firma(k, endpoint, ahora)); return firmas.get(o); };
  async function uno(doc) {
    const f = doc.fields || {}, path = `${COLLECTION}/${doc.name.split("/").pop()}`, endpoint = f.endpoint?.stringValue, visto = f.visto?.stringValue || "";
    if (!validEndpoint(endpoint)) return;
    let horas = []; try { horas = JSON.parse(f.horas?.stringValue || "[]"); } catch { /* ilegible: sin horarios */ }
    const vencidas = horas.filter((h) => h <= ahora), id = f.canal?.booleanValue === true ? await ultimo(f.groupId?.stringValue) : "", nuevo = !!id && id !== visto;
    if (!vencidas.length && !nuevo) return;
    const fields = deps.firestoreFields({ horas: JSON.stringify(horas.filter((h) => h > ahora)), ...(nuevo ? { visto: id } : {}) });
    if (!(await deps.commitPrivateWrites(env, [{ mode: "update", path, updateTime: doc.updateTime, fields }])).committed) return;
    // Sin «visto» todavía no se sabe qué leyó: se anota sin molestar. Un horario muy viejo tampoco avisa.
    if (!(nuevo && visto) && !vencidas.some((h) => h > ahora - TARDE)) return;
    const r = await deps.fetchImpl(endpoint, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(8000), headers: { Authorization: await firmaDe(endpoint), TTL: "10800", Urgency: "normal" } });
    if (r.status === 404 || r.status === 410) { if ((await deps.commitPrivateWrites(env, [{ mode: "delete", path }])).committed) total.borrados++; }
    else if (r.ok) total.enviados++; else console.warn("push", r.status);
  }
  let token = "";
  do {
    const page = await deps.listPrivateDocuments(env, COLLECTION, 100, token), docs = page.documents || [];
    for (let i = 0; i < docs.length; i += JUNTOS) await Promise.all(docs.slice(i, i + JUNTOS).map((d) => uno(d).catch(() => console.warn("push", "sin respuesta"))));
    token = page.nextPageToken || "";
  } while (token);
  return total;
}
