// Commercial contract; amounts are ARS minor units. No production activation.
export const COMMERCIAL_TERMS=Object.freeze({editionId:'ELESFIT_90',startsAt:'2027-02-01T03:00:00Z',founder:Object.freeze({limit:30,amountMinor:3000000,opensAt:'2027-01-05T03:00:00Z',closesAt:'2027-01-19T03:00:00Z'}),normal:Object.freeze({limit:70,amountMinor:3900000,opensAt:'2027-01-19T03:00:00Z',closesAt:'2027-02-01T03:00:00Z'})});
export function commercialOffer(now,{founderEligible=false}={}){
  if(!Number.isFinite(now))throw Error('Invalid server time');
  for(const tier of ['founder','normal']){const term=COMMERCIAL_TERMS[tier];if(now>=Date.parse(term.opensAt)&&now<Date.parse(term.closesAt)){if(tier==='founder'&&founderEligible!==true)return null;return {tier,amountMinor:term.amountMinor,limit:term.limit};}}
  return null;
}
// Pure plan for a single revisioned counter document. Caller must commit the
// reservation, order, UID index and counter revision in one atomic commit.
// Pending/ambiguous provider outcomes keep their seat; no timer frees a seat.
export function planCapacity(counter,tier,transition){
  if(!['founder','normal'].includes(tier))throw Error('Invalid tier');
  const next={};for(const t of ['founder','normal']){const held=counter?.[`${t}Held`],sold=counter?.[`${t}Sold`];if(!Number.isSafeInteger(held)||!Number.isSafeInteger(sold)||held<0||sold<0||held+sold>COMMERCIAL_TERMS[t].limit)throw Error('Invalid capacity counter');next[`${t}Held`]=held;next[`${t}Sold`]=sold;}
  const h=`${tier}Held`,s=`${tier}Sold`;
  if(transition==='reserve'){if(next[h]+next[s]>=COMMERCIAL_TERMS[tier].limit)return null;next[h]++;}
  else if(transition==='confirm'){if(next[h]<1)throw Error('Missing hold');next[h]--;next[s]++;}
  else if(transition==='release-confirmed-unpaid'){if(next[h]<1)throw Error('Missing hold');next[h]--;}
  else throw Error('Unsupported capacity transition');
  return next;
}
// Read-only summary for operators; validates like planCapacity and fails closed.
export function capacitySummary(counter){
  const out={};
  for(const t of ['founder','normal']){const held=counter?.[`${t}Held`],sold=counter?.[`${t}Sold`],limit=COMMERCIAL_TERMS[t].limit;if(!Number.isSafeInteger(held)||!Number.isSafeInteger(sold)||held<0||sold<0||held+sold>limit)throw Error('Invalid capacity counter');out[t]={limit,held,sold,remaining:limit-held-sold};}
  return out;
}
