import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrackingPlan,trackingDashboard} from '../lib/eps-tracking.mjs';
import {achievementProjection,notificationSuggestion,argentinaMinute,hallOfFameProjection} from '../lib/eps-experience.mjs';
const plan=createTrackingPlan({trainingDays:[1,8,15,22,29,36,43,50,57,64,71,78,85]});
const dash=trackingDashboard({plan,decisions:[],throughDay:0,today:1});
const context={editionId:'e',cohortId:'c',day:1,dashboard:dash,account:{active:true,approved:true},preferences:{enabled:true,quietStart:1320,quietEnd:480,evaluation:true,weekly:true,missions:true,review:true},minute:600};
test('levels use confirmed EPS only and never grant bonus points',()=>{
  const d=achievementProjection(dash);assert.equal(d.level,'START');assert.equal(d.next.pointsRemaining,2500);assert.equal(d.bonusPoints,0);
  const full=trackingDashboard({plan,decisions:plan.map(s=>({...s,status:'verified',credit:1,revision:1,evidenceRef:`${s.category}-${s.day}`})),throughDay:90,today:90});
  const f=achievementProjection(full);assert.equal(f.level,'COMPLETE');assert.equal(f.next,null);assert.equal(f.official,false);
});
test('notification respects consent, approval, quiet hours and daily dedupe',()=>{
  const n=notificationSuggestion(context);assert.equal(n.kind,'evaluation');assert.equal(n.delivery,'suggestion-only');
  assert.equal(notificationSuggestion({...context,alreadySent:[n.dedupeKey]}),null);
  for(const minute of [0,300,1320,1439])assert.equal(notificationSuggestion({...context,minute}),null);
  assert.equal(notificationSuggestion({...context,account:{active:false,approved:true}}),null);
  assert.equal(notificationSuggestion({...context,preferences:{...context.preferences,enabled:false}}),null);
  assert.equal(argentinaMinute(new Date('2027-02-01T03:10:00Z')),10);
});
test('approved pause prevents reminders to exert; review notice remains generic',()=>{
  const paused={...dash,today:{...dash.today,missions:[{category:'training',mode:'paused',state:'todo'}]}};
  assert.equal(notificationSuggestion({...context,dashboard:paused}),null);
  const n=notificationSuggestion({...context,dashboard:paused,reviewUpdated:true});assert.equal(n.kind,'review');assert.doesNotMatch(n.message,/lesión|peso|puntos/i);
});
test('hall of fame requires approved release and individual opt-in, revocation hides entry',()=>{
  const row={editionId:'e',cohortId:'c',releaseRef:'r',uid:'private',alias:'A',recognitions:['CHAMPION','FINISHER'],hallConsent:true,rankingConsent:true,active:true,approved:true};
  const release={editionId:'e',cohortId:'c',releaseRef:'r',official:true,status:'published',current:true};
  const args={editionId:'e',cohortId:'c',release,entries:[row]};
  assert.deepEqual(hallOfFameProjection({...args,release:{...release,official:false}}),{published:false,entries:[]});
  const h=hallOfFameProjection(args);assert.deepEqual(h.entries,[{alias:'A',recognitions:['CHAMPION','FINISHER']}]);assert.ok(!JSON.stringify(h).includes('private'));
  assert.equal(hallOfFameProjection({...args,entries:[{...row,hallConsent:false}]}).entries.length,0);
  assert.equal(hallOfFameProjection({...args,entries:[{...row,approved:false}]}).entries.length,0);
  assert.equal(hallOfFameProjection({...args,release:{...release,current:false}}).published,false);
});
