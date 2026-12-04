import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { challengeAccess, COHORT_STARTS } from "../lib/platform-policy.js";

const account={accountStatus:"active"}, enrollment={status:"approved",groupId:"ene27"};
const edition={status:"upcoming",startAt:"2027-02-01T03:00:00Z",endAt:"2027-08-08T03:00:00Z"};
const at=(date,overrides={})=>challengeAccess({account,enrollment,edition,now:Date.parse(date),...overrides});
test("February cohort switches precisely at midnight in Argentina without a status edit",()=>{
  assert.equal(at("2027-02-01T02:59:59.999Z").state,"prelaunch");
  assert.equal(at("2027-02-01T03:00:00.000Z").state,"read-write");
  assert.equal(at("2027-05-02T03:00:00.000Z").state,"read-only");
});
test("May cohort cannot start on the February date",()=>{
  const april={...enrollment,groupId:"abr27"};
  assert.equal(at("2027-02-01T03:00:00Z",{enrollment:april}).state,"prelaunch");
  assert.equal(at("2027-05-10T03:00:00Z",{enrollment:april}).state,"read-write");
  assert.equal(at("2027-08-08T03:00:00Z",{enrollment:april}).state,"read-only");
});
test("commercial launch, Firestore rules, and legacy cohort calendar match Worker policy", () => {
  const read = name => readFileSync(new URL(`../../${name}`, import.meta.url), "utf8");
  const landing = read("index.html");
  const rules = read("firestore.rules");
  const legacy = read("mapa/legacy-app.js");
  for (const [group, instant] of Object.entries(COHORT_STARTS)) {
    assert.ok(legacy.includes(`id:"${group}"`));
    assert.ok(legacy.includes(`inicio:"${instant.slice(0, 10)}"`));
    const date = new Date(instant);
    assert.ok(rules.includes(`timestamp.date(${date.getUTCFullYear()}, ${date.getUTCMonth()+1}, ${date.getUTCDate()}) + duration.value(3, 'h')`));
  }
  const commercial = Object.fromEntries([...landing.matchAll(/\b(apertura|general|cierre|inicio):\s*"([\d:T+-]+)"/g)].map(match=>[match[1],match[2]]));
  assert.equal(new Date(commercial.inicio).toISOString(), COHORT_STARTS.ene27);
  assert.equal(commercial.cierre, commercial.inicio);
  assert.equal(commercial.apertura, "2026-12-14T00:00:00-03:00");
  assert.equal(commercial.general, "2027-01-04T00:00:00-03:00");
});
test("administrator pause, suspension, missing or malformed data fail closed",()=>{
  for(const overrides of [{edition:{...edition,status:"paused"}},{account:{accountStatus:"suspended"}},{enrollment:{...enrollment,groupId:"unknown"}},{edition:{...edition,endAt:"bad"}},{edition:null}]) assert.equal(at("2027-02-02T03:00:00Z",overrides).state,"blocked");
  assert.equal(at("2027-02-02T03:00:00Z",{enrollment:{status:"pending"}}).state,"pending");
});
test("configured later opening and early closing constrain the cohort",()=>{
  const window={...edition,startAt:"2027-02-02T03:00:00Z",endAt:"2027-03-01T03:00:00Z"};
  assert.equal(at("2027-02-01T03:00:00Z",{edition:window}).state,"prelaunch");
  assert.equal(at("2027-03-01T03:00:00Z",{edition:window}).state,"read-only");
});
