// Prototipo del rediseño. Datos de ejemplo, en memoria: no toca cuentas ni servidor.
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia("(prefers-reduced-motion: reduce)").matches;
const vib=ms=>{try{navigator.vibrate?.(ms)}catch{}};
const nf=n=>Math.round(n).toLocaleString("es-AR");
const EX=[
 {n:"Sentadilla goblet",f:"sentadilla-goblet",r:"3 × 10–15",kg:16,rep:12},
 {n:"Press de pecho en máquina",f:"press-pecho-maquina",r:"3 × 10–15",kg:35,rep:12},
 {n:"Remo en polea sentado",f:"remo-polea-sentado",r:"3 × 10–15",kg:40,rep:12},
 {n:"Hip thrust",f:"hip-thrust",r:"3 × 12–15",kg:50,rep:14},
 {n:"Plancha",f:"plancha",r:"3 × 20–40 s",kg:0,rep:30,sec:1}];
const st={done:EX.map(()=>0),steps:4200,food:false,goal:7000,tab:0,ex:0};
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({done:st.done,steps:st.steps,food:st.food}));
if(hot?.data?.done)Object.assign(st,hot.data);
const trained=()=>st.done.every(d=>d>=3);

/* ---- Hoy ---- */
const ring=(id,lb)=>`<button type="button" class="ring tap" id="r-${id}"><svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="40"/><circle class="v" cx="46" cy="46" r="40" pathLength="100" style="stroke-dashoffset:100"/><text x="46" y="54"></text><path class="ck" d="m33 47 9 9 17-19"/></svg><b>${lb}</b><small></small></button>`;
$("#p-hoy").innerHTML=`<div class="hero"><div class="ph"></div><div class="day"><div class="n" id="dn">5</div><span>de 90 días<br>racha de 4</span></div><div class="line"><i style="transform:scaleX(${5/90})"></i></div><div class="next"><h2>Rutina A, cuerpo completo</h2><p>Sesión 3 de esta semana · 5 ejercicios</p></div></div>
<button type="button" class="big" id="go">Empezar</button>
<div class="rings">${ring("tr","Entreno")}${ring("st","Pasos")}${ring("fd","Comida")}</div>
<div class="week">${["L","M","M","J","V","S","D"].map((d,i)=>`<div class="${i<4?"ok":i==4?"now":""}">${d}<i>${i+1}</i></div>`).join("")}</div>
<p class="demo">Prototipo con datos de ejemplo. Nada se guarda en tu cuenta.</p>`;
function setRing(id,p,t,s,done){const r=$("#r-"+id);$(".v",r).style.strokeDashoffset=100-Math.min(p,1)*100;$("text",r).textContent=t;$("small",r).textContent=s;r.classList.toggle("done",done);r.classList.toggle("zero",!p)}
function paintHoy(){
 const sets=st.done.reduce((a,b)=>a+b,0);
 setRing("tr",sets/15,`${sets}/15`,trained()?"Listo":"series",trained());
 setRing("st",st.steps/st.goal,`${(st.steps/1000).toFixed(1).replace(".",",")}k`,st.steps>=st.goal?"Meta cumplida":`de ${nf(st.goal)}`,st.steps>=st.goal);
 setRing("fd",st.food?1:0,"–",st.food?"Bien hoy":"Marcar",st.food);
 $("#go").textContent=trained()?"Entreno hecho. Ver resumen":sets?"Seguir entrenando":"Empezar";
 $(".week .now").classList.toggle("ok",trained());
}
$("#r-tr").onclick=e=>openPlayer(e.currentTarget);$("#go").onclick=e=>openPlayer(e.currentTarget);
$("#r-fd").onclick=()=>{st.food=!st.food;vib(12);paintHoy()};
$("#r-st").onclick=()=>{
 openSheet(`<h2>Pasos de hoy</h2>`,rulerHTML("rs","pasos")+`<button type="button" class="big" id="svs">Guardar</button>`);
 let v=st.steps;ruler("rs",0,200,100,v,x=>v=x);
 $("#svs").onclick=()=>{const hit=v>=st.goal&&st.steps<st.goal;st.steps=v;closeSheet();setTimeout(()=>{paintHoy();if(hit){vib([20,40,20]);toast("Llegaste a tu meta de pasos")}},260)};
};
$("#p-hoy").addEventListener("scroll",e=>{const y=e.target.scrollTop;if(y<600&&!calm)$(".ph").style.transform=`translateY(${y*.35}px) scale(${1+y/2500})`;$("#hi").style.opacity=Math.max(0,1-y/120)},{passive:true});

