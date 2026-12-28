import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, signInWithCustomToken, signOut, onIdTokenChanged,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "../firebase-config.js";
import { createAuthClient } from "../auth-client.js";
import { createAdminClient } from "../admin-client.js";
import { PROFILE_GOALS } from "../prelaunch.js";
import { mountNavigation } from "./admin-tabs.js";
import { mountClosing } from "./closing.js";
import { kindLine, ago } from "../ui/comunidad.js";
import { installErrorReporter } from "../error-reporter.js";

installErrorReporter({ source: "panel", apiBase });
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const authClient = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
const admin = createAdminClient({ firebaseAuth: auth, apiBase });
const $ = (selector) => document.querySelector(selector);
let withdrawalPage="", withdrawalGeneration=0;
function clearWithdrawals(){updateCount("retiros", undefined);++withdrawalGeneration;withdrawalPage="";$("#withdrawal-items").replaceChildren();$("#withdrawal-status").textContent="";$("#withdrawal-more").hidden=true;}
async function loadWithdrawals(reset){
  if(reset)clearWithdrawals(); const generation=++withdrawalGeneration, uid=auth.currentUser?.uid;
  if(!uid||$("#dashboard").hidden||document.visibilityState!=="visible")return;
  $("#withdrawal-status").textContent="Consultando…";
  try{const r=await admin.listWithdrawals({pageToken:withdrawalPage});if(generation!==withdrawalGeneration||auth.currentUser?.uid!==uid||$("#dashboard").hidden||document.visibilityState!=="visible")return;
    for(const item of r.items||[]){const row=document.createElement("article");row.className="item";for(const value of [item.number,item.name,item.contact,item.paymentDate,item.reason,item.status,item.receivedAt]){const p=document.createElement("p");p.textContent=value||"—";row.append(p);}$("#withdrawal-items").append(row);}
    withdrawalPage=r.nextPageToken||"";updateCount("retiros", $("#withdrawal-items").children.length, !!withdrawalPage);$("#withdrawal-more").hidden=!withdrawalPage;$("#withdrawal-status").textContent=`${$("#withdrawal-items").children.length} solicitudes de prueba consultadas${withdrawalPage?" (hay más)":""}. Revisá los trámites recibidos.`;
  }catch{if(generation===withdrawalGeneration)updateCount("retiros",null);if(generation===withdrawalGeneration&&auth.currentUser?.uid===uid&&document.visibilityState==="visible")$("#withdrawal-status").textContent="Bandeja no disponible.";}
}
const isStaging = firebaseConfig.projectId === "elesfit-90-staging" && apiBase === "https://api-staging.elesfit.com.ar";
$("#withdrawal-inbox").hidden = !isStaging;
$("#withdrawal-refresh").addEventListener("click",()=>loadWithdrawals(true));$("#withdrawal-more").addEventListener("click",()=>loadWithdrawals(false));
$("#logout").addEventListener("click",clearWithdrawals);
$("#logout").addEventListener("click",clearEpsQueue);
let nextPageToken = "";
let loading = false;
let auditPageToken = "";
let auditLoading = false;
let privateControlTimer,privateControlGeneration=0,privatePhotoUrl=null;
function clearPrivatePhoto(){if(privatePhotoUrl)URL.revokeObjectURL(privatePhotoUrl);privatePhotoUrl=null;const img=$("#private-photo-preview");img.removeAttribute("src");img.hidden=true;$("#private-photo-status").textContent="";}
function clearPrivateControl(){++privateControlGeneration;clearTimeout(privateControlTimer);clearPrivatePhoto();$("#initial-control-result").textContent="";$("#initial-username").value=$("#private-tools").open ? enrollmentTarget?.username || "" : "";}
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
const counts = new Map();
let pending = [], audit = [], capacityGeneration = 0;
const queueTypes = {
  registros: ["Inscripciones pendientes", "Revisar registros", "participantes"],
  reportes: ["Reportes por revisar", "Revisar reportes", "reportes"],
  fotos: ["Fotos por revisar", "Revisar fotos", "fotos"],
  retiros: ["Solicitudes recibidas", "Revisar trámites", "retiros"],
};
function updateCount(key, n, partial = false) {
  const node = $("#count-" + key);
  node.classList.toggle("issue", n === null || (!n && partial));
  node.textContent = n === null ? "Reintentar" : partial ? (n ? n + "+" : "Ver más") : n ?? "…";
  counts.set(key, n);
  const first = Object.keys(queueTypes).find(k => counts.get(k) > 0);
  $("#spot").hidden = !first;
  if (first) {
    const [title, action, dest] = queueTypes[first];
    $("#spot-label").textContent = "Para revisar";
    $("#spot-title").textContent = title;
    $("#spot-action").textContent = action;
    $("#spot-action").dataset.go = dest;
  }
}

