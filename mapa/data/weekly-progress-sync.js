import { validateProgress } from "./progress-repository.js";
import { DESAFIOS, planSemana } from "./racha.js";

// Training-only projection of the CURRENT authenticated map's data. This is a
// pure preparation step, not an importer, ranking source, or cloud write.
const ROUTINES = Object.freeze({ f1a: 5, f1b: 5, f2a: 6, f2b: 6, f3a: 6, f3b: 6, fc: 4 });
const WIRE = ["day","sessions","habits","loads","sessionModalities","sessionDays","trainingDays"];
const record = value => value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype;
const flag = value => value === 0 || value === 1 || typeof value === "boolean";
const strings = value => typeof value === "string" && value.length <= 200;
function requireValid(condition) { if (!condition) throw new Error("El progreso semanal requiere revisión."); }
function weekNumber(week) { requireValid(Number.isInteger(week) && week >= 1 && week <= 13); return week; }
export function weeklyProgressId(week) { return `week-${String(weekNumber(week)).padStart(2, "0")}`; }

// The optional fourth component distinguishes real sessions of the same
// routine within a week. Three-component legacy entries remain unassigned.
export function scheduledRoutine(week, slot) {
  weekNumber(week);
  if(!Number.isInteger(slot)||slot<0||slot>3)return null;
  if(week===13)return ["f3a","f3b",null,null][slot];
  const phase=week<=4?1:week<=8?2:3;
  if(slot===3)return phase===3?"fc":null;
  return `f${phase}${(week+slot)%2===1?"a":"b"}`;
}
export function parseTrainingKey(key) {
  const [routine,exercise,number,slot,...extra]=key.split("|");
  requireValid(!extra.length&&Object.hasOwn(ROUTINES,routine)&&/^\d$/.test(exercise)&&Number(exercise)<ROUTINES[routine]&&/^(?:[1-9]|1[0-3])$/.test(number));
  const week=Number(number);
  requireValid(slot===undefined||(/^[0-3]$/.test(slot)&&scheduledRoutine(week,Number(slot))===routine));
  return {routine,exercise:Number(exercise),week,slot:slot===undefined?null:Number(slot)};
}
// Never infer the modality of an already recorded legacy/unknown session.
export function hasSessionRecord(state,week,slot){
  const routine=scheduledRoutine(week,slot);if(routine===null)return false;
  return Boolean(state.w?.[week]?.s?.[slot]||[...Object.keys(state.L??{}),...Object.keys(state.sets??{})].some(key=>{const parsed=parseTrainingKey(key);return parsed.week===week&&(parsed.slot===slot||parsed.slot===null&&parsed.routine===routine);}));
}
export function captureSessionModality(state,week,slot,modality){
  requireValid(["gym","casa"].includes(modality)&&scheduledRoutine(week,slot)!==null&&record(state?.w?.[week]));
  const w=state.w[week];if(w.sessionModalities?.[slot])return w.sessionModalities[slot];
  if(hasSessionRecord(state,week,slot))return null;
  w.sessionModalities??=[null,null,null,null];w.sessionModalities[slot]=modality;return modality;
}
const STEP_SOURCES=new Set([null,"manual","web-motion","android-sensor","legacy"]);
// A daily total is a replacement, never the sum of independently measured sources.
export function recordDailySteps(weekState,index,count,source){
  requireValid(record(weekState)&&Number.isInteger(index)&&index>=0&&index<7&&Array.isArray(weekState.p)&&weekState.p.length===7&&Number.isInteger(count)&&count>=0&&count<=99999&&STEP_SOURCES.has(source)&&(source!==null||count===0));
  const sources=weekState.stepSources??weekState.p.map(n=>n>0?"legacy":null);
  const previous=sources[index];
  if(source!==null&&source!=="manual"&&previous!==null&&previous!==source)return false;
  if(source!==null&&source!=="manual"&&previous===source&&count<weekState.p[index])return false;
  weekState.stepSources=[...sources];weekState.stepSources[index]=source;weekState.p[index]=count;return true;
}
export function challengeDayIndex(serverNow,cohortStart,week){
  weekNumber(week);const elapsed=Math.floor((serverNow-cohortStart)/86400000);
  if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=90)return -1;
  const index=elapsed-(week-1)*7;return index>=0&&index<7?index:-1;
}

