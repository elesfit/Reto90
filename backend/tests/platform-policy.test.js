import test from "node:test";
import assert from "node:assert/strict";
import { challengeAccess } from "../lib/platform-policy.js";

const account={accountStatus:"active"}, enrollment={status:"approved",groupId:"ene27"};
const edition={status:"upcoming",startAt:"2027-02-01T03:00:00Z",endAt:"2027-08-08T03:00:00Z"};
const at=(date,overrides={})=>challengeAccess({account,enrollment,edition,now:Date.parse(date),...overrides});
test("January cohort switches precisely at midnight in Argentina without a status edit",()=>{
  assert.equal(at("2027-02-01T02:59:59.999Z").state,"prelaunch");
  assert.equal(at("2027-02-01T03:00:00.000Z").state,"read-write");
  assert.equal(at("2027-05-02T03:00:00.000Z").state,"read-only");
});
test("April cohort cannot start on the January date",()=>{
  const april={...enrollment,groupId:"abr27"};
  assert.equal(at("2027-02-01T03:00:00Z",{enrollment:april}).state,"prelaunch");
  assert.equal(at("2027-05-10T03:00:00Z",{enrollment:april}).state,"read-write");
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
