const {chromium}=require('playwright'),fs=require('fs'),cr=require('crypto'),http=require('http'),path=require('path');const S=__dirname+'/..',R='/home/user/raf-app';
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');r.end(b);});}).listen(0,'127.0.0.1');
const AUD=()=>{const out=[],vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&+c.opacity>.05;};
 const isBox=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return r.width>120&&r.height>36&&parseFloat(c.borderTopLeftRadius)>=8&&(parseFloat(c.borderTopWidth)>0&&!/, 0\)$/.test(c.borderTopColor)||!/, 0\)$|transparent/.test(c.backgroundColor));};
 const top=document.querySelector('#sheet.on')||document.querySelector('.view.on');if(!top)return['sin vista'];
 const tw=document.createTreeWalker(top,NodeFilter.SHOW_TEXT);const seen=new Set();
 const chk=(e,r,t)=>{let b=e;while(b&&b!==top.parentElement&&!(isBox(b)&&b!==e))b=b.parentElement;let sc=e;while(sc&&sc!==top){const o=getComputedStyle(sc).overflowX;if(/auto|scroll/.test(o))return;sc=sc.parentElement;}
  if(r.right>innerWidth+1||r.left<-1)out.push('FUERA DE PANTALLA '+t);
  if(!b||b===top.parentElement||b===top)return;const q=b.getBoundingClientRect();const l=r.left-q.left,d=q.right-r.right,u=r.top-q.top,w=q.bottom-r.bottom;if(l<7||d<3||u<1||w<1){const k=t+' | '+b.className+'#'+b.id+' izq'+Math.round(l)+' der'+Math.round(d)+' arr'+Math.round(u)+' aba'+Math.round(w);if(!seen.has(k)){seen.add(k);out.push(k);}}};
 while(tw.nextNode()){const n=tw.currentNode;if(!n.nodeValue.trim())continue;const e=n.parentElement;if(!vis(e)||e.closest('svg,.sr-only,.nav'))continue;const g=document.createRange();g.selectNodeContents(n);for(const r of g.getClientRects())if(r.width>1)chk(isBox(e)?e.firstChild?.parentElement&&e:e,r,n.nodeValue.trim().slice(0,40));
  if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&getComputedStyle(e).overflowX==='hidden'&&getComputedStyle(e).textOverflow!=='ellipsis')out.push('CORTADO '+n.nodeValue.trim().slice(0,40));}
 for(const e of top.querySelectorAll('input:not([type=file]):not([type=checkbox]),textarea,select,button,img'))if(vis(e)){const r=e.getBoundingClientRect();let b=e.parentElement;while(b&&b!==top&&!isBox(b))b=b.parentElement;if(b&&b!==top&&e.tagName!=='IMG'&&!e.closest('.exr-sets,[style*=overflow]')){const q=b.getBoundingClientRect();if(r.right>q.right+1||r.left<q.left-1)out.push('CAMPO SALIDO '+e.tagName+'#'+e.id+'.'+e.className+' en '+b.className);}}
 return out;};