/* ---- Regla que gira ---- */
const rulerHTML=(id,u)=>`<div class="rl"><div class="lab"><b class="n" id="${id}-v">0</b><span>${u}</span></div><div class="ruler" id="${id}" tabindex="0" role="slider" aria-label="${u}"></div></div>`;
function ruler(id,min,count,step,val,cb){
 const el=$("#"+id),out=$("#"+id+"-v");let last=-1;
 el.innerHTML=Array.from({length:count+1},(_,i)=>`<i class="${i%5?"":"m"}"></i>`).join("");
 const show=i=>{if(i===last)return;if(last>=0)vib(4);last=i;const v=min+i*step;out.textContent=nf(v);el.setAttribute("aria-valuenow",v);cb(v)};
 const at=i=>{el.scrollLeft=i*14};
 const idx=()=>Math.max(0,Math.min(count,Math.round(el.scrollLeft/14)));
 el.setAttribute("aria-valuemin",min);el.setAttribute("aria-valuemax",min+count*step);
 const s=Math.round((val-min)/step);at(s);show(s);
 requestAnimationFrame(()=>{at(s);el.onscroll=()=>show(idx())});
 el.onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();at(Math.max(0,Math.min(count,last+d)))}};
 // Con mouse también se arrastra.
 let x0=null,s0;el.onpointerdown=e=>{if(e.pointerType!=="mouse")return;x0=e.clientX;s0=el.scrollLeft;el.style.scrollSnapType="none";el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{if(x0!==null)el.scrollLeft=s0-(e.clientX-x0)};el.onpointerup=el.onpointercancel=()=>{if(x0===null)return;x0=null;el.style.scrollSnapType="";at(idx())};
}

