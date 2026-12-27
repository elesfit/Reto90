import test from "node:test";
import assert from "node:assert/strict";
import {createSandboxOrder,planVerifiedPayment} from "../lib/payment-domain.js";
const offer={environment:"sandbox",service:"reto90",editionId:"ELESFIT_90",groupId:"ene27",provider:"mercadopago",merchantId:"synthetic-merchant",orderId:"synthetic-order",uid:"synthetic-user",productId:"reto90-2027",offerVersion:"test-v1",amountMinor:100000,currency:"ARS"};
const observation={environment:"sandbox",provider:"mercadopago",merchantId:offer.merchantId,orderId:offer.orderId,transactionId:"synthetic-payment",amountMinor:offer.amountMinor,currency:"ARS",status:"approved",refundedMinor:0,providerUpdatedAt:"2026-12-01T03:00:00.000Z"};
test("sandbox order has no entitlement before independently verified provider observation",()=>{
  const order=createSandboxOrder(offer);assert.equal(order.entitlementState,"held");
  assert.throws(()=>createSandboxOrder({...offer,environment:"production"}));assert.throws(()=>createSandboxOrder({...offer,amountMinor:1.5}));
  const pending=planVerifiedPayment(order,{...observation,status:"pending"});assert.equal(pending.action,"none");assert.equal(pending.order.entitlementState,"held");
  const approved=planVerifiedPayment(pending.order,{...observation,providerUpdatedAt:"2026-12-01T03:01:00.000Z"});assert.equal(approved.action,"grant");assert.equal(approved.order.entitlementState,"granted");
});
test("reconciliation checks provider identity, merchant, reference, amount, currency and environment",()=>{
  const order=createSandboxOrder(offer);
  for(const [key,value] of Object.entries({provider:"paypal",merchantId:"different",orderId:"different",amountMinor:1,currency:"USD",environment:"production"}))assert.throws(()=>planVerifiedPayment(order,{...observation,[key]:value}),/mismatch|Invalid observation/);
  assert.throws(()=>planVerifiedPayment(order,{...observation,refundedMinor:1}),/refund/);
});
test("duplicate and older provider observations never repeat grant; conflicting transaction is rejected",()=>{
  const order=planVerifiedPayment(createSandboxOrder(offer),observation).order;
  assert.equal(planVerifiedPayment(order,observation).outcome,"duplicate");
  assert.equal(planVerifiedPayment(order,{...observation,providerUpdatedAt:"2026-12-01T02:59:00.000Z"}).outcome,"stale");
  assert.equal(planVerifiedPayment(order,{...observation,status:"pending"}).action,"manual-review");
  assert.throws(()=>planVerifiedPayment(order,{...observation,transactionId:"other-payment"}));
});
test("full refund and chargeback revoke; partial refund and later revival require manual review",()=>{
  const approved=planVerifiedPayment(createSandboxOrder(offer),observation).order;
  const newer="2026-12-01T04:00:00.000Z";
  const partial=planVerifiedPayment(approved,{...observation,status:"partially_refunded",refundedMinor:100,providerUpdatedAt:newer});assert.equal(partial.action,"manual-review");
  const refund=planVerifiedPayment(approved,{...observation,status:"refunded",refundedMinor:offer.amountMinor,providerUpdatedAt:newer});assert.equal(refund.action,"revoke");assert.equal(refund.order.entitlementState,"revoked");
  assert.equal(planVerifiedPayment(approved,{...observation,status:"chargeback",providerUpdatedAt:newer}).action,"revoke");
  assert.equal(planVerifiedPayment(refund.order,{...observation,providerUpdatedAt:"2026-12-01T05:00:00.000Z"}).action,"manual-review");
  const rejected=planVerifiedPayment(createSandboxOrder(offer),{...observation,status:"rejected"}).order;
  assert.equal(planVerifiedPayment(rejected,{...observation,status:"pending",providerUpdatedAt:newer}).outcome,"inconsistent-transition");
  assert.equal(planVerifiedPayment(rejected,{...observation,providerUpdatedAt:newer}).action,"manual-review");
});
