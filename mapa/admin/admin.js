import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, signInWithCustomToken, signOut, onIdTokenChanged,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "../firebase-config.js";
import { createAuthClient } from "../auth-client.js";
import { createAdminClient } from "../admin-client.js";
import { PROFILE_GOALS } from "../prelaunch.js";
import { mountClosing } from "./closing.js";
import { kindLine, ago } from "../ui/comunidad.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const authClient = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
const admin = createAdminClient({ firebaseAuth: auth, apiBase });
const $ = (selector) => document.querySelector(selector);
let withdrawalPage="", withdrawalGeneration=0;
function clearWithdrawals(){++withdrawalGeneration;withdrawalPage="";$("#withdrawal-items").replaceChildren();$("#withdrawal-status").textContent="";$("#withdrawal-more").hidden=true;}
async function loadWithdrawals(reset){
  if(reset)clearWithdrawals(); const generation=++withdrawalGeneration, uid=auth.currentUser?.uid;
  if(!uid||$("#dashboard").hidden||document.visibilityState!=="visible")return;
  $("#withdrawal-status").textContent="Consultando…";
  try{const r=await admin.listWithdrawals({pageToken:withdrawalPage});if(generation!==withdrawalGeneration||auth.currentUser?.uid!==uid||$("#dashboard").hidden||document.visibilityState!=="visible")return;
    for(const item of r.items||[]){const row=document.createElement("article");row.className="item";for(const value of [item.number,item.name,item.contact,item.paymentDate,item.reason,item.status,item.receivedAt]){const p=document.createElement("p");p.textContent=value||"—";row.append(p);}$("#withdrawal-items").append(row);}
    withdrawalPage=r.nextPageToken||"";$("#withdrawal-more").hidden=!withdrawalPage;$("#withdrawal-status").textContent=`${$("#withdrawal-items").children.length} solicitudes de prueba consultadas${withdrawalPage?" (hay más)":""}. Revisá los trámites recibidos.`;
  }catch{if(generation===withdrawalGeneration&&auth.currentUser?.uid===uid&&document.visibilityState==="visible")$("#withdrawal-status").textContent="Bandeja no disponible.";}
}
const isStaging = firebaseConfig.projectId === "elesfit-90-staging" && apiBase === "https://api-staging.elesfit.com.ar";
$("#withdrawal-inbox").hidden = !isStaging;
$("#withdrawal-refresh").addEventListener("click",()=>loadWithdrawals(true));$("#withdrawal-more").addEventListener("click",()=>loadWithdrawals(false));
$("#logout").addEventListener("click",clearWithdrawals);
let nextPageToken = "";
let loading = false;
let auditPageToken = "";
let auditLoading = false;
let privateControlTimer,privateControlGeneration=0,privatePhotoUrl=null;
function clearPrivatePhoto(){if(privatePhotoUrl)URL.revokeObjectURL(privatePhotoUrl);privatePhotoUrl=null;const img=$("#private-photo-preview");img.removeAttribute("src");img.hidden=true;$("#private-photo-status").textContent="";}
function clearPrivateControl(){++privateControlGeneration;clearTimeout(privateControlTimer);clearPrivatePhoto();$("#initial-control-result").textContent="";$("#initial-username").value="";clearEpsQueue();}
let epsQueueGeneration=0;
const closing=mountClosing({root:$("#closing-panel"),admin,make,isCurrent:()=>!!auth.currentUser&&!$("#dashboard").hidden});
function clearEpsQueue(){++epsQueueGeneration;$("#eps-source-results").replaceChildren();$("#eps-source-status").textContent="";$("#eps-source-username").value="";$("#eps-source-load").disabled=false;closing.clear();}

