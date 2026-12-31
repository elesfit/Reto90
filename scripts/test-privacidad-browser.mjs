// Prueba integral local. Identidad y persistencia ficticias, servicios y app reales.
import {store,env,uid} from "../backend/tests/privacy-store.js";
import {ownChanges,listChanges} from "../backend/lib/change-photos.js";
import {deleteOwnAccount} from "../backend/lib/delete-account.js";
import {chromium} from "playwright";
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import assert from "node:assert/strict";
const root=process.cwd(),shot=process.env.SHOT_DIR;
let browser;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');const file=path.resolve(root,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  try{if(!file.startsWith(root+path.sep))throw Error();const body=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`,API='https://api.elesfit.com.ar',KEY='elesfit-mapa-v1:elesfit-90:test-user:ELESFIT_90';
const now="2027-02-09T16:00:00Z";
let db,deleted=false;
try {
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const errors=[];
  let rafiGuidePending=false;
  async function phone(){
    const context=await browser.newContext({viewport:vp,serviceWorkers:'block',deviceScaleFactor:1});context.setDefaultTimeout(8000);const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.href===base+'/mapa/firebase-config.js')return route.fulfill({contentType:'text/javascript',body:`export const firebaseConfig={projectId:'elesfit-90'};export const apiBase='${API}';`});
      if(url.origin===base)return route.continue();
      const headers={'access-control-allow-origin':base,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS'};
      if(url.pathname.endsWith('firebase-app.js'))return route.fulfill({headers,contentType:'text/javascript',body:'export const initializeApp=x=>x;'});
      if(url.pathname.endsWith('firebase-auth.js'))return route.fulfill({headers,contentType:'text/javascript',body:`const user={uid:'test-user',getIdToken:async()=>'synthetic-token'};const auth={currentUser:${deleted?"null":"user"}};export const getAuth=()=>auth;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(auth.currentUser));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};`});
      if(!url.hostname.endsWith('elesfit.com.ar'))return route.abort();
      if(request.method()==='OPTIONS')return route.fulfill({headers,status:204});
      const body=request.method()==='POST'?request.postDataJSON():undefined,json=x=>x?route.fulfill({headers,json:x}):route.fulfill({headers,status:409,json:{ok:false}});
      if(url.pathname==='/v1/account/delete'){
        const result=await deleteOwnAccount(env,"fake",body,db);
        return json(result);
      }
      if(url.pathname==='/v1/reto90/changes'){
        const r=await ownChanges(env,uid,body,db);
        return route.fulfill({headers,status:r.status||200,json:r});
      }
      if(url.pathname==='/v1/platform/access')return json({ok:true,serverNow:now,modules:{reto90:{rafiGuidePending,editionId:'ELESFIT_90',state:now<'2027-05-02T03'?'read-write':'read-only',groupId:'ene27',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'},coaching:{state:'development',allowed:false},reto90Editions:[]}});
      return json({ok:true,enabled:false,rows:[],profile:null,posts:[],seen:true});
    });
    return page;
  }
  const open=async(page,wins=false)=>{await page.addLocatorHandler(page.locator('dialog.cf-cer[open]'),()=>page.locator('.cf-cer .cf-x').click(),{noWaitAfter:true});if(!wins)await page.addLocatorHandler(page.locator('.streak-cel,.rf-fiesta'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true});await page.goto(base+'/mapa/');await page.waitForFunction(()=>document.body.classList.contains('authorized'));};
const seed=(page,state)=>page.addInitScript(([k,s])=>{
  if(!sessionStorage.getItem('seeded')){
    sessionStorage.setItem('seeded','1');
    localStorage.setItem(k,JSON.stringify(s));
    localStorage.setItem(k.replace('test-user','other'),'intacto');
  }
},[KEY,state]);
for(const size of [[360,640],[390,844]]){
  deleted=false;
  db=store();
  Object.assign(db.dependencies,{
    authorizeParticipantEdition:async()=>({ok:true,uid}),authorizeAdministrator:async()=>"admin",
    batchGetPrivateDocuments:async(_,paths)=>new Map(paths.map(p=>[p,db.docs.get(p)])),
    deleteAuthUser:async()=>({ok:deleted=true}),
  });
  const list=async()=> (await listChanges(env,'admin','',db)).items;
  var vp={width:size[0],height:size[1]};
  const g=await phone();
 await seed(g,{v: 1, guiaRafi: 2, name:'Ana',lugar:'gym',goal:'muscle',w:{1:{s:[1,1,1,0],p:Array(7).fill(8300),h:Array(7).fill(1)},2:{s:[1,0,0,0],p:[7500,2400,0,0,0,0,0],h:[1,0,0,0,0,0,0]}},L:{},sets:{},c:{}})
 await g.addInitScript(()=>{const n=new Date();localStorage.setItem("elesfit-boot-day",[n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-'))})
 await open(g); await g.waitForTimeout(1300);
 await g.locator('#go-week').click({trial:true})
 await g.evaluate(()=>document.fonts.ready)
  const capture=async(id,top=0)=>{
    await g.evaluate(y=>scrollTo({top:y,behavior:"instant"}),top);
    for (const theme of ["dark","light"]) {
      await g.evaluate(t=>document.documentElement.dataset.theme=t,theme);
      await g.waitForTimeout(400);
      assert.ok(await g.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
      if(shot)await g.screenshot({path:path.join(shot,size.join("x")+"-"+theme+"-"+id+".png")});
    }
  };
  const visibleRow=async()=>g.evaluate(()=>{
    const top=document.querySelector(".top").getBoundingClientRect().bottom;
    const bottom=document.querySelector(".nav").getBoundingClientRect().top;
    return ["#h-min","#h-food-btn"].every(selector=>{
      const rect=document.querySelector(selector).getBoundingClientRect();
      return rect.top>=top && rect.bottom<=bottom;
    });
  });
  await capture("inicio");
  assert.equal(await g.locator("#v-inicio .obj-arte").count(),10);
  // En descanso la luna se ve entera, dentro de la tarjeta, y nunca queda encima del texto ni del botón.
  assert.deepEqual(await g.evaluate(()=>{const arte=document.querySelector("#go-week .obj-arte"),texto=document.querySelector("#h-tr-title"),caja=document.querySelector("#go-week").getBoundingClientRect(),r=arte.getBoundingClientRect(),t=texto.getBoundingClientRect(),e=getComputedStyle(arte);
    return {descanso:document.querySelector("#go-week").dataset.dia==="descanso"&&/descanso\.webp/.test(e.backgroundImage),dentro:r.right<=caja.right&&r.top>=caja.top,libre:r.bottom<=document.querySelector("#go-week .week-action").getBoundingClientRect().top+6,arriba:!arte.contains(document.elementFromPoint(t.right-4,t.top+t.height/2)),entra:t.right<=caja.right-16};}),{descanso:true,dentro:true,libre:true,arriba:true,entra:true});
  await capture("accesos",9999);
  await g.locator("#h-food-btn").evaluate((b)=>b.scrollIntoView({block:"center",behavior:"instant"}));
  assert.ok(await visibleRow(),"Minutos y Comida entre la cabecera y la barra");
  await g.locator('.acc [data-go="todo"]').click();
  await g.locator("#v-todo.on").waitFor();
  await capture("todo");
  if (size[0]===360) await capture("todo-final",9999);
  assert.equal(await g.locator("#v-todo .obj-arte").count(),9);
  assert.ok(await g.locator(".todo > *").evaluateAll(a=>a.every(b=>["hidden","clip"].includes(getComputedStyle(b).overflowX))),"cada dibujo se corta en el borde de su panel");
  await g.locator("#v-todo .pf-back").click();
  await g.locator("#changes-open").click();
  const checks=g.locator(".change-consent input");
  await checks.first().waitFor();
  assert.equal(await checks.count(),2);
  assert.equal(await g.locator(".change-consent input:checked").count(),0);
  const waitSaved=()=>g.waitForFunction(()=>document.querySelector("#v-cambios [role=status]").textContent.includes("guardada"));
  for(let i=0;i<2;i++){
    const fake=await g.evaluate(i=>{
      const canvas=document.createElement("canvas");canvas.width=360;canvas.height=480;
      const c=canvas.getContext("2d");
      c.fillStyle=i?"#4D0F16":"#242424";c.fillRect(0,0,360,480);
      c.fillStyle=i?"#E6454D":"#8C8C8C";c.beginPath();c.arc(180,137,56,0,2*Math.PI);c.fill();
      c.beginPath();c.roundRect(60,210,240,300,102);c.fill();
      return canvas.toDataURL("image/jpeg").split(",")[1];
    },i);
    await g.locator(".change-pick input").nth(i).setInputFiles({name:"prueba.jpg",mimeType:"image/jpeg",buffer:Buffer.from(fake,"base64")});
    await waitSaved();
    await g.waitForFunction(n=>document.querySelectorAll(".change-picture img").length===n,i+1);
  }
  assert.deepEqual(await list(),[]);
  await checks.first().click();
  await g.waitForSelector(".change-consent input:checked");
  assert.deepEqual(Object.keys((await list())[0]),["start"]);
  await capture("cambios");
  assert.equal(await g.locator(".change-retry").isVisible(),false);
  assert.ok(await g.evaluate(()=>document.querySelector(".change-consent").getBoundingClientRect().bottom<=document.querySelector(".nav").getBoundingClientRect().top));
  await capture("permisos",9999);
  await checks.nth(1).click();
  await g.waitForFunction(()=>document.querySelectorAll(".change-consent input:checked").length===2);
  await checks.first().click();
  await g.waitForFunction(()=>document.querySelectorAll(".change-consent input:checked").length===1);
  assert.deepEqual(Object.keys((await list())[0]),["now"]);
  await g.locator("#me-btn").click();
  await g.locator("#v-perfil.on").waitFor();
  await g.locator("#pf-sec-respaldo > summary").click();
  await capture("ajustes",9999);
  await g.locator("#erase-open").click();
  await g.locator("#erase-next").click();
  await g.locator("#erase-cancel").click();
  assert.equal(deleted,false);
  await g.locator("#erase-open").click();
  await g.locator("#erase-next").click();
  await capture("confirmacion",9999);
  const nav=g.waitForEvent("domcontentloaded");
  await g.locator("#erase-next").click();
  await nav;
  assert.equal(deleted,true);
  assert.equal(db.docs.size,0);
  assert.deepEqual(await list(),[]);
  assert.ok(await g.evaluate(async key=>!localStorage.getItem(key)&&localStorage.getItem(key.replace("test-user","other"))==="intacto"&&
    !(await indexedDB.databases()).some(d=>d.name.includes(":test-user:")),KEY));
  assert.deepEqual(errors,[]);
  console.log(size.join("×"),"Tarjetas, fotos, permisos, retiro y borrado OK");
  await g.context().close();
}
}finally{await browser?.close();server.close()}
