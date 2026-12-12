import test from "node:test";
import assert from "node:assert/strict";
import { createSandboxOrder } from "../lib/payment-domain.js";
import { normalizeMercadoPagoSandboxPayment, planMercadoPagoSandboxReconciliation } from "../lib/mercadopago-sandbox.js";

const order=()=>createSandboxOrder({ orderId:"test-order",uid:"test-user",productId:"reto",offerVersion:"sandbox-v1",service:"reto90",editionId:"ELESFIT_90",groupId:"ene27",provider:"mercadopago",merchantId:"111",environment:"sandbox",currency:"ARS",amountMinor:123456 });
const response=(overrides={})=>({ id:222,collector_id:111,external_reference:"test-order",live_mode:false,currency_id:"ARS",transaction_amount:"1234.56",transaction_amount_refunded:0,status:"approved",status_detail:"accredited",date_last_updated:"2026-12-01T09:00:00-03:00",payer:{email:"not-retained@example.test"},card:{id:"not-retained"},...overrides });

test("Mercado Pago sandbox mapping is lossless for cents, converts timestamps and discards private fields",()=>{
  const normalized=normalizeMercadoPagoSandboxPayment(response(),"222");
  assert.equal(normalized.amountMinor,123456);
  assert.equal(normalized.providerUpdatedAt,"2026-12-01T12:00:00.000Z");
  assert.equal(normalized.merchantId,"111");
  assert.equal(normalized.transactionId,"222");
  assert.equal(normalized.status,"approved");
  assert.ok(!JSON.stringify(normalized).includes("not-retained"));
});

test("payment acceptance requires explicit sandbox, correct currency, exact ID and valid amounts",()=>{
  for(const bad of [{live_mode:true},{live_mode:undefined},{currency_id:"USD"},{id:333},{transaction_amount:"1.001"},{transaction_amount:-1},{transaction_amount_refunded:undefined},{collector_id:NaN},{date_last_updated:"bad"}]) assert.throws(()=>normalizeMercadoPagoSandboxPayment(response(bad),"222"));
});

test("approved response is reconciled only with the matching server order and merchant",()=>{
  const original=order();
  const accepted=planMercadoPagoSandboxReconciliation(original,response(),"222");
  assert.equal(accepted.action,"grant");
  assert.equal(original.entitlementState,"held");
  for(const bad of [{external_reference:"other"},{collector_id:333},{transaction_amount:"1234.55"}]) assert.throws(()=>planMercadoPagoSandboxReconciliation(original,response(bad),"222"));
  assert.equal(planMercadoPagoSandboxReconciliation(accepted.order,response(),"222").outcome,"duplicate");
});

test("pending, in-process and authorized are not grants; unrecognized approvals fail closed",()=>{
  for(const status of ["pending","in_process","authorized","rejected","cancelled"]) assert.equal(planMercadoPagoSandboxReconciliation(order(),response({status}),"222").action,"none");
  assert.throws(()=>normalizeMercadoPagoSandboxPayment(response({status_detail:"unknown"}),"222"));
  assert.throws(()=>normalizeMercadoPagoSandboxPayment(response({status:"unknown"}),"222"));
});

test("partial refunds need review; full refund and chargeback propose revocation",()=>{
  const paid=planMercadoPagoSandboxReconciliation(order(),response(),"222").order;
  const changed=overrides=>response({date_last_updated:"2026-12-01T12:01:00Z",...overrides});
  assert.equal(planMercadoPagoSandboxReconciliation(paid,changed({transaction_amount_refunded:"1.50"}),"222").action,"manual-review");
  assert.equal(planMercadoPagoSandboxReconciliation(paid,changed({status:"refunded",transaction_amount_refunded:"1234.56"}),"222").action,"revoke");
  assert.equal(planMercadoPagoSandboxReconciliation(paid,changed({status:"charged_back"}),"222").action,"revoke");
  assert.throws(()=>planMercadoPagoSandboxReconciliation(paid,changed({status:"refunded",transaction_amount_refunded:1}),"222"));
});