const eventLabels = {
  "enrollment.approved": "Inscripción aprobada", "enrollment.rejected": "Inscripción rechazada",
  "enrollment.withdrawn": "Retiro de E01", "enrollment.reinstated": "Reincorporación a E01",
  "enrollment.link-hold.created": "Cupo reservado", "enrollment.link-hold.released": "Cupo liberado",
  "account.suspended": "Cuenta suspendida", "account.activated": "Cuenta reactivada",
  "community.photo.aprobar": "Foto aprobada", "community.photo.rechazar": "Foto rechazada",
  "community.report.restaurar": "Contenido restaurado", "community.report.ocultar": "Contenido oculto",
  "community.report.borrar": "Contenido borrado",
};
const SHORT_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dateText = value => new Date(value).toLocaleString("es-AR", {
  dateStyle:"short", timeStyle:"short", timeZone:"America/Argentina/Buenos_Aires",
});
function shortDateText(value) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(d);
  const pick = (type) => Number(parts.find((part) => part.type === type)?.value);
  const month = SHORT_MONTHS[pick("month") - 1];
  return month ? `${pick("day")} ${month} ${pick("year")}` : "";
}
function eventRow(event, personal) {
  const row = make("div", "event");
  const detail = personal ? editionName(event.groupId) : event.targetUsername && "@" + event.targetUsername;
  row.append(make("strong", "", eventLabels[event.action]), make("small", "", [detail, dateText(event.createdAt)].filter(Boolean).join(" · ")));
  if (personal && event.reason) row.append(make("p", "", event.reason));
  return row;
}
function renderHistory() {
  const decisions = audit.filter(e => Object.hasOwn(eventLabels, e.action))
    .sort((a,b) => String(b.createdAt || "").localeCompare(a.createdAt || ""));
  $("#recent").hidden = !decisions.length;
  $("#recent-list").replaceChildren(...decisions.slice(0,3).map(e => eventRow(e, false)));
  const mine = decisions.filter(e => e.targetUsername === enrollmentTarget?.username);
  $("#student-events").hidden = !mine.length && !auditPageToken;
  $("#student-history").replaceChildren(...mine.map(e => eventRow(e, true)));
  $("#history-more").hidden = !auditPageToken;
  if (auditPageToken) $("#student-history").append(make("p","","Historial parcial. Quedan páginas por consultar."));
}
$("#history-more").onclick = () => loadAudit(false);

let returnToList;
const LIST_STATE_LABELS = Object.freeze({
  active: "Activo",
  pending: "Pendiente",
  withdrawn: "Retirado",
  suspended: "Suspendido",
  rejected: "Rechazado",
});
const FILTER_TITLES = Object.freeze({
  all: "Todos los alumnos",
  active: "Alumnos activos",
  pending: "Inscripciones pendientes",
  withdrawn: "Alumnos retirados",
  suspended: "Alumnos suspendidos",
});
let students = [];
let studentsFilter = "pending";
let studentsQuery = "";
let studentsPageToken = "";
let studentsGeneration = 0;
let studentsError = false;
let studentsLoaded = false;

