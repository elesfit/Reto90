// E01 proposed milestone rubric and approved community vote policy. These
// calculations produce candidates only; no award, score, or publication.
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
export const PROGRESS_RULE_REF='monolito-e01-period-adherence-v1';
export const COMPANION_RULE_REF='monolito-e01-companionship-v1';
const PERIODS=Object.freeze({'week-01':[1,7],'phase-01':[1,28],'phase-02':[29,56]});

// 80% of planned training AND 80% of daily discipline in the respective
// period, following the existing FINISHER adherence principle. Approved
// adaptations count like any other verified opportunity; no extra workload.
export function progressMilestoneCandidates(dashboard){
  check(Array.isArray(dashboard?.calendar)&&dashboard.calendar.length===90&&Number.isInteger(dashboard.snapshot?.throughDay),'Invalid canonical dashboard');
  return Object.entries(PERIODS).map(([id,[from,to]])=>{
    const days=dashboard.calendar.slice(from-1,to);
    const opportunities=category=>days.flatMap(d=>d.missions.filter(m=>m.category===category));
    const counts=category=>{const slots=opportunities(category);return {planned:slots.length,verified:slots.filter(m=>m.state==='verified'&&m.credit===1).length};};
    const training=counts('training'),discipline=counts('discipline');
    const complete=dashboard.snapshot.throughDay>=to;
    const qualifies=complete&&training.planned>0&&discipline.planned===to-from+1&&5*training.verified>=4*training.planned&&5*discipline.verified>=4*discipline.planned;
    return {id,from,to,ruleRef:PROGRESS_RULE_REF,complete,qualifies,training,discipline,official:false};
  });
}

// Community voting opens with the 18 April 19:00 AR meeting and closes at
// end of 25 April AR. Counts stay private; reasons are reviewed by humans.
export const COMPANION_WINDOW=Object.freeze({opens:'2027-04-18T22:00:00Z',closes:'2027-04-26T03:00:00Z'});
export function companionCandidates({editionId,cohortId,rosterRevision,roster,ballots,now}){
  check(editionId==='ELESFIT_90'&&cohortId==='ene27'&&text(rosterRevision)&&Array.isArray(roster)&&Array.isArray(ballots)&&now instanceof Date&&Number.isFinite(+now),'Invalid community scope');
  const participants=new Map();
  for(const p of roster){check(text(p.uid)&&!participants.has(p.uid)&&p.editionId===editionId&&p.cohortId===cohortId&&p.rosterRevision===rosterRevision,'Invalid roster');participants.set(p.uid,p);}
  const seen=new Set(),counts=new Map();let unresolved=0;
  for(const b of ballots){
    check(text(b.voterUid)&&!seen.has(b.voterUid)&&b.editionId===editionId&&b.cohortId===cohortId&&b.rosterRevision===rosterRevision,'Duplicate or mismatched ballot');seen.add(b.voterUid);
    const voter=participants.get(b.voterUid),nominee=participants.get(b.nomineeUid);
    check(voter&&nominee&&b.voterUid!==b.nomineeUid,'Invalid nomination');
    const time=Date.parse(b.receivedAt);
    check(Number.isFinite(time)&&time>=Date.parse(COMPANION_WINDOW.opens)&&time<Date.parse(COMPANION_WINDOW.closes)&&time<=+now,'Ballot outside voting window');
    check(['pending','accepted','rejected'].includes(b.review),'Unreviewed ballot status');
    if(b.review==='pending'){unresolved++;continue;}
    check(text(b.reviewRef),'Missing human review reference');
    if(b.review==='rejected')continue;
    if(voter.active!==true||voter.approved!==true||nominee.active!==true||nominee.approved!==true||nominee.nominationAllowed!==true)continue;
    counts.set(b.nomineeUid,(counts.get(b.nomineeUid)??0)+1);
  }
  const closed=+now>=Date.parse(COMPANION_WINDOW.closes);
  const maximum=Math.max(0,...counts.values());
  // no vote count, reason, voter identities, or public result in this output.
  const winners=closed&&unresolved===0&&maximum>0?[...counts].filter(([,n])=>n===maximum).map(([uid])=>uid).sort():[];
  return {ruleRef:COMPANION_RULE_REF,official:false,closed,reviewReady:closed&&unresolved===0,candidateUids:winners,bonusPoints:0};
}
