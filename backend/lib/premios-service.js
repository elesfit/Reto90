/**
 * Regalos de Rafi y cofres ya abiertos, por participante.
 * editions/ELESFIT_90/participants/{uid}/privateProfile/premios-v1, solo desde el Worker.
 * Así no se pierden al cambiar de celular. Son adornos: no suman puntos ni entran al ranking.
 * Lo ganado solo se suma: un celular viejo no puede borrar lo que ya estaba.
 */
import { authorizeParticipantEdition } from "./account-service.js";
import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

const EDITION_ID = "ELESFIT_90";
const COFRES = [7, 30, 60, 90], PODIO = ["laurel", "corona"];
const PRENDAS = ["vincha", "gorra", "lentes", "panuelo", "auriculares", "anteojos", "casco", "gorro", "cabezal", "antiparras", "vikingo", "astronauta", ...PODIO];
const CAMPOS = ["abiertos", "podio", "diasPodio", "cofres", "puesto"];
const defaults = {
  authorize: (env, token) => authorizeParticipantEdition(env, token, EDITION_ID),
  getPrivateDocument, commitPrivateWrites, firestoreFields, now: () => Date.now(),
};
export function premiosPath(uid) {
  if (typeof uid !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error("Invalid UID");
  return `editions/${EDITION_ID}/participants/${uid}/privateProfile/premios-v1`;
}
const entre = (a, b) => (n) => Number.isInteger(n) && n >= a && n <= b;
const VALE = { abiertos: entre(1, 12), podio: (x) => PODIO.includes(x), diasPodio: entre(1, 90), cofres: (x) => COFRES.includes(x) };
const TOPE = { abiertos: 12, podio: 2, diasPodio: 90, cofres: 4 };
const unir = (campo, a, b) => [...new Set([...a, ...b])].sort(campo === "podio" ? (x, y) => PODIO.indexOf(x) - PODIO.indexOf(y) : (x, y) => x - y);

function limpio(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).sort().join() !== [...CAMPOS].sort().join()) return null;
  for (const [campo, vale] of Object.entries(VALE)) if (!Array.isArray(input[campo]) || input[campo].length > TOPE[campo] || !input[campo].every(vale)) return null;
  if (input.puesto !== null && !PRENDAS.includes(input.puesto)) return null;
  return Object.fromEntries(CAMPOS.map((c) => [c, input[c]]));
}
function view(doc) {
  let d = {}; try { d = JSON.parse(doc?.fields?.datos?.stringValue || "{}"); } catch { /* dato ilegible: como vacío */ }
  const lista = (c) => (Array.isArray(d[c]) ? d[c] : []).filter(VALE[c]);
  return { guardado: !!doc, ...Object.fromEntries(Object.keys(VALE).map((c) => [c, unir(c, lista(c), [])])), puesto: PRENDAS.includes(d.puesto) ? d.puesto : null };
}
export async function readPremios(env, token, { dependencies = {} } = {}) {
  const deps = { ...defaults, ...dependencies }, access = await deps.authorize(env, token);
  if (!access.ok) return access;
  return { ok: true, ...view(await deps.getPrivateDocument(env, premiosPath(access.uid))) };
}
export async function savePremios(env, token, input, { dependencies = {} } = {}) {
  const deps = { ...defaults, ...dependencies }, access = await deps.authorize(env, token);
  if (!access.ok) return access;
  const nuevo = limpio(input); if (!nuevo) return { ok: false, status: 400 };
  const path = premiosPath(access.uid);
  for (let intento = 0; intento < 2; intento++) {
    const previo = await deps.getPrivateDocument(env, path), antes = view(previo);
    const junto = { ...Object.fromEntries(Object.keys(VALE).map((c) => [c, unir(c, antes[c], nuevo[c])])), puesto: nuevo.puesto };
    if (previo && CAMPOS.every((c) => JSON.stringify(junto[c]) === JSON.stringify(antes[c]))) return { ok: true, guardado: true, ...junto };
    const fields = deps.firestoreFields({ schemaVersion: 1, groupId: access.groupId, datos: JSON.stringify(junto), updatedAt: new Date(deps.now()) });
    const r = await deps.commitPrivateWrites(env, [previo ? { mode: "update", path, updateTime: previo.updateTime, fields } : { mode: "create", path, fields }]);
    if (r?.committed) return { ok: true, guardado: true, ...junto };
  }
  return { ok: false, status: 409 };
}
