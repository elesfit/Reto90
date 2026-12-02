// EPS v1 candidate. Pure server-side calculation; never import into an untrusted write path.
export const VERSION = 'eps-v1-draft';
export const MAX = Object.freeze({ training:3000, discipline:2000, sport:1500, functional:1500, activity:1000, recovery:500, evaluation:500 });
export const CHECKPOINTS = Object.freeze([1,30,60,90]);
const categories = Object.keys(MAX);
const requireValue = (condition, message) => { if (!condition) throw new Error(message); };
const integer = (x,min,max) => Number.isInteger(x) && x >= min && x <= max;
const key = (s) => `${s.category}:${s.day}`;

// A server-approved full-edition plan, not a client-provided denominator.
// Each category has at most one opportunity per day. Recovery includes rest days.
export function buildPlan({trainingDays, activityDays, recoveryDays, sportDays=[30,60,90], functionalDays=[30,60,90]}) {
  const daily = Array.from({length:90},(_,i)=>i+1);
  const plans={training:trainingDays, discipline:daily, sport:sportDays, functional:functionalDays,
    activity:activityDays, recovery:recoveryDays, evaluation:CHECKPOINTS};
  const slots=[];
  for(const category of categories){
    const days=plans[category];
    requireValue(Array.isArray(days)&&days.length>0&&days.every(d=>integer(d,1,90))&&new Set(days).size===days.length, `Invalid ${category} plan`);
    for(const day of [...days].sort((a,b)=>a-b)) slots.push({category,day});
  }
  return slots;
}

// Decisions are authoritative, current server-reviewed records. Pending/rejected
// evidence does not accrue confirmed points. Each revision replaces its prior slot.
// A missing record scores zero. Partial rubric is allowed only for review categories.
export function scoreEPS({plan, decisions, throughDay}) {
  requireValue(integer(throughDay,0,90),'Invalid cutoff');
  requireValue(Array.isArray(plan)&&Array.isArray(decisions),'Invalid input');
  const slots=new Map();
  for(const s of plan){
    requireValue(categories.includes(s.category)&&integer(s.day,1,90)&&!slots.has(key(s)),'Invalid or duplicate slot');
    slots.set(key(s),s);
  }
  const counts=Object.fromEntries(categories.map(c=>[c,0]));
  const earned={...counts}, pending={...counts}, due={...counts};
  for(const s of slots.values()){counts[s.category]++;if(s.day<=throughDay)due[s.category]++;}
  requireValue(categories.every(c=>counts[c]>0),'Missing category');
  const seen=new Set();
  for(const d of decisions){
    const k=key(d);
    requireValue(slots.has(k)&&!seen.has(k)&&d.day<=throughDay,'Duplicate, unknown or future decision');seen.add(k);
    requireValue(['verified','pending','rejected'].includes(d.status),'Invalid decision status');
    requireValue(typeof d.evidenceRef==='string'&&d.evidenceRef.length>0&&Number.isInteger(d.revision)&&d.revision>0,'Missing audit metadata');
    const levels=['sport','functional'].includes(d.category)?[0,0.5,1]:[0,1];
    requireValue(levels.includes(d.credit),'Invalid credit');
    if(d.status==='verified') earned[d.category]+=d.credit;
    if(d.status==='pending') pending[d.category]++;
  }
  const breakdown={};
  for(const c of categories) breakdown[c]={points:Math.floor(MAX[c]*earned[c]/counts[c]),max:MAX[c],earned:earned[c],planned:counts[c],due:due[c],pending:pending[c]};
  const total=categories.reduce((n,c)=>n+breakdown[c].points,0);
  const criteriaMet=throughDay===90&&earned.training/counts.training>=0.8&&earned.evaluation===counts.evaluation;
  return {version:VERSION,throughDay,total,breakdown,criteriaMet,official:false};
}

// Published ranking remains blocked. Equal score, training and discipline share
// position; no arbitrary preference based on age, weight, speed or registration.
export function compareCandidates(a,b){
  return b.total-a.total || b.breakdown.training.points-a.breakdown.training.points || b.breakdown.discipline.points-a.breakdown.discipline.points;
}

export function missionsToday(plan, day, decisions=[]){
  requireValue(integer(day,1,90),'Invalid day');
  const byKey=new Map(decisions.map(d=>[key(d),d.status]));
  return plan.filter(s=>s.day===day).map(s=>({...s,status:byKey.get(key(s))??'todo'}));
}
