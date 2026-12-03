// Synthetic local fixture only. Never shipped to authenticated screens or used to grant access.
import {createTrackingPlan} from '../../backend/lib/eps-tracking.mjs';
import {personalReport} from '../../backend/lib/eps-evaluation.mjs';
import {adminReviewProjection} from '../../backend/lib/eps-final-review.mjs';
import {renderReviewPanel,renderPersonalReport} from './eps-review-panel.mjs';
const days=Array.from({length:90},(_,i)=>i+1),throughDay=30;
const goals=['sport','functional'].flatMap(category=>[30,60,90].map(day=>({category,day,goalRef:`${category}-${day}`,kind:'maintenance',approvedThroughDay:0,approvalRef:'demo',fullCriterionRef:'full',partialCriterionRef:'partial'})));
const plan=createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<3),goalRefs:Object.fromEntries(goals.map(g=>[`${g.category}:${g.day}`,g.goalRef]))});
const decisions=plan.filter(s=>s.day<=throughDay).map(s=>({...s,status:s.day===30&&s.category==='sport'?'pending':'verified',credit:s.day===30&&s.category==='sport'?0:1,revision:1,evidenceRef:`demo-${s.category}-${s.day}`}));
const observations=goals.filter(g=>g.day<=throughDay).map(g=>({...g,status:g.category==='sport'?'pending':'verified',outcome:'full',reviewerRef:'reviewer-demo',reason:'demo',evidenceRef:`demo-${g.category}-${g.day}`}));
const evaluations=[1,30].map(day=>({day,status:'verified',completed:true,reviewerRef:'reviewer-demo',evidenceRef:`demo-evaluation-${day}`}));
const evidence=decisions.map(d=>({ref:d.evidenceRef,day:d.day,category:d.category,scopeConfirmed:true,sourceConfirmed:true}));
const data={plan,decisions,throughDay,goals,observations,evaluations,evidence};
const root=document.getElementById('eps-dashboard');
const report=()=>renderPersonalReport(root,personalReport(data));
document.getElementById('report-view').addEventListener('click',report);
document.getElementById('review-view').addEventListener('click',()=>renderReviewPanel(root,adminReviewProjection(data)));
report();
