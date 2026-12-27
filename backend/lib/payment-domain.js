/** Offline payment state contract for future provider adapters. No HTTP route,
 * credentials, external call, Firestore mutation or access activation exists.
 * Inputs MUST come from a trusted offer and authenticated provider API, not
 * a browser, checkout return URL or unverified webhook body.
 */
const PROVIDERS=new Set(["mercadopago","paypal","hotmart","playbilling"]);
const CURRENCIES=new Set(["ARS","USD","EUR"]);
const STATES=new Set(["pending","approved","rejected","cancelled","partially_refunded","refunded","chargeback"]);
const identifier=(v,label)=>{if(typeof v!=="string"||!/^[A-Za-z0-9_.:-]{1,160}$/.test(v))throw Error(`Invalid ${label}`);return v;};
const integer=(v,min,max,label)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(`Invalid ${label}`);return v;};
const timestamp=v=>{if(typeof v!=="string"||!/^[0-9]{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error("Invalid provider timestamp");return v;};

export function createSandboxOrder(offer){
  if(!offer||!PROVIDERS.has(offer.provider)||!CURRENCIES.has(offer.currency)||offer.environment!=="sandbox"||offer.service!=="reto90"||offer.editionId!=="ELESFIT_90"||!["ene27","abr27"].includes(offer.groupId)||typeof offer.uid!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(offer.uid))throw Error("Unsupported sandbox offer");
  return Object.freeze({orderId:identifier(offer.orderId,"order"),uid:identifier(offer.uid,"UID"),productId:identifier(offer.productId,"product"),offerVersion:identifier(offer.offerVersion,"offer version"),
    service:offer.service,editionId:offer.editionId,groupId:offer.groupId,provider:offer.provider,merchantId:identifier(offer.merchantId,"merchant"),environment:"sandbox",currency:offer.currency,
    amountMinor:integer(offer.amountMinor,1,Number.MAX_SAFE_INTEGER,"amount"),status:"pending",transactionId:null,providerUpdatedAt:null,refundedMinor:0,entitlementState:"held"});
}

/** Pure reconciliation plan. The eventual service must commit the order,
 * unique transaction index, enrollment transition and audit atomically.
 * This helper does not establish trust in the provider observation itself.
 */
export function planVerifiedPayment(order,observation){
  if(!order||order.environment!=="sandbox"||!STATES.has(order.status)||!['held','granted','revoked'].includes(order.entitlementState))throw Error("Invalid sandbox order");
  if(!observation||observation.environment!=="sandbox"||!STATES.has(observation.status))throw Error("Invalid observation");
  for(const key of ["orderId","provider","merchantId","environment","currency","amountMinor"])if(observation[key]!==order[key])throw Error(`Payment ${key} mismatch`);
  const transactionId=identifier(observation.transactionId,"transaction");
  if(order.transactionId!==null&&order.transactionId!==transactionId)throw Error("Order already bound to another transaction");
  const updatedAt=timestamp(observation.providerUpdatedAt),refunded=integer(observation.refundedMinor,0,order.amountMinor,"refund amount");
  const next=observation.status;
  if((next==="refunded"&&refunded!==order.amountMinor)||(next==="partially_refunded"&&(refunded===0||refunded===order.amountMinor))||(!["chargeback","refunded","partially_refunded"].includes(next)&&refunded!==0))throw Error("Inconsistent refund state");
  if(order.providerUpdatedAt){
    if(updatedAt<order.providerUpdatedAt)return {order,action:"none",outcome:"stale"};
    if(updatedAt===order.providerUpdatedAt){
      if(next===order.status&&refunded===order.refundedMinor&&transactionId===order.transactionId)return {order,action:"none",outcome:"duplicate"};
      return {order,action:"manual-review",outcome:"conflicting-observation"};
    }
  }
  const terminal=["rejected","cancelled","refunded","chargeback","partially_refunded"].includes(order.status);
  const terminalAllowed=next===order.status||(order.status==="partially_refunded"&&["refunded","chargeback"].includes(next));
  // Never allow a later positive status to revive a rejected, disputed or
  // refunded enrollment without a deliberate administrative reconciliation.
  if((terminal&&!terminalAllowed)||(order.status==="approved"&&["pending","rejected","cancelled"].includes(next))||refunded<order.refundedMinor)
    return {order,action:"manual-review",outcome:"inconsistent-transition"};
  let action="none",entitlementState=order.entitlementState;
  if(next==="approved"&&order.entitlementState==="held"&&!terminal){action="grant";entitlementState="granted";}
  if(["refunded","chargeback"].includes(next)&&order.entitlementState==="granted"){action="revoke";entitlementState="revoked";}
  if(next==="partially_refunded")action="manual-review";
  const updated=Object.freeze({...order,status:next,transactionId,providerUpdatedAt:updatedAt,refundedMinor:refunded,entitlementState});
  return {order:updated,action,outcome:"updated"};
}