function status(message, kind = "") {
  const node = $("#panel-status");
  node.textContent = message;
  node.className = "status" + (kind ? " " + kind : "");
}
function auditStatus(message, kind = "") {
  const node = $("#audit-status");
  node.textContent = message;
  node.className = "status" + (kind ? " " + kind : "");
}
function loginStatus(message, kind = "") {
  const node = $("#login-status");
  node.textContent = message;
  node.className = "status" + (kind ? " " + kind : "");
}
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function renderItem(item) {
  const card = make("article", "item");
  const head = make("div", "item-head");
  const info = document.createElement("div");
  info.append(make("h3", "", item.username || "Participante"));
  info.append(make("small", "", item.createdAt ? new Date(item.createdAt).toLocaleString("es-AR") : "Fecha no disponible"));
  head.append(info);
  card.append(head);

  const grid = make("div", "item-grid");
  const groupLabel = make("label", "");
  groupLabel.append(document.createTextNode("Asignar cohorte"));
  const group = document.createElement("select");
  for (const [value, label] of [["ene27", "Febrero 2027"], ["abr27", "Mayo 2027"]]) {
    const option = document.createElement("option");
    option.value = value; option.textContent = label; group.append(option);
  }
  groupLabel.append(group);
  grid.append(groupLabel);

  const tierLabel = make("label", "");
  tierLabel.append(document.createTextNode("Precio pagado (descuenta un cupo)"));
  const tier = document.createElement("select");
  for (const [value, label] of [["", "Elegí el precio verificado"], ["founder", "Fundador · $30.000"], ["normal", "General · $39.000"]]) {
    const option = document.createElement("option");
    option.value = value; option.textContent = label; tier.append(option);
  }
  tierLabel.append(tier);
  grid.append(tierLabel);

  // Link hold: the seat is reserved on the server when the payment link is sent.
  const hold = item.linkHold && ["founder", "normal"].includes(item.linkHold.tier) ? item.linkHold : null;
  const holdBox = make("div", "full");
  const holdLine = make("p", "status", "");
  const holdButton = make("button", "secondary", hold ? "Liberar cupo (link vencido o sin pago)" : "Link enviado: reservar cupo");
  holdButton.type = "button";
  if (hold) {
    tier.value = hold.tier;
    const expires = hold.expiresAt ? new Date(hold.expiresAt) : null;
    const expired = expires ? expires.getTime() <= Date.now() : false;
    const label = hold.tier === "founder" ? "Fundador" : "General";
    holdLine.className = "status" + (expired ? " error" : "");
    holdLine.textContent = `Cupo ${label} reservado por link` +
      (hold.heldAt ? ` el ${new Date(hold.heldAt).toLocaleString("es-AR")}` : "") +
      (expires ? (expired ? ` · VENCIÓ el ${expires.toLocaleString("es-AR")}: si no pagó, liberá el cupo.` : ` · vence ${expires.toLocaleString("es-AR")}`) : "");
  } else {
    holdLine.textContent = "Sin link enviado. Antes de mandar el link de pago, elegí el precio y reservá el cupo.";
  }
  holdButton.addEventListener("click", async () => {
    if (!hold && !tier.value) { status("Elegí el precio del link antes de reservar el cupo.", "error"); tier.focus(); return; }
    holdButton.disabled = true;
    status(hold ? "Liberando cupo…" : "Reservando cupo…");
    try {
      if (hold) await admin.releaseLink(item.enrollmentId);
      else await admin.holdLink(item.enrollmentId, tier.value);
      await load(true);
      status(hold ? "Cupo liberado. Auditoría registrada." : "Cupo reservado por 48 h. Ya podés enviar el link. Auditoría registrada.", "success");
    } catch (error) { status(error.message, "error"); holdButton.disabled = false; }
  });
  holdBox.append(holdLine, holdButton);
  grid.append(holdBox);

  const reasonLabel = make("label", "");
  reasonLabel.append(document.createTextNode("Motivo de rechazo (si corresponde)"));
  const reason = document.createElement("input");
  reason.type = "text"; reason.maxLength = 120; reason.placeholder = "Motivo obligatorio para rechazar";
  reasonLabel.append(reason);
  grid.append(reasonLabel);

  const actions = make("div", "actions full");
  const approve = make("button", "", "Aprobar solicitud");
  const reject = make("button", "secondary", "Rechazar");
  approve.type = reject.type = "button";
  approve.addEventListener("click", async () => {
    if (!tier.value) { status("Elegí el precio pagado antes de aprobar.", "error"); tier.focus(); return; }
    approve.disabled = reject.disabled = true;
    status("Guardando aprobación…");
    try {
      await admin.approve(item.enrollmentId, group.value, tier.value);
      card.remove();
      status("Inscripción aprobada, cupo descontado y cohorte asignada. Auditoría registrada.", "success");
      void loadCapacity();
      if (!$("#items").children.length) $("#items").append(make("div", "empty", "No quedan solicitudes en esta página."));
    } catch (error) { status(error.message, "error"); approve.disabled = reject.disabled = false; }
  });
  reject.addEventListener("click", async () => {
    if (reason.value.trim().length < 3) { status("Ingresá un motivo de al menos 3 caracteres.", "error"); reason.focus(); return; }
    approve.disabled = reject.disabled = true;
    status("Guardando rechazo…");
    try {
      await admin.reject(item.enrollmentId, reason.value.trim());
      card.remove();
      status("Solicitud rechazada. Auditoría registrada.", "success");
      if (!$("#items").children.length) $("#items").append(make("div", "empty", "No quedan solicitudes en esta página."));
    } catch (error) { status(error.message, "error"); approve.disabled = reject.disabled = false; }
  });
  actions.append(approve, reject);
  grid.append(actions);
  card.append(grid);
  return card;
}
async function loadAudit(reset = true) {
  if (auditLoading) return;
  auditLoading = true;
  $("#audit-refresh").disabled = $("#audit-more").disabled = true;
  if (reset) { $("#audit-items").replaceChildren(); auditPageToken = ""; }
  auditStatus("Consultando auditoría…");
  try {
    const result = await admin.listAudit({ pageToken: reset ? "" : auditPageToken });
    for (const event of result.events) {
      const card = make("article", "item");
      card.append(make("h3", "", event.action || "Evento administrativo"));
      card.append(make("small", "", event.createdAt ? new Date(event.createdAt).toLocaleString("es-AR") : "Fecha no disponible"));
      const reviewChange = event.score !== null && event.score !== undefined ? `Medidas ${event.previousScore ?? "—"} → ${event.score} · Fuerza ${event.previousStrengthScore ?? "—"} → ${event.strengthScore} · Controles ${event.previousCompletedControls ?? "—"} → ${event.completedControls}` : "";
      const adherenceChange=event.adherenceReviewed===true?`Actividad verificada: ${event.verifiedWorkouts} entrenamientos, ${event.verifiedStepDays} días de pasos · hasta día ${event.reviewedThroughDay}`:event.adherenceReviewed===false?"Verificación retirada":"";
      const detail = [event.targetUsername, event.fromStatus && event.toStatus ? event.fromStatus + " → " + event.toStatus : "", event.groupId, reviewChange, adherenceChange, event.reason].filter(Boolean).join(" · ");
      card.append(make("p", "", detail || "Sin detalles adicionales"));
      $("#audit-items").append(card);
    }
    auditPageToken = result.nextPageToken || "";
    $("#audit-more").hidden = !auditPageToken;
    if (!$("#audit-items").children.length) $("#audit-items").append(make("div", "empty", "Todavía no hay eventos registrados."));
    auditStatus(`${result.events.length} evento(s) en esta página.`, "success");
  } catch (error) {
    auditStatus(error.message, "error");
    if (error.status === 401 || error.status === 403) {
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true;
      $("#login").hidden = false;
      loginStatus(error.message, "error");
      try { await signOut(auth); } catch {}
    }
  } finally {
    auditLoading = false; $("#audit-refresh").disabled = $("#audit-more").disabled = false;
  }
}
// Seat counts come only from the server counter; the panel never computes them.
async function loadCapacity() {
  const node = $("#capacity");
  try {
    const c = await admin.getCapacity();
    if (!c.initialized) { node.className = "status error"; node.textContent = "Cupos: contador sin inicializar. No envíes links de pago hasta que esté creado."; return; }
    const line = (label, t) => `${label}: ${t.sold} aprobados${t.held ? `, ${t.held} reservados` : ""} de ${t.limit} · quedan ${t.remaining}`;
    node.className = "status" + (c.founder.remaining === 0 ? " error" : "");
    node.textContent = `${line("Fundador", c.founder)} | ${line("General", c.normal)}`;
  } catch { node.className = "status error"; node.textContent = "No se pudo consultar el cupo. No envíes links de pago hasta verlo."; }
}
async function load(reset = true) {
  if (loading) return;
  loading = true;
  $("#refresh").disabled = $("#more").disabled = true;
  if (reset) { $("#items").replaceChildren(); nextPageToken = ""; }
  status("Consultando solicitudes…");
  void loadCapacity();
  try {
    const result = await admin.listPending({ pageToken: reset ? "" : nextPageToken });
    for (const item of result.items) $("#items").append(renderItem(item));
    nextPageToken = result.nextPageToken || "";
    $("#more").hidden = !nextPageToken;
    if (!$("#items").children.length) $("#items").append(make("div", "empty", "No hay inscripciones pendientes."));
    status(`${result.items.length} solicitud(es) en esta página.`, "success");
  } catch (error) {
    status(error.message, "error");
    if (error.status === 401 || error.status === 403) {
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true; $("#login").hidden = false;
      loginStatus(error.message, "error");
      try { await signOut(auth); } catch {}
    }
  } finally {
    loading = false; $("#refresh").disabled = $("#more").disabled = false;
  }
}
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#login-button");
  button.disabled = true; loginStatus("Validando credenciales…");
  try {
    await authClient.login({ username: $("#username").value.trim(), password: $("#password").value });
    await showDashboard();
  } catch (error) { loginStatus(error.message, "error"); }
  finally { button.disabled = false; }
});
async function showDashboard() {
  $("#login").hidden = true; $("#dashboard").hidden = false;
  $("#account-tools").hidden = false; $("#audit-panel").hidden = false; $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true;
  await Promise.all([load(true), loadAudit(true)]);
  if(!$("#withdrawal-inbox").hidden)await loadWithdrawals(true);
  $("#payment-readiness").hidden = !auth.currentUser || $("#dashboard").hidden || new URL(apiBase).hostname !== "api-staging.elesfit.com.ar";
  $("#closing-panel").hidden = !auth.currentUser || $("#dashboard").hidden;
  $("#eps-source-panel").hidden = !auth.currentUser || $("#dashboard").hidden || firebaseConfig.projectId!=="elesfit-90-staging" || apiBase!=="https://api-staging.elesfit.com.ar";
  $("#community-reports").hidden = !auth.currentUser || $("#dashboard").hidden || new URL(apiBase).hostname !== "api-staging.elesfit.com.ar";
  $("#community-photos").hidden = $("#community-channel").hidden = $("#community-reports").hidden;
  if (!$("#community-reports").hidden) { loadCommunityReports(); loadCommunityPhotos(); loadChannel(); }
}

