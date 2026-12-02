// Local-only synthetic fixture; never use this file for participant data.
import {createTrackingPlan,trackingDashboard,badgesFor} from '../../backend/lib/eps-tracking.mjs';
import {pointHistory} from '../../backend/lib/eps-review.mjs';
import {renderDashboard} from './eps-dashboard.mjs';
const days=Array.from({length:90},(_,i)=>i+1);
const plan=createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<3),deloadDays:[29,30,31]});
const throughDay=29;
const decisions=plan.filter(s=>s.day<=throughDay).map(s=>({...s,status:s.day===29&&s.category==='activity'?'pending':'verified',credit:s.day===29&&s.category==='activity'?0:1,revision:1,evidenceRef:`fixture-${s.category}-${s.day}`}));
const dashboard=trackingDashboard({plan,decisions,throughDay,today:30});
renderDashboard(document.getElementById('eps-dashboard'),{dashboard,pointHistory:pointHistory({plan,decisions,throughDay}),badges:badgesFor(dashboard)});
