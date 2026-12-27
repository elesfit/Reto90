// Static module descriptors, independent of authorization transport and visual
// composition. The backend-derived access state is the only input to the reto card.
const RETO_STATES=Object.freeze({pending:"Inscripción pendiente de aprobación",blocked:"Acceso no habilitado",prelaunch:"Prepará tu inicio","read-write":"Reto activo","read-only":"Consultar historial"});
const CAN_OPEN=new Set(["prelaunch","read-write","read-only"]);
export function dashboardModules(state){
  const safeState=Object.hasOwn(RETO_STATES,state)?state:"blocked";
  return [
    {id:"reto90",buttonId:"open-reto",eyebrow:"RETO · 90 DÍAS",title:"Reto ELESFIT 90",detail:RETO_STATES[safeState],image:"../assets/v/trofeo.webp",enabled:CAN_OPEN.has(safeState)},
    {id:"coaching",eyebrow:"ENTRENAMIENTO PERSONAL",title:"Asesorías Personalizadas",detail:"EN DESARROLLO",image:"../assets/v/medidas.webp",enabled:false},
    {id:"recipe",buttonId:"open-recetario",eyebrow:"80 RECETAS",title:"Recetario ELESFIT",detail:"Conocé el producto",image:"../assets/v/libro-recetas.webp",enabled:true},
    {id:"store",eyebrow:"PRODUCTOS ELESFIT",title:"Tienda ELESFIT",detail:"EN DESARROLLO",image:null,enabled:false},
  ].map(Object.freeze);
}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function dashboardCardsMarkup(state){
  return dashboardModules(state).map(m=>`<button type="button" class="platform-module${m.id==="coaching"||m.id==="store"?" platform-disabled":""}" data-module="${m.id}" ${m.buttonId?`id="${m.buttonId}"`:""} ${m.enabled?"":"disabled"}>${m.image?`<img src="${escapeHtml(m.image)}" alt="">`:'<span class="platform-symbol" aria-hidden="true">+</span>'}<span><small>${escapeHtml(m.eyebrow)}</small><b>${escapeHtml(m.title)}</b><em>${escapeHtml(m.detail)}</em></span></button>`).join("");
}
