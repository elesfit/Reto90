// Synthetic local-only demo; not included in the production/staging application.
import {createTrackingPlan,trackingDashboard} from '../../backend/lib/eps-tracking.mjs';
import {achievementProjection,hallOfFameProjection} from '../../backend/lib/eps-experience.mjs';
import {renderAchievements} from './eps-achievements.mjs';
const days=Array.from({length:90},(_,i)=>i+1),throughDay=45;
const plan=createTrackingPlan({trainingDays:days.filter(d=>(d-1)%7<3)});
const decisions=plan.filter(s=>s.day<=throughDay).map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:`demo-${s.category}-${s.day}`}));
const dashboard=trackingDashboard({plan,decisions,throughDay,today:46});
renderAchievements(document.getElementById('eps-dashboard'),{achievement:achievementProjection(dashboard),hall:hallOfFameProjection({editionId:'demo',cohortId:'demo',release:null,entries:[]})});