/* ---- Entrenar ---- */
let ses=3;
function paintList(){
 $("#p-entrenar").innerHTML=`<h1>Entrenar</h1><div class="ses">${[1,2,3].map(i=>`<button type="button" data-s="${i}" class="${i===ses?"on":""} ${i<3||trained()?"ok":""}">Sesión ${i}</button>`).join("")}</div>
 ${ses===3?EX.map((e,i)=>`<button type="button" class="ex tap" data-e="${i}"><img src="img/${e.f}-1.webp" alt=""><span><h3>${e.n}</h3><small>${e.r}</small></span><span class="dots">${[0,1,2].map(k=>`<i class="${k<st.done[i]?"on":""}"></i>`).join("")}</span></button>`).join("")+`<button type="button" class="big" id="go2">${trained()?"Ver resumen":"Empezar sesión 3"}</button>`:`<p style="color:#bbb;padding:30px 0">Sesión ${ses} hecha: 15 series completas, rutina ${ses===1?"A":"B"}.</p>`}`;
 $$("[data-s]").forEach(b=>b.onclick=()=>{ses=+b.dataset.s;paintList()});
 $$("[data-e]").forEach(b=>b.onclick=()=>openPlayer(b,+b.dataset.e));
 const g=$("#go2");if(g)g.onclick=()=>openPlayer(g);
}
const player=$("#player");let figT,restRAF;
function openPlayer(from,i){
 const a=$("#app").getBoundingClientRect(),r=from.getBoundingClientRect();
 player.style.setProperty("--x",r.left-a.left+r.width/2+"px");player.style.setProperty("--y",r.top-a.top+r.height/2+"px");
 player.inert=false;player.setAttribute("aria-hidden","false");
 if(i===undefined){i=st.done.findIndex(d=>d<3)}
 st.ex=i<0?0:i;drawEx();void player.offsetWidth;player.classList.add("on");vib(10);
 if(i<0)finish();
}
function closePlayer(){clearInterval(figT);cancelAnimationFrame(restRAF);player.classList.remove("on");player.inert=true;player.setAttribute("aria-hidden","true");paintHoy();paintList()}
function drawEx(){
 const i=st.ex,e=EX[i],k=Math.min(st.done[i],3),all=k>=3;
 player.innerHTML=`<div class="pbar">${EX.map((_,j)=>`<i style="--p:${st.done[j]/3}"></i>`).join("")}</div>
 <div class="phead"><small>Ejercicio ${i+1} de 5</small><button type="button" class="x" id="px" aria-label="Cerrar">×</button></div>
 <div class="fig slide">${[1,2,3,4].map(n=>`<img src="img/${e.f}-${n}.webp" alt="${n===1?e.n:""}" class="${n===1?"on":""}">`).join("")}</div>
 <div class="pbody slide"><h2>${e.n}</h2><div class="meta">${e.r}<span class="dots" id="pd">${[0,1,2].map(n=>`<i class="${n<k?"on":""}"></i>`).join("")}</span></div>
 ${e.sec?"":rulerHTML("rk","kg")}${rulerHTML("rr",e.sec?"segundos":"repeticiones")}
 <button type="button" class="big" id="ok">${all?"Siguiente ejercicio":`Serie ${k+1} lista`}</button></div>
 <div id="rest"><div class="fill"></div><div class="top" id="rt"></div><div class="n" id="rn"></div><p id="rx"></p><div class="two"><button type="button" class="big" id="r15">+15 s</button><button type="button" class="big w" id="rsk">Saltar</button></div></div>
 <div id="fin"></div>`;
 if(!e.sec)ruler("rk",0,150,1,e.kg,v=>e.kg=v);ruler("rr",e.sec?5:1,e.sec?23:40,e.sec?5:1,e.rep,v=>e.rep=v);
 let f=0;const im=$$(".fig img"),seq=[0,1,2,3,2,1];clearInterval(figT);if(!calm)figT=setInterval(()=>{f=(f+1)%6;im.forEach((m,n)=>m.classList.toggle("on",n===seq[f]))},260);
 $("#px").onclick=closePlayer;
 $("#ok").onclick=()=>{
  if(st.done[i]>=3)return next();
  st.done[i]++;vib(18);$$("#pd i")[st.done[i]-1].classList.add("on");$$(".pbar i")[i].style.setProperty("--p",st.done[i]/3);
  if(trained())return setTimeout(finish,350);
  const last=st.done[i]>=3;rest(last?`Ahora viene ${EX[nextIdx()].n.toLowerCase()}`:`Serie ${st.done[i]+1} de 3 · ${e.sec?e.rep+" s":e.kg+" kg × "+e.rep}`,last);
 };
}
const nextIdx=()=>{for(let j=1;j<=5;j++){const n=(st.ex+j)%5;if(st.done[n]<3)return n}return -1};
function next(){const n=nextIdx();if(n<0)return finish();st.ex=n;drawEx()}
function rest(txt,move){
 let total=60,end=Date.now()+60e3;const el=$("#rest"),fill=$(".fill",el);$("#rt").textContent="Descansá";$("#rx").textContent=txt;fill.style.transform="none";
 requestAnimationFrame(()=>el.classList.add("on"));
 const stop=()=>{cancelAnimationFrame(restRAF);el.classList.remove("on");setTimeout(()=>{if(player.classList.contains("on"))move?next():drawSet()},move?380:120)};
 const drawSet=()=>{$("#ok").textContent=`Serie ${st.done[st.ex]+1} lista`};
 const tick=()=>{const l=Math.max(0,(end-Date.now())/1000);$("#rn").textContent=Math.ceil(l);fill.style.transform=`scaleY(${Math.min(1,l/total)})`;if(l<=0){vib([60,60,60]);return stop()}restRAF=requestAnimationFrame(tick)};
 $("#r15").onclick=()=>{end+=15e3;total=Math.max(total,(end-Date.now())/1000);vib(8)};$("#rsk").onclick=stop;tick();
}
function finish(){
 clearInterval(figT);const f=$("#fin");f.innerHTML=`<img class="badge" src="img/b-rachas-1.webp" alt=""><div class="n">5</div><h2>días de racha</h2><p>Sesión 3 completa: 15 series. Mañana es descanso, sumás con ${nf(st.goal)} pasos.</p><button type="button" class="big" id="fk">Volver a Hoy</button>`;
 f.classList.add("on");vib([30,50,30,50,80]);$("#fk").onclick=()=>{closePlayer();goTab(0);$("#p-hoy").scrollTo({top:0,behavior:calm?"auto":"smooth"})};
}

