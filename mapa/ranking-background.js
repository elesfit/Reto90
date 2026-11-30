/* ELESFIT 90 · Ranking compartido + puente nativo de pasos */
(() => {
  if (typeof CONFIG === 'undefined' || typeof S === 'undefined') return;
  CONFIG.rankingAPI = CONFIG.rankingAPI || '';
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let syncTimer = null, renderBusy = false, nativePoll = null;

  function addProfileControls() {
    const group = $('#pf-grupo');
    if (!group || $('#rank-connect')) return;
    const wrap = document.createElement('div');
    wrap.className = 'rank-connect';
    wrap.innerHTML = '<label class="f" for="rank-code">Código de acceso al ranking</label><input class="inp" id="rank-code" autocomplete="off" placeholder="Código que te comparte ELESFIT"><label class="rank-consent"><input type="checkbox" id="rank-consent"><span>Acepto aparecer en el ranking del grupo con mi nombre y puntaje de progreso.</span></label><button class="btn" id="rank-connect" type="button">Vincular mi progreso</button><button class="btn ghost" id="rank-leave" type="button" hidden>Salir del ranking</button><p class="small" id="rank-connect-status">La participación es voluntaria. Vinculá tu cuenta una sola vez para aparecer en la clasificación grupal.</p>';
    group.parentElement.appendChild(wrap);
    $('#rank-connect').addEventListener('click', connectRanking);
    $('#rank-leave').addEventListener('click', disconnectRanking); $('#rank-consent').addEventListener('change',()=>{if(!$('#rank-consent').checked&&S.rankToken)disconnectRanking();});
    syncProfileState();
  }
  function syncProfileState() {
    const status = $('#rank-connect-status');
    if ($('#rank-consent')) $('#rank-consent').checked = !!S.rankToken;
    if ($('#rank-leave')) $('#rank-leave').hidden = !S.rankToken; if ($('#pf-grupo')) $('#pf-grupo').disabled = !!S.rankToken;
    if (status && S.rankToken) status.textContent = 'Cuenta vinculada. Tu progreso se sincronizará automáticamente.';
  }
  async function connectRanking() {
    const status = $('#rank-connect-status'), code = $('#rank-code')?.value.trim();
    if (!CONFIG.rankingAPI) { status.textContent = 'El servicio compartido todavía debe desplegarse para activar el ranking.'; return; }
    if (!$('#rank-consent')?.checked) { status.textContent = 'Aceptá primero aparecer en el ranking grupal.'; return; }
    if (!code) { status.textContent = 'Ingresá el código de acceso que te compartió ELESFIT.'; return; }
    try {
      const r = await fetch(CONFIG.rankingAPI + '/v1/enroll', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({inviteCode:code,displayName:S.name,groupId:S.grupo,participantId:S.id,consent:true})});
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'No se pudo vincular');
      S.rankToken = d.token; S.rankId = d.participantId; save(); syncProfileState(); status.textContent = 'Cuenta vinculada. Tu progreso se sincronizará automáticamente.'; syncRanking();
    } catch (e) { status.textContent = e.message; }
  }
  async function disconnectRanking() {
    if (!S.rankToken || !CONFIG.rankingAPI) return;
    const status = $('#rank-connect-status');
    try {
      const r = await fetch(CONFIG.rankingAPI + '/v1/leave', {method:'POST',headers:{Authorization:'Bearer '+S.rankToken}});
      if (!r.ok) throw new Error('No se pudo desvincular');
      delete S.rankToken; delete S.rankId; save(); syncProfileState(); status.textContent = 'Ya no participás del ranking. Tus datos de clasificación fueron retirados.';
    } catch (e) { status.textContent = e.message; }
  }
  function snapshot() {
    const workouts = Object.values(S.w).reduce((a,w)=>a+(w.s||[]).filter(Boolean).length,0);
    const cw = currentWeek(), elapsed = cw.before ? 0 : Math.max(0,Math.min(90,cw.day));
    const planned = Array.from({length:elapsed},(_,d)=>[0,2,4].includes(d%7)?1:0).reduce((a,b)=>a+b,0);
    const controls = [1,5,9,13].filter(ctDone).length;
    const stepDays = Object.entries(S.w).reduce((a,[week,w])=>{const goal=PASOS[phaseOf(+week)-1]||0;return a+(w.p||[]).filter(v=>goal>0&&+v>=goal).length;},0);
    const tests = [1,5,9,13].map(n=>S.c[n]||{}), keys=['flex','sent','pla','gob','gkg'];
    let strength=0,valid=0;
    for (const k of keys) { const a=+tests[0][k], b=+(tests.slice().reverse().find(x=>+x[k]>0)||{})[k]; if(a>0&&b>0){strength+=Math.max(0,Math.min(100,(b/a-1)*100));valid++;} }
    return {displayName:S.name,groupId:S.grupo,workouts,plannedWorkouts:planned,completedControls:controls,stepDays,strengthScore:valid?Math.round(strength/valid):0,updatedAt:new Date().toISOString()};
  }
  function syncRanking() {
    if (!CONFIG.rankingAPI || !S.rankToken) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async()=>{try{await fetch(CONFIG.rankingAPI+'/v1/progress',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+S.rankToken},body:JSON.stringify(snapshot())});}catch(e){}},1200);
  }
  async function renderRanking() {
    const root = $('#v-ranking'); if (!root) return;
    let podium = $('#rank-podium');
    if (!podium) { podium = root.querySelector('.rank-podium'); if (podium) podium.id='rank-podium'; }
    let list = $('#rank-list'); if (!list) { list=document.createElement('div');list.id='rank-list';list.className='rank-list';const empty=root.querySelector('.rank-empty');if(empty)empty.replaceWith(list);else root.appendChild(list); }
    if (!$('#rank-updated')) { const meta=document.createElement('div');meta.className='rank-meta';meta.innerHTML='<span id="rank-updated">ACTUALIZACIÓN DIARIA</span><button class="btn ghost" id="rank-refresh" type="button">Actualizar</button>';root.insertBefore(meta,podium||list);$('#rank-refresh').addEventListener('click',renderRanking); }
    if (!CONFIG.rankingAPI) { list.innerHTML='<div class="pcard rank-empty"><b>CLASIFICACIÓN EN CONEXIÓN</b><p>La clasificación real se activará cuando el servicio compartido esté desplegado. No mostramos nombres ni posiciones ficticias.</p></div>';return; }
    if(renderBusy)return;renderBusy=true;list.innerHTML='<div class="pcard rank-empty"><b>ACTUALIZANDO CLASIFICACIÓN…</b></div>';
    try {
      const r=await fetch(CONFIG.rankingAPI+'/v1/leaderboard?group='+encodeURIComponent(S.grupo),{cache:'no-store'});if(!r.ok)throw new Error('No se pudo consultar el ranking');const data=await r.json(),rows=data.entries||[];
      $('#rank-updated').textContent='ACTUALIZADO '+(data.updatedAt?new Date(data.updatedAt).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}):'HOY');
      const top=rows.slice(0,3);if(podium){const p=[{n:2,e:top[1],t:'SEGUNDO'},{n:1,e:top[0],t:'PRIMERO'},{n:3,e:top[2],t:'TERCERO'}];podium.innerHTML=p.map(x=>'<div class="'+(x.n===1?'first':'')+'"><span>0'+x.n+'</span><b>'+(x.e?esc(x.e.displayName):'—')+'</b><small>'+x.t+'</small></div>').join('');}
      list.innerHTML=rows.length?rows.map((e,i)=>{const n=i+1,b=n===4&&e.eligible?'<span class="rank-badge p4">FINALISTA · 4.º PUESTO</span>':n===5&&e.eligible?'<span class="rank-badge p5">DESTACADO · 5.º PUESTO</span>':'';return '<article class="rank-row"><span class="pos">'+String(n).padStart(2,'0')+'</span><span class="avatar">'+esc((e.displayName||'E').trim().slice(0,1).toUpperCase())+'</span><span class="who"><b>'+esc(e.displayName||'Participante')+'</b><small>'+esc(e.status||'En progreso')+'</small>'+b+'</span><strong class="score">'+Math.round(e.score||0)+'<small> pts</small></strong></article>';}).join(''):'<div class="pcard rank-empty"><b>TODAVÍA NO HAY PARTICIPANTES</b><p>La tabla se completará cuando el grupo empiece a registrar su progreso.</p></div>';
    } catch(e) { list.innerHTML='<div class="pcard rank-empty"><b>NO SE PUDO ACTUALIZAR</b><p>Revisá tu conexión e intentá nuevamente.</p></div>'; } finally { renderBusy=false; }
  }
  const oldRenderRanking = window.renderRanking; window.renderRanking = renderRanking;
  const oldRenderPerfil = window.renderPerfil; if(oldRenderPerfil)window.renderPerfil=function(){oldRenderPerfil();addProfileControls();syncProfileState();};
  const native=()=>window.Capacitor?.Plugins?.StepCounter;
  const oldStop=window.stopPedometer;
  window.stopPedometer=function(stopNative=true){if(!native()){if(oldStop)oldStop();return;}if(nativePoll){clearInterval(nativePoll);nativePoll=null;}if(stopNative)native().stop().catch(()=>{});};
  function todayIndexForWeek(n){const start=weekStart(n),now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate()),first=new Date(start.getFullYear(),start.getMonth(),start.getDate());return Math.round((today-first)/86400000);}
  function attachNativeReader(i){if(nativePoll){clearInterval(nativePoll);nativePoll=null;}if(!native())return;const actual=todayIndexForWeek(openW);if(actual<0||actual>6||i!==actual)return;native().getToday().then(d=>{if(!d.running)return;const paint=()=>native().getToday().then(v=>{const n=+v.steps||0;W(openW).p[actual]=n;save();const live=$('#step-live'),input=document.querySelector('[data-steps="'+actual+'"]');if(live)live.textContent=nf(n);if(input)input.value=n;}).catch(()=>{});paint();if(nativePoll)clearInterval(nativePoll);nativePoll=setInterval(paint,5000);}).catch(()=>{});}
  const oldStart=window.startPedometer;window.startPedometer=async function(i){if(!native()){if(oldStart)return oldStart(i);return;}const actual=todayIndexForWeek(openW);if(actual<0||actual>6||i!==actual){toast('El sensor registra únicamente los pasos de hoy. Para otro día, cargalos manualmente.');return;}try{await native().start();attachNativeReader(i);toast('Contador nativo activo: sigue contando con la pantalla apagada y al cerrar esta ventana.');}catch(e){toast(e.message||'No se pudo iniciar el contador nativo.');}};
  const oldDay=window.dayEditor;if(oldDay)window.dayEditor=function(i){const r=oldDay(i);attachNativeReader(i);return r;};
  window.closeSheet=function(fromPop){if(!$('#sheet').classList.contains('on'))return;window.stopPedometer(false);$('#sheet').classList.remove('on');$('#sbg').classList.remove('on');renderHome();if(!fromPop&&history.state&&history.state.sheet)history.back();};
  addProfileControls();
  document.addEventListener('input',syncRanking,true);document.addEventListener('change',syncRanking,true);document.addEventListener('click',()=>setTimeout(syncRanking,1000),true);window.addEventListener('online',syncRanking);
  setInterval(syncRanking,20000);
})();