/* ---------- Comunidad: revisión de reportes (todo con textContent) ---------- */
const CM_REASONS = { ofensivo: "ofensivo", spam: "spam", privacidad: "datos personales", otro: "otro" };
let cmLoading = false, cpLoading = false;
const editionName = (g) => ({ ene27: "Edición febrero 2027", abr27: "Edición mayo 2027" })[g] || "";
function cmStatus(message, kind = "") { const n = $("#cm-reports-status"); n.textContent = message; n.className = "status" + (kind ? " " + kind : ""); }
function renderCommunityReport(item) {
  const card = make("article", "item");
  const head = make("div", "item-head"), info = document.createElement("div");
  const chips = document.createElement("div");
  chips.append(make("span", "chip", item.type === "perfil" ? "Perfil" : item.type === "comentario" ? "Comentario" : "Publicación"),
    make("span", "chip" + (item.hidden ? " on" : ""), item.exists ? (item.hidden ? "Oculta" : "Visible") : "Ya no existe"),
    ...(editionName(item.groupId) ? [make("span", "chip", editionName(item.groupId))] : []));
  info.append(chips, make("h3", "", item.author?.name || "Participante"));
  info.append(make("small", "", (item.author?.username ? "@" + item.author.username + " · " : "") + (item.createdAt ? ago(item.createdAt) : "")));
  head.append(info); card.append(head);
  const line = item.type === "publicacion" ? kindLine(item.kind, item.ref) : "";
  if (line) card.append(make("p", "cm-context", line));
  if (item.text) card.append(make("p", "cm-quote", item.text));
  if (item.type === "perfil") card.append(make("p", "cm-context", item.instagram ? "Instagram: @" + item.instagram : "Sin Instagram"), make("p", "cm-context", "Ocultar o borrar afecta la presentación y el Instagram. El nombre y las publicaciones siguen."));
  if (item.type === "comentario" && (item.postText || item.kind)) card.append(make("p", "cm-context", "En la publicación: " + (item.postText || kindLine(item.kind, item.ref) || "")));
  const reasons = Object.entries(item.reasons || {}).filter(([, n]) => n > 0).map(([r, n]) => `${CM_REASONS[r] || r} ${n}`).join(" · ");
  card.append(make("p", "cm-context", `${item.reports} ${item.reports === 1 ? "reporte" : "reportes"}${reasons ? " · " + reasons : ""}`));
  const label = make("label", "", "Motivo de la decisión"), reason = document.createElement("input");
  reason.minLength = 3; reason.maxLength = 120; reason.placeholder = "Ej.: no infringe las reglas"; label.append(reason); card.append(label);
  const actions = make("div", "actions"), note = make("div", "status");
  const decide = async (decision, button) => {
    const text = reason.value.trim();
    if (text.length < 3) { note.textContent = "Escribí un motivo (mínimo 3 caracteres)."; note.className = "status error"; reason.focus(); return; }
    if (decision === "borrar" && !confirm("¿Borrar este contenido? No se puede deshacer.")) return;
    actions.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      await admin.resolveCommunityReport(item.key, decision, text);
      card.remove(); cmStatus({ restaurar: "Restaurado. Vuelve a verse en el muro.", ocultar: "Ocultado en forma definitiva.", borrar: "Borrado." }[decision], "success");
      if (!$("#cm-reports-items").children.length) $("#cm-reports-items").append(make("div", "empty", "No hay reportes pendientes."));
      loadAudit(true);
    } catch { note.textContent = "No se pudo guardar. Puede que otra persona ya lo haya resuelto: actualizá la lista."; note.className = "status error"; actions.querySelectorAll("button").forEach((b) => { b.disabled = false; }); }
  };
  if (item.exists) {
    const restore = make("button", "secondary", "Restaurar"), hide = make("button", "", "Ocultar"), del = make("button", "secondary", "Borrar");
    for (const [b, d] of [[restore, "restaurar"], [hide, "ocultar"], [del, "borrar"]]) { b.type = "button"; b.addEventListener("click", () => decide(d, b)); }
    actions.append(restore, hide, del);
  } else {
    const drop = make("button", "secondary", "Quitar de la lista"); drop.type = "button"; drop.addEventListener("click", () => decide("borrar", drop)); actions.append(drop);
  }
  card.append(actions, note);
  return card;
}
async function loadCommunityReports() {
  if (cmLoading || $("#community-reports").hidden) return;
  cmLoading = true; $("#cm-reports-refresh").disabled = true; cmStatus("Cargando reportes…");
  try {
    const { items = [] } = await admin.listCommunityReports();
    const box = $("#cm-reports-items"); box.replaceChildren();
    if (!items.length) box.append(make("div", "empty", "No hay reportes pendientes."));
    else box.append(...items.map(renderCommunityReport));
    cmStatus(items.length ? `${items.length} ${items.length === 1 ? "caso" : "casos"} para revisar. Primero los ocultos.` : "");
  } catch { cmStatus("No se pudieron cargar los reportes.", "error"); }
  finally { cmLoading = false; $("#cm-reports-refresh").disabled = false; }
}
$("#cm-reports-refresh").addEventListener("click", loadCommunityReports);

