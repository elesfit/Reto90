// Work 3 integration boundary: deterministic projection over a canonical read
// performed by Work 2. No authentication, DB, networking, or writes here.
import {elapsedChallengeDays,trackingDashboard,provisionalRanking} from './eps-tracking.mjs';
import {resolveReviews,pointHistory} from './eps-review.mjs';
import {personalReport} from './eps-evaluation.mjs';
import {adminReviewProjection} from './eps-final-review.mjs';
import {achievementProjection} from './eps-experience.mjs';
export const PROJECTION_VERSION='eps-projection-v1';
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const text=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const sameScope=(a,b)=>a?.editionId===b?.editionId&&a?.cohortId===b?.cohortId&&a?.uid===b?.uid;
const arrays=['plan','events','goals','observations','evaluations','measurements','workouts','activity','evidence'];

// Must receive server-established context, never request body identity or roles.
// In addition to the precondition below Work 2 must authorize actual API reads.
function canonicalInput({context,record,now,mode}){
  check(context&&record&&text(context.editionId)&&text(context.cohortId)&&text(context.subjectUid)&&text(context.actorUid),'Invalid context');
  check(context.permission===(mode==='admin'?'eps:review':'eps:self')&&(mode==='admin'||context.actorUid===context.subjectUid),'Private projection unavailable');
  const scope={editionId:context.editionId,cohortId:context.cohortId,uid:context.subjectUid};
  check(sameScope(record,scope)&&record.accountActive===true&&record.enrollmentApproved===true,'Private projection unavailable');
  check(text(record.snapshotRef)&&text(record.planRevision),'Missing canonical revision');
  check(arrays.every(k=>Array.isArray(record[k])),'Incomplete canonical snapshot');
  const throughDay=elapsedChallengeDays(record.startDate,now);
  const civil=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  check(`${civil.year}-${civil.month}-${civil.day}`>=record.startDate,'Challenge not started');
  check(record.throughDay===throughDay,'Stale snapshot cutoff');
  const events=resolveReviews({scope,plan:record.plan,events:record.events,throughDay});
  return {input:{plan:record.plan,decisions:events.decisions,throughDay,goals:record.goals,observations:record.observations,evaluations:record.evaluations,measurements:record.measurements,workouts:record.workouts,activity:record.activity,evidence:record.evidence},scope};
}

export function participantProjection({context,record,now}){
  const {input}=canonicalInput({context,record,now,mode:'participant'});
  const dashboard=trackingDashboard({...input,today:Math.min(input.throughDay+1,90)});
  const report=personalReport(input);
  // Goal refs are internal even for self; renderer needs only category/status.
  report.goals=report.goals.map(({goalRef,...goal})=>goal);
  const achievement=achievementProjection(dashboard);
  return {version:PROJECTION_VERSION,official:false,dashboard,pointHistory:pointHistory(input),badges:achievement.badges,achievement,report};
}

export function administratorProjection({context,record,now}){
  const {input}=canonicalInput({context,record,now,mode:'admin'});
  return {version:PROJECTION_VERSION,official:false,review:adminReviewProjection(input)};
}

// Scope and consent come from W2's authorized roster, never from the UI.
// Construct each score from canonical evidence, not a supplied numeric EPS.
export function cohortProjection({context,records,now}){
  check(context?.permission==='eps:ranking'&&text(context.actorUid)&&text(context.editionId)&&text(context.cohortId)&&Array.isArray(records),'Ranking unavailable');
  const entries=[];
  for(const record of records){
    if(record.editionId!==context.editionId||record.cohortId!==context.cohortId)throw Error('Roster scope mismatch');
    if(record.accountActive!==true||record.enrollmentApproved!==true||record.rankingConsent!==true)continue;
    const {input}=canonicalInput({context:{...context,subjectUid:record.uid,permission:'eps:review'},record,now,mode:'admin'});
    entries.push({uid:record.uid,alias:record.alias,editionId:record.editionId,cohortId:record.cohortId,active:true,approved:true,consent:true,plan:input.plan,decisions:input.decisions,throughDay:input.throughDay});
  }
  return {version:PROJECTION_VERSION,...provisionalRanking({entries,editionId:context.editionId,cohortId:context.cohortId})};
}
