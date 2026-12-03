// Read-only component, supplied with authorized server projections.
import {recognitionArtwork} from './monolito-awards.mjs';
const LEVEL={START:'Inicio',BUILD:'Construcción',FOCUS:'Enfoque',PERFORMANCE:'Rendimiento',COMPLETE:'Máximo EPS'};
const BADGE={STARTER:'Primer paso',CONSISTENCY_7:'7 días de constancia',CONSISTENCY_30:'30 días de constancia',EPS_2500:'2.500 EPS',EPS_5000:'5.000 EPS',EPS_7500:'7.500 EPS',EPS_10000:'10.000 EPS',FINISHER_CANDIDATE:'Finisher · revisión pendiente'};
const AWARD={CHAMPION:'ELESFIT CHAMPION',ELITE:'ELESFIT ELITE',TOP_5:'ELESFIT TOP 5',TRANSFORMATION:'TRANSFORMATION',DISCIPLINE:'DISCIPLINE',RESILIENCE:'RESILIENCE',FINISHER:'ELESFIT FINISHER'};
export function renderAchievements(root,{achievement,hall}){
  const doc=root.ownerDocument;
  const el=(tag,content,cls)=>{const e=doc.createElement(tag);if(content!==undefined)e.textContent=String(content);if(cls)e.className=cls;return e;};
  const panel=(title,cls='eps-panel')=>{const s=el('section',undefined,cls);s.append(el('h2',title));return s;};
  const hero=el('section',undefined,'eps-hero');hero.append(el('p','MI RECORRIDO'),el('h1',LEVEL[achievement.level]??'Mi nivel'),el('p',`${achievement.score.toLocaleString('es-AR')} puntos confirmados`));
  const bar=el('progress');bar.max=10000;bar.value=achievement.score;bar.setAttribute('aria-label','Puntos confirmados');hero.append(bar);
  const next=panel('Siguiente nivel');next.append(el('p',achievement.next?`${LEVEL[achievement.next.id]} · ${achievement.next.pointsRemaining.toLocaleString('es-AR')} EPS restantes`:'Alcanzaste el máximo de puntos.'),el('p','Seguí tu plan. Los logros no requieren esfuerzo adicional.','eps-note'));
  const badges=panel('Mis insignias'),grid=el('div',undefined,'eps-dashboard-badges');for(const b of achievement.badges){if(BADGE[b])grid.append(el('span',BADGE[b]));}badges.append(grid);if(!achievement.badges.length)badges.append(el('p','Tus reconocimientos aparecerán a medida que avances.'));
  const awards=panel('ELESFIT AWARDS','eps-panel eps-awards');awards.append(el('p','Reconocimientos por rendimiento, evolución y constancia. Los premios físicos no están confirmados.'));
  const fame=panel('Salón de la fama');
  if(hall?.published===true&&hall.entries.length){const list=el('ul');for(const row of hall.entries){const li=el('li',row.alias),recognitions=el('div',undefined,'monolito-recognitions');for(const r of row.recognitions){const artwork=recognitionArtwork(r);if(!artwork)continue;const chip=el('span',undefined,'monolito-recognition');const img=el('img');img.setAttribute('src',artwork);img.setAttribute('alt','');img.setAttribute('width','40');img.setAttribute('height','40');img.setAttribute('loading','lazy');chip.append(img,el('span',AWARD[r]));recognitions.append(chip);}li.append(recognitions);list.append(li);}fame.append(list);}else fame.append(el('p','Todavía no hay reconocimientos oficiales publicados.'));
  root.replaceChildren(hero,next,badges,awards,fame);
}
