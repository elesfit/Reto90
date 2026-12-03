// Read-only rendering of a private server projection. No storage, network or score calculation.
const labels={training:'Entrenamiento',discipline:'Disciplina',sport:'Progresión deportiva',functional:'Evolución funcional',activity:'Actividad',recovery:'Recuperación',evaluation:'Evaluaciones'};
const states={todo:'Por hacer',verified:'Validado',pending:'En revisión',rejected:'No validado',missing:'Sin registro',upcoming:'Próximamente'};
const badgeLabels={STARTER:'Primer paso',CONSISTENCY_7:'7 días de constancia',CONSISTENCY_30:'30 días de constancia',EPS_2500:'2.500 EPS',EPS_5000:'5.000 EPS',EPS_7500:'7.500 EPS',EPS_10000:'10.000 EPS',FINISHER_CANDIDATE:'Finisher · pendiente de revisión final'};
export function renderDashboard(root,data){
  const doc=root.ownerDocument;
  const el=(tag,content,cls)=>{const e=doc.createElement(tag);if(content!==undefined)e.textContent=String(content);if(cls)e.className=cls;return e;};
  const panel=(title,cls='eps-panel')=>{const s=el('section',undefined,cls);s.append(el('h2',title));return s;};
  const {snapshot,today,weeks,calendar,discipline,nextEvaluation}=data.dashboard;
  const hero=el('section',undefined,'eps-hero');hero.append(el('p',`DÍA ${today.day} / 90`),el('h1','HOY, UN PASO MÁS.'),el('p',today.restDay?'Hoy respetá tu descanso acordado.':'Concentrate en tu plan de hoy.'));
  const progress=el('progress');progress.max=90;progress.value=snapshot.throughDay;progress.setAttribute('aria-label','Días transcurridos del reto');hero.append(progress);
  const missions=panel('Tu misión de hoy'), list=el('ul');for(const m of today.missions){const li=el('li',m.label);li.append(el('span',states[m.state]??'Sin estado'));list.append(li);}missions.append(list,el('p','No necesitás hacer más para ganar puntos.','eps-note'));
  const week=panel('Esta semana'),grid=el('div',undefined,'eps-week'),active=weeks[Math.floor((today.day-1)/7)];
  for(const d of active.days){const item=calendar[d-1],cell=el('span',d,d===today.day?'today':item.complete===item.planned?'done':'');cell.setAttribute('aria-label',`Día ${d}: ${item.complete} de ${item.planned} misiones validadas`);grid.append(cell);}week.append(grid,el('p',`${active.complete} de ${active.due} misiones transcurridas validadas`));
  const score=panel('Mi rendimiento');score.append(el('p',`${snapshot.total.toLocaleString('es-AR')} / 10.000 EPS`,'eps-score'),el('p','Puntos confirmados · ranking provisional'));
  const detail=el('details'),dl=el('dl');detail.append(el('summary','Ver desglose detallado'));
  for(const [c,b] of Object.entries(snapshot.breakdown)){dl.append(el('dt',labels[c]??c),el('dd',`${b.points.toLocaleString('es-AR')} / ${b.max.toLocaleString('es-AR')}${b.pending?` · ${b.pending} en revisión`:''}`));}detail.append(dl);score.append(detail);
  const history=el('details');history.append(el('summary','Historial de puntos'));const rows=el('ul');for(const p of [...data.pointHistory.entries].reverse().slice(0,14)){const item=el('li',`Día ${p.day} · ${labels[p.category]??p.category}`);item.append(el('span',p.points?`+${p.points} EPS`:states[p.state]??'Sin puntos'));rows.append(item);}history.append(rows);score.append(history);
  const objective=panel('Próximo objetivo');objective.append(el('p',nextEvaluation?`Evaluación del día ${nextEvaluation}`:'Revisión final del reto'),el('p',`${discipline.longest} días de constancia máxima`));
  const badges=panel('Mis logros'),badgelist=el('div',undefined,'eps-dashboard-badges');for(const b of data.badges)badgelist.append(el('span',badgeLabels[b]??b,b==='FINISHER_CANDIDATE'?'recognition':''));badges.append(badgelist);
  root.replaceChildren(hero,missions,week,score,objective,badges);
}
