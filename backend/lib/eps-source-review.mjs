// W3: pure review preparation from W2's authorized snapshots. No events,
// credit, automated verification, persistence or client-facing permissions.
import {preliminarySourceProjection} from './eps-work2-source.mjs';
import {validateTrackingPlan} from './eps-tracking.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const key=(category,day)=>`${category}:${day}`;

// References are private routing metadata, not evidence IDs. Each source
// revision must be reread by W2 before creating an independent pending event.
export function sourceReviewQueue({scope,plan,planRevision,throughDay,observedThrough,weeks,assessments,goal}){
  check(['editionId','cohortId','uid'].every(k=>str(scope?.[k]))&&str(planRevision),'Invalid review scope');
  check(Number.isInteger(throughDay)&&throughDay>=0&&throughDay<=90&&Number.isInteger(observedThrough)&&observedThrough>=throughDay&&observedThrough<=Math.min(90,throughDay+1),'Invalid cutoff');
  validateTrackingPlan(plan);
  // A source that was not read is not the same as an explicitly absent
  // document. Require every opened week and assessment, including nulls.
  const expectedWeeks=Array.from({length:Math.ceil(observedThrough/7)},(_,i)=>i+1);
  const expectedAssessments=[[1,1],[30,29],[60,57],[90,85]].filter(([,opens])=>opens<=observedThrough).map(([day])=>day);
  check(Array.isArray(weeks)&&Array.isArray(assessments)&&JSON.stringify(weeks.map(w=>w.week).sort((a,b)=>a-b))===JSON.stringify(expectedWeeks)&&JSON.stringify(assessments.map(a=>a.milestone).sort((a,b)=>a-b))===JSON.stringify(expectedAssessments),'Incomplete source inventory');
  const slots=new Map(plan.map(s=>[key(s.category,s.day),s]));
  const source=preliminarySourceProjection({weeks,assessments,goal,observedThrough});
  const candidates=[];
  function add(category,day,sourceType,sourceRevision,locator,reason){
    if(day>throughDay)return; // the current open day is not consolidated
    const slot=slots.get(key(category,day));
    if(!slot)return; // optional or extra activity does not add opportunity
    candidates.push({category,day,sourceType,sourceRevision,locator,reason,planRevision,state:'needs-review',credit:0,verified:false});
  }
  for(const week of source.weeks){
    if(!week.present)continue;
    for(const session of week.training){
      if(session.occurredDay<=throughDay&&(session.declaredComplete===true||session.sets.some(s=>s.done)))add('training',session.day,'weekly',week.revision,`week-${week.week}/session-${session.slot}`,'SESSION_DECLARED');
    }
    for(const day of week.activity){
      if(day.steps!==null)add('activity',day.day,'weekly',week.revision,`week-${week.week}/day-${day.day}`,'ACTIVITY_DECLARED');
      // The generic habit field is not an approved discipline or recovery
      // rubric. Keep it informational and do not invent an attributable event.
    }
  }
  for(const assessment of source.assessments){
    if(assessment.present)add('evaluation',assessment.milestone,'assessment',assessment.revision,`assessment-${assessment.milestone}`,'CHECKLIST_REQUIRED');
  }
  candidates.sort((a,b)=>a.day-b.day||a.category.localeCompare(b.category));
  return {version:'eps-source-review-v1',official:false,scope:{editionId:scope.editionId,cohortId:scope.cohortId,uid:scope.uid},planRevision,throughDay,candidates,verifiedDecisions:[],rankingEligible:false};
}

// A previously linked review cannot follow a changing source silently. Compare
// only exact revision + locator; missing current evidence is not a rejection.
export function reconcileSourceLinks({queue,links}){
  check(queue?.version==='eps-source-review-v1'&&Array.isArray(queue.candidates)&&Array.isArray(links),'Invalid review queue');
  const map=new Map(queue.candidates.map(c=>[key(c.category,c.day),c]));
  const seen=new Set();
  return links.map(link=>{
    const k=key(link.category,link.day);
    check(!seen.has(k)&&str(link.sourceRevision)&&str(link.locator)&&str(link.planRevision)&&['editionId','cohortId','uid'].every(f=>str(queue.scope?.[f])&&link[f]===queue.scope[f])&&Number.isInteger(link.day)&&link.day>=1&&link.day<=90&&['training','activity','evaluation'].includes(link.category),'Invalid source link');seen.add(k);
    const current=map.get(k);
    const state=!current?'source-unavailable':current.sourceRevision!==link.sourceRevision||current.locator!==link.locator||current.planRevision!==link.planRevision?'revision-changed':'unchanged';
    return {category:link.category,day:link.day,state,requiresReview:state!=='unchanged',automaticCreditChange:false};
  });
}
