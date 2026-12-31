// Insignias de comunidad: dibujo correcto y aviso al ganarlas, con el servidor
// anterior (sin dibujo ni niveles) y con el nuevo. No toca ningún servicio real.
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
const NOW='2027-02-03T15:00:00Z',hosts=new Set(),shot=process.env.SHOT_DIR,errors=[];let browser;
let edited='';const PIX=(await readFile(root+'/assets/v/insignias/insignia-total.webp')).toString('base64');
const DEF=[['primera','publicar','Publicar',1,[1,10,25,50]],['voz','voz','Voz del grupo',10,[3,10,25,50]],['alentador','alentador','Alentador',25,[5,20,50,100]],['comentario','comentario','Comentario destacado',1,[1,3,10,25]],['semana','semana','Publicación de la semana',1,[1,2,4,8]]];
try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  async function phone(kind,n){
    let calls=0;const context=await browser.newContext({viewport:{width:360,height:780},serviceWorkers:'block',deviceScaleFactor:shot?2:1});context.setDefaultTimeout(8000);const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    const badges=()=>DEF.map(([id,art,name,goal,tiers])=>{const v=n[id]||0;if(kind==='anterior')return {id,name,detail:'detalle '+id,goal,progress:Math.min(goal,v),earned:v>=goal};
      const level=tiers.filter(t=>v>=t).length,g=tiers[Math.min(level,3)];return {id,art,name,detail:'detalle '+id,goal:g,level,tiers,progress:Math.min(g,v),earned:level>0};});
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
      if(url.pathname==='/v1/platform/access')return json({ok:true,serverNow:NOW,modules:{reto90:{editionId:'ELESFIT_90',state:'read-write',groupId:'ene27',startAt:'2027-02-01T03:00:00Z',endAt:'2027-05-02T03:00:00Z'},coaching:{state:'development',allowed:false},reto90Editions:[]}});
      if(url.pathname.startsWith('/v1/reto90/community/')){
        const a=url.pathname.slice('/v1/reto90/community/'.length),me={who:'yo',name:'Ana',createdAt:NOW,fuerza:0};
        const other={id:'post-otra-01',who:'otra',name:'Beto',kind:'mensaje',ref:'',text:'Hola grupo',audience:'comunidad',createdAt:NOW,fuerza:0,comments:0,myFuerza:false,mine:false,photo:true};
        if(a==='profile'){calls++;return json({ok:true,consent:true,displayName:'Ana',handle:'yo',audience:'comunidad',badges:badges()});}
        if(a==='feed')return json({ok:true,posts:[other],featured:null});if(a==='friends')return json({ok:true,people:[]});
        if(a==='comments/edit'){edited=body.text;return json({ok:true});}
        if(a==='photo')return json({ok:true,image:PIX});
        if(a==='comments'&&!body)return json({ok:true,comments:[]});
        if(a==='comments'){n.voz=(n.voz||0)+1;return json({ok:true,comment:{...me,id:'comentario-0'+n.voz,text:body.text,mine:true}});}
        if(a==='post'){n.primera=(n.primera||0)+1;return json({ok:true,post:{...me,id:'post-mia-0'+n.primera,kind:'mensaje',ref:'',text:body.text,audience:'comunidad',comments:0,mine:true}});}
      }
      return route.fulfill({headers,status:404,json:{ok:false}});
    });
    await page.addInitScript(k=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({v: 1, guiaRafi: 2, name:'Ana',lugar:'gym',w:{},L:{},sets:{}}));},KEY);
    page.calls=()=>calls;return page;
  }
  const open=async p=>{await p.goto(base+'/mapa/');await p.waitForFunction(()=>document.body.classList.contains('authorized'));};
  const muro=async p=>{await p.locator('.nav [data-v="comunidad"]').click();await p.locator('[data-act="compose"]').waitFor();};
  const comment=async(p,t)=>{await p.locator('.cm-cform input').fill(t);await p.locator('.cm-cform button').click();await p.locator('.cm-c').getByText(t).waitFor().catch(async e=>{await p.screenshot({path:'/tmp/claude-0/-home-user/ffda5731-aa81-5e07-971e-764fab497f5e/scratchpad/av/falla.png'});throw e;});};
  const cel=p=>p.locator('.badge-cel'),loaded=(p,s)=>p.waitForFunction(q=>{const i=document.querySelector(q);return i&&i.complete&&i.naturalWidth>0;},s);

  // Servidor anterior: la primera publicación avisa con el dibujo de la comunidad.
  const old={},a=await phone('anterior',old);await open(a);await a.waitForTimeout(3600);assert.equal(await cel(a).count(),0,'sin insignias no avisa');
  await muro(a);await a.locator('[data-act="compose"]').click();await a.locator('#cm-text').fill('Arranco hoy');await a.locator('#cm-pub').click();
  await cel(a).getByText('Publicar',{exact:true}).waitFor();await loaded(a,'.bc-img img');assert.match(await a.locator('.bc-img img').getAttribute('src'),/comunidad\/insignia-publicar-1\.webp$/);
  if(shot){await a.waitForTimeout(1400);await a.screenshot({path:shot+'/aviso-comunidad.png'});}
  await a.locator('#sc-badges').click();await a.locator('.cm-badges').waitFor();assert.equal(await a.locator('.cm-badges img.cm-bimg').count(),5,'todas con su dibujo');assert.equal(await a.locator('.cm-badges .cm-bic').count(),0);
  if(shot){await a.locator('.cm-badges').scrollIntoViewIfNeeded();await a.waitForTimeout(500);await a.screenshot({path:shot+'/insignias-comunidad.png'});}
  await a.reload();await a.waitForFunction(()=>document.body.classList.contains('authorized'));await a.waitForTimeout(3800);assert.equal(await cel(a).count(),0,'no se repite al volver a abrir');

  // Servidor nuevo: comentar no consulta de más, y al tercero sube y avisa. Compartir abre el editor.
  // También: la foto aprobada se ve y un comentario se puede editar.
  const now2={voz:0},b=await phone('nuevo',now2);await open(b);await b.waitForTimeout(3000);await muro(b);await b.locator('.cm-post footer [data-act="comments"]').click();await b.locator('.cm-cform input').waitFor();
  const before=b.calls();await comment(b,'uno uno');await comment(b,'dos dos');await b.waitForTimeout(600);assert.equal(b.calls(),before,'no consulta el perfil en cada comentario');assert.equal(await cel(b).count(),0);
  await loaded(b,'[data-photo="post-otra-01"] img');
  await b.locator('.cm-c [data-act="cmenu"]').first().click();await b.locator('[data-act="cedit"]').click();await b.locator('.cm-eform input').fill('uno cambiado');await b.locator('.cm-eform button[type=submit]').click();await b.locator('.cm-c').getByText('uno cambiado').waitFor();assert.equal(edited,'uno cambiado');
  await comment(b,'tres tres');await cel(b).getByText('Voz del grupo',{exact:true}).waitFor();assert.match(await b.locator('.bc-img img').getAttribute('src'),/insignia-voz-1/);assert.match(await b.locator('.bc-x').textContent(),/^Bronce/);
  await b.locator('#sc-share').click();await b.locator('canvas').first().waitFor();await b.waitForTimeout(900);if(shot)await b.screenshot({path:shot+'/compartir-comunidad.png'});

  // Ganada mientras no estaba (comentario destacado por otras personas): avisa al abrir la app.
  const c=await phone('nuevo',{comentario:3});await open(c);await cel(c).getByText('Ya ganaste 2 insignias').or(cel(c).getByText('Ganaste 2 insignias')).waitFor();assert.match(await c.locator('.bc-img img').getAttribute('src'),/insignia-comentario-2/);
  assert.deepEqual([...hosts],['api.elesfit.com.ar']);assert.deepEqual(errors,[]);
  console.log('Community badges browser: right artwork with both servers, one notice per badge, no repeats, no extra calls, share opens.');
}finally{await browser?.close();server.close();}
