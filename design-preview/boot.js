// Loaded only by the generated preview. Keep the real screens and their navigation.
const screenId=new URLSearchParams(location.search).get("screen")||"services";
const key="elesfit-mapa-v1:elesfit-preview:preview-atleta:ELESFIT_90";
const weeks=Object.fromEntries(Array.from({length:13},(_,i)=>[i+1,{s:[1,1,1,0],h:[1,1,1,1,1,1,0],p:[8200,9100,7400,9600,8400,7500,i===12?0:6400],ci:1,ct:1,nt:"Semana de muestra"}]));
if(screenId==="welcome")localStorage.removeItem(key);
else if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({v:1,name:"Alex Demo",lugar:"gym",grupo:"ene27",w:weeks,L:{},shop:{},bk:0,c:{1:{peso:"74",cin:"81"},5:{peso:"73",cin:"79"}}}));
document.addEventListener("click",event=>{
  if(event.target.closest('[data-act="step-start"],#prepare-steps')){event.preventDefault();event.stopImmediatePropagation();alert("Los sensores están desactivados en esta muestra.");return;}
  const a=event.target.closest("a");
  if(a&&(a.origin!==location.origin||a.hasAttribute("download"))){event.preventDefault();event.stopImmediatePropagation();}
  if(event.target.closest('input[type=file]')){event.preventDefault();event.stopImmediatePropagation();}
},true);
window.open=()=>null;
function protect(){
  for(const f of document.querySelectorAll('#auth-form input,#login input')){
    if(f.readOnly)continue;
    f.readOnly=true;f.autocomplete="off";f.value=f.type==="password"?"demo-visual":f.type==="email"?"alex@example.invalid":"alex_demo";
  }
  for(const f of document.querySelectorAll('input[type=file]'))f.disabled=true;
}
new MutationObserver(protect).observe(document.documentElement,{childList:true,subtree:true});
if(location.pathname==="/mapa/index.html"){
  document.addEventListener("DOMContentLoaded",async()=>{
    const ranking=document.querySelector("#v-ranking");
    const css=document.createElement("link");css.rel="stylesheet";css.href="/mapa/ui/eps-monolito.css";document.head.append(css);
    const actions=document.createElement("div");actions.className="stack";
    for(const [label,url] of [["Ver panel EPS","eps-dashboard.html"],["Ver logros","eps-achievements.html"],["Comparar las 15 insignias","monolito-gallery.html"]]){
      const b=document.createElement("button");b.className="btn ghost";b.textContent=label;b.onclick=()=>location.assign("/mapa/design-lab/"+url);actions.append(b);
    }
    const gallery=document.createElement("section");gallery.className="card";
    ranking.append(actions,gallery);
    const {renderMonolito,MONOLITO_VIEW_IDS:ids}=await import("/mapa/ui/eps-monolito-view.js");
    renderMonolito(gallery,{version:"monolito-relieve-v1",edition:"2027-02",official:false,bonusPoints:0,badges:ids.map((id,i)=>({id,state:i<5?"earned":i===5?"pending":"locked",assetState:i<5?"earned":"locked"}))});
  });
  let opened=false,tries=0;
  const timer=setInterval(()=>{
    if(++tries>150){clearInterval(timer);return}
    const click=s=>{const b=document.querySelector(s);if(!b||b.disabled)return false;b.click();return true};
    if(["login","pending","services"].includes(screenId)){clearInterval(timer);return}
    const direct={register:'[data-mode=register]',recover:'[data-mode=recover]',recipe:'#open-recetario',e02:'#open-e02'};
    if(direct[screenId]){if(click(direct[screenId]))clearInterval(timer);return}
    if(!opened){opened=click("#open-reto");return}
    if(screenId==="prelaunch"){clearInterval(timer);return}
    if(!document.body.classList.contains("authorized"))return;
    clearInterval(timer);
    if(["welcome","history","inicio"].includes(screenId))return;
    if(["semana","sets","steps","control"].includes(screenId)){
      click("#go-week");
      const target={sets:"#sessions",steps:"#walking",control:"#ctl-blk"}[screenId];
      if(screenId==="sets")click('#sessions [data-act="tog"]');
      if(screenId==="steps")click("#walking .day.open:not(:has(~ .day.open))");
      if(target)requestAnimationFrame(()=>document.querySelector(target)?.scrollIntoView({block:"start"}));
      return;
    }
    const target=document.querySelector('nav button[data-v="'+CSS.escape(screenId)+'"],[data-go="'+CSS.escape(screenId)+'"]');
    if(target)target.click();
    else if(screenId==="compras")click("[data-open-shop]");
  },75);
}
