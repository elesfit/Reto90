import {scoreEPS,MAX} from './eps-policy.mjs';
import {provisionalRanking,validateTrackingPlan} from './eps-tracking.mjs';
const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const slotKey=x=>`${x.category}:${x.day}`;
const sameScope=(r,s)=>r.editionId===s.editionId&&r.cohortId===s.cohortId&&r.uid===s.uid;

// Pure reducer for an append-only, server-stamped audit log. It is NOT an
// authorization boundary: its caller must verify actor, scope and transaction.
// Revision one starts with submission; verified decisions come from review only.
export function resolveReviews({scope,plan,events,throughDay}){
  validateTrackingPlan(plan);
  check(['editionId','cohortId','uid'].every(k=>str(scope?.[k])),'Invalid scope');
  check(Number.isInteger(throughDay)&&throughDay>=0&&throughDay<=90&&Array.isArray(events),'Invalid cutoff');
  const slots=new Set(plan.map(slotKey));const bySlot=new Map(),eventIds=new Set();
  for(const e of events){
    check(sameScope(e,scope)&&str(e.eventId)&&!eventIds.has(e.eventId),'Invalid event scope or duplicate ID');eventIds.add(e.eventId);
    const k=slotKey(e);check(slots.has(k)&&e.day<=throughDay,'Unknown or future slot');
    const prev=bySlot.get(k);check(e.revision===(prev?.revision??0)+1&&e.expectedRevision===(prev?.revision??0),'Revision conflict');
    check(str(e.evidenceRef)&&str(e.actorRef)&&str(e.reason),'Missing audit metadata');
    if(e.type==='submit'){
      check(e.actorRole==='participant'||e.actorRole==='trusted-ingestion','Invalid submitter');
      check(!prev||prev.status!=='verified','Verified evidence requires review to change');
      check(e.status==='pending'&&e.credit===0,'Submission cannot award points');
    }else if(e.type==='review'){
      check(prev&&e.actorRole==='reviewer'&&e.evidenceRef===prev.evidenceRef,'Review requires submitted evidence');
      check(['verified','rejected','pending'].includes(e.status),'Invalid review status');
      check(e.status==='verified'||e.credit===0,'Unverified credit');
    }else throw new Error('Unknown event type');
    bySlot.set(k,{category:e.category,day:e.day,status:e.status,credit:e.credit,revision:e.revision,evidenceRef:e.evidenceRef});
  }
  const decisions=[...bySlot.values()];
  const snapshot=scoreEPS({plan,decisions,throughDay});
  return {decisions,snapshot};
}

// Day-level attribution sums exactly to the category totals; floor only cumulative
// credit, so no rounding drift or extra points from repeated events.
export function pointHistory({plan,decisions,throughDay}){
  const snapshot=scoreEPS({plan,decisions,throughDay});
  const totals=Object.fromEntries(Object.keys(MAX).map(c=>[c,0]));
  const entries=[];
  for(const d of [...decisions].sort((a,b)=>a.day-b.day||a.category.localeCompare(b.category))){
    const prev=totals[d.category];if(d.status==='verified')totals[d.category]+=d.credit;
    const max=MAX[d.category],n=snapshot.breakdown[d.category].planned;
    entries.push({day:d.day,category:d.category,state:d.status,points:Math.floor(max*totals[d.category]/n)-Math.floor(max*prev/n),revision:d.revision});
  }
  return {total:snapshot.total,entries};
}

// Private awards preview, not a public official ranking or commitment. Even a
// mathematically eligible score is not awarded until integration/governance gates.
export function awardsCandidates({entries,editionId,cohortId}){
  const qualified=entries.filter(e=>e.editionId===editionId&&e.cohortId===cohortId&&e.consent===true&&e.active===true&&e.approved===true&&e.throughDay===90&&e.finalReview===true&&e.unresolvedDisputes===0&&scoreEPS({plan:e.plan,decisions:e.decisions,throughDay:90}).criteriaMet);
  const ranking=provisionalRanking({entries:qualified,editionId,cohortId});
  const candidates=ranking.rows.map(r=>({alias:r.alias,rank:r.rank,recognitions:['FINISHER',...(r.rank===1?['CHAMPION']:r.rank<=3?['ELITE']:r.rank<=5?['TOP_5']:[])]}));
  const special=[];
  const reviewed=qualified.map(e=>({alias:e.alias,snapshot:scoreEPS({plan:e.plan,decisions:e.decisions,throughDay:90}),resilienceReviewed:e.resilienceReviewed===true}));
  for(const [recognition,category] of [['TRANSFORMATION','functional'],['DISCIPLINE','discipline']]){
    const best=Math.max(0,...reviewed.map(e=>e.snapshot.breakdown[category].points));
    if(best>0)for(const e of reviewed.filter(e=>e.snapshot.breakdown[category].points===best))special.push({alias:e.alias,recognition});
  }
  for(const e of reviewed.filter(e=>e.resilienceReviewed))special.push({alias:e.alias,recognition:'RESILIENCE'});
  return {official:false,publication:'blocked',candidates,special};
}

export function draftAwardsConfig({editionId,version,catalog=[]}){
  check(str(editionId)&&Number.isInteger(version)&&version>0&&Array.isArray(catalog),'Invalid award config');
  const kinds=['plaque','apparel','supplement-alternative','coaching','discount','certificate','badge','report'];
  check(catalog.every(c=>kinds.includes(c.kind)&&str(c.label)),'Invalid award category');
  return {editionId,version,status:'draft',public:false,catalog:catalog.map(c=>({kind:c.kind,label:c.label}))};
}
