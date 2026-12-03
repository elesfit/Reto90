// Presentation only. W2 mounts this inside an authorized participant view
// and clears it on account changes. Do not pass client-generated badge states.
export const MONOLITO_VIEW_LABELS=Object.freeze({'week-01':'Semana 1','phase-01':'Fase 1','phase-02':'Fase 2','day-01':'Día 1','day-30':'Día 30','day-60':'Día 60','day-90':'Día 90',finisher:'Finisher',champion:'Champion',elite:'Elite','top-05':'Top 5',transformation:'Transformation',discipline:'Discipline',resilience:'Resilience',companion:'Compañerismo'});
const LABELS=MONOLITO_VIEW_LABELS;
const STATES=Object.freeze({locked:'Bloqueada',pending:'Revisión pendiente',earned:'Ganada'});
export const MONOLITO_VIEW_IDS=Object.freeze(Object.keys(LABELS));

export function monolitoAssetUrl(id,state,size=256){
  if(!Object.hasOwn(LABELS,id)||!['earned','locked'].includes(state)||![64,256,1024].includes(size))throw Error('Insignia no válida');
  return new URL(`../assets/awards/monolito/assets/${size}/${id}-${state}.png`,import.meta.url).href;
}

export function renderMonolito(root,projection,{size=256}={}){
  const doc=root.ownerDocument;
  const el=(tag,text)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
  const unavailable=()=>{root.replaceChildren(el('p','Insignias no disponibles por el momento.'));return false;};
  if(projection?.version!=='monolito-relieve-v1'||projection.edition!=='2027-02'||projection.official!==false||projection.bonusPoints!==0||!Array.isArray(projection.badges)||projection.badges.length!==MONOLITO_VIEW_IDS.length||![64,256,1024].includes(size))return unavailable();
  const rows=new Map();
  for(const b of projection.badges){
    if(!b||!Object.hasOwn(LABELS,b.id)||rows.has(b.id)||!Object.hasOwn(STATES,b.state)||b.assetState!==(b.state==='earned'?'earned':'locked'))return unavailable();
    rows.set(b.id,b);
  }
  const list=el('ul');list.className='eps-monolito-grid';
  for(const id of MONOLITO_VIEW_IDS){
    const b=rows.get(id),item=el('li');item.className='eps-monolito-card';
    const img=el('img');img.src=monolitoAssetUrl(id,b.assetState,size);img.alt='';img.loading='lazy';img.width=size;img.height=size;
    item.append(img,el('strong',LABELS[id]),el('span',STATES[b.state]));list.append(item);
  }
  root.replaceChildren(el('h2','Mis insignias'),el('p','ELESFIT 90 · 2027 / E01'),list);return true;
}

// Optional mount for W2's already-authorized lifecycle. No network or award
// decision occurs here. W2 must clear on identity changes and pass only the
// current server projection; this UI is not an authorization boundary.
export function mountMonolito(root,{state='unavailable',projection=null,size=256}={}){
  if(state==='active')return renderMonolito(root,projection,{size});
  const notice=root.ownerDocument.createElement('p');
  notice.textContent=state==='loading'?'Cargando tus insignias…':state==='prelaunch'?'Tus insignias estarán disponibles al comenzar el reto.':'Insignias no disponibles por el momento.';
  root.replaceChildren(notice);return false;
}
