import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, signInWithCustomToken, signOut, onIdTokenChanged,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "../firebase-config.js";
import { createAuthClient } from "../auth-client.js";
import { createAdminClient } from "../admin-client.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const authClient = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
const admin = createAdminClient({ firebaseAuth: auth, apiBase });
const $ = (selector) => document.querySelector(selector);
let nextPageToken = "";
let loading = false;
let auditPageToken = "";
let auditLoading = false;
let privateControlTimer,privateControlGeneration=0,privatePhotoUrl=null;
function clearPrivatePhoto(){if(privatePhotoUrl)URL.revokeObjectURL(privatePhotoUrl);privatePhotoUrl=null;const img=$("#private-photo-preview");img.removeAttribute("src");img.hidden=true;$("#private-photo-status").textContent="";}
function clearPrivateControl(){++privateControlGeneration;clearTimeout(privateControlTimer);clearPrivatePhoto();$("#initial-control-result").textContent="";$("#initial-username").value="";}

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
  for (const [value, label] of [["ene27", "Enero 2027"], ["abr27", "Abril 2027"]]) {
    const option = document.createElement("option");
    option.value = value; option.textContent = label; group.append(option);
  }
  groupLabel.append(group);
  grid.append(groupLabel);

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
    approve.disabled = reject.disabled = true;
    status("Guardando aprobación…");
    try {
      await admin.approve(item.enrollmentId, group.value);
      card.remove();
      status("Inscripción aprobada y cohorte asignada. Auditoría registrada.", "success");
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
      const detail = [event.targetUsername, event.fromStatus && event.toStatus ? event.fromStatus + " → " + event.toStatus : "", event.groupId, reviewChange, event.reason].filter(Boolean).join(" · ");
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
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;
      $("#login").hidden = false;
      loginStatus(error.message, "error");
      try { await signOut(auth); } catch {}
    }
  } finally {
    auditLoading = false; $("#audit-refresh").disabled = $("#audit-more").disabled = false;
  }
}
async function load(reset = true) {
  if (loading) return;
  loading = true;
  $("#refresh").disabled = $("#more").disabled = true;
  if (reset) { $("#items").replaceChildren(); nextPageToken = ""; }
  status("Consultando solicitudes…");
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
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true; $("#login").hidden = false;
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
  $("#account-tools").hidden = false; $("#audit-panel").hidden = false; $("#ranking-review").hidden = false;
  await Promise.all([load(true), loadAudit(true)]);
}
$("#refresh").addEventListener("click", () => load(true));
$("#more").addEventListener("click", () => load(false));
$("#audit-refresh").addEventListener("click", () => loadAudit(true));
$("#audit-more").addEventListener("click", () => loadAudit(false));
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
  try {
    const result = await admin.saveRankingReview(review);
    statusNode.textContent = `Revisión guardada para ${result.username}. ${result.rankingUpdated ? "Ranking actualizado inmediatamente." : "El ranking se recalculará en la próxima sincronización válida."}`;
    statusNode.className = "status success";
    $("#review-reason").value = "";
    await loadAudit(true);
  } catch (error) {
    statusNode.textContent = error.message;
    statusNode.className = "status error";
  } finally { button.disabled = false; }
});
$("#edition-status-form").addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button"),message=$("#edition-status-message");
  button.disabled=true;message.textContent="Guardando estado…";
  try{const result=await admin.changeEditionStatus($("#edition-status-select").value,$("#edition-reason").value.trim());message.textContent="Estado guardado: "+result.editionStatus;$("#edition-reason").value="";await loadAudit(true);}
  catch(error){message.textContent=error.message;}finally{button.disabled=false;}
});
$("#initial-control-form").addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button"),node=$("#initial-control-result"),uid=auth.currentUser?.uid,ticket=++privateControlGeneration;
  button.disabled=true;node.textContent="Consultando datos privados…";
  try{const result=await admin.getInitialControl($("#initial-username").value.trim());if(!uid||auth.currentUser?.uid!==uid||ticket!==privateControlGeneration||document.visibilityState!=="visible")return;const b=result.baseline;node.textContent=b?`${b.name} · ${b.lugar==="gym"?"Gimnasio":"Casa"} · Peso: ${b.peso||"—"} kg · Cintura: ${b.cin||"—"} cm · Cadera: ${b.cad||"—"} cm`:"No hay control inicial compartido.";clearTimeout(privateControlTimer);privateControlTimer=setTimeout(clearPrivateControl,60000);}
  catch(error){if(auth.currentUser?.uid===uid&&ticket===privateControlGeneration)node.textContent=error.message;}finally{button.disabled=false;}
});
$("#initial-photo-view").onclick=async()=>{
  const username=$("#initial-username").value.trim(),pose=$("#initial-photo-pose").value,uid=auth.currentUser?.uid,ticket=++privateControlGeneration,button=$("#initial-photo-view"),node=$("#private-photo-status");
  clearPrivatePhoto();button.disabled=true;node.textContent="Consultando fotografía privada…";
  try{const blob=await admin.getInitialPhoto(username,pose);if(!uid||auth.currentUser?.uid!==uid||ticket!==privateControlGeneration||document.visibilityState!=="visible")return;privatePhotoUrl=URL.createObjectURL(blob);const img=$("#private-photo-preview");img.src=privatePhotoUrl;img.hidden=false;node.textContent="Foto autorizada · consulta registrada.";clearTimeout(privateControlTimer);privateControlTimer=setTimeout(clearPrivateControl,60000);}
  catch(error){if(ticket===privateControlGeneration)node.textContent=error.message;}finally{button.disabled=false;}
};
$("#initial-username").addEventListener("input",()=>{++privateControlGeneration;clearPrivatePhoto();$("#initial-control-result").textContent="";});
$("#logout").addEventListener("click", async () => { clearPrivateControl();await signOut(auth); $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true; $("#login").hidden = false; loginStatus("Sesión cerrada."); });
try {
  await setPersistence(auth, browserLocalPersistence);
  let observedUid=auth.currentUser?.uid||null;
  onIdTokenChanged(auth,user=>{clearPrivateControl();const next=user?.uid||null;if(observedUid!==next){$("#dashboard").hidden=$("#account-tools").hidden=$("#audit-panel").hidden=$("#ranking-review").hidden=true;location.reload();}observedUid=next;});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")clearPrivateControl();});
  if (auth.currentUser) await showDashboard();
} catch { loginStatus("No se pudo inicializar la sesión segura.", "error"); }