function cpStatus(message, kind = "") { const n = $("#cm-photos-status"); n.textContent = message; n.className = "status" + (kind ? " " + kind : ""); }
const photoUrls = new Set();
function renderCommunityPhoto(item) {
  const card = make("article", "item");
  const head = make("div", "item-head"), info = document.createElement("div"), chips = document.createElement("div");
  chips.append(make("span", "chip on", "Pendiente"), make("span", "chip", item.audience === "amigos" ? "Solo amigos" : "Toda la comunidad"), ...(item.chispa ? [make("span", "chip", "Chispa: 24 horas desde que la aprobás")] : []),
    ...(editionName(item.groupId) ? [make("span", "chip", editionName(item.groupId))] : []));
  info.append(chips, make("h3", "", item.author?.name || "Participante"));
  info.append(make("small", "", (item.author?.username ? "@" + item.author.username + " · " : "") + (item.createdAt ? ago(item.createdAt) : "")));
  head.append(info); card.append(head);
  const img = document.createElement("img"); img.className = "cm-photo"; img.alt = "Foto pendiente de aprobación"; card.append(img);
  const loading = make("p", "cm-context", "Cargando la foto…"); card.append(loading);
  if (item.exists) admin.getCommunityPhoto(item.post).then(({ image }) => {
    const bytes = Uint8Array.from(atob(image), (ch) => ch.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" })); photoUrls.add(url); img.src = url; loading.remove();
  }).catch(() => { loading.textContent = "No se pudo cargar la foto."; });
  else { img.remove(); loading.textContent = "La publicación ya no existe."; }
  const line = kindLine(item.kind, item.ref);
  if (line) card.append(make("p", "cm-context", line));
  if (item.text) card.append(make("p", "cm-quote", item.text));
  const label = make("label", "", "Motivo de la decisión (si rechazás, lo ve quien publicó)"), reason = document.createElement("input");
  reason.minLength = 3; reason.maxLength = 120; reason.placeholder = "Ej.: foto de entreno, sin datos personales"; label.append(reason); card.append(label);
  const actions = make("div", "actions"), note = make("div", "status");
  const decide = async (decision) => {
    const text = reason.value.trim();
    if (text.length < 3) { note.textContent = "Escribí un motivo (mínimo 3 caracteres)."; note.className = "status error"; reason.focus(); return; }
    actions.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      await admin.decideCommunityPhoto(item.post, decision, text);
      if (img.src) URL.revokeObjectURL(img.src);
      card.remove(); cpStatus(decision === "aprobar" ? item.chispa ? "Aprobada. Se ve por 24 horas." : "Aprobada. Ya se ve en el muro." : "Rechazada. La foto se borró.", "success");
      if (!$("#cm-photos-items").children.length) $("#cm-photos-items").append(make("div", "empty", "No hay fotos pendientes."));
      loadAudit(true);
    } catch { note.textContent = "No se pudo guardar. Puede que otra persona ya la haya revisado: actualizá la lista."; note.className = "status error"; actions.querySelectorAll("button").forEach((b) => { b.disabled = false; }); }
  };
  const approve = make("button", "", "Aprobar"), reject = make("button", "secondary", "Rechazar");
  approve.type = reject.type = "button";
  approve.addEventListener("click", () => decide("aprobar")); reject.addEventListener("click", () => decide("rechazar"));
  actions.append(approve, reject); card.append(actions, note);
  return card;
}
async function loadCommunityPhotos() {
  if (cpLoading || $("#community-photos").hidden) return;
  cpLoading = true; $("#cm-photos-refresh").disabled = true; cpStatus("Cargando fotos…");
  try {
    const { items = [] } = await admin.listCommunityPhotos();
    for (const url of photoUrls) URL.revokeObjectURL(url); photoUrls.clear();
    const box = $("#cm-photos-items"); box.replaceChildren();
    if (!items.length) box.append(make("div", "empty", "No hay fotos pendientes."));
    else box.append(...items.map(renderCommunityPhoto));
    cpStatus(items.length ? `${items.length} ${items.length === 1 ? "foto" : "fotos"} para revisar. Primero las más viejas.` : "");
  } catch { cpStatus("No se pudieron cargar las fotos.", "error"); }
  finally { cpLoading = false; $("#cm-photos-refresh").disabled = false; }
}
$("#cm-photos-refresh").addEventListener("click", loadCommunityPhotos);

