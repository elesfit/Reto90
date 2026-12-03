// Optional mount on a dedicated, previously authorized host. No API calls,
// no DOM changes outside the supplied host, no session management.
import {renderDashboard} from './eps-dashboard.mjs';
import {renderPersonalReport,renderReviewPanel} from './eps-review-panel.mjs';
import {renderAchievements} from './eps-achievements.mjs';
import {renderSourceView} from './eps-source-view.mjs';
const VERSION='eps-projection-v1';
export function mountEPS(host,{state='unavailable',view='home',projection,hall}){
  const doc=host.ownerDocument;
  const notice=(message)=>{const p=doc.createElement('p');p.textContent=message;p.setAttribute('role','status');host.replaceChildren(p);};
  // Caller must clear on any logout, suspension, or account change and must
  // never pass an authorized projection to an unprotected DOM surface.
  if(state!=='active'){notice(state==='loading'?'Cargando tu rendimiento…':state==='prelaunch'?'Tu recorrido estará disponible al comenzar el reto.':'Rendimiento no disponible.');return;}
  if(view==='records'&&projection?.version==='work2-source-v1'&&projection.official===false){renderSourceView(host,projection);return;}
  if(projection?.version!==VERSION||projection.official!==false){notice('Rendimiento no disponible por el momento.');return;}
  if(view==='home'&&projection.dashboard&&projection.pointHistory&&Array.isArray(projection.badges))renderDashboard(host,projection);
  else if(view==='report'&&projection.report)renderPersonalReport(host,projection.report);
  else if(view==='achievements'&&projection.achievement)renderAchievements(host,{achievement:projection.achievement,hall});
  else if(view==='review'&&projection.review)renderReviewPanel(host,projection.review);
  else notice('Rendimiento no disponible por el momento.');
}
