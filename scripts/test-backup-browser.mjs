// Respaldo automático y cierre del ranking, con la app armada como PRODUCCIÓN y
// una cuenta simulada en memoria. No toca ningún servicio real.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
let chromium;try{({chromium}=await import('playwright'));}catch{({chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright'));}
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');const file=path.resolve(root,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  try{if(!file.startsWith(root+path.sep))throw Error();const body=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(body);}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`,API='https://api.elesfit.com.ar',KEY='elesfit-mapa-v1:elesfit-90:test-user:ELESFIT_90';
const docs=new Map(),hosts=new Set();let revision=0,now='2027-02-03T15:00:00Z',online=true,published=null,reviews=[],backupEnabled=true;
const store=(id,body,field)=>{if(!body){const d=docs.get(id);return {ok:true,enabled:true,[field]:d?.data??null,revision:d?.revision??null};}
  if((docs.get(id)?.revision??null)!==body.revision)return null;docs.set(id,{data:body[field],revision:`2027-02-03T15:00:0${++revision%10}.${String(revision).padStart(6,'0')}Z`});return store(id,null,field);};
const shot=process.env.SHOT_DIR;let browser;
try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const errors=[];
  let rafiGuidePending=false;
  async function phone(){
    const context=await browser.newContext({viewport:{width:360,height:780},serviceWorkers:'block',deviceScaleFactor:shot?2:1});context.setDefaultTimeout(8000);const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.href===base+'/mapa/firebase-config.js')return route.fulfill({contentType:'text/javascript',body:`export const firebaseConfig={projectId:'elesfit-90'};export const apiBase='${API}';`});
      if(url.origin===base)return route.continue();
      const headers={'access-control-allow-origin':base,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS'};
      if(url.pathname.endsWith('firebase-app.js'))return route.fulfill({headers,contentType:'text/javascript',body:'export const initializeApp=x=>x;'});
      if(url.pathname.endsWith('firebase-auth.js'))return route.fulfill({headers,contentType:'text/javascript',body:`const user={uid:'test-user',getIdToken:async()=>'synthetic-token'};const auth={currentUser:user};export const getAuth=()=>auth;export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};`});
      if(!url.hostname.endsWith('elesfit.com.ar'))return route.abort();
      hosts.add(url.hostname);if(request.method()==='OPTIONS')return route.fulfill({headers,status:204});
      const body=request.method()==='POST'?request.postDataJSON():null,json=x=>x?route.fulfill({headers,json:x}):route.fulfill({headers,status:409,json:{ok:false}});
      if(url.pathname==='/v1/platform/access')return json({ok:true,serverNow:now,modules:{reto90:{rafiGuidePending,editionId:'ELESFIT_90',state:now<'2027-05-02T03'?'read-write':'read-only',groupId:'ene27',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'},coaching:{state:'development',allowed:false},reto90Editions:[]}});
      if(url.pathname==='/v1/reto90/rafi-guide/finish'){
        assert.deepEqual(body,{});rafiGuidePending=false;return json({ok:true});
      }
      if(url.pathname==='/v1/ranking/consent')return json({ok:true,consent:body?.consent??false,displayName:body?.displayName??null});
      if(url.pathname==='/v1/reto90/eps/ranking')return json({ok:true,enabled:true,published:!!published,rows:published??[]});
      if(url.pathname.startsWith('/v1/reto90/')){
        if(!online)return route.abort();
        if(url.pathname.endsWith('/weekly-progress'))return json(backupEnabled?store('week-'+url.searchParams.get('week'),body,'data'):{ok:true,enabled:false,data:null,revision:null});
        if(url.pathname.endsWith('/assessment')){if(body)assert.equal(body.shareConsent,true);return json(store('control-'+url.searchParams.get('day'),body,'data'));}
        if(url.pathname.endsWith('/current-goal')&&body&&now>='2027-05-02T03')return route.fulfill({headers,status:403,json:{ok:false}});
        if(url.pathname.endsWith('/current-goal'))return json(store('goal',body,'goal'));
        if(url.pathname.endsWith('/initial-control'))return json({ok:true,enabled:false,baseline:null,revision:null});
      }
      if(url.pathname==='/admin/eps/closing/prepare')return json({ok:true,prepared:body.pageToken?1:10,failed:[],nextPageToken:body.pageToken?'':'10'});
      if(url.pathname==='/admin/eps/closing/review'){reviews.push(body);return json({ok:true});}
      if(url.pathname==='/admin/eps/closing/publish'){published=[{rank:1,name:'<b>Ana</b>',total:9100,me:false},{rank:2,name:'Beto',total:8000,me:true}];return json({ok:true,participants:2});}
      if(url.pathname==='/admin/eps/closing')return json({ok:true,throughDay:90,canPublish:true,publishedAt:null,missing:[],rows:[{rank:1,name:'<b>Ana</b>',username:'ana01',total:9100,throughDay:90,stale:false,missingWeeks:[],points:{training:3000,discipline:2000,sport:0,functional:1500,activity:1000,recovery:500,evaluation:500},awaiting:reviews.length?[]:[{category:'sport',day:90,hint:[{metric:'flex',before:10,after:14}]}]}]});
      return route.fulfill({headers,status:404,json:{ok:false}});
    });
    return page;
  }
  const open=async(page,wins=false)=>{if(!wins)await page.addLocatorHandler(page.locator('.streak-cel,.rf-fiesta'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true});await page.goto(base+'/mapa/');await page.waitForFunction(()=>document.body.classList.contains('authorized'));};
  const seed=(page,state)=>page.addInitScript(([k,s])=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(s));},[KEY,state]);

  // La guía se guarda por usuario aun sin activar el respaldo de entrenamientos.
  const bienvenida=async page=>{
    await page.emulateMedia({reducedMotion:"reduce"});
    await open(page);
    await page.fill("#w-name","Ana");
    for(const id of ["w-n1","w-nc","w-n2","w-go"]) await page.click("#"+id);
  };
  rafiGuidePending=true;
  const alta=await phone();
  await bienvenida(alta);
  const paso=async n=>{
    await alta.waitForSelector(`#guia-rafi[open][data-paso="${n}"]`);
    assert.equal(await alta.evaluate(()=>document.activeElement.id),"gr-titulo");
  };
  await paso(1);
  assert.equal(await alta.locator(".gr-escena img").isVisible(),true);
  await alta.keyboard.press("Tab");
  assert.equal(await alta.evaluate(()=>document.activeElement.textContent),"Saltar");
  await alta.click(".gr-ir");await paso(2);
  await alta.click(".gr-ir");await paso(3);
  await alta.goBack();await paso(2);
  await alta.click(".gr-ir");await paso(3);
  await alta.click(".gr-ir");
  await alta.waitForSelector("#guia-rafi",{state:"hidden"});
  assert.equal(await alta.locator("#v-inicio.on").count(),1);
  assert.equal(rafiGuidePending,false);
  await alta.context().close();
  const otro=await phone();
  await bienvenida(otro);
  assert.equal(await otro.locator("#guia-rafi[open]").count(),0);
  await otro.click("#me-btn");
  await otro.click("#ver-guia-rafi");
  await otro.click(".gr-saltar");
  await otro.waitForSelector("#guia-rafi",{state:"hidden"});
  assert.equal(await otro.locator("#v-perfil.on").count(),1);
  await otro.context().close();

  const profile=page=>page.evaluate(()=>{document.querySelector('#me-btn').click();});
  const state=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
  const week={s:[1,0,0,0],h:[1,0,0,0,0,0,0],p:[8200,0,0,0,0,0,0],ci:0,ct:0,nt:'nota privada',stepSources:['manual',null,null,null,null,null,null],habitRecorded:[true,false,false,false,false,false,false]};
  // 1. Celular con avance: se ofrece, no sube nada hasta que la persona lo activa.
  const a=await phone();await seed(a,{v:1,name:'Ana',lugar:'gym',goal:'muscle',w:{1:week},L:{},sets:{'f1a|0|1|0':[{kg:'20',reps:'8',done:1}]},c:{1:{peso:'75',flex:'10'}}});await open(a);
  await a.locator('#bk-alert').getByText('Tu avance está solo en este celular.').waitFor();assert.equal(docs.size,0);
  if(shot)await a.screenshot({path:shot+'/respaldo-inicio.png'});
  await a.locator('#bk-now').click();await a.locator('#backup-card').getByRole('button',{name:'Activar respaldo'}).waitFor();assert.equal(await a.locator('#bk-card').isHidden(),true);assert.equal(await a.locator('#weekly-sync-card').isHidden(),true);
  if(shot)await a.locator('#backup-card').screenshot({path:shot+'/respaldo-activar.png'});
  await a.getByRole('button',{name:'Activar respaldo'}).click();await a.getByText('Tu avance se guarda solo.').waitFor();
  assert.deepEqual([...docs.keys()].sort(),['control-1','goal','week-1']);assert.equal(JSON.stringify([...docs.values()]).includes('nota privada'),false);assert.equal(await a.locator('#bk-alert').isHidden(),true);
  if(shot)await a.locator('#backup-card').screenshot({path:shot+'/respaldo-activo.png'});
  assert.equal(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  // 2. Un cambio posterior se guarda solo al salir de la app; sin red avisa y después termina.
  online=false;await a.locator('#pf-goal').selectOption('fitness');
  const hide=()=>a.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;});
  await hide();await a.getByText('No pudimos llegar a tu cuenta.').waitFor();assert.equal(docs.get('goal').data,'muscle');
  online=true;await a.evaluate(()=>window.dispatchEvent(new Event('online')));await a.getByText('Tu avance se guarda solo.').waitFor();assert.equal(docs.get('goal').data,'fitness');
  // 3. Celular nuevo: recupera todo.
  const b=await phone();await open(b);await b.locator('#bk-alert').getByText('Tu cuenta tiene avance guardado').waitFor();
  await b.evaluate(()=>document.querySelectorAll('.scrim.on,#welcome.on').forEach(e=>e.classList.remove('on')));await b.evaluate(()=>document.querySelector('#bk-now').click());
  if(shot)await b.locator('#backup-card').screenshot({path:shot+'/respaldo-recuperar.png'});
  await b.evaluate(()=>[...document.querySelectorAll('#backup-acts button')].find(x=>x.textContent==='Recuperar mi avance').click());
  await b.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'{}').c?.[1]?.peso==='75',KEY);const restored=await state(b);assert.equal(restored.w[1].p[0],8200);assert.equal(restored.sets['f1a|0|1|0'][0].kg,'20');assert.equal(restored.goal,'fitness');
  // 4. Interruptor apagado en el servidor: no aparece nada nuevo.
  backupEnabled=false;const c=await phone();await seed(c,{v:1,name:'Caro',lugar:'casa',w:{1:week},L:{},sets:{}});await open(c);await profile(c);await c.waitForTimeout(300);assert.equal(await c.locator('#backup-card').isHidden(),true);backupEnabled=true;
  // 5. 2 de mayo: un día más para la última carga; el 3 ya es solo lectura.
  now='2027-05-02T15:00:00Z';docs.clear();const f=await phone();await seed(f,{v:1,name:'Ana',lugar:'gym',goal:'muscle',w:{1:week},L:{},sets:{},c:{}});await open(f);
  await f.locator('#last-call').waitFor();assert.equal(await f.evaluate(()=>document.body.classList.contains('read-only')),false);if(shot)await f.screenshot({path:shot+'/ult-inicio.png'});
  await f.locator('#last-call-go').click();await f.locator('#dy-in').fill('9500');await f.locator('#dy-in').blur();await f.locator('[data-act=food]').click();await f.waitForTimeout(500);if(shot)await f.screenshot({path:shot+'/ult-semana.png'});await f.locator('[data-act=close-day]').click();
  await f.evaluate(()=>document.querySelector('#bk-now').click());await f.getByRole('button',{name:'Activar respaldo'}).dispatchEvent('click');await f.getByText('Tu avance se guarda solo.').waitFor();
  assert.equal(docs.get('week-13').data.habits.steps[5],9500);assert.equal(docs.get('week-13').data.habits.daily[5],1);assert.equal(docs.has('goal'),false,'el objetivo ya cerró');assert.equal(await f.locator('#pf-goal').isDisabled(),true);
  now='2027-05-03T03:00:01Z';await f.reload();await f.waitForFunction(()=>document.body.classList.contains('authorized'));
  assert.equal(await f.evaluate(()=>document.body.classList.contains('read-only')),true);assert.equal(await f.locator('#last-call').isHidden(),true);assert.equal((await state(f)).w[13].p[5],9500);
  // 6. Racha e insignias: hacer el sábado la sesión del viernes también se festeja.
  now='2027-02-06T21:00:00Z';docs.clear();const set={kg:'20',reps:'10',done:1},g=await phone();
  await seed(g,{v:1,name:'Ana',lugar:'gym',goal:'muscle',w:{1:{...week,s:[1,1,0,0],p:[0,0,0,0,0,0,0],stepSources:[null,null,null,null,null,null,null],sessionModalities:['gym','gym','gym',null]}},L:{'f1a|0|1|2':'20 × 10','f1a|1|1|2':'20 × 10'},sets:{'f1a|0|1|2':[set],'f1a|1|1|2':[set]},c:{1:{sent:'30',pla:'45',peso:'75.5',gob:'12',gkg:'20'}}});await open(g,true);
  await g.locator('.badge-cel').getByText('Primer entrenamiento').waitFor();if(shot)await g.screenshot({path:shot+'/insignia.png'});await g.locator('#sc-continue').click();await g.waitForTimeout(700);assert.equal(await g.locator('.streak-cel,.rf-fiesta').count(),0,'no se repite');
  await g.locator('#h-week-ring').click();await g.locator('[data-set="f1a|2|1|2"][data-si="0"][data-field="kg"]').waitFor({state:'attached'});
  await g.evaluate(()=>{for(const [f,v] of [['kg','30'],['reps','10']]){const i=document.querySelector(`[data-set="f1a|2|1|2"][data-si="0"][data-field="${f}"]`);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));}});
  assert.equal((await state(g)).w[1].s[2],1);await g.waitForTimeout(900);assert.equal(await g.locator('.streak-cel,.rf-fiesta').count(),0,'no interrumpe el entrenamiento');
  await g.locator('#s-close').click();await g.locator('.rf-fiesta').waitFor();await g.waitForFunction(()=>document.querySelector('.rf-num')?.textContent==='3'&&!document.querySelector('#sc-continue').disabled);
  assert.equal(await g.locator('.rf-semana span').evaluateAll(a=>a.map(x=>x.className?1:0).join('')),'1010100','marca los días reales, no los corridos');await g.waitForTimeout(500);if(shot)await g.screenshot({path:shot+'/racha.png'});
  // Compartir cierra el festejo, abre el editor y la insignia espera su turno.
  await g.locator('#sc-share').click();await g.locator('.cs-cv').waitFor();assert.equal(await g.locator('.rf-fiesta').count(),0);await g.waitForTimeout(900);assert.equal(await g.locator('.badge-cel').count(),0,'la insignia no tapa el editor');if(shot){await g.locator('[data-design=simple]').click();await g.waitForTimeout(200);await g.screenshot({path:shot+'/racha-compartir.png'});}
  await g.locator('[data-cs=close]').click();await g.locator('.badge-cel').getByText('Semana 1',{exact:true}).waitFor();await g.locator('#sc-badges').click();await g.locator('#bd-box').getByText('2 de 24 insignias').waitFor();
  // Rafi arriba y en «Mi racha», en la misma etapa.
  assert.match(await g.locator('#top-racha-ico img').getAttribute('src'),/chico-calma\.webp$/);await g.evaluate(()=>document.querySelector('#top-racha').click());await g.getByRole('button',{name:'Tocar a Rafi, día 3'}).waitFor();await g.waitForTimeout(400);if(shot)await g.screenshot({path:shot+'/mi-racha.png'});
  await g.reload();await g.waitForTimeout(2200);assert.equal(await g.locator('.streak-cel,.rf-fiesta').count(),0,'al volver a abrir no se repite');
  await profile(g);await g.getByRole('button',{name:'Activar respaldo'}).click();await g.getByText('Tu avance se guarda solo.').waitFor();assert.equal(docs.get('control-1').data.metrics.pla,'45');
  // 7. Atrás y recargar: nunca se cae a la pantalla de servicios.
  const tab=()=>g.evaluate(()=>document.querySelector('.view.on').id+(document.querySelector('#sheet.on')?'+hoja':'')),is=async(x,why)=>{await g.waitForTimeout(250);assert.equal(await tab(),x,why);};
  await g.reload();await g.waitForFunction(()=>document.body.classList.contains('authorized'));await is('v-inicio','al recargar abre Hoy');
  await g.locator('.nav [data-v="comunidad"]').click();await is('v-comunidad');await g.locator('.nav [data-v="progreso"]').click();await is('v-progreso');await g.goBack();await is('v-inicio','Atrás vuelve a Hoy');
  await g.locator('.nav [data-v="progreso"]').click();await g.locator('#h-week-ring').evaluate(b=>b.click());await is('v-progreso+hoja');await g.goBack();await is('v-progreso','Atrás cierra la hoja');await g.goBack();await is('v-inicio');
  await g.locator('.nav [data-v="progreso"]').click();await is('v-progreso');await g.locator('.nav [data-v="inicio"]').click();await is('v-inicio');await g.locator('#h-week-ring').click();await is('v-inicio+hoja');await g.locator('#s-close').click();await is('v-inicio');assert.equal(await g.evaluate(()=>history.state),null);
  // Atajos a la vista: una receta desde Hoy y el Atlas desde la rutina, cada uno con su vuelta.
  await g.locator('#v-inicio .acc [data-go="nutricion"]').click();await is('v-nutricion');await g.locator('.nu-r').first().click();await is('v-receta');await g.goBack();await is('v-nutricion','Atrás en una receta vuelve a Nutrición');await g.goBack();await is('v-inicio');
  await g.locator('.nav [data-v="semana"]').click();await is('v-inicio+hoja');await g.locator('#sheet [data-go="anatomia"]').scrollIntoViewIfNeeded();if(shot){await g.waitForTimeout(500);await g.screenshot({path:shot+'/atlas-acceso.png'});}await g.locator('#sheet [data-go="anatomia"]').click();await is('v-anatomia');await g.locator('#an-back').click();await is('v-inicio+hoja','el Atlas vuelve a la rutina');await g.locator('#s-close').click();await is('v-inicio');
  for(const x of ['mapa','logros','ranking']){await g.locator('.nav [data-v="reto"]').click();await g.locator(`[data-reto="${x}"]`).click();await is('v-reto');assert.equal(await g.locator('#v-reto [data-reto-panel]:visible').count(),1);assert.equal(await g.locator(`[data-reto-panel="${x}"]`).isVisible(),true);}await g.goBack();await is('v-inicio');
  await profile(g);await g.locator('#platform-home').click();await g.getByRole('heading',{name:'Tu ELESFIT.'}).waitFor();await g.reload();await g.locator('#open-reto').waitFor();
  assert.equal(await g.evaluate(()=>{const r=document.querySelector('#access-root');return r.scrollHeight<=r.clientHeight+1;}),true,'servicios entra en una pantalla');await g.waitForTimeout(2500);if(shot)await g.screenshot({path:shot+'/servicios-360.png'});
  await g.locator('#open-reto').click();await g.waitForFunction(()=>document.body.classList.contains('authorized'));
  // 8. Panel: calcular, decidir, publicar. Después el grupo ve la tabla.
  now='2027-05-10T15:00:00Z';const d=await phone();d.on('dialog',x=>x.accept());await d.goto(base+'/mapa/admin/');await d.click('#more-tools');await d.locator('[data-tab=ranking]').click();await d.locator('#closing-prepare').click();
  await d.getByText('Queda 1 meta por decidir.').waitFor();assert.equal(await d.locator('#closing-publish').isDisabled(),true);assert.equal(await d.locator('#closing-items b').count(),0);
  await d.locator('#closing-items summary').dispatchEvent('click');if(shot)await d.locator('#closing-panel').screenshot({path:shot+'/ranking-panel.png'});await d.getByRole('button',{name:'Lograda',exact:true}).dispatchEvent('click');await d.getByText('Decisión guardada.').waitFor();assert.equal(reviews[0].outcome,'full');assert.equal(reviews[0].username,'ana01');
  await d.locator('#closing-prepare').click();await d.waitForFunction(()=>!document.querySelector('#closing-publish').disabled);await d.locator('#closing-publish').click();await d.getByText('Tabla provisional publicada con 2 participantes.').waitFor();
  assert.equal(await d.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const e=await phone();await seed(e,{v:1,name:'Beto',lugar:'gym',w:{1:week},L:{},sets:{}});await open(e);await e.locator('nav button[data-v="reto"]').click();
  await e.locator('#rank-list').getByText('9.100').first().waitFor();assert.equal(await e.locator('#rank-list .rk-p b b,#rank-list li b b').count(),0);assert.equal(await e.locator('#rank-list .rk-p.me').count(),1);if(shot)await e.locator('#rank-list').screenshot({path:shot+'/ranking-tabla.png'});
  assert.deepEqual([...hosts],['api.elesfit.com.ar']);assert.deepEqual(errors,[]);
  console.log('Backup browser: production build offers, saves, survives offline, restores on a new phone, stays hidden when off; ranking closing calculates, reviews, publishes and shows.');
}finally{await browser?.close();server.close();}