/* ---------- Canal: solo escribe el admin (todo con textContent) ---------- */
let ccLoading = false;
function ccStatus(message, kind = "") { const n = $("#cc-status"); n.textContent = message; n.className = "status" + (kind ? " " + kind : ""); }
function renderChannelMessage(item) {
  const card = make("article", "item"), actions = make("div", "actions"), del = make("button", "secondary", "Borrar"); del.type = "button";
  const names = { fuerza: "Fuerza", fuego: "Fuego", aplauso: "Aplauso", crack: "Crack", abrazo: "Abrazo", risa: "Risa" };
  const rx = Object.entries(item.reactions || {}).filter(([k, n]) => names[k] && n > 0).map(([k, n]) => `${names[k]} ${n}`).join(" · ");
  card.append(make("span", "chip", editionName(item.groupId) || "Todas las ediciones"), make("p", "cm-quote", item.text), make("p", "cm-context", (item.createdAt ? ago(item.createdAt) : "") + (rx ? " · " + rx : " · sin reacciones")));
  del.addEventListener("click", async () => {
    if (!confirm("¿Borrar este mensaje del canal? No se puede deshacer.")) return;
    del.disabled = true;
    try { await admin.deleteChannelMessage(item.id); card.remove(); ccStatus("Borrado.", "success"); loadAudit(true); }
    catch { del.disabled = false; ccStatus("No se pudo borrar. Actualizá la lista y probá de nuevo.", "error"); }
  });
  actions.append(del); card.append(actions);
  return card;
}
async function loadChannel() {
  if (ccLoading || $("#community-channel").hidden) return;
  ccLoading = true; $("#cc-refresh").disabled = true;
  try {
    const { items = [] } = await admin.listChannelMessages();
    $("#cc-items").replaceChildren(...(items.length ? items.map(renderChannelMessage) : [make("div", "empty", "Todavía no escribiste nada en el canal.")]));
  } catch { ccStatus("No se pudo cargar el canal.", "error"); }
  finally { ccLoading = false; $("#cc-refresh").disabled = false; }
}
$("#cc-refresh").addEventListener("click", loadChannel);
$("#cc-text").addEventListener("input", (e) => { $("#cc-count").textContent = `${[...e.target.value].length}/600`; });
$("#cc-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = $("#cc-text").value.trim(), select = $("#cc-group"), who = select.options[select.selectedIndex].textContent.toLowerCase(); if (!text) return;
  if (!confirm(`¿Publicar este mensaje para ${who}?`)) return;
  $("#cc-send").disabled = true; ccStatus("Publicando…");
  try { await admin.publishChannelMessage(text, select.value); $("#cc-text").value = ""; $("#cc-count").textContent = "0/600"; ccStatus("Publicado. Ya lo ven en la app.", "success"); await loadChannel(); loadAudit(true); }
  catch { ccStatus("No se pudo publicar. El texto sigue acá: probá de nuevo.", "error"); }
  finally { $("#cc-send").disabled = false; }
});
$("#eps-source-username").addEventListener("input",()=>{++epsQueueGeneration;$("#eps-source-results").replaceChildren();$("#eps-source-status").textContent="";$("#eps-source-load").disabled=false;});
$("#eps-source-form").addEventListener("submit",async event=>{
  event.preventDefault();const uid=auth.currentUser?.uid,ticket=++epsQueueGeneration,button=$("#eps-source-load"),status=$("#eps-source-status"),list=$("#eps-source-results");
  if(!uid||$("#eps-source-panel").hidden||$("#dashboard").hidden)return;
  const current=()=>auth.currentUser?.uid===uid&&ticket===epsQueueGeneration&&!$("#dashboard").hidden&&document.visibilityState==="visible";
  const username=$("#eps-source-username").value.trim();button.disabled=true;list.replaceChildren();status.textContent="Consultando…";
  try{const result=await admin.getEpsSourceQueue(username);if(!current())return;
    if(result.version!=="eps-source-review-v1"||result.official!==false||!Array.isArray(result.candidates))throw Error("Invalid EPS queue");
    const labels={training:"Entrenamiento",activity:"Actividad",evaluation:"Evaluación"};
    for(const item of result.candidates){if(!Object.hasOwn(labels,item.category)||!Number.isInteger(item.day)||item.day<1||item.day>90||item.verified!==false||item.credit!==0)continue;const card=make("article","item");card.append(make("h3","",`${labels[item.category]} · Día ${item.day}`),make("p","","Pendiente de revisión · sin puntos confirmados"));list.append(card);}
    status.textContent=`${list.children.length} registro(s) pendiente(s). No se asignaron puntos.`;
  }catch{if(current())status.textContent="La revisión EPS todavía no está disponible o requiere autorización.";}
  finally{if(current())button.disabled=false;}
});
$("#payment-readiness-check").addEventListener("click", async () => {
  const uid=auth.currentUser?.uid,button=$("#payment-readiness-check"),result=$("#payment-readiness-result");
  if (!uid || $("#dashboard").hidden || button.disabled || new URL(apiBase).hostname !== "api-staging.elesfit.com.ar") return;
  button.disabled=true;result.textContent="Verificando vendedor de prueba…";
  try {
    const r=await admin.getSandboxPaymentReadiness();
    if(auth.currentUser?.uid!==uid||$("#dashboard").hidden)return;
    const label=v=>v===true?"Confirmado":"Pendiente";
    const diagnostics={"configuration":"Falta configuración de staging.","credential-rejected":"Mercado Pago rechazó la credencial (401).","provider-forbidden":"Mercado Pago no autorizó la consulta (403).","provider-rate-limit":"Límite temporal de consultas; reintentar más tarde.","provider-unavailable":"No se pudo consultar Mercado Pago.","unexpected-response":"Respuesta del proveedor no reconocida.","seller-mismatch":"La credencial no coincide con el vendedor configurado.","test-account-unconfirmed":"El proveedor no confirmó que sea una cuenta de prueba.","seller-confirmed":"Vendedor de prueba confirmado."};
    result.textContent=`Vendedor: ${label(r.sellerMatches)}. Cuenta de prueba: ${label(r.testAccount)}. Aplicación: ${label(r.applicationVerified)}. Firma webhook: ${label(r.webhookConfigured)}.${Object.hasOwn(diagnostics,r.diagnostic)?" "+diagnostics[r.diagnostic]:""}`;
  } catch(error) { if(auth.currentUser?.uid===uid&&!$("#dashboard").hidden)result.textContent=error.message; }
  finally { button.disabled=false; }
});
$("#refresh").addEventListener("click", () => load(true));
$("#more").addEventListener("click", () => load(false));
$("#audit-refresh").addEventListener("click", () => loadAudit(true));
$("#audit-more").addEventListener("click", () => loadAudit(false));
const ENROLLMENT_LABELS = Object.freeze({ pending: "Pendiente", approved: "Aprobada", rejected: "Rechazada", withdrawn: "Retirada de E01" });
const TIER_LABELS = Object.freeze({ founder: "Fundador", normal: "General" });
const GROUP_LABELS = Object.freeze({ ene27: "Febrero 2027", abr27: "Mayo 2027" });
if (isStaging) {
  $("#withdraw-title").textContent = "Retiro y reincorporación a E01";
  $("#withdraw-final").hidden = true;
}
let enrollmentTarget = null;
let lookupGeneration = 0;
function clearWithdraw({ keepUsername = false } = {}) {
  ++lookupGeneration;
  enrollmentTarget = null;
  $("#reinstate-form").hidden = true; $("#reinstate-form").reset();
  $("#withdraw-form").hidden = true; $("#withdraw-form").reset();
  $("#withdraw-result").textContent = ""; $("#withdraw-status").textContent = "";
  if (!keepUsername) $("#withdraw-username").value = "";
}
function describeEnrollment(found) {
  return [
    `@${found.username}`,
    `Inscripción: ${ENROLLMENT_LABELS[found.status] || "Estado desconocido"}`,
    found.capacityTier ? `Precio: ${TIER_LABELS[found.capacityTier]}` : "",
    found.groupId ? `Grupo: ${GROUP_LABELS[found.groupId] || found.groupId}` : "",
    `Cuenta: ${found.accountStatus === "active" ? "activa" : found.accountStatus === "suspended" ? "suspendida" : "sin dato"}`,
    found.withdrawnAt ? `Retirada el ${new Date(found.withdrawnAt).toLocaleString("es-AR")} · ${found.withdrawalReason || ""}` : "",
  ].filter(Boolean).join(" · ");
}
function showEnrollment(found) {
  enrollmentTarget = found;
  $("#withdraw-result").textContent = describeEnrollment(found);
  $("#withdraw-form").hidden = found.status !== "approved";
  $("#reinstate-form").hidden = !isStaging || found.status !== "withdrawn";
}
$("#withdraw-username").addEventListener("input", () => clearWithdraw({ keepUsername: true }));
$("#withdraw-lookup-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = $("#withdraw-username").value.trim();
  clearWithdraw({ keepUsername: true });
  const generation = lookupGeneration;
  $("#withdraw-lookup").disabled = true;
  $("#withdraw-result").textContent = "Buscando inscripción…";
  try {
    const found = await admin.findEnrollment(username);
    if (generation !== lookupGeneration) return;
    showEnrollment(found);
    if (!isStaging && found.status !== "approved") $("#withdraw-status").textContent = "Solo se puede retirar una inscripción aprobada.";
  } catch (error) {
    if (generation !== lookupGeneration) return;
    $("#withdraw-result").textContent = error.status === 404 ? "No hay una inscripción E01 para ese usuario." : error.message;
  } finally { $("#withdraw-lookup").disabled = false; }
});
$("#withdraw-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (enrollmentTarget?.status !== "approved" || $("#withdraw-submit").disabled) return;
  const reason = $("#withdraw-reason").value.trim();
  if (reason.length < 3) { $("#withdraw-status").textContent = "Ingresá el motivo del retiro (al menos 3 caracteres)."; return; }
  if (!$("#withdraw-confirm").checked) { $("#withdraw-status").textContent = "Marcá la confirmación antes de retirar."; return; }
  const target = enrollmentTarget;
  $("#withdraw-submit").disabled = true;
  $("#withdraw-status").textContent = "Retirando de E01…";
  try {
    await admin.withdraw(target.enrollmentId, reason);
    if (target !== enrollmentTarget) return;
    $("#withdraw-form").hidden = true; $("#withdraw-form").reset();
    const found = await admin.findEnrollment(target.username);
    if (target !== enrollmentTarget) return;
    showEnrollment(found);
    $("#withdraw-status").textContent = `@${target.username} quedó retirada de E01. La cuenta sigue activa y el cupo sigue ocupado.`;
    await loadAudit(true);
  } catch (error) { if (target === enrollmentTarget) $("#withdraw-status").textContent = error.message; }
  finally { $("#withdraw-submit").disabled = false; }
});
$("#reinstate-reason").addEventListener("input", () => {
  if (!$("#reinstate-submit").disabled) $("#withdraw-status").textContent = "";
});
$("#reinstate-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const target = enrollmentTarget;
  const button = $("#reinstate-submit");
  if (!isStaging || target?.status !== "withdrawn" || button.disabled) return;
  button.disabled = true;
  $("#withdraw-status").textContent = "Reincorporando a E01…";
  try {
    await admin.reinstate(target.enrollmentId, $("#reinstate-reason").value);
    if (target === enrollmentTarget) {
      clearWithdraw({ keepUsername: true });
      showEnrollment({ username: target.username, accountStatus: "active", status: "pending" });
      $("#withdraw-status").textContent = `@${target.username} volvió a E01. La inscripción quedó pendiente de aprobación. Elegí el grupo y verificá el cupo en Inscripciones.`;
    }
    if (auth.currentUser) await Promise.all([load(true), loadAudit(true)]);
  } catch (error) {
    if (target !== enrollmentTarget) return;
    if (error.reason === "not-withdrawn" || error.reason === "enrollment-changed") clearWithdraw({ keepUsername: true });
    $("#withdraw-status").textContent = error.message;
    if (error.status === 400 || !error.status) $("#reinstate-reason").focus();
  } finally { button.disabled = false; }
});
$("#account-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitter = event.submitter;
  const username = $("#account-username").value.trim();
  const reason = $("#account-reason").value.trim();
  if (reason.length < 3) { $("#account-status").textContent = "Ingresá un motivo de al menos 3 caracteres."; return; }
  const buttons = [...event.currentTarget.querySelectorAll("button")]; buttons.forEach(button => button.disabled = true);
  $("#account-status").textContent = "Actualizando cuenta…";
  try {
    if (submitter?.value === "suspend") await admin.suspend(username, reason);
    else await admin.activate(username, reason);
    $("#account-status").textContent = submitter?.value === "suspend" ? "Cuenta suspendida." : "Cuenta reactivada.";
    $("#account-reason").value = "";
    await loadAudit(true);
  } catch (error) { $("#account-status").textContent = error.message; }
  finally { buttons.forEach(button => button.disabled = false); }
});
$("#ranking-review-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#review-submit");
  const statusNode = $("#review-status");
  const review = {
    username: $("#review-username").value.trim(),
    score: Number($("#review-score").value),
    strengthScore: Number($("#review-strength").value),
    completedControls: Number($("#review-controls").value),
    reason: $("#review-reason").value.trim(),
  };
  const mode=$("#review-adherence").value;
  if(loadedReviewUsername!==review.username){statusNode.textContent="Consultá primero la revisión y el calendario de este participante.";return;}
  review.expectedRevision=loadedReviewRevision;
  if(mode==="confirm"){
    const workouts=$("#review-workouts").value,steps=$("#review-stepdays").value;
    if(workouts===""||steps===""||!Number.isInteger(Number(workouts))||!Number.isInteger(Number(steps))||Number(workouts)<0||Number(steps)<0){statusNode.textContent="Completá los dos totales verificados.";return;}
    review.adherenceReviewed=true;review.verifiedWorkouts=Number(workouts);review.verifiedStepDays=Number(steps);
  }else if(mode==="remove")review.adherenceReviewed=false;
  if (!review.username || !Number.isFinite(review.score) || !Number.isFinite(review.strengthScore) ||
      !Number.isInteger(review.completedControls) || review.completedControls < 0 || review.completedControls > 4 ||
      review.score < 0 || review.score > 100 || review.strengthScore < 0 || review.strengthScore > 100 ||
      review.reason.length < 3 || review.reason.length > 120) {
    statusNode.textContent = "Revisá los valores: puntajes 0–100, controles 0–4 y motivo obligatorio.";
    statusNode.className = "status error";
    return;
  }
  button.disabled = true;
  statusNode.textContent = "Guardando revisión y auditoría…";
  statusNode.className = "status";
  const sessionUid=auth.currentUser?.uid,ticket=reviewLoadGeneration;
  try {
    const result = await admin.saveRankingReview(review);
    if(!sessionUid||auth.currentUser?.uid!==sessionUid||ticket!==reviewLoadGeneration||document.visibilityState!=="visible")return;
    statusNode.textContent = `Revisión guardada para ${result.username}. ${result.rankingUpdated ? "Ranking actualizado inmediatamente." : "El ranking se recalculará en la próxima sincronización válida."}${result.verifiedCandidate?` Resultado interno revisado: ${result.verifiedCandidate.score} puntos (hasta día ${result.verifiedCandidate.reviewedThroughDay}). No oficial.`:""}`;
    statusNode.className = "status success";
    $("#review-reason").value = "";
    loadedReviewUsername=null;loadedReviewRevision=null;
    $("#review-window").textContent="Consultá la revisión nuevamente antes de guardar otro cambio.";
    await loadAudit(true);
  } catch (error) {
    if(ticket===reviewLoadGeneration&&auth.currentUser?.uid===sessionUid){statusNode.textContent = error.status===409?"La revisión cambió. Consultala nuevamente antes de guardar.":error.message;statusNode.className = "status error";}
  } finally { button.disabled = false; }
});
function updateAdherenceFields(){const confirming=$("#review-adherence").value==="confirm";$("#review-workouts").disabled=$("#review-stepdays").disabled=!confirming;}
$("#review-adherence").onchange=updateAdherenceFields;
let reviewLoadGeneration=0,loadedReviewUsername=null,loadedReviewRevision=null;
function clearRankingReviewForm(){++reviewLoadGeneration;loadedReviewUsername=null;loadedReviewRevision=null;$("#review-window").textContent="";$("#review-status").textContent="";
  for(const id of ["review-username","review-score","review-strength","review-controls","review-workouts","review-stepdays","review-reason"])$("#"+id).value="";
  $("#review-workouts").max="38";$("#review-stepdays").max="90";$("#review-adherence").value="keep";updateAdherenceFields();}
