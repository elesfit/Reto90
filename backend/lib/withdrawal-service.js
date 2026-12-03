import { commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

export const withdrawalEnabled = env => env?.ELESFIT_ENVIRONMENT === "staging" && env?.FIREBASE_PROJECT_ID === "elesfit-90-staging" && env?.WITHDRAWAL_FORM_ENABLED === "true";
export const WITHDRAWAL_COLLECTION = "withdrawalRequests";

export function validateWithdrawal(body, now = new Date()) {
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some(k => !["name","contact","paymentDate","reason"].includes(k))) throw Error("Invalid form");
  const clean = (v, min, max) => {
    if (typeof v !== "string" || v.length > max || /[\u0000-\u001f\u007f]/.test(v) || v.trim().length < min) throw Error("Invalid field");
    return v.trim();
  };
  const name = clean(body.name, 2, 100), contact = clean(body.contact, 5, 120), paymentDate = clean(body.paymentDate, 10, 10);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^\+?[\d ()-]{7,25}$/.test(contact)) throw Error("Invalid contact");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) throw Error("Invalid date");
  const date = new Date(paymentDate + "T00:00:00Z");
  if (!Number.isFinite(+date) || date.toISOString().slice(0,10) !== paymentDate || paymentDate > new Intl.DateTimeFormat("en-CA", { timeZone:"America/Argentina/Buenos_Aires", year:"numeric", month:"2-digit", day:"2-digit" }).format(now)) throw Error("Invalid date");
  return { name, contact, paymentDate, reason: clean(body.reason ?? "", 0, 500) };
}

// Acknowledgement only after persistence; no automatic refund or eligibility decision.
export async function submitWithdrawal(env, body, { commit = commitPrivateWrites, now = () => new Date(), uuid = () => crypto.randomUUID() } = {}) {
  if (!withdrawalEnabled(env)) return { ok:false, status:503 };
  const receivedAt = now(); let request;
  try { request = validateWithdrawal(body, receivedAt); } catch { return { ok:false, status:400 }; }
  const number = `EF-${uuid().toUpperCase()}`;
  const result = await commit(env, [{ mode:"create", path:`${WITHDRAWAL_COLLECTION}/${number}`, fields:firestoreFields({ ...request, number, status:"received", receivedAt, editionId:"ELESFIT_90" }) }]);
  return result.committed ? { ok:true, number } : { ok:false, status:503 };
}
