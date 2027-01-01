// Prueba integral local. Identidad y persistencia ficticias, servicios y app reales.
import {store,env,uid} from "../backend/tests/privacy-store.js";
import {readDaily} from "../backend/lib/eps-daily.js";
import {ownDemo,publishDemo} from "../backend/lib/eps-demo-result.js";
import * as com from "../backend/lib/community-service.js";
import {textQueries} from "../backend/tests/text-queries.js";
import {firestoreFields} from "../backend/lib/firestore-rest.js";
import {weeklyProgressPath} from "../backend/lib/weekly-progress-service.js";
import {projectTrainingWeek} from "../mapa/data/weekly-progress-sync.js";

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
const base=`http://127.0.0.1:${server.address().port}`,API='https://api-staging.elesfit.com.ar',KEY='elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90';
const fixture={...env,EPS_DEMO_UIDS:uid,EPS_REVIEWER_UID:"reviewer",EPS_RANKING_ENABLED:"true",WEEKLY_SYNC_ENABLED:"true"};
let now="2027-02-09T16:00:00Z";
let db;
try {
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const errors=[];
  const rafiGuidePending=false;
  async function phone(vp){
    const context=await browser.newContext({viewport:vp,serviceWorkers:'block',deviceScaleFactor:1});context.setDefaultTimeout(8000);const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.href===base+'/mapa/firebase-config.js')return route.fulfill({contentType:'text/javascript',body:`export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='${API}';`});
      if(url.origin===base)return route.continue();
      const headers={'access-control-allow-origin':base,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS'};
      if(url.pathname.endsWith('firebase-app.js'))return route.fulfill({headers,contentType:'text/javascript',body:'export const initializeApp=x=>x;'});
      if(url.pathname.endsWith('firebase-auth.js'))return route.fulfill({headers,contentType:'text/javascript',body:`const user={uid:'test-user',getIdToken:async()=>'synthetic-token'};const auth={currentUser:user};export const getAuth=()=>auth;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(auth.currentUser));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};`});
      if(!url.hostname.endsWith('elesfit.com.ar'))return route.abort();
      if(request.method()==='OPTIONS')return route.fulfill({headers,status:204});
      const body=request.method()==='POST'&&request.postData()?request.postDataJSON():undefined,json=x=>x?route.fulfill({headers,json:x}):route.fulfill({headers,status:409,json:{ok:false}});
      if(url.pathname==='/v1/reto90/eps/ranking')return json(await readDaily(fixture,"",db.dependencies));
      const comu=/^\/v1\/reto90\/community\/(profile|person|friends|feed|relation)$/.exec(url.pathname)?.[1];
      if(comu&&!(body&&comu==='profile')){
        const o={dependencies:{...com.communityDefaults,...db.dependencies,...textQueries(db.docs),firestoreFields}};
        return json(await {profile:()=>com.getCommunityProfile({},"",o),person:()=>com.readCommunityPerson({},"",url.searchParams.get("who"),o),friends:()=>com.readCommunityFriends({},"",o),feed:()=>com.readCommunityFeed({},"",o),relation:()=>com.changeCommunityRelation({},"",body,o)}[comu]());
      }
      if(url.pathname==='/v1/reto90/eps/demo-result')return json(await ownDemo(fixture,"",request.method()==="POST",db.dependencies));
      if(url.pathname==='/v1/ranking/consent'){
        if(body)db.docs.get("participants/"+uid).fields.rankingConsent.booleanValue=body.consent;
        return json({ok:true,consent:db.docs.get("participants/"+uid).fields.rankingConsent.booleanValue,displayName:"Anita"});
      }
      if(url.pathname==='/v1/platform/access')return json({ok:true,serverNow:now,modules:{reto90:{rafiGuidePending,editionId:'ELESFIT_90',state:now<'2027-05-02T03'?'read-write':'read-only',groupId:'ene27',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'},coaching:{state:'development',allowed:false},reto90Editions:[]}});
      return json({ok:true,enabled:false,rows:[],profile:null,posts:[],seen:true});
    });
    return page;
  }
  const open=async(page,wins=false)=>{await page.addLocatorHandler(page.locator("dialog.cf-cer[open]"),()=>page.locator(".cf-cer .cf-x").click(),{noWaitAfter:true});if(!wins)await page.addLocatorHandler(page.locator('.streak-cel,.rf-fiesta'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true});await page.goto(base+'/mapa/');await page.waitForFunction(()=>document.body.classList.contains('authorized'));};
const seed=(page,state)=>page.addInitScript(([k,s])=>{
  if(!sessionStorage.getItem('seeded')){
    sessionStorage.setItem('seeded','1');
    localStorage.setItem(k,JSON.stringify(s));
    localStorage.setItem(k.replace('test-user','other'),'intacto');
  }
},[KEY,state]);
for(const size of [[360,640],[390,844]]){
  now="2027-02-09T16:00:00Z";
  db=store();
  const groupId="ene27",endAt="2027-05-02T03:00:00Z";
  Object.assign(db.dependencies,{
    now:()=>Date.parse(now),authorizeAdmin:async()=>"reviewer",
    authorize:async()=>({ok:true,uid,groupId,now:Date.parse(now),endAt}),
    batchGetPrivateDocuments:async(_,paths)=>new Map(paths.map(p=>[p,db.docs.get(p)]))
  });
  for(const [id,name,count] of [["first","Valen",3],[uid,"Anita",2],["third","Nico",1],["empty","Luz",0]]){
    db.put("participants/"+id,{accountStatus:"active",rankingConsent:true,rankingDisplayName:name});
    db.put("enrollments/ELESFIT_90_"+id,{groupId,status:"approved",editionId:"ELESFIT_90",uid:id});
    if(count)for(const week of [1,2]){
      const data=projectTrainingWeek({w:{[week]:{s:[1,+(count>1&&week===1),+(count>2&&week===1),0],p:[7500,8000,0,0,0,0,0],h:[1,1,0,0,0,0,0],ci:0}},L:{},sets:{}},week);
      const p=weeklyProgressPath(id,week);
      db.put(p,{groupId,schemaVersion:1,payload:JSON.stringify(data)});
      db.docs.get(p).updateTime=now;
    }
  }
  // Valen aceptó el ranking y está en la comunidad; Nico solo aceptó el ranking.
  for(const [id,h,avatar] of [["first","v","crack"],[uid,"a","fuego"]])db.put(com.memberPath(id),{communityConsent:true,communityHandle:h.repeat(12),communityDisplayName:h==="v"?"Valen":"Ana",communityAudience:"comunidad",communityAvatar:avatar,communityColor:"rosa"});
  db.put(com.handlePath("v".repeat(12)),{uid:"first"});db.put(com.handlePath("a".repeat(12)),{uid});
  const vp={width:size[0],height:size[1]};
  const g=await phone(vp);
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
  await g.waitForTimeout(2500);
  await capture("inicio");
  await g.locator('.nav [data-v=reto]').click();
  await g.locator('.mis-puntos').waitFor();
  assert.equal(await g.locator(".rt-provisional").count(),1);
  // Podio: el primero más arriba y con el pedestal más ancho; foto solo con los dos permisos.
  const caja=i=>g.locator(`.rk-l${i}`).evaluate(e=>[e.querySelector(".rk-cara>.cm-av,.rk-cara>.rk-ini").getBoundingClientRect().top,e.querySelector(".rk-ped").getBoundingClientRect().width]);
  const [c1,c2,c3]=[await caja(1),await caja(2),await caja(3)];assert.ok(c1[0]<c2[0]&&c1[0]<c3[0]&&c1[1]>c2[1]&&c1[1]>c3[1]);
  assert.deepEqual(await g.locator(".rk-pod b").allInnerTexts(),["Valen","Ana","Nico"]);
  // Bases y marcos separados: nadie pisa al de al lado, ni en el teléfono más angosto.
  const vista=g.viewportSize();
  for(const width of [320,360,390,430]){await g.setViewportSize({width,height:vista.height});
    const cajas=await g.locator(".rk-pod li").evaluateAll(l=>l.map(x=>{const r=[...x.querySelectorAll(".rk-ped img,.rk-aro")].map(i=>i.getBoundingClientRect());return [Math.min(...r.map(c=>c.left)),Math.max(...r.map(c=>c.right))];}).sort((a,b)=>a[0]-b[0]));
    assert.ok(cajas[1][0]-cajas[0][1]>=4&&cajas[2][0]-cajas[1][1]>=4,"podio encimado a "+width+": "+JSON.stringify(cajas));}
  await g.setViewportSize(vista);
  assert.equal(await g.locator(".rk-l1 .cm-av").count(),1);assert.equal(await g.locator(".rk-l3 .cm-av,.rk-l3 button").count(),0);assert.equal(await g.locator(".rk-l3 .rk-ini").innerText(),"N");
  assert.match(await g.locator(".rk-meta").innerText(),/^Te faltan [\d.]+ puntos para alcanzar el puesto 1\.$/);
  assert.doesNotMatch(await g.locator(".diaria tbody").innerText(),/provisional/i);
  assert.equal(await g.locator("#rank-updated").textContent(),"");
  assert.equal(await g.locator("#rt-revision").isVisible(),false,"el aviso no ocupa lugar hasta que se toca");
  assert.equal(await g.locator("#rank-display-name").inputValue(),"Anita");
  assert.match(await g.locator(".rk-pod .yo").innerText(),/2º[\s\S]*Ana[\s\S]*vos/);
  assert.equal(await g.locator(".diaria tbody tr:last-child td").first().innerText(),"—");
  await capture("ranking");
    assert.equal(await g.locator(".nav .wrap button").count(),5);
  // Segundo puesto: se festeja la entrada al podio, una sola vez.
  await g.locator('dialog.rg-ap.podio[open]').waitFor();assert.match(await g.locator('dialog.rg-ap.podio').innerText(),/¡Estás en el podio![\s\S]*Puesto 2/);await g.locator('dialog.rg-ap.podio [data-rg="cerrar"]').first().click();await g.locator('dialog.rg-ap[open]').waitFor({state:'detached'});
  // Siguiendo: vacío, después de seguir a Valen desde su perfil aparece con su puesto real.
  await g.locator('[data-rk=siguiendo]').click();
  assert.match(await g.locator(".rk-cuerpo").innerText(),/Nadie de los que seguís/);assert.equal(await g.locator(".rk-pod").count(),1);
  await g.locator('[data-rk=todos]').click();
  await g.locator(".rk-l1 button").click();await g.locator('.cm-perfil [data-act=seguir]').click();
  await g.locator('.cm-perfil').getByRole("button",{name:/^Siguiendo/}).waitFor();assert.equal(await g.locator(".cm-perfil .cm-puesto").innerText(),"Puesto 1\nde 3 · provisional");await capture("perfil-desde-ranking");
  await g.goBack();assert.equal(await g.locator(".cm-perfil").count(),0);assert.ok(await g.locator("#v-ranking").isVisible(),"Atrás vuelve al ranking");
  // El perfil propio muestra el estante de jefes; el ajeno no.
  await g.locator(".rk-pod .yo button").click();await g.locator('.cm-perfil .lg-jefes').waitFor();assert.equal(await g.locator('.cm-perfil .lg-jefes .tf').count(),4);assert.equal(await g.locator('.cm-perfil .lg-jefes button').count(),0);await g.locator('.cm-perfil .lg-jefes').scrollIntoViewIfNeeded();await capture("perfil-propio");await g.goBack();
  await g.locator("#rank-refresh").click();await g.locator('.rk-pod').waitFor();await g.locator('[data-rk=siguiendo]').click();
  assert.match(await g.locator(".rk-tabla tbody").innerText(),/1º[\s\S]*Valen[\s\S]*2º[\s\S]*Ana · vos/);await capture("siguiendo");
  await g.locator('[data-rk=todos]').click();await g.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  await g.locator(".rt-provisional").click();
  await g.locator("#rt-revision").waitFor();assert.equal(await g.locator("#rt-revision").innerText(),"Posición provisional. Puede cambiar después de la revisión final del reto.");
  assert.equal(await g.locator(".rt-provisional").getAttribute("aria-expanded"),"true");
  assert.ok(await g.locator("#rt-revision").evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight-88&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),"el aviso se lee entero");await capture("aviso-provisional");
  await g.locator(".rt-provisional").click();assert.equal(await g.locator("#rt-revision").isVisible(),false);
  await g.locator(".rt-provisional").click();await g.keyboard.press("Escape");assert.equal(await g.locator("#rt-revision").isVisible(),false);
  await g.locator(".rt-provisional").click();await g.locator(".rt-cabecera b").click();assert.equal(await g.locator("#rt-revision").isVisible(),false,"tocar afuera lo cierra");
  const cards=g.locator(".rt-puntos .rt-ilustracion");
  assert.equal(await cards.count(),4);
  await cards.evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  await capture("puntos",await g.locator(".rt-h").evaluate(e=>e.getBoundingClientRect().top+scrollY-76));
  assert.ok(await cards.evaluateAll(images=>images.every(i=>{
    const card=i.parentElement.getBoundingClientRect(), img=i.getBoundingClientRect();
    const range=document.createRange();
    range.selectNodeContents(i.previousElementSibling.nextSibling);
    return img.top>=range.getBoundingClientRect().bottom && img.left>=card.left && img.right-card.right<=img.width*.2 && img.bottom-card.bottom<=img.height*.2 && getComputedStyle(i.parentElement).overflow==="hidden";
  })));
  await cards.first().evaluate(el=>el.src="data:image/webp;base64,AAAA");
  await g.locator(".rt-puntos .obj-arte").first().waitFor({state:"visible"});
  await g.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
  await g.locator(".mis-puntos summary").click();
  await capture("mis-puntos",await g.locator('.mis-puntos').evaluate(el=>el.getBoundingClientRect().top+scrollY-88));
  assert.equal(await g.locator('[src*="monolito/"],.resultado-final').count(),0);
  // Mapa. Se usa el porcentaje local y solo el puntaje de la semana informada por Ranking.
  const mapa=g.locator('[data-reto=mapa]'), semana=g.locator('#path [aria-current=step]');
  await mapa.click();
  await semana.waitFor();
  await g.waitForFunction(()=>{
    const r=document.querySelector('#path [aria-current=step]').getBoundingClientRect();
    return Math.abs(r.top+r.height/2-innerHeight/2)<2;
  });
  await g.waitForTimeout(450);
  assert.equal(await semana.getAttribute('data-w'),'2');
  assert.equal(await semana.locator('.cam-bloques').getAttribute('data-n'),'3');
  assert.equal(await g.locator('.cam-sem.futura[data-dibujo="semana-pendiente"]').count(),11);
  assert.equal(await g.locator('.cam-txt.pasada .cam-estrellas svg').count(),2);
  assert.match(await g.locator('.cam-txt.pasada').textContent(),/Parcial · faltan 2 cosas/);
  await capture('camino',await g.evaluate(()=>scrollY));
  await semana.click();
  await g.locator('#sheet.on .cam-resumen').waitFor();
  const datos=()=>g.locator('.cam-resumen dd').allTextContents();
  assert.deepEqual(await datos(),['1','9.900','146']);
  assert.equal(await g.locator('.cam-requisitos button').count(),4);
  assert.match(await g.locator('.cam-requisitos').innerText(),/Hábitos · 1\/5 días/);
  await capture('resumen',await g.evaluate(()=>scrollY));
  assert.ok(await g.locator('#s-body .tr-go').evaluate(b=>{
    const rect=b.getBoundingClientRect();
    return b.contains(document.elementFromPoint(rect.left+rect.width/2,rect.bottom-2));
  }), 'el acceso a la rutina queda libre de la barra');
  assert.match(await g.locator('.cam-dias').innerText(),/1 de 3[\s\S]*Hecho[\s\S]*6 % de vida a El Sillón/);
  await g.locator('.cam-requisitos [data-to=wk-habits]').click();
  await g.waitForFunction(()=>document.querySelector('#wk-habits').getBoundingClientRect().top<innerHeight/2);
  await g.locator('#s-close').click();
  await g.locator('#path [data-w="1"]').click();
  await g.locator('#sheet.on .cam-resumen').waitFor();
  assert.deepEqual(await datos(),['3','58.100']);
  assert.equal(await g.locator('.cam-requisitos button').count(),2);
  await capture('parcial',await g.evaluate(()=>scrollY));
  await g.locator('.cam-requisitos [data-act=control]').click();
  await g.locator('#sheet[data-mode=control] #ctl-blk').waitFor();
  await g.locator('#s-close').click();
  const jefe=g.locator('[data-jefe="4"]');
  await jefe.evaluate(el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-130,behavior:'instant'}));
  await g.locator('[data-ficha="4"] .cara[src]').evaluate(img=>img.decode());
  assert.ok(await g.locator('#path .cam-ficha').evaluateAll(fichas=>fichas.length===4 && fichas.every(f=>{
    const rect=f.getBoundingClientRect(), texto=f.previousElementSibling.getBoundingClientRect();
    const fase=[...document.querySelectorAll(".cam-fase")].find(el=>el.offsetTop>f.offsetTop);
    return texto.bottom<=rect.top && (!fase || rect.bottom<=fase.getBoundingClientRect().top);
  })), "las fichas dejan libres las paradas y la siguiente fase");
  await capture('jefe',await g.evaluate(()=>scrollY));
  // Tocar al jefe o a tu personaje lo hace hablar ahí mismo; la ficha abre el desafío.
  const globo=g.locator('.cam-globo'),dice=[];
  for(const quien of ['4','4','yo']){const b=g.locator(`[data-tocar="${quien}"]`);await b.scrollIntoViewIfNeeded();await b.click();
    assert.ok(await globo.isVisible());dice.push(await globo.innerText());assert.equal(await g.locator('.cam-reaccion').count(),1,'habla uno por vez');
    const r=await globo.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=g.viewportSize().width,'el globo entra en la pantalla');}
  assert.notEqual(dice[0],dice[1],'no repite la frase');assert.equal(await g.locator('#sheet.on').count(),0);
  await g.waitForFunction(()=>document.querySelector('.cam-globo').hidden&&!document.querySelector('.habla'));
  // El último jefe es tu versión anterior: cambia con el personaje.
  const final=()=>g.locator('[data-tocar="13"] .tira').getAttribute('data-dibujo');const antes=await final();await g.locator('#map-quien').click();
  assert.deepEqual([antes,await final()].sort(),['jefe-final-f-quieto','jefe-final-quieto']);await g.locator('#map-quien').click();
  await g.locator('#map-son').click();assert.equal(await g.locator('#map-son').getAttribute('aria-checked'),'false');assert.equal(await g.evaluate(()=>localStorage.getItem('elesfit-sonidos')),'no');await g.locator('#map-son').click();
  await jefe.click();
  await g.locator('#sheet.on .cam-desafio').waitFor();
  assert.match(await g.locator('.cam-desafio').innerText(),/80 % o más en la fase/);
  // El jefe se sobresalta al tocarlo y vuelve solo a su pose.
  const pose=g.locator('.cam-pose');await pose.click();assert.ok(await pose.evaluate(b=>b.classList.contains('toca')));
  await g.waitForFunction(()=>!document.querySelector('.cam-pose').classList.contains('toca'));
  assert.equal(await pose.locator('.toque').evaluate(i=>getComputedStyle(i).visibility),'hidden');assert.ok(await pose.locator('.ataque').evaluate(i=>i.naturalWidth===320&&getComputedStyle(i).visibility==='visible'));
  assert.match(await g.locator('.cam-vida').innerText(),/74 %/);assert.equal(await g.locator('.cam-req li').count(),2);
  assert.equal(await g.locator('#s-pct').innerText(),'21%', 'promedio de la fase, no porcentaje de la última semana');
  await capture('desafio',await g.evaluate(()=>scrollY));
  await g.locator('#s-close').click();
  await g.locator('[data-reto=logros]').click();await g.locator('.lg-jefes').waitFor();
  assert.deepEqual(await g.locator('.lg-jefes b').allInnerTexts(),['El Sillón','El Sin Tiempo','El Estancado','Tu versión anterior']);assert.equal(await g.locator('.lg-jefes .on').count(),0);
  assert.ok(await g.locator('.lg-jefes img').evaluateAll(l=>Promise.all(l.map(i=>i.decode().then(()=>i.naturalWidth===256))).then(r=>r.every(Boolean))));
  await capture('logros');
  await g.locator('[data-trofeo="8"]').click();await g.locator('#sheet.on .cam-gana').waitFor();assert.match(await g.locator('.cam-gana').innerText(),/Trofeo El Sin Tiempo[\s\S]*insignia Fase 2/);await g.locator('#s-close').click();
  await g.locator('[data-reto=ranking]').click();
  await g.locator('.rk-cuerpo :is(.propio,.yo)').waitFor();
  await g.locator(".rank-consent-card summary").click();
  await g.locator("#rank-consent-off").click();
  await g.waitForFunction(()=>document.querySelectorAll(".rk-pod li,.diaria tbody tr").length===3);
  assert.equal(await g.locator(".rk-cuerpo :is(.propio,.yo)").count(),0);
  now="2027-05-24T15:00:00Z";
  await g.reload();await g.waitForSelector("body.authorized");
  await g.waitForTimeout(600);
  assert.equal(await g.locator('[src*="monolito/"],.resultado-final').count(),0);
  assert.ok((await publishDemo(fixture,"",{uid,reviewed:true,code:"FINISHER",delivery:"certificado"},db.dependencies)).ok);
  await g.reload();await g.waitForSelector("dialog.resultado-final[open]");
  await capture("revelacion");
  await g.locator(".resultado-final button").click();
  await g.reload();await g.waitForSelector("body.authorized");
  // La graduación puede llegar un instante después: se cierra como lo haría la persona.
  await g.addLocatorHandler(g.locator("dialog.ci.gr[open]"),async()=>{await g.locator('dialog.ci.gr [data-ci="seguir"]').click();});
  await g.locator("#me-btn").click();await g.locator(".resultado-perfil").waitFor();
  assert.equal(await g.locator(".resultado-final").count(),0);
  await capture("perfil");
  await g.locator(".coleccion-prueba summary").click();
  assert.equal(await g.locator(".coleccion-prueba li").count(),15);
  assert.equal(await g.locator('.coleccion-prueba img[src$="-earned.png"]').count(),1);
  console.log(size,"OK");
  await g.close();
}
// Montar la sección real del panel con una identidad administrativa simulada.
const admin=await browser.newPage({viewport:{width:360,height:640}});
await admin.route("**/*",route=>{
  const url=new URL(route.request().url());
  return url.origin===base&&!url.pathname.endsWith("/admin/admin.js")?route.continue():route.abort();
});
await admin.goto(base+"/mapa/admin/");
await admin.evaluate(async()=>{
  const {mountClosing}=await import("./closing.js");
  const root=document.querySelector("#closing-panel");
  document.querySelector("main").dataset.auth="1";
  document.querySelector("#dashboard").hidden=false;document.querySelector("#login").hidden=true;
  for(const el of document.querySelectorAll("[data-sec]"))el.hidden=el.dataset.sec!=="ranking";
  root.hidden=false;
  const make=(tag,cls="",text="")=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
  let allowed=false,seen=false;
  const panel=mountClosing({root,make,isCurrent:()=>true,admin:{
    async alerts(group,review){
      if(!allowed)throw Error("Sin autorización");
      if(review)seen=review.note==="Nota de prueba";
      const item={date:"2027-02-11T12:00:00Z",reason:"Sincronización repetida",value:"Semana 2",id:"one"};
      if(seen)Object.assign(item,{note:"Nota de prueba",reviewedAt:item.date});
      return {items:[{name:"prueba",uid:"demo",alerts:[item]}]};
    }
  }});
  await panel.loadAlerts();
  if(!root.querySelector("#private-alerts").hidden)throw Error("Panel privado expuesto");
  allowed=true;
  await panel.loadAlerts();
});
await admin.locator("#private-alerts summary").click();
await admin.locator("#private-alerts textarea").fill("Nota de prueba");
await admin.locator("#private-alerts button").click();
await admin.getByText("Revisada · Nota de prueba").waitFor({state:"attached"});
await admin.locator("#private-alerts summary").click();
await admin.locator("#private-alerts").scrollIntoViewIfNeeded();
if(shot)await admin.screenshot({path:path.join(shot,"alertas-privadas.png")});
console.log("Panel privado OK");
assert.deepEqual(errors,[]);
}finally{await browser?.close();server.close()}