function pendingRow(item) {
  const card = make("article", "item");
  const open = make("button", "pending-row");
  open.type = "button";
  const user = make("strong", "", "@" + item.username);
  const hold = item.linkHold;
  const expired = hold?.expiresAt && Date.parse(hold.expiresAt) <= Date.now();
  user.append(make("small", "", hold
    ? [TIER_LABELS[hold.tier], expired ? "Reserva vencida" : "Reservado", hold.expiresAt && shortDateText(hold.expiresAt)].filter(Boolean).join(" · ")
    : item.createdAt ? shortDateText(item.createdAt) : "Sin reserva"));
  open.append(user, make("small", "", "Ver ficha"));
  open.addEventListener("click", () => {
    const source = { tab: open.closest("#holds") ? "cupos" : "participantes", y: window.scrollY };
    go("participantes");
    returnToList = source;
    void lookupStudent(item.username, item.enrollmentId);
  });
  card.append(open);
  return card;
}
function studentRow(item) {
  const card = make("article", "item");
  const open = make("button", "pending-row student-row");
  open.type = "button";
  const main = make("span", "student-row-main");
  const top = make("span", "student-row-top");
  const stateKey = item.listState || (item.accountStatus === "suspended" ? "suspended" : item.status === "approved" ? "active" : item.status || "pending");
  top.append(
    make("strong", "", "@" + item.username),
    make("span", "student-badge state-" + stateKey, LIST_STATE_LABELS[stateKey] || "Sin dato"),
  );
  const visibleName = typeof item.displayName === "string" && item.displayName.trim() ? item.displayName.trim() : "";
  const nameLine = make("span", "student-row-name" + (visibleName ? "" : " muted"), visibleName || "Sin nombre visible");
  const hold = item.linkHold;
  const expired = hold?.expiresAt && Date.parse(hold.expiresAt) <= Date.now();
  const holdText = hold
    ? [TIER_LABELS[hold.tier], expired ? "Reserva vencida" : "Reservado"].filter(Boolean).join(" · ")
    : "";
  const created = item.createdAt ? shortDateText(item.createdAt) : "";
  const metaParts = [
    editionName(item.groupId) || "Sin cohorte",
    created ? "Alta " + created : "Sin fecha",
    holdText,
  ].filter(Boolean);
  main.append(top, nameLine, make("small", "student-row-meta", metaParts.join(" · ")));
  open.append(main);
  open.addEventListener("click", () => {
    const source = { tab: "participantes", y: window.scrollY };
    go("participantes");
    returnToList = source;
    void lookupStudent(item.username, item.enrollmentId);
  });
  card.append(open);
  return card;
}
function syncFilterTabs() {
  for (const btn of document.querySelectorAll("#student-filters [data-filter]")) {
    btn.setAttribute("aria-selected", String(btn.dataset.filter === studentsFilter));
  }
  const title = $("#student-list-title");
  if (title) title.textContent = FILTER_TITLES[studentsFilter] || "Alumnos";
}
function renderStudents() {
  syncFilterTabs();
  $("#student-error").hidden = !studentsError;
  $("#items").replaceChildren(...students.map(studentRow));
  if (!students.length && !studentsError) {
    $("#items").append(make("div", "empty", studentsPageToken
      ? "Sin coincidencias en estas páginas. Tocá Cargar más."
      : "No hay alumnos con ese filtro."));
  }
  $("#more").hidden = !studentsPageToken || studentsError;
}
function renderPending() {
  const held = pending.filter(p => p.linkHold);
  $("#holds").replaceChildren(...held.map(pendingRow));
  if (!held.length) $("#holds").append(make("p","","Sin reservas en las páginas consultadas."));
  if (nextPageToken) $("#holds").append(make("p","","Hay más solicitudes. Cargalas desde Alumnos."));
  updateCount("registros", pending.length, !!nextPageToken);
}
function seatCard(label, tier) {
  const box = make("div"), title = make("b", "", label);
  title.append(make("span", "", tier.remaining + " libres de " + tier.limit));
  const meter = make("meter");
  meter.max = tier.limit; meter.value = tier.held + tier.sold;
  meter.setAttribute("aria-label", "Cupos usados " + label);
  box.append(title, meter, make("p", "", tier.sold + " ocupados · " + tier.held + " en reserva"));
  return box;
}
function seatError(message) {
  $("#capacity").className = "status error";
  $("#capacity").textContent = message;
  $("#seat-grid").replaceChildren(make("p", "", message));
  $("#seat-summary").textContent = "Cupos sin confirmar · Revisar";
}

