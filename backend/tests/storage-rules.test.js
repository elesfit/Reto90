import test from "node:test";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertFails} from "@firebase/rules-unit-testing";
import {ref,getMetadata,uploadString,deleteObject} from "firebase/storage";
import {readFileSync} from "node:fs";

test("Storage default deny applies to anonymous, participant and admin clients",async()=>{
  assert.match(process.env.FIREBASE_STORAGE_EMULATOR_HOST||"",/^(?:127\.0\.0\.1|localhost):9199$/);
  const env=await initializeTestEnvironment({projectId:"demo-elesfit-90",storage:{rules:readFileSync(new URL("../../storage.rules",import.meta.url),"utf8")}});
  try{
    await env.withSecurityRulesDisabled(async ctx=>uploadString(ref(ctx.storage(),"private/fixture.txt"),"fixture"));
    for(const ctx of [env.unauthenticatedContext(),env.authenticatedContext("participant",{email_verified:true}),env.authenticatedContext("admin",{admin:true,email_verified:true})]){
      await assertFails(getMetadata(ref(ctx.storage(),"private/fixture.txt")));
      await assertFails(uploadString(ref(ctx.storage(),"private/new.txt"),"fixture"));
      await assertFails(deleteObject(ref(ctx.storage(),"private/fixture.txt")));
    }
  }finally{await env.cleanup();}
});