/* ---- Progreso ---- */
const SER={peso:{l:"Peso",u:"kg",d:[84.2,84,83.9,83.6,83.4],t:"desde el día 1",f:v=>v.toFixed(1).replace(".",",")},pasos:{l:"Pasos",u:"pasos",d:[8200,7400,9100,7600,4200],t:"hoy, meta 7.000",f:nf},fuerza:{l:"Fuerza",u:"kg",d:[12,12,14,14,16],t:"sentadilla goblet",f:nf}};
let ser="peso",cur=null,sel=4;
$("#p-progreso").innerHTML=`<h1>Progreso</h1><div class="chips">${Object.entries(SER).map(([k,s])=>`<button type="button" data-k="${k}">${s.l}</button>`).join("")}</div><div class="read"><div class="n" id="rv"></div><p id="ru"></p></div><svg id="chart" role="img" aria-label="Evolución de los últimos cinco días"></svg>
<h3 class="t">Tus 90 días <small>3 completos, 1 parcial</small></h3><div class="g90">${Array.from({length:91},(_,i)=>i<90?`<button type="button" data-d="${i+1}" class="${[1,2,3].includes(i)?"f":i===0?"h":i===4?"now":""}" aria-label="Día ${i+1}"></button>`:"").join("")}</div><p class="info" id="inf"></p>
<h3 class="t">Insignias</h3><div class="shelf">${[["rachas-1","Racha",1],["entrenos-1","Entrenos",1],["pasos-1","Pasos",1],["habitos-1","Hábitos",0],["fases-1","Fases",0],["controles-1","Controles",0]].map(b=>`<button type="button" class="tap ${b[2]?"":"off"}" data-b="${b[1]}" data-o="${b[2]}"><img src="img/b-${b[0]}.webp" alt="">${b[1]}</button>`).join("")}</div>`;
const norm=d=>{const a=Math.min(...d),b=Math.max(...d),r=b-a||1;return d.map(v=>(v-a)/r)};
function draw(p){
 const c=$("#chart"),W=c.clientWidth,H=200,xs=p.map((_,i)=>28+i*(W-56)/(p.length-1)),ys=p.map(v=>H-46-v*110);
 let d=`M${xs[0]},${ys[0]}`;for(let i=1;i<p.length;i++){const m=(xs[i-1]+xs[i])/2;d+=`C${m},${ys[i-1]} ${m},${ys[i]} ${xs[i]},${ys[i]}`}
 c.innerHTML=`<path d="${d}L${xs.at(-1)},${H-26}L${xs[0]},${H-26}Z" fill="#E6454D" opacity=".22"/><path d="${d}" fill="none" stroke="#E6454D" stroke-width="4" stroke-linecap="round"/><line x1="${xs[sel]}" x2="${xs[sel]}" y1="10" y2="${H-26}" stroke="#fff" stroke-opacity=".35"/><circle cx="${xs[sel]}" cy="${ys[sel]}" r="8" fill="#fff"/>${xs.map((x,i)=>`<text x="${x}" y="${H-4}" text-anchor="middle" font-size="13" font-family="Poppins" fill="${i===sel?"#fff":"#888"}">${["L","M","M","J","V"][i]}</text>`).join("")}`;
}
let mo;
function setSer(k){ser=k;$$("[data-k]").forEach(b=>b.classList.toggle("on",b.dataset.k===k));const a=cur||SER[k].d.map(()=>0),b=norm(SER[k].d),t0=performance.now();cancelAnimationFrame(mo);
 const f=t=>{const q=calm?1:Math.min(1,(t-t0)/520),e=1-(1-q)**3;cur=a.map((v,i)=>v+(b[i]-v)*e);draw(cur);if(q<1)mo=requestAnimationFrame(f)};mo=requestAnimationFrame(f);read()}
