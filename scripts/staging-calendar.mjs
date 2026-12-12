// Test dates exist only in generated staging artifacts. No device time or
// request override can change the canonical source or the deployed calendar.
export function resolveStagingTestCalendar(env){
  const first=env.ELESFIT_STAGING_TEST_START_1,second=env.ELESFIT_STAGING_TEST_START_2;
  if(first===undefined&&second===undefined)return null;
  if(env.ELESFIT_ENVIRONMENT!=="staging")throw Error("Test calendar requires explicit staging environment");
  const parse=value=>{if(typeof value!=="string"||!/^\d{4}-\d\d-\d\d$/.test(value))throw Error("Both test cohort dates are required");const n=Date.parse(`${value}T03:00:00Z`);if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value||new Date(n).getUTCDay()!==1)throw Error("Test cohort starts must be valid Mondays");return n;};
  const a=parse(first),b=parse(second);if(b<a+90*864e5)throw Error("Test cohorts must not overlap");
  return {ene27:{date:first,start:new Date(a).toISOString(),end:new Date(a+90*864e5).toISOString()},abr27:{date:second,start:new Date(b).toISOString(),end:new Date(b+90*864e5).toISOString()}};
}
function replaceOnce(source,from,to){if(source.split(from).length!==2)throw Error("Staging calendar source changed; review required");return source.replace(from,to);}
export function patchStagingCalendar({policy,rules,map,admin},calendar){
  if(!calendar)return {policy,rules,map,admin};
  const replaceDate=(src,from,to)=>replaceOnce(src,from,to);
  for(const [group,original,label] of [["ene27","2027-02-01","Febrero 2027 · 1 de febrero"],["abr27","2027-05-10","Mayo 2027 · 10 de mayo"]]){
    const {date,start}=calendar[group];const csv=d=>d.split("-").map(Number).join(", ");
    if(policy!==undefined)policy=replaceDate(policy,`${group}: "${original}T03:00:00.000Z"`,`${group}: "${start}"`);
    if(rules!==undefined)rules=replaceDate(rules,`timestamp.date(${csv(original)})`,`timestamp.date(${csv(date)})`);
    if(map!==undefined)map=replaceDate(map,`id:"${group}", label:"${label}", inicio:"${original}"`,`id:"${group}", label:"PRUEBAS · ${date}", inicio:"${date}"`);
    if(admin!==undefined)admin=replaceDate(admin,`["${group}", "${group==="ene27"?"Febrero 2027":"Mayo 2027"}"]`,`["${group}", "PRUEBAS · ${date}"]`);
  }
  return {policy,rules,map,admin};
}
