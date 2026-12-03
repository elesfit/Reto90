// Render only authorized self-only Work 2 source projections. Declared data
// are intentionally separate from confirmed EPS and personal records.
const goalNames={muscle:'Ganar masa muscular','fat-loss':'Perder grasa',recomposition:'Recomposición corporal',fitness:'Mejorar mi condición física'};
const sourceNames={manual:'Manual','web-motion':'Estimación web','android-sensor':'Sensor Android',legacy:'Registro anterior'};
const metricNames={peso:'Peso',cin:'Cintura',cad:'Cadera',flex:'Flexiones',sent:'Sentadillas',pla:'Plancha',gob:'Goblet',gkg:'Carga registrada'};
export function renderSourceView(host,projection){
  const doc=host.ownerDocument;
  const el=(tag,value,cls)=>{const node=doc.createElement(tag);if(value!==undefined)node.textContent=String(value);if(cls)node.className=cls;return node;};
  const panel=(name)=>{const s=el('section',undefined,'eps-source-card');s.append(el('h2',name));return s;};
  const row=(label,value)=>{const li=el('li',label);li.append(el('span',value));return li;};
  if(projection?.version!=='work2-source-v1'||projection.official!==false){host.replaceChildren(el('p','Registros no disponibles por el momento.'));return;}
  const main=el('div',undefined,'eps-source-shell');
  const hero=el('section',undefined,'eps-source-hero');hero.append(el('p','MI RECORRIDO'),el('h1','MIS REGISTROS'),el('p','Consultá tu actividad declarada. Los puntos confirmados se revisan por separado.'));
  const goal=panel('Mi objetivo');goal.append(el('p',goalNames[projection.goal.goal]??'Todavía no definiste un objetivo.'),el('p','Tu objetivo personal no modifica automáticamente tu EPS.','eps-source-note'));
  const overview=panel('Mi actividad');const completed=projection.weeks.flatMap(w=>w.training).filter(t=>t.declaredComplete===true).length;
  const activity=projection.weeks.flatMap(w=>w.activity),stepDays=activity.filter(d=>d.steps!==null),total=stepDays.reduce((n,d)=>n+d.steps,0);
  const stats=el('ul');stats.append(row('Sesiones declaradas',completed),row('Pasos declarados',stepDays.length?total.toLocaleString('es-AR'):'Sin registro'),row('Días con pasos registrados',stepDays.length));overview.append(stats,el('p','Datos declarados · no certificados','eps-source-note'));
  const weeks=panel('Historial semanal');
  for(const week of projection.weeks){const detail=el('details');detail.append(el('summary',`Semana ${week.week} · ${week.present?'Registros disponibles':'Sin registro'}`));if(week.present){const list=el('ul');for(const t of week.training.filter(t=>t.declaredComplete||t.sets.length))list.append(row(`Día ${t.day} · Entrenamiento`,t.declaredComplete?'Declarado completo':'Series registradas'));for(const a of week.activity.filter(a=>a.steps!==null||a.habit!==null))list.append(row(`Día ${a.day}`,`${a.steps===null?'Pasos sin registro':`${a.steps.toLocaleString('es-AR')} pasos · ${sourceNames[a.source]??'Fuente no informada'}`}${a.habit===null?'':` · Hábito ${a.habit?'declarado cumplido':'declarado no cumplido'}`}`));if(week.legacyLoads.length)list.append(row('Cargas anteriores','Sin sesión atribuible'));if(!list.children.length)list.append(el('li','Sin actividad declarada.'));detail.append(list);}weeks.append(detail);}
  if(!projection.weeks.length)weeks.append(el('p','Todavía no hay semanas registradas.'));
  const evaluations=panel('Evaluaciones');for(const a of projection.assessments){const details=el('details');details.append(el('summary',`Control ${a.milestone} · ${a.present?'Registrado, sin validar':'Sin registro'}`));if(a.present){const list=el('ul');for(const v of a.values)list.append(row(metricNames[v.metric]??v.metric,`${v.value} ${v.unit}`));details.append(list,el('p','El número del control no indica la fecha exacta de medición.','eps-source-note'));}evaluations.append(details);}if(!projection.assessments.length)evaluations.append(el('p','Todavía no hay controles registrados.'));
  const note=panel('Tu rendimiento EPS');note.append(el('p','Los registros disponibles todavía no representan puntos confirmados, récords ni posiciones oficiales.'));
  main.append(hero,goal,overview,weeks,evaluations,note);host.replaceChildren(main);
}