function read(){const s=SER[ser];$("#rv").textContent=s.f(s.d[sel]);const dif=s.d[sel]-s.d[0];$("#ru").innerHTML=`${s.u}<br>${ser==="peso"&&sel?`${dif<0?"−":"+"}${Math.abs(dif).toFixed(1).replace(".",",")} ${s.t}`:ser==="pasos"&&sel<4?"meta 7.000":ser==="peso"?"día 1":s.t}`}
$$("[data-k]").forEach(b=>b.onclick=()=>setSer(b.dataset.k));
{const c=$("#chart"),mv=e=>{const r=c.getBoundingClientRect(),n=Math.max(0,Math.min(4,Math.round((e.clientX-r.left-28)/((r.width-56)/4))));if(n!==sel){sel=n;vib(5);cancelAnimationFrame(mo);cur=norm(SER[ser].d);draw(cur);read()}};c.onpointerdown=mv;c.onpointermove=e=>{if(e.buttons)mv(e)}}
const dayTxt=d=>d<5?["Día 1: entreno y 8.200 pasos, sin comida marcada.","Día 2: descanso con 7.400 pasos.","Día 3: entreno, 9.100 pasos y comida.","Día 4: descanso con 7.600 pasos."][d-1]:d===5?"Día 5, hoy: te toca la rutina A.":`Día ${d}: semana ${Math.ceil(d/7)}, fase ${d<=28?1:d<=56?2:3}.`;
const pick=d=>{$$(".g90 .sel").forEach(x=>x.classList.remove("sel"));$(`[data-d="${d}"]`).classList.add("sel");$("#inf").textContent=dayTxt(d)};
$(".g90").onclick=e=>{const b=e.target.closest("[data-d]");if(b){vib(5);pick(+b.dataset.d)}};pick(5);
$$("[data-b]").forEach(b=>b.onclick=()=>toast(b.dataset.o==="1"?`${b.dataset.b}: nivel bronce ganado`:`${b.dataset.b}: todavía sin ganar`));

/* ---- Comunidad ---- */
const DB='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>';
const POSTS=[{w:"Caro M.",a:"hace 20 min",h:"Día de movilidad y a descansar",im:"mobility",f:14},{w:"Nico R.",a:"hace 1 h",h:"5 días de racha",n:5,f:22},{w:"Juli P.",a:"ayer",h:"Subí a 45 kg en remo",im:"stock-cable",f:9}];
let ct="muro";
function paintCom(){
 $("#p-comunidad").innerHTML=`<h1>Comunidad</h1><div class="chips"><button type="button" data-c="muro" class="${ct==="muro"?"on":""}">Muro</button><button type="button" data-c="rank" class="${ct==="rank"?"on":""}">Ranking</button></div>`+(ct==="muro"?`<div style="height:10px"></div>`+POSTS.map((p,i)=>`<article class="post ${p.n?"red":""}"><div class="who"><span class="av">${p.w[0]}</span><div><b>${p.w}</b><br><small>${p.a}</small></div></div><div class="im" data-p="${i}" ${p.im?`style="background-image:url(img/${p.im}.webp)"`:""}>${p.n?`<div class="n">${p.n}</div>`:""}<h2>${p.h}</h2></div><div class="act"><button type="button" class="fz ${p.on?"on":""}" data-f="${i}" aria-pressed="${!!p.on}">${DB}<span>Fuerza ${p.f+(p.on?1:0)}</span></button></div></article>`).join("")
 :[["Nico R.",96],["Caro M.",91],["Vos",84],["Juli P.",80],["Fede L.",66]].map((r,i)=>`<div class="rk ${r[0]==="Vos"?"me":""}"><span class="n">${i+1}</span><span class="av">${r[0][0]}</span><span class="bar"><b>${r[0]}</b><i style="width:${r[1]}%;animation-delay:${i*70}ms"></i></span><b>${r[1]}</b></div>`).join(""));
 $$("[data-c]").forEach(b=>b.onclick=()=>{ct=b.dataset.c;paintCom()});
 const give=(i,b,force)=>{const p=POSTS[i];if(force&&p.on)return;p.on=!p.on;b.classList.toggle("on",p.on);b.setAttribute("aria-pressed",p.on);$("span",b).textContent=`Fuerza ${p.f+(p.on?1:0)}`;vib(14)};
 const boom=i=>{const m=$(`[data-p="${i}"]`),x=document.createElement("div");x.className="burst";x.innerHTML=DB;m.append(x);setTimeout(()=>x.remove(),850)};
 $$("[data-f]").forEach(b=>b.onclick=()=>{give(b.dataset.f,b);if(POSTS[b.dataset.f].on)boom(b.dataset.f)});
 $$("[data-p]").forEach(m=>{let t=0;m.onclick=()=>{const n=Date.now();if(n-t<320){boom(m.dataset.p);give(m.dataset.p,$(`[data-f="${m.dataset.p}"]`),true)}t=n}});
}

