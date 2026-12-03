// Pure preparation for W2's private, transactional review service.
// Context and evidence must be resolved by the authorized server. Nothing
// in this module grants permissions, persists, or issues official points.
import {resolveReviews} from './eps-review.mjs';
import {closureWindow} from './eps-release.mjs';
import {elapsedChallengeDays} from './eps-tracking.mjs';
const check=(ok,message)=>{if(!ok)throw Error(message);};
const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=160;
const same=(a,b)=>['editionId','cohortId','uid'].every(k=>a?.[k]===b?.[k]);
const key=s=>`${s.category}:${s.day}`;
const roles={submit:['participant','trusted-ingestion'],review:['reviewer']};

export function prepareReviewCommand({context,record,evidence,command,now}){
  const {editionId,cohortId,uid}=record??{};
  const scope={editionId,cohortId,uid};
  check(Object.values(scope).every(str)&&same(context,scope)&&str(context.actorRef)&&record.accountActive===true&&record.enrollmentApproved===true,'Review unavailable');
  check(command&&Object.hasOwn(roles,command.type)&&roles[command.type].includes(context.actorRole),'Invalid review role');
  check(context.actorRole!=='participant'||context.actorRef===uid,'Invalid submitter');
  check(context.actorRole!=='reviewer'||context.actorRef!==uid,'Independent reviewer required');
  const window=closureWindow({...scope,now});
  check(record.startDate==='2027-02-01'&&record.throughDay===elapsedChallengeDays(record.startDate,now),'Stale review cutoff');
  check(command.type==='submit'?(window.activityOpen||window.lateSubmissionOpen):(window.activityOpen||window.lateSubmissionOpen||['review','claims','final-review'].includes(window.phase)),'Review window closed');
  check(str(record.planRevision)&&str(record.snapshotRef)&&command.expectedPlanRevision===record.planRevision&&command.expectedSnapshotRef===record.snapshotRef,'Stale canonical snapshot');
  check(str(command.eventId)&&str(command.reason)&&Number.isInteger(command.expectedRevision)&&command.expectedRevision>=0,'Invalid command');
  const {decisions}=resolveReviews({scope,plan:record.plan,events:record.events,throughDay:record.throughDay});
  const slot=record.plan.find(s=>key(s)===key(command));
  check(slot&&slot.day<=record.throughDay,'Unknown or future slot');
  const prior=decisions.find(d=>key(d)===key(slot));
  check(command.expectedRevision===(prior?.revision??0),'Stale slot revision');
  check(!record.events.some(e=>e.eventId===command.eventId),'Duplicate event ID');
  check(evidence&&same(evidence,scope)&&key(evidence)===key(slot)&&str(evidence.ref)&&evidence.planRevision===record.planRevision,'Evidence scope mismatch');
  check(!record.events.some(e=>e.evidenceRef===evidence.ref&&key(e)!==key(slot)),'Evidence already assigned to another slot');
  const event={...scope,eventId:command.eventId,type:command.type,category:slot.category,day:slot.day,actorRole:context.actorRole,actorRef:context.actorRef,reason:command.reason,evidenceRef:evidence.ref,revision:command.expectedRevision+1,expectedRevision:command.expectedRevision,receivedAt:now.toISOString()};
  if(command.type==='submit'){
    check(evidence.current===true&&evidence.scopeConfirmed===true&&evidence.sourceConfirmed===true,'Evidence unavailable');
    check(!prior||prior.status!=='verified','Verified evidence requires review to change');
    if(prior?.status==='pending'&&prior.evidenceRef===evidence.ref)return {action:'no-change',official:false};
    event.status='pending';event.credit=0;
  }else{
    check(prior&&prior.evidenceRef===evidence.ref,'Review requires prior evidence');
    check(['confirm','partial','reject','reopen'].includes(command.verdict),'Invalid verdict');
    if(command.verdict==='confirm'||command.verdict==='partial'){
      check(evidence.current===true&&evidence.scopeConfirmed===true&&evidence.sourceConfirmed===true&&evidence.underReview!==true&&evidence.conflictingRecords!==true,'Evidence requires reconciliation');
      const rubric=['sport','functional'].includes(slot.category);
      check(command.verdict!=='partial'||rubric,'Partial credit not allowed');
      if(rubric)check(str(slot.goalRef)&&evidence.goalRef===slot.goalRef&&evidence.rubricOutcome===(command.verdict==='partial'?'partial':'full'),'Approved rubric required');
      if(slot.category==='evaluation')check(evidence.checklistComplete===true,'Evaluation checklist incomplete');
      event.status='verified';event.credit=command.verdict==='partial'?0.5:1;
    }else{event.status=command.verdict==='reject'?'rejected':'pending';event.credit=0;}
  }
  // Validate the proposed append against the same reducer before handing it
  // back to W2. Actual atomic compare-and-set remains the storage service's job.
  const next=resolveReviews({scope,plan:record.plan,events:[...record.events,event],throughDay:record.throughDay});
  return {action:'append',event,preconditions:{planRevision:record.planRevision,snapshotRef:record.snapshotRef,slotRevision:command.expectedRevision},snapshot:next.snapshot,official:false};
}
