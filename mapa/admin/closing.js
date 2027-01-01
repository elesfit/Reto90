// Panel del cierre del ranking. Todo con textContent; los puntos los calcula el servidor.
const CATEGORIES = { training: "Entrenamiento", discipline: "Disciplina", sport: "Progresión deportiva", functional: "Función y evolución", activity: "Actividad", recovery: "Recuperación", evaluation: "Evaluaciones" };
const MAX = { training: 3000, discipline: 2000, sport: 1500, functional: 1500, activity: 1000, recovery: 500, evaluation: 500 };
const METRICS = { flex: "Flexiones", sent: "Sentadillas", pla: "Plancha (seg)", gob: "Goblet reps", gkg: "Goblet kg" };
const nf = (n) => Number(n).toLocaleString("es-AR");

export function mountClosing({ root, admin, make, isCurrent }) {
  const $ = (s) => root.querySelector(s), list = $("#closing-items"), say = (text, kind = "") => { $("#closing-status").textContent = text; $("#closing-status").className = "status" + (kind ? " " + kind : ""); };
  let busy = false;
  const alive = () => !root.hidden && isCurrent();
  async function guard(job) {
    if (busy || !alive()) return; busy = true; root.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    let canPublish = false;
    try { canPublish = (await job()) === true; } catch (error) { if (alive()) say(error.message, "error"); }
    finally { busy = false; root.querySelectorAll("button").forEach((b) => { b.disabled = false; }); $("#closing-publish").disabled = !canPublish; }
  }
  // Pasos escritos a mano: se aprueba o no la semana entera, contra la captura que mandó la persona.
  const esPasos = (item) => item.category === "steps", semana = (item) => `Pasos a mano · semana ${Math.floor((item.day - 1) / 7) + 1}`;
  function decision(row, item) {
    const box = make("div", "closing-goal"), hint = item.hint?.map((h) => `${METRICS[h.metric] || h.metric}: ${h.before} → ${h.after}`).join(" · ");
    const nombre = esPasos(item) ? semana(item) : `${CATEGORIES[item.category]} · día ${item.day}`;
    box.append(make("p", "", nombre), make("small", "", esPasos(item) ? item.steps.map((s) => `Día ${s.day}: ${nf(s.steps)}`).join(" · ") + ". Comparalos con la captura de esa semana." : hint || "Sin control anterior para comparar."));
    const actions = make("div", "actions");
    for (const [outcome, label] of esPasos(item) ? [["full", "Aprobar"], ["none", "No aprobar"]] : [["full", "Lograda"], ["partial", "A medias"], ["none", "No lograda"]]) {
      const b = make("button", "secondary", label); b.type = "button";
      b.addEventListener("click", () => guard(async () => { await admin.saveClosingReview({ username: row.username, category: item.category, day: item.day, outcome, reason: esPasos(item) ? "Revisión de la captura de pasos" : "Revisión de metas" }); box.replaceChildren(make("p", "", `${nombre}: ${esPasos(item) ? (outcome === "full" ? "aprobados" : "no aprobados") : label.toLowerCase()} ✓`)); say("Decisión guardada. Al terminar, tocá Calcular de nuevo.", "success"); }));
      actions.append(b);
    }
    box.append(actions); return box;
  }
  function render(result) {
    list.replaceChildren();
    for (const row of result.rows) {
      const card = make("article", "item"), detail = document.createElement("details");
      card.append(make("h3", "", `${row.rank}. ${row.name} · ${nf(row.total)} puntos`));
      const notes = [row.username && "@" + row.username, row.awaiting.length && (row.awaiting.length === 1 ? "1 revisión pendiente" : `${row.awaiting.length} revisiones pendientes`), row.missingWeeks.length && `sin respaldo en semana ${row.missingWeeks.join(", ")}`, row.stale && "corregido después del cálculo"].filter(Boolean);
      card.append(make("p", "", notes.join(" · ")));
      detail.append(make("summary", "", "Ver detalle"));
      for (const [key, label] of Object.entries(CATEGORIES)) detail.append(make("p", "", `${label}: ${nf(row.points[key])} de ${nf(MAX[key])}`));
      for (const item of row.awaiting) detail.append(decision(row, item));
      card.append(detail); list.append(card);
    }
    const pending = result.rows.reduce((n, r) => n + r.awaiting.length, 0), stale = result.rows.some((r) => r.stale || r.throughDay !== result.throughDay);
    const ready = result.canPublish && result.rows.length > 0 && !pending && !stale && !result.missing.length;
    say(!result.rows.length ? "Todavía no hay un cálculo guardado." : `${result.rows.length === 1 ? "1 participante" : result.rows.length + " participantes"}, hasta el día ${result.throughDay}.` + (result.missing.length ? ` Faltan calcular: ${result.missing.join(", ")}.` : "") + (pending ? (pending === 1 ? " Queda 1 revisión." : ` Quedan ${pending} revisiones.`) : "") + (stale ? " Hay cambios: tocá Calcular de nuevo." : "") + (result.publishedAt ? " La tabla ya está publicada." : result.canPublish ? "" : " Es un cálculo privado; la tabla se publica después del cierre."), "success");
    return ready;
  }
  const refresh = async () => { const result = await admin.getClosing($("#closing-group").value); return alive() ? render(result) : false; };
  $("#closing-load").addEventListener("click", () => guard(() => { say("Consultando…"); return refresh(); }));
  $("#closing-prepare").addEventListener("click", () => guard(async () => {
    const groupId = $("#closing-group").value, failed = []; let pageToken = "", prepared = 0;
    do {
      say(`Calculando… ${prepared} listos.`);
      const page = await admin.prepareClosing(groupId, pageToken); if (!alive()) return false;
      prepared += page.prepared; failed.push(...page.failed); pageToken = page.nextPageToken || "";
    } while (pageToken);
    const ready = await refresh();
    if (failed.length) { say(`No se pudo calcular a: ${failed.join(", ")}. Revisá sus registros.`, "error"); return false; }
    return ready;
  }));
  $("#closing-publish").addEventListener("click", () => guard(async () => {
    if (!confirm("¿Publicar la tabla provisional? La van a ver todos los de esta edición.")) return true;
    const result = await admin.publishClosing($("#closing-group").value, "Publicación de la tabla provisional");
    await refresh(); say(`Tabla provisional publicada con ${result.participants} participantes.`, "success"); return true;
  }));
  const alerts=$("#private-alerts");
  let generation=0;
  async function loadAlerts(){
    const group=$("#closing-group").value, request=++generation;
    alerts.hidden=true;
    alerts.replaceChildren();
    try{
      const {items,demos=[]}=await admin.alerts(group);
      if(request!==generation||!alive())return;
      alerts.append(make("h3","","Alertas privadas"));
      if(!items.length)alerts.append(make("p","","No hay alertas."));
      for(const person of items){
        const section=make("details");
        section.append(make("summary","",person.name+" · "+person.alerts.length));
        for(const item of person.alerts){
          const date=new Date(item.date).toLocaleString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"});
          section.append(make("p","",date+" · "+item.reason+" · "+item.value));
          if(item.reviewedAt){section.append(make("p","","Revisada · "+item.note));continue;}
          const note=make("textarea"),button=make("button","secondary","Marcar como revisada");
          note.placeholder="Nota privada";note.maxLength=300;note.setAttribute("aria-label","Nota privada");
          button.type="button";
          button.onclick=async()=>{
            if(!note.value.trim()){note.focus();return;}
            button.disabled=true;
            try{
              await admin.alerts(group,{uid:person.uid,id:item.id,note:note.value.trim()});
              if(request===generation&&alive())await loadAlerts();
            }catch{button.disabled=false;if(request===generation)say("No se pudo guardar la nota.","error");}
          };
          section.append(note,button);
        }
        alerts.append(section);
      }
      if(demos.length){
        const choose=(label,options)=>{
          const select=make("select");select.setAttribute("aria-label",label);
          for(const [value,text] of options)select.add(new Option(text,value));
          return select;
        };
        const target=choose("Cuenta ficticia",demos.map(d=>[d.uid,d.name]));
        const code=choose("Resultado revisado",[["CHAMPION","Champion"],["ELITE","Elite"],["TOP_5","Top 5"],
          ["TRANSFORMATION","Transformation"],["DISCIPLINE","Discipline"],["RESILIENCE","Resilience"],["FINISHER","Finisher"]]);
        const delivery=choose("Entrega",[["","Sin entrega"],["certificado","Certificado"],["placa","Placa"],["remera","Remera"]]);
        const button=make("button","secondary","Publicar resultado de prueba");
        button.type="button";
        button.onclick=async()=>{
          if(!confirm("¿Terminaste la revisión y querés revelar este resultado a "+target.selectedOptions[0].text+"? Solo para la cuenta ficticia."))return;
          button.disabled=true;
          try{
            await admin.publishDemo({uid:target.value,code:code.value,delivery:delivery.value,reviewed:true});
            if(request===generation)say("Resultado ficticio publicado.","success");
          }catch{if(request===generation)say("No se pudo publicar. Comprobá si ya se publicó.","error");}
          finally{button.disabled=false;}
        };
        alerts.append(make("h3","","Simulación de cierre"),target,code,delivery,button);
      }
      alerts.hidden=false;
    }catch{/* Sin acceso no se expone el panel. */}
  }
  $("#closing-group").addEventListener("change",()=>{clear();void loadAlerts();});
  function clear() { ++generation;alerts.hidden=true;alerts.replaceChildren();list.replaceChildren(); say(""); $("#closing-publish").disabled = true; }
  return { clear, loadAlerts };
}