/* ---- Navegación: las pantallas siguen al dedo ---- */
const pager=$("#pager"),panes=$$(".pane");
const IC=['<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>','<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>','<path d="m4 16 5-5 4 3 7-8M15 6h5v5"/>','<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.700 3.500 5.500"/>'];
$("#nav").insertAdjacentHTML("beforeend",["Hoy","Entrenar","Progreso","Comunidad"].map((l,i)=>`<button type="button" data-t="${i}" aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg></button>`).join(""));
const seen=new Set();
function mark(i){if(i===st.tab&&seen.has(i))return;st.tab=i;$$("[data-t]").forEach((b,j)=>{b.classList.toggle("on",j===i);b.toggleAttribute("aria-current",j===i)});if(!seen.has(i)){seen.add(i);[...panes[i].children].forEach((c,k)=>c.style.setProperty("--i",Math.min(k,8)));panes[i].classList.add("in");setTimeout(()=>panes[i].classList.remove("in"),1200);if(i===2){cur=null;setSer(ser)}}}
function goTab(i){pager.scrollTo({left:i*pager.clientWidth,behavior:calm?"auto":"smooth"})}
pager.addEventListener("scroll",()=>{const x=pager.scrollLeft/pager.clientWidth;$("#pill").style.transform=`translateX(${x*66}px)`;$("#hi").style.opacity=Math.max(0,1-x*3);mark(Math.round(x))},{passive:true});
$$("[data-t]").forEach(b=>b.onclick=()=>{const i=+b.dataset.t;vib(6);if(i===st.tab)panes[i].scrollTo({top:0,behavior:calm?"auto":"smooth"});else goTab(i)});
new ResizeObserver(()=>{pager.scrollLeft=st.tab*pager.clientWidth;if(cur)draw(cur)}).observe(pager);

/* ---- Hoja y aviso ---- */
const sheet=$("#sheet"),veil=$("#veil");
function openSheet(head,body){sheet.innerHTML=`<div class="h">${head}</div>${body}`;sheet.inert=false;sheet.classList.add("on");veil.classList.add("on");
 const h=$(".h",sheet);let y0=null,d=0,t0;h.onpointerdown=e=>{y0=e.clientY;d=0;t0=Date.now();h.setPointerCapture(e.pointerId);sheet.classList.add("drag")};
 h.onpointermove=e=>{if(y0===null)return;d=Math.max(0,e.clientY-y0);sheet.style.transform=`translateY(${d}px)`;veil.style.opacity=.65*(1-d/500)};
 h.onpointerup=h.onpointercancel=()=>{if(y0===null)return;y0=null;sheet.classList.remove("drag");sheet.style.transform="";veil.style.opacity="";if(d>90||d/(Date.now()-t0)>.5&&d>20)closeSheet()}}
function closeSheet(){sheet.classList.remove("on");veil.classList.remove("on");sheet.inert=true}
veil.onclick=closeSheet;
$("#me").onclick=()=>{const o=[["Datos y objetivo",""],["Dónde entreno","Gimnasio"],["Nutrición",""],["Anatomía 3D",""],["Lista de compras",""],["Herramientas",""],["Ajustes",""]];openSheet("<h2>Leo</h2>",o.map(x=>`<button type="button" class="opt tap">${x[0]}<small>${x[1]||"›"}</small></button>`).join(""));$$(".opt").forEach(b=>b.onclick=()=>toast("Esta sección sigue igual por ahora"))};
addEventListener("keydown",e=>{if(e.key==="Escape"){if(sheet.classList.contains("on"))closeSheet();else if(player.classList.contains("on"))closePlayer()}});
let tt;function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("on"),2000)}

paintList();paintCom();mark(0);
requestAnimationFrame(()=>requestAnimationFrame(paintHoy));
if(!calm){const t0=performance.now(),d=$("#dn");const f=t=>{const q=Math.min(1,(t-t0)/700);d.textContent=Math.max(1,Math.round(5*q));if(q<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
}