export function projectTrainingWeek(state, week) {
  weekNumber(week);
  requireValid(record(state) && record(state.w ?? {}) && record(state.L ?? {}) && record(state.sets ?? {}));
  const source = state.w?.[week];
  const loads = {};
  for (const key of new Set([...Object.keys(state.L ?? {}), ...Object.keys(state.sets ?? {})])) {
    if (parseTrainingKey(key).week !== week) continue;
    const load = state.L?.[key];
    const sets = state.sets?.[key];
    requireValid(load === undefined || strings(load));
    // Sparse set arrays serialized as null are preserved, not invented or reordered.
    requireValid(sets === undefined || (Array.isArray(sets) && sets.length <= 12 && Array.from(sets).every(set => set == null || (record(set) && Object.keys(set).length === 3 && strings(set.kg) && strings(set.reps) && flag(set.done)))));
    loads[key] = { ...(load === undefined ? {} : { load }), ...(sets === undefined ? {} : { sets: Array.from(sets, set => set == null ? null : { ...set }) }) };
  }
  if (source == null && Object.keys(loads).length === 0) return null;
  requireValid(source == null || record(source));
  const s = source?.s ?? [0,0,0,0], h = source?.h ?? [0,0,0,0,0,0,0], p = source?.p ?? [0,0,0,0,0,0,0];
  requireValid(Array.isArray(s) && s.length === 4 && Array.from(s).every(flag));
  requireValid(Array.isArray(h) && h.length === 7 && Array.from(h).every(flag));
  requireValid(Array.isArray(p) && p.length === 7 && Array.from(p).every(steps => Number.isInteger(steps) && steps >= 0 && steps <= 99999));
  requireValid(flag(source?.ci ?? 0));
  const sources=source?.stepSources;
  if(sources!==undefined)requireValid(Array.isArray(sources)&&sources.length===7&&Array.from(sources).every((v,i)=>STEP_SOURCES.has(v)&&(v!==null||p[i]===0)));
  const recorded=source?.habitRecorded;
  if(recorded!==undefined)requireValid(Array.isArray(recorded)&&recorded.length===7&&Array.from(recorded).every((v,i)=>typeof v==="boolean"&&(v||!h[i])));
  // The calendar has only 90 days: the seventh day of week 13 is outside it.
  requireValid(week !== 13 || (!h[6] && p[6] === 0&&(!sources||sources[6]===null)&&(!recorded||!recorded[6])));
  // Día Difícil: uno por semana, en un día de entreno con rutina. No es una sesión: no suma puntos.
  const hard=source?.dificil;
  if(hard!==undefined)requireValid(Array.isArray(hard)&&hard.length===7&&Array.from(hard).every((v,i)=>flag(v)&&(!v||planSemana(source.plan,week).includes(i)&&(week!==13||i<4)))&&hard.filter(Boolean).length<=1);
  // Desafío de fin de semana cumplido a tiempo. No suma puntos.
  const weekend=source?.finde;
  if(weekend!==undefined)requireValid(flag(weekend)&&(!weekend||Object.hasOwn(DESAFIOS,week)));
  const modalities=source?.sessionModalities;
  if(modalities!==undefined)requireValid(Array.isArray(modalities)&&modalities.length===4&&Array.from(modalities).every((v,i)=>v===null||(["gym","casa"].includes(v)&&scheduledRoutine(week,i)!==null)));
  const plan=source?.plan,sd=source?.sd;
  if(sd!==undefined)requireValid(Array.isArray(sd)&&sd.length===4&&Array.from(sd).every((v,i)=>v===null||(Number.isInteger(v)&&v>=0&&v<=(week===13?5:6)&&(week!==13||(i<2?true:i===2&&v>=4)))));
  return validateProgress({ day: (week-1)*7+1, sessions: [...s], habits: { daily: [...h], steps: [...p], checkIn: source?.ci ?? 0,...(sources===undefined?{}:{stepSources:[...sources]}),...(recorded===undefined?{}:{habitRecorded:[...recorded]}),...(hard===undefined?{}:{hard:[...hard]}),...(weekend===undefined?{}:{weekend}) }, loads,...(modalities===undefined?{}:{sessionModalities:[...modalities]}),...(sd===undefined?{}:{sessionDays:[...sd]}),...(plan===undefined?{}:{trainingDays:[...plan]}) });
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!record(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}
function snapshot(value) {
  if (value === null) return null;
  requireValid(record(value));
  const { updatedAt, ...data } = value;
  requireValid(Object.keys(data).every(key=>WIRE.includes(key)) && ["day", "sessions", "habits", "loads"].every(key => Object.hasOwn(data,key)) && Number.isInteger(data.day) && data.day >= 1 && data.day <= 85 && (data.day-1)%7 === 0);
  return canonical(validateProgress(data));
}

// Validate the exact wire contract by reconstructing the projection; no
// extra fields, measurements, notes, private records or implicit defaults.
export function normalizeTrainingWeek(data, week) {
  weekNumber(week);
  requireValid(record(data) && Object.keys(data).every(k=>WIRE.includes(k)) && data.day===(week-1)*7+1 && record(data.habits) && Object.keys(data.habits).every(k=>["daily","steps","checkIn","stepSources","habitRecorded","hard","weekend"].includes(k)) && record(data.loads));
  const {daily,steps,checkIn,stepSources,habitRecorded,hard,weekend}=data.habits;
  const state={w:{[week]:{s:data.sessions,h:daily,p:steps,ci:checkIn,...(stepSources===undefined?{}:{stepSources}),...(habitRecorded===undefined?{}:{habitRecorded}),...(hard===undefined?{}:{dificil:hard}),...(weekend===undefined?{}:{finde:weekend}),...(data.sessionModalities===undefined?{}:{sessionModalities:data.sessionModalities}),...(data.sessionDays===undefined?{}:{sd:data.sessionDays}),...(data.trainingDays===undefined?{}:{plan:data.trainingDays})}},L:{},sets:{}};
  requireValid(data.sessions!==undefined && daily!==undefined && steps!==undefined && checkIn!==undefined);
  for(const [key,value] of Object.entries(data.loads)){
    requireValid(record(value) && Object.keys(value).length>0 && Object.keys(value).every(k=>k==="load"||k==="sets"));
    requireValid(key.split("|")[2]===String(week));
    if(Object.hasOwn(value,"load"))state.L[key]=value.load;
    if(Object.hasOwn(value,"sets"))state.sets[key]=value.sets;
  }
  const normalized=projectTrainingWeek(state,week);
  requireValid(equal(canonical(normalized),canonical(data)));
  return canonical(normalized);
}

// Apply only projected training fields; preserve local controls, photos,
// profile, notes and unrelated weeks. Caller must confirm version/conflicts.
export function restoreTrainingWeek(state, week, wire) {
  const data=normalizeTrainingWeek(wire,week);
  const next=structuredClone(state);
  next.w??={}; next.L??={}; next.sets??={};
  next.w[week]={...(next.w[week]??{}),s:data.sessions,h:data.habits.daily,p:data.habits.steps,ci:data.habits.checkIn};
  if(data.habits.stepSources)next.w[week].stepSources=data.habits.stepSources;else delete next.w[week].stepSources;
  if(data.habits.habitRecorded)next.w[week].habitRecorded=data.habits.habitRecorded;else delete next.w[week].habitRecorded;
  if(data.habits.hard)next.w[week].dificil=data.habits.hard;else delete next.w[week].dificil;
  if(data.habits.weekend!==undefined)next.w[week].finde=data.habits.weekend;else delete next.w[week].finde;
  if(data.sessionModalities)next.w[week].sessionModalities=data.sessionModalities;else delete next.w[week].sessionModalities;
  if(data.sessionDays)next.w[week].sd=data.sessionDays;else delete next.w[week].sd;
  if(data.trainingDays)next.w[week].plan=data.trainingDays;else delete next.w[week].plan;
  for(const map of [next.L,next.sets])for(const key of Object.keys(map))if(key.split("|")[2]===String(week))delete map[key];
  for(const [key,value] of Object.entries(data.loads)){if(Object.hasOwn(value,"load"))next.L[key]=value.load;if(Object.hasOwn(value,"sets"))next.sets[key]=value.sets;}
  return next;
}
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);

// Three-way reconciliation against an explicitly retained last synchronized
// snapshot. A future caller must write with atomic version preconditions; the
// result NEVER authorizes a write or delete and is never used for prizes.
export function planWeeklyReconciliation({ local = null, remote = null, base = null } = {}) {
  const l = snapshot(local), r = snapshot(remote), b = snapshot(base);
  if (new Set([l,r,b].filter(Boolean).map(data=>data.day)).size > 1) return { action: "conflict" };
  if (equal(l,r)) return { action: "none" };
  if (b === null) {
    if (r === null) return { action: "propose-upload", value: l, requireRemoteAbsent: true };
    if (l === null) return { action: "propose-restore", value: r };
    return { action: "conflict" };
  }
  // Missing state can represent an unsynchronized device or an accidental
  // deletion. Preserve both sides; never treat absence as an explicit delete.
  if (l === null || r === null) return { action: "conflict" };
  if (equal(r,b)) return { action: "propose-upload", value: l, requireRemoteMatch: r };
  if (equal(l,b)) return { action: "propose-restore", value: r };
  return { action: "conflict" };
}
