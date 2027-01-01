import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dashboardModules,dashboardCardsMarkup,qaAdminIconMarkup} from "../ui/platform-components.js";
const tokens=await readFile(new URL("../ui/tokens.css",import.meta.url),"utf8");
const access=await readFile(new URL("../ui/access.css",import.meta.url),"utf8");
const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
test("brand tokens preserve the exact palette and typography",()=>{
  for(const [name,color] of Object.entries({black:"#000000",charcoal:"#121212",gray:"#8C8C8C",white:"#FFFFFF","red-deep":"#A13036",red:"#E6454D"}))assert.ok(tokens.includes(`--ef-${name}:${color}`));
  assert.match(tokens,/--ef-font-title:Oswald/);assert.match(tokens,/--ef-font-number:Teko/);assert.match(tokens,/--ef-font-body:Poppins/);
  assert.match(html,/ui\/tokens\.css/);assert.match(html,/<symbol id="m90"/);/* logo 90 del reto (aprobado por Leandro el 6/12) */
  assert.match(html,/body:not\(\.authorized\)\s*>\s*\*:not\(#access-root\)/);
  assert.doesNotMatch(html,/\.platform-module\s*\{/); // no legacy inline overrides
});
test("module descriptors keep future services locked and only open reto with a recognized state",()=>{
  for(const state of ["pending","blocked","prelaunch","read-write","read-only","unknown",null]){
    const modules=dashboardModules(state);
    assert.deepEqual(modules.map(m=>m.id),["reto90","coaching","recipe","store"]);
    assert.equal(modules[0].enabled,["prelaunch","read-write","read-only"].includes(state));
    assert.equal(modules[1].enabled,false);assert.equal(modules[3].enabled,false);
    assert.equal(modules[1].detail,"Próximamente");assert.equal(modules[3].detail,"Próximamente");
    assert.equal(modules[2].enabled,true);
  }
  assert.doesNotMatch(dashboardCardsMarkup('<img src=x>'),/<img src=x>/);
  assert.match(dashboardCardsMarkup("pending"),/id="open-reto" disabled/);
});
test("shared contrast pairs meet normal-text contrast at the chosen surfaces",()=>{
  const lum=hex=>{const rgb=hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
  for(const [fg,bg] of [["FFFFFF","A13036"],["8C8C8C","121212"],["C4C4C4","1b1b1b"],["E6454D","121212"],["595959","f4f4f4"],["A13036","f4f4f4"]]){
    const ratio=(Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05);assert.ok(ratio>=4.5,`${fg}/${bg}: ${ratio}`);
  }
  assert.match(access,/platform-module:disabled/);
});
test("QA administrative navigation is isolated from production and participant state",()=>{
  const staging={projectId:"elesfit-90-staging",apiBase:"https://api-staging.elesfit.com.ar"};
  assert.match(qaAdminIconMarkup(staging),/id="qa-admin-portal" class="auth-admin" href="admin\/" aria-label=/);
  assert.equal(qaAdminIconMarkup({...staging,projectId:"elesfit-90"}),"");
  assert.equal(qaAdminIconMarkup({...staging,apiBase:"https://api.elesfit.com.ar"}),"");
  assert.equal(qaAdminIconMarkup(),"");
  assert.equal(dashboardModules("pending")[0].enabled,false);
  assert.equal(dashboardModules("blocked")[0].enabled,false);
});
