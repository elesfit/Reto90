// Local browser smoke test with synthetic Firebase/session responses only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import {MONOLITO_IDS} from '../backend/lib/eps-monolito.mjs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.css':'text/css'};
const server=createServer(async(req,res)=>{
  const file=path.join(root,new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
  try{if(!file.startsWith(root+path.sep))throw Error();res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:360,height:780},serviceWorkers:'block'});page.addLocatorHandler(page.locator('.streak-cel'),()=>page.locator('#sc-continue').click(),{noWaitAfter:true}); // el aviso de logros se cierra como lo haría la persona

  let state='pending',savedBaseline=null,savedPhoto=null,weeklyCalls=0,savedGoal=null,savedAssessment=null,readinessCalls=0;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const weeklyData={day:1,sessions:[1,0,0,0],habits:{daily:[1,0,0,0,0,0,0],steps:[8000,0,0,0,0,0,0],checkIn:0},loads:{"f1a|0|1|0":{sets:[{kg:"20",reps:"8",done:1}]},"f1a|0|1|2":{sets:[{kg:"22",reps:"9",done:1}]}}};
  await page.route('**/*',async route=>{
    const url=route.request().url();
    if(url===base+'/mapa/firebase-config.js')return route.fulfill({contentType:'text/javascript',body:`export const firebaseConfig={projectId:'elesfit-90-staging'};export const apiBase='https://api-staging.elesfit.com.ar';`});
    if(url.startsWith(base+'/'))return route.continue();
    const cors={'access-control-allow-origin':base,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, OPTIONS'};
    if(url.includes('gstatic.com/firebasejs/')&&url.endsWith('firebase-app.js'))return route.fulfill({headers:cors,contentType:'text/javascript',body:'export const initializeApp=x=>x;'});
    if(url.includes('gstatic.com/firebasejs/')&&url.endsWith('firebase-auth.js'))return route.fulfill({headers:cors,contentType:'text/javascript',body:`const user={uid:'test-user',getIdToken:async()=> 'synthetic-token'};export const getAuth=()=>({currentUser:user});export const setPersistence=async()=>{};export const browserLocalPersistence={};export const onIdTokenChanged=(a,cb)=>{queueMicrotask(()=>cb(user));return ()=>{};};export const signInWithCustomToken=async()=>{};export const signOut=async()=>{};`});
    if(url.endsWith('/v1/reto90/payment/order')){if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});assert.deepEqual(route.request().postDataJSON(),{});return route.fulfill({headers:cors,json:{ok:true,state:'pending',entitlement:'held',checkoutUrl:'https://www.mercadopago.com.ar/checkout/v1/redirect?order_id=ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9'}});}
    if(url.endsWith('/v1/platform/access'))return route.request().method()==='OPTIONS'?route.fulfill({headers:cors,status:204}):route.fulfill({headers:cors,json:{ok:true,serverNow:state==='read-write'?'2027-02-01T03:00:01Z':'2027-01-31T03:00:00Z',modules:{reto90:{editionId:'ELESFIT_90',state,...(state==='pending'?{}:{groupId:'ene27',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'})},coaching:{state:'development',allowed:false},reto90Editions:[{editionId:'ELESFIT_90_2027_E02',groupId:'jun27',state:'pending',startAt:'2027-06-07T03:00:00.000Z',endAt:'2027-09-05T03:00:00.000Z',mapAvailable:false}]}}});
    if(url.endsWith('/v1/reto90/eps/self'))return route.request().method()==='OPTIONS'?route.fulfill({headers:cors,status:204}):route.fulfill({headers:cors,json:{ok:true,version:'eps-projection-v1',official:false,monolito:{version:'monolito-relieve-v1',edition:'2027-02',official:false,bonusPoints:0,badges:MONOLITO_IDS.map(id=>({id,state:'locked',assetState:'locked'}))}}});
    if(url.endsWith('/v1/ranking/consent'))return route.request().method()==='OPTIONS'?route.fulfill({headers:cors,status:204}):route.fulfill({headers:cors,json:{ok:true,consent:false}});
    if(url.endsWith('/v1/reto90/weekly-progress?week=1')){if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});assert.equal(route.request().method(),'GET');weeklyCalls++;return route.fulfill({headers:cors,json:{ok:true,enabled:true,data:weeklyData,revision:'2027-02-01T03:00:01Z'}});}
    if(url.endsWith('/v1/reto90/current-goal')){if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});if(route.request().method()==='POST'){const b=route.request().postDataJSON();assert.equal(b.shareConsent,true);savedGoal=b.goal;}return route.fulfill({headers:cors,json:{ok:true,goal:savedGoal,revision:savedGoal===null?null:'2027-02-01T03:00:01Z'}});}
    if(url.endsWith('/v1/reto90/assessment?day=1')){if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});if(route.request().method()==='POST'){const b=route.request().postDataJSON();assert.equal(b.shareConsent,true);savedAssessment=b.data;}return route.fulfill({headers:cors,json:{ok:true,data:savedAssessment,revision:savedAssessment===null?null:'2027-02-01T03:00:01Z'}});}
    if(url.endsWith('/v1/reto90/initial-control')){if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});if(route.request().method()==='POST'){const b=route.request().postDataJSON();assert.equal(b.shareConsent,true);savedBaseline={name:b.name,lugar:b.lugar,peso:b.peso,cin:b.cin,cad:b.cad,goal:b.goal};}return route.fulfill({headers:cors,json:{ok:true,enabled:true,photosEnabled:true,baseline:savedBaseline,revision:savedBaseline?'2026-12-01T03:00:00Z':null}});}
    if(new URL(url).pathname.startsWith('/v1/reto90/initial-photo')){
      if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});
      if(new URL(url).pathname.endsWith('/remove')){savedPhoto=null;return route.fulfill({headers:cors,json:{ok:true}});}
      if(route.request().method()==='POST'){assert.equal(new URL(url).searchParams.get('consent'),'true');savedPhoto=route.request().postDataBuffer();return route.fulfill({headers:cors,json:{ok:true}});}
      return savedPhoto?route.fulfill({headers:{...cors,'content-type':'image/jpeg'},body:savedPhoto}):route.fulfill({headers:cors,status:404,json:{ok:false}});
    }
    const adminPath=new URL(url).pathname;
    if(['/admin/enrollments','/admin/audit','/admin/payments/sandbox/readiness','/admin/eps/source-queue'].includes(adminPath)){
      if(route.request().method()==='OPTIONS')return route.fulfill({headers:cors,status:204});
      assert.equal(route.request().method(),'GET');assert.equal(route.request().headers().authorization,'Bearer synthetic-token');
      if(adminPath==='/admin/enrollments')return route.fulfill({headers:cors,json:{ok:true,items:[],nextPageToken:''}});
      if(adminPath==='/admin/audit')return route.fulfill({headers:cors,json:{ok:true,events:[],nextPageToken:''}});
      if(adminPath==='/admin/eps/source-queue'){assert.equal(new URL(url).searchParams.get('username'),'athlete');return route.fulfill({headers:cors,json:{ok:true,version:'eps-source-review-v1',official:false,candidates:[{category:'training',day:1,verified:false,credit:0}]}});}
      readinessCalls++;return route.fulfill({headers:cors,json:{ok:true,sellerMatches:true,testAccount:true,applicationVerified:true,webhookConfigured:false,diagnostic:'seller-confirmed'}});
    }
    return route.abort();
  });
  // El Perfil se abre desde la foto de la cabecera; lo menos usado está plegado en «Avanzado».
  const openPerfil=async()=>{await page.locator('#me-btn').click();await page.locator('#v-perfil.on').waitFor();await page.evaluate(()=>document.querySelectorAll('#v-perfil details').forEach(d=>{d.open=true;}));};
  await page.goto(base+'/mapa/');await page.getByRole('heading',{name:'Tu ELESFIT.'}).waitFor();
  await page.locator('#open-e02').click();
  await page.getByRole('heading',{name:'RETO ELESFIT 90 · E02'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'Mapa no disponible'}).isDisabled(),true);
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('authorized')),false);
  await page.locator('#platform-back').click();
  for(const width of [320,360,430]){
    await page.setViewportSize({width,height:780});
    assert.equal(await page.evaluate(()=>{const root=document.querySelector('#access-root'),card=root.querySelector('.auth-card');return root.scrollWidth<=root.clientWidth+1&&card.scrollWidth<=card.clientWidth+1;}),true);
  }
  await page.setViewportSize({width:360,height:780});
  assert.equal(await page.locator('#access-root').evaluate(el=>getComputedStyle(el).getPropertyValue('--ef-red').trim()),'#E6454D');
  await page.locator('#access-root').evaluate(el=>el.setAttribute('data-ef-theme','light'));
  // Tema claro: las tarjetas comunes toman el panel claro; la del Reto es una foto con texto blanco
  // y conserva un fondo oscuro de respaldo para que el texto se lea si la foto no carga.
  // El color cambia con transición: se espera el valor final.
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#open-recetario')).backgroundColor==='rgb(244, 244, 244)',null,{timeout:3000});
  assert.equal(await page.locator('#open-reto').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(18, 18, 18)');
  assert.match(await page.locator('#open-reto').evaluate(el=>getComputedStyle(el).backgroundImage),/leandro-deadlift\.webp/);
  await page.locator('#access-root').evaluate(el=>el.setAttribute('data-ef-theme','dark'));
  assert.equal(await page.locator('#open-reto').isDisabled(),true);
  assert.equal(await page.locator('#qa-admin-portal').getAttribute('href'),'admin/');
  await page.locator('#sandbox-order-create').click();await page.getByText('Orden de prueba pendiente.').waitFor();assert.match(await page.locator('#sandbox-order-link').getAttribute('href'),/^https:\/\/www\.mercadopago\.com\.ar\/checkout\/v1\/redirect\?order_id=ORDTST/);
  assert.equal(await page.getByRole('button',{name:/Asesorías Personalizadas/}).isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:/Tienda ELESFIT/}).isDisabled(),true);
  await page.locator('#open-recetario').click();await page.getByRole('heading',{name:'Recetario ELESFIT.'}).waitFor();
  assert.equal(await page.locator('a[href*="hotmart"]').count(),0);await page.locator('#platform-back').click();
  assert.equal(await page.getByRole('link',{name:'Privacidad'}).getAttribute('href'),'legal.html#privacidad');
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('authorized')),false);
  state='prelaunch';await page.locator('#platform-refresh').click();await page.locator('#open-reto').click();
  await page.getByRole('heading',{name:'Prepará tu comienzo.'}).waitFor();
  await page.locator('#baseline-name').fill('Atleta de prueba');await page.locator('#baseline-peso').fill('75');await page.locator('#baseline-goal').selectOption('muscle');await page.getByRole('button',{name:'Guardar datos iniciales'}).click();
  await page.getByText('Datos guardados en este dispositivo.').waitFor();
  await page.locator('#share-baseline-consent').check();await page.locator('#share-baseline').click();await page.getByText('Datos iniciales guardados en tu cuenta.').waitFor();assert.equal(savedBaseline.peso,'75');assert.equal(savedBaseline.goal,'muscle');
  const jpeg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=16;c.height=16;const ctx=c.getContext('2d');ctx.fillStyle='#E6454D';ctx.fillRect(0,0,16,16);return c.toDataURL('image/jpeg').split(',')[1];});
  await page.locator('#baseline-photo-fr').setInputFiles({name:'synthetic.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')});
  await page.getByText('Foto inicial guardada en este dispositivo.').waitFor();
  await page.locator('#share-photo-consent').check();await page.locator('#share-photo').click();await page.getByText('Fotografía compartida de forma privada.').waitFor();assert.ok(savedPhoto?.length>20);
  await page.locator('#restore-photo').click();await page.getByText('Fotografía recuperada en este dispositivo.').waitFor();
  await page.locator('#remove-photo').click();await page.getByText('Copia remota retirada. La foto local se conserva.').waitFor();assert.equal(savedPhoto,null);
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('authorized')),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  state='read-write';await page.locator('#platform-refresh').click();await page.getByRole('heading',{name:'Tu ELESFIT.'}).waitFor();await page.locator('#open-reto').click();
  await page.waitForFunction(()=>document.body.classList.contains('authorized'));
  await openPerfil();
  await page.locator('#weekly-sync-card').waitFor({state:'visible'});
  page.once('dialog',dialog=>dialog.accept());await page.locator('#weekly-sync-button').click();await page.getByText('Semana recuperada. No modificamos tus datos privados.').waitFor();
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('elesfit-mapa-v1:elesfit-90-staging:test-user:ELESFIT_90')));
  assert.equal(restored.w[1].p[0],8000);assert.equal(restored.name,'Atleta de prueba');assert.equal(restored.c[1].peso,'75');
  assert.equal(restored.sets['f1a|0|1|0'][0].kg,'20');assert.equal(restored.sets['f1a|0|1|2'][0].kg,'22');assert.equal(await page.locator('#pf-goal').inputValue(),'muscle');
  await page.locator('#pf-goal').selectOption('fitness');await page.locator('#goal-consent').check();await page.locator('#goal-save').click();await page.getByText('Objetivo privado guardado en tu cuenta.').waitFor();assert.equal(savedGoal,'fitness');assert.equal(savedBaseline.goal,'muscle');
  await page.locator('#pf-goal').selectOption('fat-loss');page.once('dialog',dialog=>dialog.accept());await page.locator('#goal-load').click();await page.getByText('Objetivo recuperado de tu cuenta.').waitFor();assert.equal(await page.locator('#pf-goal').inputValue(),'fitness');
  await page.locator('#weekly-sync-button').click();await page.getByText('Las copias coinciden.').waitFor();assert.equal(weeklyCalls,3);
  await page.locator('#photo-withdraw-card').waitFor({state:'visible'});page.once('dialog',dialog=>dialog.accept());await page.locator('#photo-withdraw-button').click();await page.getByText('Copia remota retirada. Tu foto local se conserva.').waitFor();
  await page.locator('nav button[data-v="progreso"]').click();await page.locator('#v-progreso [data-ctl="1"]').first().click();
  await page.locator('#assessment-consent').check();await page.locator('#assessment-save').click();await page.getByText('Control privado guardado en tu cuenta.').waitFor();assert.equal(savedAssessment.metrics.peso,'75');
  await page.locator('#ctl-blk [data-c="peso"]').fill('76');page.once('dialog',dialog=>dialog.accept());await page.locator('#assessment-load').click();await page.getByText('Control recuperado de tu cuenta.').waitFor();assert.equal(await page.locator('#ctl-blk [data-c="peso"]').inputValue(),'75');assert.equal(savedBaseline.peso,'75');
  await page.locator('nav button[data-v="comunidad"]').click();await page.locator('#v-comunidad [data-go="ranking"]').click();await page.locator('#eps-monolito-host .eps-monolito-card').first().waitFor();assert.equal(await page.locator('#eps-monolito-host .eps-monolito-card').count(),15);assert.equal(await page.locator('#eps-monolito-host img[src$="-earned.png"]').count(),0);await openPerfil();assert.equal(await page.locator('#eps-monolito-host .eps-monolito-card').count(),0);
  await page.goto(base+'/mapa/');await page.locator('#qa-admin-portal').click();await page.locator('[data-tab=pruebas]').click();await page.getByRole('button',{name:'Validar credenciales de prueba'}).waitFor({state:'visible'});await page.getByRole('button',{name:'Validar credenciales de prueba'}).click();
  await page.getByText('Vendedor: Confirmado. Cuenta de prueba: Confirmado. Aplicación: Confirmado. Firma webhook: Pendiente. Vendedor de prueba confirmado.').waitFor();assert.equal(readinessCalls,1);
  await page.locator('[data-tab=ranking]').click();await page.locator('#eps-source-username').fill('athlete');await page.locator('#eps-source-load').click();await page.getByText('Entrenamiento · Día 1').waitFor();await page.getByText('1 registro(s) pendiente(s). No se asignaron puntos.').waitFor();await page.locator('#eps-source-username').fill('other');assert.equal(await page.locator('#eps-source-results .item').count(),0);
  assert.deepEqual(errors,[]);console.log('Browser smoke: access, baseline, weekly restore, current goal, private assessment and staging payment-readiness passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
