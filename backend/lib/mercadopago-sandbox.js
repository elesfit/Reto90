import { planVerifiedPayment } from "./payment-domain.js";

// Offline mapping for the first provider. Accept ONLY a response independently
// retrieved from the official payment API by a future authenticated adapter.
// This module has no network calls, credentials, route or enrollment mutation.
const numericId = value => {
  const str = typeof value === "number" && Number.isSafeInteger(value) ? String(value) : value;
  if (typeof str !== "string" || !/^[1-9]\d{0,19}$/.test(str)) throw new Error("Invalid Mercado Pago identifier");
  return str;
};
function minor(value) {
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
  if (typeof text !== "string" || text.length > 19 || !/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) throw new Error("Invalid Mercado Pago amount");
  const [whole, cents = ""] = text.split(".");
  const converted = BigInt(whole) * 100n + BigInt(cents.padEnd(2,"0"));
  if (converted > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Invalid Mercado Pago amount");
  return Number(converted);
}
function timestamp(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error("Invalid Mercado Pago timestamp");
  return new Date(value).toISOString();
}

export function normalizeMercadoPagoSandboxPayment(response, expectedPaymentId) {
  if (!response || response.live_mode !== false || response.currency_id !== "ARS") throw new Error("Only explicit Argentine sandbox payments are supported");
  const transactionId = numericId(response.id);
  if (transactionId !== numericId(expectedPaymentId)) throw new Error("Mercado Pago transaction ID mismatch");
  const amountMinor = minor(response.transaction_amount), refundedMinor = minor(response.transaction_amount_refunded);
  if (amountMinor < 1 || refundedMinor > amountMinor || typeof response.external_reference !== "string" || !/^[A-Za-z0-9_.:-]{1,160}$/.test(response.external_reference)) throw new Error("Invalid Mercado Pago payment reference or amount");
  let status;
  switch (response.status) {
    case "pending": case "in_process": case "authorized": status = "pending"; break;
    case "approved":
      if (refundedMinor > 0 && refundedMinor < amountMinor) status = "partially_refunded";
      else if (refundedMinor === 0 && response.status_detail === "accredited") status = "approved";
      else throw new Error("Ambiguous Mercado Pago approval");
      break;
    case "rejected": status = "rejected"; break;
    case "cancelled": status = "cancelled"; break;
    case "refunded": status = "refunded"; break;
    case "charged_back": status = "chargeback"; break;
    default: throw new Error("Unrecognized Mercado Pago status; review required");
  }
  // Do not retain payer, card, metadata, identification or raw provider payload.
  return Object.freeze({ orderId: response.external_reference, provider: "mercadopago", merchantId: numericId(response.collector_id), environment: "sandbox", currency: "ARS", amountMinor, refundedMinor, status, transactionId, providerUpdatedAt: timestamp(response.date_last_updated) });
}

export function planMercadoPagoSandboxReconciliation(order, response, expectedPaymentId) {
  return planVerifiedPayment(order, normalizeMercadoPagoSandboxPayment(response, expectedPaymentId));
}