function renderItem(item) {
  const card = make("article", "item");
  card.append(make("h3", "", "Resolver inscripción"));
  const busy = disabled => card.querySelectorAll("button,select,input").forEach(node => node.disabled = disabled);
  async function refreshDecision(message) {
    await Promise.all([load(true), loadAudit(true)]);
    if (enrollmentTarget !== item) return;
    await lookupStudent(item.username);
    if (enrollmentTarget?.username === item.username) status(message, "success");
  }
  const grid = make("div", "item-grid");
  const groupLabel = make("label", "");
  groupLabel.append(document.createTextNode("Asignar cohorte"));
  const group = document.createElement("select");
  for (const [value, label] of [["", "Elegí una cohorte"], ["ene27", "Febrero 2027"], ["abr27", "Mayo 2027"]]) {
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
    if (hold && !confirm(`¿Liberar el cupo de @${item.username}? Confirmá que no hubo pago.`)) return;
    busy(true);
    status(hold ? "Liberando cupo…" : "Reservando cupo…");
    try {
      if (hold) await admin.releaseLink(item.enrollmentId);
      else await admin.holdLink(item.enrollmentId, tier.value);
      await refreshDecision(hold ? "Cupo liberado. Auditoría registrada." : "Cupo reservado por 48 h. Ya podés enviar el link. Auditoría registrada.");
    } catch (error) { if (item === enrollmentTarget) status(error.message, "error"); busy(false); }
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
    if (!group.value) { status("Elegí la cohorte antes de aprobar.", "error"); group.focus(); return; }
    if (!confirm(`¿Aprobar a @${item.username} en ${group.selectedOptions[0].textContent} con precio ${TIER_LABELS[tier.value]}? Confirmá el pago. Se ocupará un cupo.`)) return;
    busy(true);
    status("Guardando aprobación…");
    try {
      await admin.approve(item.enrollmentId, group.value, tier.value);
      await refreshDecision("Inscripción aprobada, cupo descontado y cohorte asignada. Auditoría registrada.");
    } catch (error) { if (item === enrollmentTarget) status(error.message, "error"); busy(false); }
  });
  reject.addEventListener("click", async () => {
    if (reason.value.trim().length < 3) { status("Ingresá un motivo de al menos 3 caracteres.", "error"); reason.focus(); return; }
    if (!confirm(`¿Rechazar la inscripción de @${item.username}?${hold ? " Se liberará su reserva." : ""}`)) return;
    busy(true);
    status("Guardando rechazo…");
    try {
      await admin.reject(item.enrollmentId, reason.value.trim());
      await refreshDecision("Solicitud rechazada. Auditoría registrada.");
    } catch (error) { if (item === enrollmentTarget) status(error.message, "error"); busy(false); }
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
  if (reset) { $("#audit-items").replaceChildren(); auditPageToken = ""; audit = []; renderHistory(); }
  auditStatus("Consultando auditoría…");
  try {
    const result = await admin.listAudit({ pageToken: reset ? "" : auditPageToken });
    audit.push(...(result.events || []));
    for (const event of result.events || []) {
      const card = make("article", "item");
      card.append(make("h3", "", event.action || "Evento administrativo"));
      card.append(make("small", "", event.createdAt ? new Date(event.createdAt).toLocaleString("es-AR") : "Fecha no disponible"));
      const reviewChange = event.score !== null && event.score !== undefined ? `Medidas ${event.previousScore ?? "—"} → ${event.score} · Fuerza ${event.previousStrengthScore ?? "—"} → ${event.strengthScore} · Controles ${event.previousCompletedControls ?? "—"} → ${event.completedControls}` : "";
      const adherenceChange=event.adherenceReviewed===true?`Actividad verificada: ${event.verifiedWorkouts} entrenamientos, ${event.verifiedStepDays} días de pasos · hasta día ${event.reviewedThroughDay}`:event.adherenceReviewed===false?"Verificación retirada":"";
      const detail = [event.targetUsername, event.fromStatus && event.toStatus ? event.fromStatus + " → " + event.toStatus : "", editionName(event.groupId), reviewChange, adherenceChange, event.reason].filter(Boolean).join(" · ");
      card.append(make("p", "", detail || "Sin detalles adicionales"));
      $("#audit-items").append(card);
    }
    auditPageToken = result.nextPageToken || "";
    renderHistory();
    $("#audit-more").hidden = !auditPageToken;
    if (!$("#audit-items").children.length) $("#audit-items").append(make("div", "empty", "Todavía no hay eventos registrados."));
    auditStatus(`${result.events?.length || 0} evento(s) en esta página.`, "success");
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
  const node = $("#capacity"), generation = ++capacityGeneration;
  try {
    const c = await admin.getCapacity();
    if (generation !== capacityGeneration || !auth.currentUser) return;
    if (!c.initialized) return seatError("Cupos: contador sin inicializar. No envíes links de pago hasta que esté creado.");
    $("#seat-grid").replaceChildren(seatCard("Fundador",c.founder), seatCard("General",c.normal));
    $("#seat-summary").replaceChildren(make("span", "", "Cupos disponibles"));
    $("#seat-summary span").append(make("small", "", `Fundador · ${c.founder.remaining}     /     General · ${c.normal.remaining}`));
    const line = (label, t) => `${label}: ${t.sold} aprobados${t.held ? `, ${t.held} reservados` : ""} de ${t.limit} · quedan ${t.remaining}`;
    node.className = "status" + (c.founder.remaining === 0 ? " error" : "");
    node.textContent = `${line("Fundador", c.founder)} | ${line("General", c.normal)}`;
  } catch { if (generation === capacityGeneration) seatError("No se pudo consultar el cupo. No envíes links de pago hasta verlo."); }
}
async function loadStudents(reset = true) {
  const generation = ++studentsGeneration;
  if (reset) {
    students = [];
    studentsPageToken = "";
  }
  studentsError = false;
  $("#student-error").hidden = true;
  $("#refresh").disabled = $("#more").disabled = $("#student-retry").disabled = true;
  syncFilterTabs();
  status("Consultando alumnos…");
  try {
    const result = await admin.listEnrollments({
      status: studentsFilter,
      q: studentsQuery,
      pageToken: reset ? "" : studentsPageToken,
    });
    if (generation !== studentsGeneration || !auth.currentUser || $("#dashboard").hidden) return;
    const incoming = Array.isArray(result.items) ? result.items : [];
    if (reset) {
      students = incoming;
    } else {
      const seen = new Set(students.map((item) => item.enrollmentId));
      for (const item of incoming) {
        if (!seen.has(item.enrollmentId)) {
          seen.add(item.enrollmentId);
          students.push(item);
        }
      }
    }
    studentsPageToken = result.nextPageToken || "";
    studentsLoaded = true;
    renderStudents();
    status("");
  } catch (error) {
    if (generation !== studentsGeneration) return;
    if (error.status === 401 || error.status === 403) {
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true; $("#login").hidden = false;
      loginStatus(error.message, "error");
      try { await signOut(auth); } catch {}
      return;
    }
    studentsError = true;
    renderStudents();
    status("");
  } finally {
    if (generation === studentsGeneration) {
      $("#refresh").disabled = $("#more").disabled = $("#student-retry").disabled = false;
    }
  }
}
async function load(reset = true) {
  if (loading) return;
  loading = true;
  $("#refresh").disabled = true;
  if (reset) updateCount("registros", undefined);
  void loadCapacity();
  const listTask = reset ? loadStudents(true) : Promise.resolve();
  try {
    const result = await admin.listPending({ pageToken: reset ? "" : nextPageToken });
    pending = reset ? result.items : [...pending, ...result.items];
    nextPageToken = result.nextPageToken || "";
    renderPending();
  } catch (error) {
    updateCount("registros", null);
    if (error.status === 401 || error.status === 403) {
      $("#dashboard").hidden = $("#account-tools").hidden = $("#audit-panel").hidden = $("#ranking-review").hidden = true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true; $("#login").hidden = false;
      loginStatus(error.message, "error");
      try { await signOut(auth); } catch {}
    }
  } finally {
    await listTask;
    loading = false; $("#refresh").disabled = false;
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
const go = mountNavigation(destination => {
  returnToList = null;
  clearWithdraw();
  if (destination === "buscar" || destination === "participantes") {
    if (destination === "buscar") {
      if (studentsFilter !== "all") { studentsFilter = "all"; void loadStudents(true); }
      $("#student-search").focus();
    }
    if (counts.get("registros") === null) void load(true);
    else if (!studentsLoaded || studentsError) void loadStudents(true);
  }
  if (destination === "mensajes") void loadChannel();
  if (destination === "retiros" && !withdrawalPage && !$("#withdrawal-items").children.length) void loadWithdrawals(true);
  if (["comunidad","fotos"].includes(destination)) {
    if (counts.get("fotos") === null) void loadCommunityPhotos();
    else loadVisiblePhotos();
  }
  if (destination === "reportes" && counts.get("reportes") === null) void loadCommunityReports();
});
async function refreshHome() {
  $("#home-refresh").disabled = true;
  $("#home-status").textContent = "Consultando pendientes…";
  try {
    await Promise.all([load(true), loadAudit(true), ...(isStaging ? [loadWithdrawals(true),loadCommunityReports(),loadCommunityPhotos()] : [])]);
    $("#home-status").textContent = [...counts.values()].includes(null)
      ? "Hay consultas sin confirmar. Tocá Reintentar en la fila."
      : "Consulta de las " + new Date().toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"});
  } finally { $("#home-refresh").disabled = false; }
}
$("#home-refresh").onclick = refreshHome;
$("#seat-refresh").onclick = () => load(true);
async function showDashboard() {
  $("#login").hidden = true;
  $("main").dataset.auth = "1";
  for (const id of ["dashboard","account-tools","audit-panel","closing-panel"]) $("#" + id).hidden = false;
  for (const id of ["environment","payment-readiness","eps-source-panel","community-channel","community-reports","community-photos","go-fotos","go-reportes","go-retiros"]) $("#" + id).hidden = !isStaging;
  for (const tab of ["comunidad","mensajes","pruebas"]) $(`[data-tab="${tab}"]`).hidden = !isStaging;
  go("inicio");
  await refreshHome();
}
new MutationObserver(() => {
  if (!$("#login").hidden || $("#dashboard").hidden) {
    $("main").dataset.auth = "0";
    audit = []; pending = []; students = []; studentsPageToken = ""; studentsQuery = ""; studentsFilter = "pending"; studentsError = false; studentsLoaded = false; ++studentsGeneration; capacityGeneration++;
    $("#student-search").value = ""; $("#student-search-clear").hidden = true; $("#student-error").hidden = true;
    for (const id of ["items","holds","recent-list","audit-items","cm-photos-items","cm-reports-items","cc-items"]) $("#" + id).replaceChildren();
    clearWithdraw();
    clearPhotoUrls();
  }
}).observe($("#dashboard"), {attributes:true,attributeFilter:["hidden"]});

/* ---------- Comunidad: revisión de reportes (todo con textContent) ---------- */
const CM_REASONS = { ofensivo: "ofensivo", spam: "spam", privacidad: "datos personales", otro: "otro" };
let cmLoading = false, cpLoading = false;
const editionName = (g) => GROUP_LABELS[g] || "";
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
    if (decision === "ocultar" && !confirm("¿Ocultar este contenido de forma definitiva?")) return;
    if (decision === "borrar" && !confirm("¿Borrar este contenido? No se puede deshacer.")) return;
    actions.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      await admin.resolveCommunityReport(item.key, decision, text);
      card.remove(); cmStatus({ restaurar: "Restaurado. Vuelve a verse en el muro.", ocultar: "Ocultado en forma definitiva.", borrar: "Borrado." }[decision], "success");
      updateCount("reportes", $("#cm-reports-items").children.length, $("#cm-reports-items").dataset.partial === "true");
      if (!$("#cm-reports-items").children.length) $("#cm-reports-items").append(make("div", "empty", $("#cm-reports-items").dataset.partial === "true" ? "Actualizá para ver más." : "No hay reportes pendientes."));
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
    const { items = [], more = false } = await admin.listCommunityReports();
    if (!auth.currentUser || $("#dashboard").hidden) return;
    updateCount("reportes", items.length, more);
    $("#cm-reports-items").dataset.partial = String(more);
    const box = $("#cm-reports-items"); box.replaceChildren();
    if (!items.length) box.append(make("div", "empty", more ? "Consulta parcial. Quedan reportes por verificar." : "No hay reportes pendientes."));
    else box.append(...items.map(renderCommunityReport));
    cmStatus(items.length ? `${items.length} ${items.length === 1 ? "caso" : "casos"} para revisar. Primero los ocultos.` : "");
  } catch { updateCount("reportes", null); cmStatus("No se pudieron cargar los reportes.", "error"); }
  finally { cmLoading = false; $("#cm-reports-refresh").disabled = false; }
}
$("#cm-reports-refresh").addEventListener("click", loadCommunityReports);

function cpStatus(message, kind = "") { const n = $("#cm-photos-status"); n.textContent = message; n.className = "status" + (kind ? " " + kind : ""); }
const photoUrls = new Set();
const photoReaders = new WeakMap();
function clearPhotoUrls() {
  for (const url of photoUrls) URL.revokeObjectURL(url);
  photoUrls.clear();
}
function loadVisiblePhotos() {
  if ($("#community-photos").hidden || $("#community-photos").classList.contains("sec-off")) return;
  for (const card of $("#cm-photos-items").children) {
    photoReaders.get(card)?.();
    photoReaders.delete(card);
  }
}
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
  if (item.exists) photoReaders.set(card, () => admin.getCommunityPhoto(item.post).then(({ image }) => {
    if (!card.isConnected || !auth.currentUser) return;
    img.onload = () => { approve.disabled = false; loading.remove(); };
    img.onerror = () => { loading.textContent = "No se pudo mostrar la foto."; };
    const bytes = Uint8Array.from(atob(image), (ch) => ch.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" })); photoUrls.add(url); img.src = url;
  }).catch(() => { loading.textContent = "No se pudo cargar la foto."; }));
  else { img.remove(); loading.textContent = "La publicación ya no existe."; }
  const line = kindLine(item.kind, item.ref);
  if (line) card.append(make("p", "cm-context", line));
  if (item.text) card.append(make("p", "cm-quote", item.text));
  const label = make("label", "", "Motivo si rechazás (lo ve quien publicó)"), reason = document.createElement("input");
  reason.minLength = 3; reason.maxLength = 120; reason.placeholder = "Ej.: se ve un documento"; label.append(reason); card.append(label);
  const actions = make("div", "actions"), note = make("div", "status");
  const decide = async (decision) => {
    const text = decision === "rechazar" ? reason.value.trim() : undefined;
    if (decision === "rechazar" && text.length < 3) { note.textContent = "Escribí un motivo (mínimo 3 caracteres)."; note.className = "status error"; reason.focus(); return; }
    if (!confirm(decision === "aprobar" ? "¿Publicar esta foto para la audiencia indicada?" : "¿Rechazar y borrar la foto? Quien publicó verá tu motivo.")) return;
    actions.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    try {
      await admin.decideCommunityPhoto(item.post, decision, text);
      if (img.src) { URL.revokeObjectURL(img.src); photoUrls.delete(img.src); }
      card.remove(); cpStatus(decision === "aprobar" ? item.chispa ? "Aprobada. Se ve por 24 horas." : "Aprobada. Ya se ve en el muro." : "Rechazada. La foto se borró.", "success");
      updateCount("fotos", $("#cm-photos-items").children.length, $("#cm-photos-items").dataset.partial === "true");
      if (!$("#cm-photos-items").children.length) $("#cm-photos-items").append(make("div", "empty", $("#cm-photos-items").dataset.partial === "true" ? "Actualizá para ver más." : "No hay fotos pendientes."));
      loadAudit(true);
    } catch { note.textContent = "No se pudo guardar. Puede que otra persona ya la haya revisado: actualizá la lista."; note.className = "status error"; reject.disabled = false; approve.disabled = !img.naturalWidth; }
  };
  const approve = make("button", "", "Aprobar"), reject = make("button", "secondary", "Rechazar");
  approve.disabled = true;
  approve.type = reject.type = "button";
  approve.addEventListener("click", () => decide("aprobar")); reject.addEventListener("click", () => decide("rechazar"));
  actions.append(approve, reject); card.append(actions, note);
  return card;
}
async function loadCommunityPhotos() {
  if (cpLoading || $("#community-photos").hidden) return;
  cpLoading = true; $("#cm-photos-refresh").disabled = true; cpStatus("Cargando fotos…");
  try {
    const { items = [], more = false } = await admin.listCommunityPhotos();
    if (!auth.currentUser || $("#dashboard").hidden) return;
    updateCount("fotos", items.length, more);
    $("#cm-photos-items").dataset.partial = String(more);
    clearPhotoUrls();
    const box = $("#cm-photos-items"); box.replaceChildren();
    if (!items.length) box.append(make("div", "empty", more ? "Consulta parcial. Quedan fotos por verificar." : "No hay fotos pendientes."));
    else box.append(...items.map(renderCommunityPhoto));
    loadVisiblePhotos();
    cpStatus(items.length ? `${items.length} ${items.length === 1 ? "foto" : "fotos"} para revisar. Primero las más viejas.` : "");
  } catch { updateCount("fotos", null); cpStatus("No se pudieron cargar las fotos.", "error"); }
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
$("#more").addEventListener("click", () => loadStudents(false));
$("#student-retry").addEventListener("click", () => loadStudents(students.length === 0));
$("#student-filters").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button || !Object.hasOwn(FILTER_TITLES, button.dataset.filter)) return;
  studentsFilter = button.dataset.filter;
  void loadStudents(true);
});
$("#student-search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  studentsQuery = $("#student-search").value.trim();
  $("#student-search-clear").hidden = !studentsQuery;
  void loadStudents(true);
});
$("#student-search").addEventListener("input", () => {
  const value = $("#student-search").value.trim();
  $("#student-search-clear").hidden = !value;
  if (!value && studentsQuery) {
    studentsQuery = "";
    void loadStudents(true);
  }
});
$("#student-search-clear").addEventListener("click", () => {
  $("#student-search").value = "";
  $("#student-search-clear").hidden = true;
  if (studentsQuery) {
    studentsQuery = "";
    void loadStudents(true);
  }
  $("#student-search").focus();
});
$("#go-registros").addEventListener("click", () => {
  if (studentsFilter !== "pending" || studentsQuery) {
    studentsFilter = "pending";
    studentsQuery = "";
    $("#student-search").value = "";
    $("#student-search-clear").hidden = true;
    void loadStudents(true);
  }
});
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
function clearWithdraw() {
  ++lookupGeneration;
  enrollmentTarget = null;
  clearPrivateControl();
  $("#student").hidden = $("#back-list").hidden = true;
  $("#sensitive").open = $("#private-tools").open = false;
  $("#student-list").hidden = false;
  $("#student-decision").replaceChildren();
  $("#student-data").replaceChildren();
  $("#student-history").replaceChildren();
  $("#account-form").reset();
  $("#account-status").textContent = $("#student-name").textContent = "";
  status("");
  $("#reinstate-form").hidden = true; $("#reinstate-form").reset();
  $("#withdraw-form").hidden = true; $("#withdraw-form").reset();
  $("#withdraw-result").textContent = ""; $("#withdraw-status").textContent = "";
}
function showEnrollment(found) {
  enrollmentTarget = found;
  $("#student-list").hidden = true;
  $("#student").hidden = $("#back-list").hidden = false;
  $("#withdraw-result").textContent = "";
  $("#back-list").textContent = returnToList?.tab === "cupos" ? "Volver a Cupos" : "Volver a la lista";
  $("#student-name").textContent = "@" + found.username;
  const data = $("#student-data");
  data.replaceChildren();
  for (const [label,value] of [
    ["Inscripción", ENROLLMENT_LABELS[found.status] || "Sin dato"],
    ["Cohorte", editionName(found.groupId) || "Sin asignar"],
    ["Precio", TIER_LABELS[found.capacityTier] || "Sin asignar"],
    ["Cuenta", ({active:"Activa",suspended:"Suspendida"})[found.accountStatus] || "Sin dato"],
    ["Revisión", found.reviewedAt && dateText(found.reviewedAt)],
    ["Retiro", found.withdrawnAt && dateText(found.withdrawnAt)],
    ["Motivo", found.withdrawalReason],
  ]) if (value) data.append(make("dt","",label), make("dd","",value));
  $("#student-decision").replaceChildren();
  if (found.status === "pending" && found.accountStatus === "active") $("#student-decision").append(renderItem(found));
  $("#private-tools").hidden = found.status !== "approved";
  $("#account-username").value = $("#initial-username").value = found.username;
  $("#account-username").readOnly = $("#initial-username").readOnly = true;
  $("#account-form [value=suspend]").hidden = found.accountStatus !== "active";
  $("#account-form [value=activate]").hidden = found.accountStatus !== "suspended";
  $("#withdraw-help").hidden = $("#withdraw-form").hidden = found.status !== "approved";
  $("#reinstate-form").hidden = !isStaging || found.status !== "withdrawn";
  renderHistory();
}
$("#private-tools").addEventListener("toggle", () => {
  if ($("#private-tools").open) $("#initial-username").value = enrollmentTarget?.username || "";
  else clearPrivateControl();
});
$("#back-list").onclick = () => {
  const source = returnToList;
  go(source?.tab || "participantes");
  window.scrollTo(0, source?.y || 0);
};
async function lookupStudent(username, expectedId) {
  clearWithdraw();
  const generation = lookupGeneration;
  $("#withdraw-result").textContent = "Buscando inscripción…";
  try {
    const found = await admin.findEnrollment(username);
    if (generation !== lookupGeneration) return;
    if (expectedId && found.enrollmentId !== expectedId) {
      $("#withdraw-result").textContent = "La inscripción cambió. Actualizá la lista.";
      return;
    }
    showEnrollment(found);
  } catch (error) {
    if (generation !== lookupGeneration) return;
    $("#withdraw-result").textContent = error.status === 404 ? "No hay una inscripción E01 para ese usuario." : error.message;
  }
}
$("#withdraw-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (enrollmentTarget?.status !== "approved" || $("#withdraw-submit").disabled) return;
  const reason = $("#withdraw-reason").value.trim();
  if (reason.length < 3) { $("#withdraw-status").textContent = "Ingresá el motivo del retiro (al menos 3 caracteres)."; return; }
  if (!$("#withdraw-confirm").checked) { $("#withdraw-status").textContent = "Marcá la confirmación antes de retirar."; return; }
  const target = enrollmentTarget;
  if (!confirm(`¿Retirar a @${target.username} de E01? Pierde el acceso al reto y el cupo sigue ocupado.`)) return;
  $("#withdraw-submit").disabled = true;
  $("#withdraw-status").textContent = "Retirando de E01…";
  try {
    await admin.withdraw(target.enrollmentId, reason);
    if (target !== enrollmentTarget) return;
    $("#withdraw-form").hidden = true; $("#withdraw-form").reset();
    const found = await admin.findEnrollment(target.username);
    if (target !== enrollmentTarget) return;
    clearPrivateControl();
    $("#private-tools").open = false;
    showEnrollment(found);
    $("#withdraw-status").textContent = `@${target.username} quedó retirada de E01. La cuenta sigue activa y el cupo sigue ocupado.`;
    await Promise.all([loadStudents(true), loadAudit(true)]);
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
  if ($("#reinstate-reason").value.trim().length >= 3 && !confirm(`¿Reincorporar a @${target.username} como pendiente? Todavía no tendrá acceso.`)) return;
  button.disabled = true;
  $("#withdraw-status").textContent = "Reincorporando a E01…";
  try {
    await admin.reinstate(target.enrollmentId, $("#reinstate-reason").value);
    if (target === enrollmentTarget) {
      clearWithdraw({ keepUsername: true });
      showEnrollment({ username: target.username, enrollmentId: target.enrollmentId, accountStatus: "active", status: "pending" });
      $("#withdraw-status").textContent = `@${target.username} volvió a E01. La inscripción quedó pendiente de aprobación. Elegí el grupo y verificá el cupo en la ficha.`;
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
  const target = enrollmentTarget;
  if (!target || username !== target.username || !submitter) return;
  const action = submitter.value === "suspend" ? "Suspender" : "Reactivar";
  if (!confirm(`¿${action} la cuenta completa de @${username}?`)) return;
  const buttons = [...event.currentTarget.querySelectorAll("button")]; buttons.forEach(button => button.disabled = true);
  $("#account-status").textContent = "Actualizando cuenta…";
  try {
    if (submitter?.value === "suspend") await admin.suspend(username, reason);
    else await admin.activate(username, reason);
    if (target !== enrollmentTarget) return;
    showEnrollment({ ...target, accountStatus: submitter.value === "suspend" ? "suspended" : "active" });
    $("#account-status").textContent = submitter?.value === "suspend" ? "Cuenta suspendida." : "Cuenta reactivada.";
    $("#account-reason").value = "";
    await Promise.all([loadStudents(true), loadAudit(true)]);
  } catch (error) { if (target === enrollmentTarget) $("#account-status").textContent = error.message; }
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
    node.textContent=`Grupo ${editionName(result.groupId)} · día ${win.elapsedDays}/90 · hasta ${win.plannedWorkouts} entrenamientos y ${win.plannedStepDays} días de pasos.${c?` Revisión interna: ${c.score} pts hasta día ${c.reviewedThroughDay}${c.current?"":" (requiere actualización)"}. No oficial.`:" Sin totales de actividad verificados."}`;
  }catch(error){if(ticket===reviewLoadGeneration)node.textContent=error.message;}finally{button.disabled=false;}
};
$("#edition-status-form").addEventListener("submit",async event=>{
  event.preventDefault();const button=event.currentTarget.querySelector("button"),message=$("#edition-status-message");
  if (!confirm("¿Cambiar el estado de la edición para todos los alumnos?")) return;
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
  onIdTokenChanged(auth,user=>{clearPrivateControl();const next=user?.uid||null;if(observedUid!==next){clearWithdrawals();clearEpsQueue();clearRankingReviewForm();$("#dashboard").hidden=$("#account-tools").hidden=$("#audit-panel").hidden=$("#ranking-review").hidden=true;$("#community-reports").hidden=$("#community-photos").hidden=$("#community-channel").hidden=true;location.reload();}observedUid=next;});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){clearWithdrawals();clearEpsQueue();clearPrivateControl();clearRankingReviewForm();}else if(isStaging && auth.currentUser && !$("#dashboard").hidden) void loadWithdrawals(true);});
  if (auth.currentUser) await showDashboard();
} catch { loginStatus("No se pudo inicializar la sesión segura.", "error"); }
