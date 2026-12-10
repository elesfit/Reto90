// W3 private award delivery projection. No certificate issuance, shipment,
// public verification endpoint or external communication happens here.
import {monolitoProjection} from './eps-monolito.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const same=(a,b)=>['editionId','cohortId','uid'].every(k=>a?.[k]===b?.[k]);
export const E01_DELIVERY=Object.freeze({editionId:'ELESFIT_90',cohortId:'ene27',display:'2027 / E01',digitalFrom:'2027-05-24T03:00:00Z',shippingDetailsEnd:'2027-06-01T03:00:00Z',physicalDeadline:'2027-06-24T03:00:00Z'});
const FINAL=new Set(['finisher','champion','elite','top-05','transformation','discipline','resilience','companion']);
const PHYSICAL=new Set(['champion','elite','top-05']);
const CERTIFICATES=new Set(['finisher',...PHYSICAL]);

export function awardDeliveryWindow({editionId,cohortId,now}){
  check(editionId===E01_DELIVERY.editionId&&cohortId===E01_DELIVERY.cohortId&&now instanceof Date&&Number.isFinite(+now),'Award delivery calendar unavailable');
  const t=+now,c=E01_DELIVERY;
  return {edition:c.display,digitalAvailable:t>=Date.parse(c.digitalFrom),shippingDetailsWindow:t>=Date.parse(c.digitalFrom)&&t<Date.parse(c.shippingDetailsEnd),physicalDeadlinePassed:t>=Date.parse(c.physicalDeadline)};
}

// W2 resolves the current release, consent, reviewed grant and any issued
// receipt/certificate record. No raw shipping data or public identities here.
export function awardDeliveryProjection({context,record,now,grants=[],documents=[],fulfillment=[]}){
  const schedule=awardDeliveryWindow({...context,now});
  check(Array.isArray(documents)&&Array.isArray(fulfillment),'Invalid delivery records');
  const badge=monolitoProjection({context,record,now,grants});
  const active=new Map(grants.filter(g=>badge.badges.some(b=>b.id===g.assetId&&b.state==='earned')&&FINAL.has(g.assetId)).map(g=>[g.assetId,g]));
  const verified=(entry,grant)=>grant&&same(entry,record)&&entry.current===true&&entry.snapshotRef===record.snapshotRef&&entry.releaseRef===grant.releaseRef&&text(entry.approvalRef);
  const docs=new Map(),shipping=new Map();
  for(const d of documents){check(same(d,record)&&CERTIFICATES.has(d.assetId)&&!docs.has(d.assetId),'Invalid certificate scope');docs.set(d.assetId,d);}
  for(const f of fulfillment){check(same(f,record)&&PHYSICAL.has(f.assetId)&&!shipping.has(f.assetId),'Invalid fulfillment scope');shipping.set(f.assetId,f);}
  const digital=[],physical=[];
  for(const [id,grant] of active){
    if(!schedule.digitalAvailable)continue;
    const doc=docs.get(id);
    const issued=verified(doc,grant)&&doc.status==='issued'&&text(doc.certificateNumber)&&text(doc.documentRef);
    digital.push({assetId:id,certificate:CERTIFICATES.has(id)?{state:issued?'available':'pending-issuance',...(issued?{number:doc.certificateNumber}:{}),officiallyIssued:!!issued}:null});
    if(!PHYSICAL.has(id))continue;
    const f=shipping.get(id);
    const valid=verified(f,grant)&&f.catalogApproved===true;
    let state='pending-confirmation';
    if(valid){
      if(f.status==='delivered')state='delivered';
      else if(f.status==='dispatched')state='dispatched';
      else if(f.status==='details-received')state='preparing';
      else if(f.status==='awaiting-details')state=schedule.shippingDetailsWindow?'awaiting-details':'manual-follow-up';
      else if(f.status==='review')state='manual-follow-up';
    }
    physical.push({assetId:id,state,deadlinePassed:schedule.physicalDeadlinePassed});
  }
  return {version:'eps-award-delivery-v1',official:false,schedule,digital,physical};
}