$("#review-username").addEventListener("input",()=>{
  ++reviewLoadGeneration;loadedReviewUsername=null;loadedReviewRevision=null;$("#review-window").textContent="";$("#review-status").textContent="";
  for(const id of ["review-score","review-strength","review-controls","review-workouts","review-stepdays","review-reason"])$("#"+id).value="";
  $("#review-workouts").max="38";$("#review-stepdays").max="90";$("#review-adherence").value="keep";updateAdherenceFields();
});
$("#review-load").onclick=async()=>{
  const username=$("#review-username").value.trim(),uid=auth.currentUser?.uid,ticket=++reviewLoadGeneration,node=$("#review-window"),button=$("#review-load");
  if(!username)return;loadedReviewUsername=null;loadedReviewRevision=null;button.disabled=true;node.textContent="Consultando…";
  try{const result=await admin.getRankingReview(username);if(!uid||auth.currentUser?.uid!==uid||ticket!==reviewLoadGeneration||document.visibilityState!=="visible")return;
    const r=result.review||{},win=result.window,c=result.verifiedCandidate;
    loadedReviewUsername=username;loadedReviewRevision=result.revision??null;
    for(const [id,key] of [["review-score","score"],["review-strength","strengthScore"],["review-controls","completedControls"],["review-workouts","verifiedWorkouts"],["review-stepdays","verifiedStepDays"]])$("#"+id).value=r[key]??"";
    $("#review-workouts").max=win.plannedWorkouts;$("#review-stepdays").max=win.plannedStepDays;$("#review-adherence").value="keep";updateAdherenceFields();
    node.textContent=`Grupo ${result.groupId} · día ${win.elapsedDays}/90 · hasta ${win.plannedWorkouts} entrenamientos y ${win.plannedStepDays} días de pasos.${c?` Revisión interna: ${c.score} pts hasta día ${c.reviewedThroughDay}${c.current?"":" (requiere actualización)"}. No oficial.`:" Sin totales de actividad verificados."}`;
  }catch(error){if(ticket===reviewLoadGeneration)node.textContent=error.message;}finally{button.disabled=false;}
};
$("#edition-status-form").addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button"),message=$("#edition-status-message");
  button.disabled=true;message.textContent="Guardando estado…";
  try{const result=await admin.changeEditionStatus($("#edition-status-select").value,$("#edition-reason").value.trim());message.textContent="Estado guardado: "+result.editionStatus;$("#edition-reason").value="";await loadAudit(true);}
  catch(error){message.textContent=error.message;}finally{button.disabled=false;}
});
$("#initial-control-form").addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button"),node=$("#initial-control-result"),uid=auth.currentUser?.uid,ticket=++privateControlGeneration;
  button.disabled=true;node.textContent="Consultando datos privados…";
  try{const result=await admin.getInitialControl($("#initial-username").value.trim());if(!uid||auth.currentUser?.uid!==uid||ticket!==privateControlGeneration||document.visibilityState!=="visible")return;const b=result.baseline;node.textContent=b?`${b.name} · ${b.lugar==="gym"?"Gimnasio":"Casa"} · Objetivo inicial: ${Object.hasOwn(PROFILE_GOALS,b.goal)?PROFILE_GOALS[b.goal]:"Sin definir"} · Peso: ${b.peso||"—"} kg · Cintura: ${b.cin||"—"} cm · Cadera: ${b.cad||"—"} cm`:"No hay control inicial compartido.";clearTimeout(privateControlTimer);privateControlTimer=setTimeout(clearPrivateControl,60000);}
  catch(error){if(auth.currentUser?.uid===uid&&ticket===privateControlGeneration)node.textContent=error.message;}finally{button.disabled=false;}
});
$("#initial-photo-view").onclick=async()=>{
  const username=$("#initial-username").value.trim(),pose=$("#initial-photo-pose").value,uid=auth.currentUser?.uid,ticket=++privateControlGeneration,button=$("#initial-photo-view"),node=$("#private-photo-status");
  clearPrivatePhoto();button.disabled=true;node.textContent="Consultando fotografía privada…";
  try{const blob=await admin.getInitialPhoto(username,pose);if(!uid||auth.currentUser?.uid!==uid||ticket!==privateControlGeneration||document.visibilityState!=="visible")return;privatePhotoUrl=URL.createObjectURL(blob);const img=$("#private-photo-preview");img.src=privatePhotoUrl;img.hidden=false;node.textContent="Foto autorizada · consulta registrada.";clearTimeout(privateControlTimer);privateControlTimer=setTimeout(clearPrivateControl,60000);}
  catch(error){if(ticket===privateControlGeneration)node.textContent=error.message;}finally{button.disabled=false;}
};
$("#initial-username").addEventListener("input",()=>{++privateControlGeneration;clearPrivatePhoto();$("#initial-control-result").textContent="";});
$("#logout").addEventListener("click", async () => { $("#capacity").textContent = ""; clearWithdraw(); clearPrivateControl();clearRankingReviewForm();$("#payment-readiness-result").textContent="";$("#payment-readiness").hidden=true;await signOut(auth); $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true; $("#login").hidden = false; loginStatus("Sesión cerrada."); });
try {
  await setPersistence(auth, browserLocalPersistence);
  let observedUid=auth.currentUser?.uid||null;
  onIdTokenChanged(auth,user=>{clearPrivateControl();const next=user?.uid||null;if(observedUid!==next){clearWithdrawals();clearRankingReviewForm();$("#dashboard").hidden=$("#account-tools").hidden=$("#audit-panel").hidden=$("#ranking-review").hidden=true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true;location.reload();}observedUid=next;});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){clearWithdrawals();clearPrivateControl();clearRankingReviewForm();}});
  if (auth.currentUser) await showDashboard();
} catch { loginStatus("No se pudo inicializar la sesión segura.", "error"); }
