// Presentation only. Accept private authorized projections; never submit evidence or mutate scores.
const CATEGORY={training:'Entrenamiento',discipline:'Disciplina',sport:'Progresión deportiva',functional:'Evolución funcional',activity:'Actividad',recovery:'Recuperación',evaluation:'Evaluaciones'};
const STATUS={verified:'Validado',pending:'En revisión',rejected:'No validado',missing:'Sin registro',upcoming:'Próximamente','goal-missing':'Objetivo pendiente'};
function builder(root){const doc=root.ownerDocument;const el=(tag,value,cls)=>{const e=doc.createElement(tag);if(value!==undefined)e.textContent=String(value);if(cls)e.className=cls;return e;};const panel=title=>{const p=el('section',undefined,'eps-panel');p.append(el('h2',title));return p;};const list=(rows,format)=>{const ul=el('ul');for(const r of rows)ul.append(el('li',format(r)));return ul;};return {el,panel,list};}
export function renderReviewPanel(root,projection){
  const {el,panel,list}=builder(root);
  const summary=panel('Revisión de rendimiento');summary.append(el('p',`${projection.snapshot.total.toLocaleString('es-AR')} / 10.000 EPS`,'eps-score'),el('p',`${projection.unresolved} asuntos por revisar · clasificación no oficial`));
  const queue=panel('Evidencias pendientes');queue.append(projection.queue.length?list(projection.queue,r=>`Día ${r.day} · ${CATEGORY[r.category]} · Requiere revisión`):el('p','No hay evidencias pendientes en esta proyección.'));
  const disputes=panel('Conciliación de objetivos');disputes.append(projection.disputes.length?list(projection.disputes,r=>`Día ${r.day} · ${CATEGORY[r.category]} · Revisar coherencia con la evaluación`):el('p','Sin discrepancias de rúbrica.'));
  const controls=panel('Controles de evaluación');controls.append(list(projection.evaluations.rows,r=>`Día ${r.day} · ${r.completed?'Completado':STATUS[r.state]??'En revisión'}`));
  root.replaceChildren(summary,queue,disputes,controls);
}
export function renderPersonalReport(root,report){
  const {el,panel,list}=builder(root);
  const intro=panel('Mi evolución');intro.append(el('p',`DÍA ${report.throughDay} / 90`),el('p',`${report.summary.total.toLocaleString('es-AR')} / 10.000 EPS`,'eps-score'),el('p','Tu progreso se mide respecto de tu propio plan.'));
  const overview=panel('Tu recorrido');overview.append(el('p',`${report.summary.completedEvaluations} de 4 evaluaciones completas`),el('p',`${report.sport.verifiedSessions} entrenamientos registrados y validados`),el('p',`${report.summary.discipline.longest} días de constancia máxima`));
  const detail=panel('Desglose EPS');const dl=el('dl');for(const [c,b] of Object.entries(report.categories))dl.append(el('dt',CATEGORY[c]),el('dd',`${b.points} / ${b.max}`));detail.append(dl);
  const goals=panel('Objetivos individuales');goals.append(list(report.goals,g=>`Día ${g.day} · ${CATEGORY[g.category]} · ${STATUS[g.state]??'En revisión'}`));
  const records=panel('Récords personales');records.append(report.sport.personalRecords.length?list(report.sport.personalRecords,r=>`Día ${r.day} · ${r.exerciseId} · ${r.type==='load'?'Carga':'Repeticiones'}: ${r.previous} → ${r.value}`):el('p','Los récords son informativos y no otorgan puntos adicionales.'));
  const completion=panel('Reconocimiento');completion.append(el('p',report.completionCandidate?'Candidato a ELESFIT FINISHER · revisión final pendiente':'Continuá con tu planificación acordada.'));
  root.replaceChildren(intro,overview,detail,goals,records,completion);
}
