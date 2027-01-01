// Static module descriptors, independent of authorization transport and visual
// composition. The backend-derived access state is the only input to the reto card.
const RETO_STATES=Object.freeze({pending:"Inscripción pendiente de aprobación",blocked:"Acceso no habilitado",prelaunch:"Prepará tu inicio","read-write":"Reto activo","read-only":"Consultar historial"});
const ENTER={prelaunch:"Prepararme","read-write":"Entrar al reto","read-only":"Ver mi historial"};
const CAN_OPEN=new Set(["prelaunch","read-write","read-only"]);
// Navigation only: the administrative API still authorizes every request.
export function qaAdminIconMarkup({projectId,apiBase}={}){
  if(projectId!=="elesfit-90-staging"||apiBase!=="https://api-staging.elesfit.com.ar")return "";
  return '<a id="qa-admin-portal" class="auth-admin" href="admin/" aria-label="Panel de administración"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5.500c0 4.300 2.900 7.700 7 9.500 4.100-1.800 7-5.200 7-9.500V6l-7-3Z"/><path d="m9.300 12 2 2 3.500-3.700"/></svg></a>';
}
export function dashboardModules(state){
  const safeState=Object.hasOwn(RETO_STATES,state)?state:"blocked";
  return [
    {id:"reto90",buttonId:"open-reto",eyebrow:"RETO · 90 DÍAS",title:"Reto ELESFIT 90",detail:RETO_STATES[safeState],image:"../assets/v/trofeo.webp",enabled:CAN_OPEN.has(safeState)},
    {id:"coaching",eyebrow:"ENTRENAMIENTO PERSONAL",title:"Asesorías",detail:"Próximamente",image:"../assets/v/app/leandro-coaching.webp",enabled:false},
    {id:"recipe",buttonId:"open-recetario",eyebrow:"80 RECETAS",title:"Recetario ELESFIT",detail:"Conocé el producto",image:"../assets/v/app/food.webp",enabled:true},
    {id:"store",eyebrow:"PRODUCTOS ELESFIT",title:"Tienda",detail:"Próximamente",image:"../assets/v/app/store.webp",enabled:false},
  ].map(Object.freeze);
}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function dashboardCardsMarkup(state){
  return dashboardModules(state).map(m=>`<button type="button" class="platform-module${m.id==="coaching"||m.id==="store"?" platform-disabled":""}" data-module="${m.id}" ${m.buttonId?`id="${m.buttonId}"`:""} ${m.enabled?"":"disabled"}>${m.image?`<img src="${escapeHtml(m.image)}" alt="">`:'<span class="platform-symbol" aria-hidden="true">+</span>'}<span><small>${escapeHtml(m.eyebrow)}</small><b>${escapeHtml(m.title)}</b><em>${escapeHtml(m.detail)}</em></span>${m.id==="reto90"&&m.enabled?`<i class="svc-go">${ENTER[state]||"Entrar"}</i>`:""}</button>`).join("");
}
