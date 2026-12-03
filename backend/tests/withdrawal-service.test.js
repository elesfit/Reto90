import test from "node:test";
import assert from "node:assert/strict";
import { validateWithdrawal, submitWithdrawal } from "../lib/withdrawal-service.js";
const env={ELESFIT_ENVIRONMENT:"staging",FIREBASE_PROJECT_ID:"elesfit-90-staging",WITHDRAWAL_FORM_ENABLED:"true"};
const now=()=>new Date("2027-01-05T15:00:00Z");
const input={name:"Persona QA",contact:"qa@example.invalid",paymentDate:"2027-01-04",reason:""};
test("validates synthetic form and optional reason",()=>{assert.deepEqual(validateWithdrawal(input,now()),input);assert.throws(()=>validateWithdrawal({...input,paymentDate:"2027-02-30"},now()));assert.throws(()=>validateWithdrawal({...input,paymentDate:"2027-01-06"},now()));assert.throws(()=>validateWithdrawal({...input,contact:"invalid"},now()));});
test("receipt is returned only after confirmed persistence",async()=>{let write;const r=await submitWithdrawal(env,input,{now,uuid:()=>"abc",commit:async(_,writes)=>{write=writes[0];return {committed:true};}});assert.deepEqual(r,{ok:true,number:"EF-ABC"});assert.equal(write.mode,"create");assert.equal(write.path,"withdrawalRequests/EF-ABC");assert.equal(write.fields.status.stringValue,"received");assert.deepEqual(await submitWithdrawal(env,input,{now,commit:async()=>({committed:false})}),{ok:false,status:503});});
test("disabled flag or wrong environment never writes",async()=>{const commit=async()=>assert.fail("unexpected write");for(const e of [{...env,WITHDRAWAL_FORM_ENABLED:"false"},{...env,FIREBASE_PROJECT_ID:"elesfit-90"}])assert.deepEqual(await submitWithdrawal(e,input,{commit,now}),{ok:false,status:503});});
