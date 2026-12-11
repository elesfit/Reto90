// W3: presentation contract for the 15 W0 MONOLITO RELIEVE assets.
// Server-authorized canonical records only. No award issuance or persistence.
import {participantProjection} from './eps-integration.mjs';
import {closureWindow} from './eps-release.mjs';
import {progressMilestoneCandidates,PROGRESS_RULE_REF,COMPANION_RULE_REF} from './eps-monolito-rules.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const MILESTONES=Object.freeze({'week-01':7,'phase-01':28,'phase-02':56,'day-01':1,'day-30':30,'day-60':60,'day-90':90});
const RECOGNITIONS=Object.freeze({FINISHER:'finisher',CHAMPION:'champion',ELITE:'elite',TOP_5:'top-05',TRANSFORMATION:'transformation',DISCIPLINE:'discipline',RESILIENCE:'resilience',COMPANION:'companion'});
const ids=Object.freeze([...Object.keys(MILESTONES),...Object.values(RECOGNITIONS)]);
export const MONOLITO_IDS=ids;

// A milestone can be ready for review but never becomes earned on calendar
// passage alone. Final recognitions require a current, approved release grant.
// W2 owns the authenticated grant store and reconciliation; no client flags.
export function monolitoProjection({context,record,now,grants=[]}){
  const window=closureWindow({...context,now});
  check(record?.startDate==='2027-02-01'&&Array.isArray(grants),'Invalid award scope');
  const projection=participantProjection({context,record,now});
  const {dashboard,report}=projection;
  const eligible=new Map();
  for(const candidate of progressMilestoneCandidates(dashboard))eligible.set(candidate.id,candidate.qualifies);
  for(const [id,day] of Object.entries(MILESTONES)){
    if(!id.startsWith('day-'))continue;
    const evaluation=report.evaluations.rows.find(r=>r.day===day);
    const mission=dashboard.calendar[day-1]?.missions.find(m=>m.category==='evaluation');
    eligible.set(id,day<=record.throughDay&&evaluation?.completed===true&&mission?.state==='verified'&&mission.credit===1);
  }
  eligible.set('finisher',report.completionCandidate===true);
  const seen=new Set(),earned=new Set();
  for(const grant of grants){
    check(grant&&ids.includes(grant.assetId)&&!seen.has(grant.assetId),'Invalid or duplicate grant');seen.add(grant.assetId);
    check(grant.editionId===record.editionId&&grant.cohortId===record.cohortId&&grant.uid===record.uid,'Grant scope mismatch');
    if(grant.current!==true||grant.approved!==true||grant.snapshotRef!==record.snapshotRef||!text(grant.approvalRef)||!text(grant.ruleRef))continue;
    const day=MILESTONES[grant.assetId];
    if(day){
      if(grant.kind!=='milestone'||record.throughDay<day)continue;
      if(eligible.get(grant.assetId)!==true)continue;
      if(!grant.assetId.startsWith('day-')&&grant.ruleRef!==PROGRESS_RULE_REF)continue;
      if(grant.criteriaConfirmed!==true)continue;
    }else{
      if(grant.kind!=='recognition'||grant.releaseCurrent!==true||grant.releaseStatus!=='published'||!text(grant.releaseRef)||!window.finalReviewWindowOpen)continue;
      if(grant.assetId==='finisher'&&eligible.get('finisher')!==true)continue;
      if(grant.assetId!=='finisher'&&grant.assetId!=='companion'&&record.rankingConsent!==true)continue;
      if(grant.assetId==='companion'&&(grant.communityConsent!==true||grant.ruleRef!==COMPANION_RULE_REF))continue;
      if(grant.criteriaConfirmed!==true)continue;
    }
    earned.add(grant.assetId);
  }
  return {version:'monolito-relieve-v1',edition:'2027-02',official:false,bonusPoints:0,badges:ids.map(id=>({id,state:earned.has(id)?'earned':eligible.get(id)===true?'pending':'locked',assetState:earned.has(id)?'earned':'locked'}))};
}