(async()=>{await new Promise(r=>srv.listening?r():srv.on('listening',r));const base='http://127.0.0.1:'+srv.address().port;const b=await chromium.launch();const errs=[];
const mk=async(w,iso,rich)=>{const c=await b.newContext({viewport:{width:w,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:4,serviceWorkers:'block'});const p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith(base))return u.endsWith('/auth-entry.js')?r.fulfill({contentType:'text/javascript',body:''}):r.continue();if(u.includes('fonts.googleapis'))return r.fulfill({contentType:'text/css',body:fs.readFileSync(S+'/f/css')});if(u.includes('fonts.gstatic')){const h=cr.createHash('md5').update(u+'\n').digest('hex').slice(0,12);return fs.existsSync(S+'/f/'+h)?r.fulfill({contentType:'font/woff2',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(S+'/f/'+h)}):r.abort();}return r.abort();});
 await p.goto(base+'/mapa/index.html');
 await p.evaluate(async([iso,rich])=>{const t0=performance.now(),now=Date.parse(iso);const w={},c={1:{peso:'84.5',cin:'92',pla:'40'}},L={},sets={};const N=10;for(let n=1;n<=N;n++)w[n]={s:n==4||n==7?[1,1,0,0]:[1,1,1,0],h:n%3?[1,1,1,1,1,1,1]:[1,1,1,0,1,0,1],p:n==10?[6200,7400,6900,8300,9100,8600,0]:n%4==2?[9000,8200,5600,9100,8000,4000,3000]:[9000,8200,8600,9100,8000,9000,8100],ci:0,ct:0,nt:'',pw:'84'};
  localStorage.setItem('elesfit-mapa-v1:elesfit-90:demo:ELESFIT_90',JSON.stringify({v:1,name:'Leandro',lugar:'gym',grupo:'ene27',goal:'muscle',w,c,L,sets,shop:{},bk:now}));
  const m=await import('./legacy-app.js');const docs={};const client={getRankingConsent:async()=>({ok:true,consent:true,displayName:'Leo'}),setRankingConsent:async()=>({ok:true,consent:true,displayName:'Leo'}),getWeeklyProgress:async()=>({enabled:true,data:null,revision:null}),saveWeeklyProgress:async()=>{throw Object.assign(Error(),{status:503})},getAssessment:async()=>({data:null,revision:null}),saveAssessment:async()=>{throw Object.assign(Error(),{status:503})},getCurrentGoal:async()=>({goal:null,revision:null}),saveCurrentGoal:async()=>({goal:'muscle',revision:'x'})};
  m.mountLegacyApp({uid:'demo',authorization:{authorized:true,editionId:'ELESFIT_90',groupId:'ene27',access:'read-write',serverNow:now},getServerNow:()=>now+performance.now()-t0,isCurrentSession:()=>true,authClient:client,firebaseProjectId:'elesfit-90'});document.body.classList.add('authorized');document.querySelector('#access-root')?.setAttribute('hidden','');},[iso,rich]);
 await p.evaluate(()=>document.getElementById('welcome')?.classList.remove('on'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);return p;};
const tag=[];const step=async(p,w,name,f)=>{try{await f();}catch(e){tag.push(w+' '+name+': NO ABRIÓ '+e.message.split('\n')[0]);return;}await p.waitForTimeout(450);await p.evaluate(()=>document.querySelectorAll('.view.on details,#sheet.on details').forEach(d=>d.open=true));await p.waitForTimeout(150);const r=await p.evaluate(AUD);tag.push(w+' '+name+': '+(r.length?'\n   '+r.join('\n   '):'ok'));if(w===393)await p.screenshot({path:`${S}/a/${name}.png`,fullPage:false});};
const go=(p,v)=>p.evaluate(v=>{document.querySelector('#s-close')?.click();const x=document.createElement('button');x.dataset.go=v;document.querySelector('#v-inicio').append(x);x.click();x.remove();},v);

{const w=393,iso='2027-04-10T21:00:00Z';const p=await mk(w,iso,1);await p.setViewportSize({width:393,height:852});await p.waitForTimeout(1500);
for(let k=0;k<4;k++){const x=p.locator('#sc-continue:visible');if(await x.count())await x.first().click().catch(()=>{});await p.waitForTimeout(400);}
await go(p,'progreso');await p.waitForTimeout(1500);
await p.locator('#v-progreso button').filter({hasText:/^Pasos$/}).first().click();await p.waitForTimeout(1500);

const G={};
G.celdas=await p.evaluate(()=>[...document.querySelectorAll('.pg-90 button')].map(b=>{const r=b.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,k:b.className}}));
await p.addStyleTag({content:'.sacar{visibility:hidden!important}*{animation:none!important;transition:none!important}'});
await p.screenshot({path:S+'/peli/cap/a-lleno.png'});
await p.evaluate(()=>document.querySelectorAll('.pg-90 button:not(.fut)').forEach(b=>b.classList.add('sacar')));
await p.screenshot({path:S+'/peli/cap/a.png'});
await p.evaluate(()=>document.querySelectorAll('.sacar').forEach(b=>b.classList.remove('sacar')));
await p.evaluate(()=>{const v=[...document.querySelectorAll('#v-progreso svg')].filter(s=>s.getBoundingClientRect().width>200)[0];const y=v.getBoundingClientRect().top;scrollBy(0,y-330);});await p.waitForTimeout(500);
await p.screenshot({path:S+'/peli/cap/b-lleno.png'});
G.svg=await p.evaluate(()=>{const v=[...document.querySelectorAll('#v-progreso svg')].filter(s=>s.getBoundingClientRect().width>200)[0],r=v.getBoundingClientRect();window.V=v;return {r:[r.x,r.y,r.width,r.height],vb:v.getAttribute('viewBox'),html:v.outerHTML,padre:v.parentElement.outerHTML.slice(0,1800)}});
await p.evaluate(()=>V.querySelectorAll('.ar,.cr,.ln,.pt,.gl,.gt').forEach(e=>e.classList.add('sacar')));await p.screenshot({path:S+'/peli/cap/b.png'});
require('fs').writeFileSync(S+'/peli/cap/g.json',JSON.stringify(G));console.log(G.svg.r,G.svg.vb,G.svg.html.slice(0,3500));
}
console.log('errores',errs);await b.close();srv.close();})().catch(e=>{console.log(e);process.exit(1)});
