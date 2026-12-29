import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, onIdTokenChanged,
  signInWithCustomToken, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "./firebase-config.js";
import { createAuthClient, CURRENT_LEGAL_VERSION, registrationErrors, authErrorMessage } from "./auth-client.js";
import { validatePlatformAccess, secondEditionCardMarkup } from "./platform-access.js";
import { mountPrelaunch, baselineKeys, mergeBaseline } from "./prelaunch.js";
import { dashboardCardsMarkup, qaAdminLinkMarkup } from "./ui/platform-components.js";
import { installErrorReporter } from "./error-reporter.js";
import { createBootIntro, bootLogoOnlyMarkup } from "./boot-intro.js";

const errorReporter = installErrorReporter({ source: "app", apiBase });
const root = document.getElementById("access-root");
const bootIntro = createBootIntro(root);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const client = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
let mountedUid = null;
let legacyCleanup = null;
let formMode = "login";
let notice = "";
let platformAccess = null, platformUid = null, prelaunchCleanup = null, screen = "login", generation = 0;
let refreshing = false;
let typedUsername = ""; // solo en memoria: sirve para armar el mensaje de WhatsApp
const whatsapp = text => `https://wa.me/5491169128457?text=${encodeURIComponent(text)}`;
const FORGOT_USER = whatsapp("Hola Leandro, no me acuerdo mi usuario de la app del Reto ELESFIT 90");
const enrollmentMessage = () => typedUsername
  ? `Hola Leandro, ya creé mi cuenta en la app del Reto ELESFIT 90. Mi usuario es ${typedUsername}`
  : "Hola Leandro, ya creé mi cuenta en la app del Reto ELESFIT 90 y quiero saber cómo sigue mi inscripción";

// Quien ya tiene el reto en marcha entra directo a Hoy. Los servicios se ven solo si los pide desde Perfil.
const SERVICES_KEY = "elesfit-ver-servicios";
const wantsServices = value => { try { if (value === undefined) return sessionStorage.getItem(SERVICES_KEY) === "1"; if (value) sessionStorage.setItem(SERVICES_KEY, "1"); else sessionStorage.removeItem(SERVICES_KEY); } catch {} return false; };
function shell(content, kind = "") {
  if (!content.includes("ef-boot")) bootIntro.dismiss();
  root.hidden = false;
  root.innerHTML = `<section class="auth-card ${kind}"><div class="auth-brand"><img src="../assets/logo-elesfit.png" alt="ELESFIT"> ELESFIT · ACCESO</div>${content}${qaAdminLinkMarkup({projectId:firebaseConfig.projectId,apiBase})}<div class="auth-legal"><a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> · <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Privacidad</a></div><div class="auth-note">TU CUENTA · TUS SERVICIOS</div></section>`;
}
function renderWelcomeAccess() {
  bootIntro.dismiss();
  root.hidden = false;
  root.innerHTML = `<section class="auth-hero" aria-label="Acceso a ELESFIT">
    <div class="auth-hero-top">
      <img class="auth-hero-logo" src="../assets/logo-elesfit.png" alt="ELESFIT">
      <span class="auth-hero-tag">RETO ELESFIT 90</span>
    </div>
    <div class="auth-hero-bottom">
      <div class="auth-hero-actions">
        <button type="button" class="auth-pill auth-pill-primary" data-open-form="login">Ingresar</button>
        <button type="button" class="auth-pill auth-pill-secondary" data-open-form="register">Crear cuenta</button>
      </div>
      ${qaAdminLinkMarkup({projectId:firebaseConfig.projectId,apiBase})}
      <div class="auth-legal"><a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> · <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Privacidad</a></div>
    </div>
  </section>`;
  root.querySelectorAll("[data-open-form]").forEach(button =>
    button.addEventListener("click", () => renderForm(button.dataset.openForm))
  );
}
function renderForm(mode = "login", message = "") {
  formMode = mode;
  const login = mode === "login", register = mode === "register";
  const title = login ? "Bienvenido a ELESFIT." : register ? "Creá tu cuenta." : "Recuperá tu cuenta.";
  const intro = login ? "Ingresá con tu usuario y contraseña para acceder a tus servicios."
    : register ? "Creá tu solicitud. El acceso se habilita cuando tu inscripción sea aprobada."
    : "Ingresá tu usuario. Si la cuenta existe, recibirás instrucciones para recuperar el acceso.";
  shell(`<button type="button" class="auth-back" data-auth-back>← Volver</button><h1>${title}</h1><p>${intro}</p><form id="auth-form" novalidate>
    <div class="auth-field"><label for="auth-username">Usuario</label><input id="auth-username" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" ${register ? 'aria-describedby="auth-username-hint auth-username-error"' : 'maxlength="24"'} required>${register ? '<small class="auth-hint" id="auth-username-hint">De 3 a 24 letras o números, sin espacios, tildes ni ñ. También punto o guion.</small><small class="auth-field-error" id="auth-username-error" role="alert"></small>' : ""}</div>
    ${register ? '<div class="auth-field"><label for="auth-email">Correo electrónico</label><input id="auth-email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" aria-describedby="auth-email-hint auth-email-error" required><small class="auth-hint" id="auth-email-hint">Ahí te llega el enlace para verificar tu cuenta.</small><small class="auth-field-error" id="auth-email-error" role="alert"></small></div>' : ""}
    ${login || register ? `<div class="auth-field"><label for="auth-password">Contraseña</label><input id="auth-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" ${register ? 'aria-describedby="auth-password-hint auth-password-error"' : ""} maxlength="128" required>${register ? '<small class="auth-hint" id="auth-password-hint">Mínimo 8 caracteres.</small><small class="auth-field-error" id="auth-password-error" role="alert"></small>' : ""}</div>` : ""}
    ${register ? '<div class="auth-field"><label for="auth-confirm">Repetí la contraseña</label><input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" maxlength="128" aria-describedby="auth-confirm-error" required><small class="auth-field-error" id="auth-confirm-error" role="alert"></small></div>' : ""}
    ${register ? '<div class="auth-consent"><label for="auth-legal-accept"><input id="auth-legal-accept" name="legalAccepted" type="checkbox" required><span>Leí y acepto los <a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> y la <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Política de Privacidad</a>.</span></label><small class="auth-field-error" id="auth-legal-error" role="alert"></small></div>' : ""}
    <button class="auth-primary" type="submit">${login ? "Ingresar" : register ? "Enviar solicitud" : "Solicitar recuperación"}</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    <nav class="auth-links" aria-label="Opciones de acceso">${login ? '<button type="button" data-mode="register">Crear cuenta</button><button type="button" data-mode="recover">Olvidé mi contraseña</button>' : '<button type="button" data-mode="login">Volver a ingresar</button>'}${register ? "" : `<a href="${FORGOT_USER}" target="_blank" rel="noopener noreferrer">Olvidé mi usuario</a>`}</nav>`);
  root.querySelector("#auth-message").textContent = message;
  root.querySelector("#auth-message").dataset.state = "notice";
  root.querySelector("[data-auth-back]")?.addEventListener("click", renderWelcomeAccess);
  root.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => renderForm(button.dataset.mode)));
  const form = root.querySelector("#auth-form");
  form.addEventListener("submit", submitForm);
  if (register) {
    // Avisa al salir de un campo ya escrito; mientras se corrige, solo borra el aviso resuelto.
    form.addEventListener("focusout", event => { const name = event.target.name; if (FIELD_IDS[name] && event.target.value && name !== "legalAccepted") paintFieldError(form, name, formErrors(form)[name]); });
    form.addEventListener("input", event => { const errors = formErrors(form); for (const name of new Set([event.target.name, "confirm"])) if (FIELD_IDS[name] && !errors[name]) paintFieldError(form, name, ""); });
  }
}
const FIELD_IDS = { username: "auth-username", email: "auth-email", password: "auth-password", confirm: "auth-confirm", legalAccepted: "auth-legal" };
function formErrors(form) {
  const data = new FormData(form), text = name => String(data.get(name) || "");
  return registrationErrors({ username: text("username"), email: text("email"), password: text("password"), confirm: text("confirm"), legalAccepted: form.elements.legalAccepted.checked === true });
}
function paintFieldError(form, name, text = "") {
  form.querySelector(`#${FIELD_IDS[name]}-error`).textContent = text;
  form.elements[name].toggleAttribute("aria-invalid", false);
  if (text) form.elements[name].setAttribute("aria-invalid", "true");
}
function renderAccountCreated(username, email) {
  formMode = "created"; typedUsername = username;
  shell(`<h1 tabindex="-1">Cuenta creada.</h1><p>Te faltan dos pasos para sumarte al reto.</p>
    <ol class="auth-next"><li><b>Verificá tu correo</b><span>Te mandamos un enlace a <strong id="created-email"></strong>. Si no aparece, revisá spam.</span></li>
    <li><b>Pasale tu usuario a Leandro</b><span>Tu usuario es <strong id="created-username"></strong>. Mandáselo por WhatsApp y te reserva el cupo.</span></li></ol>
    <a class="auth-primary auth-wa" id="created-whatsapp" target="_blank" rel="noopener noreferrer">Enviar mi usuario</a>
    <nav class="auth-links" aria-label="Opciones de acceso"><button type="button" id="created-login">Ya verifiqué mi correo: ingresar</button></nav>`);
  root.querySelector("#created-email").textContent = email;
  root.querySelector("#created-username").textContent = username;
  root.querySelector("#created-whatsapp").href = whatsapp(enrollmentMessage());
  root.querySelector("#created-login").addEventListener("click", () => { renderForm("login"); root.querySelector("#auth-username").value = username; });
  root.scrollTop = 0; root.querySelector("h1").focus({ preventScroll: true });
}
async function submitForm(event) {
  event.preventDefault();
  const form = event.currentTarget, data = new FormData(form);
  const username = String(data.get("username") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  const button = form.querySelector("button[type=submit]"), message = form.querySelector("#auth-message");
  if (formMode === "register") {
    const errors = formErrors(form);
    for (const name of Object.keys(FIELD_IDS)) paintFieldError(form, name, errors[name]);
    const first = Object.keys(FIELD_IDS).find(name => errors[name]);
    if (first) { message.textContent = ""; form.elements[first].focus(); return; }
  } else if (username.includes("@")) {
    message.dataset.state = "error"; message.textContent = "Acá va tu usuario, no tu correo."; form.elements.username.focus(); return;
  }
  button.disabled = true; form.setAttribute("aria-busy","true");message.dataset.state="loading";message.textContent = "Procesando…";
  try {
    if (formMode === "login") {
      typedUsername = username;
      await client.login({ username, password });
      if(form.isConnected)message.textContent = "Validando tu inscripción…";
    } else if (formMode === "register") {
      const email = String(data.get("email") || "").trim();
      await client.register({ username, email, password, legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION });
      if(form.isConnected)renderAccountCreated(username, email);
    } else {
      await client.recover(username);
      if(form.isConnected)renderForm("login", "Si la cuenta existe, recibirás instrucciones para recuperar el acceso.");
    }
  } catch (error) {
    if(form.isConnected){message.dataset.state="error";message.textContent = authErrorMessage(formMode, error);button.disabled=false;form.removeAttribute("aria-busy");}
  }
}
async function cleanupMountedApp() {
  const cleanup = legacyCleanup;
  legacyCleanup = null;
  mountedUid = null;
  if (cleanup) { try { await cleanup(); } catch {} }
}
document.addEventListener("click", async event => {
  if (event.target.closest("#platform-home")) { wantsServices(true); document.body.classList.remove("authorized"); await cleanupMountedApp(); location.reload(); return; }
  if (!event.target.closest("#auth-signout, #auth-logout")) return;
  wantsServices(false);++generation;platformAccess=null;document.body.classList.remove("authorized"); stopPrelaunch();
  try { await cleanupMountedApp(); await signOut(auth); } finally { location.reload(); }
});

function renderGate({ state, detail }) {
  document.body.classList.remove("authorized");
  if (state === "checking") { if (!bootIntro.isActive()) shell(bootLogoOnlyMarkup()); }
  else if (state === "signed-out") { if (notice) { renderForm("login", notice); notice = ""; } else renderWelcomeAccess(); }
  else {
    bootIntro.skip();
    shell('<h1>Acceso no habilitado.</h1><p id="auth-gate-detail"></p><button class="auth-primary" id="auth-retry" type="button">Reintentar</button><div class="auth-links"><button id="auth-logout" type="button">Cerrar sesión</button></div>');
    root.querySelector("#auth-gate-detail").textContent = detail || "No pudimos validar tu acceso. Revisá tu conexión o volvé a iniciar sesión.";
    root.querySelector("#auth-retry").addEventListener("click", () => location.reload());
  }
}
function stopPrelaunch(){prelaunchCleanup?.();prelaunchCleanup=null;}
function renderDashboard(){
  stopPrelaunch(); screen="dashboard";document.body.classList.remove("authorized");
  const state=platformAccess.reto.state;
  shell(`<h1>Tu ELESFIT.</h1><p>Elegí tu servicio y seguí avanzando.</p><div class="platform-grid">${dashboardCardsMarkup(state)}</div><div class="auth-links"><button id="platform-refresh">Actualizar acceso</button><button id="auth-logout">Cerrar sesión</button></div>`, "svc");
  if(state==="pending"){
    root.querySelector(".platform-grid").insertAdjacentHTML("beforebegin",'<section class="auth-pending"><h2>Tu inscripción está pendiente</h2><p>Si ya pagaste, Leandro te habilita el reto dentro de las 24 horas de confirmado el pago. Si todavía no le pasaste tu usuario, escribile.</p><a class="auth-primary auth-wa" id="pending-whatsapp" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a></section>');
    root.querySelector("#pending-whatsapp").href=whatsapp(enrollmentMessage());
  }
  root.querySelector("#open-reto").onclick=()=>void openReto();
  root.querySelector("#open-recetario").onclick=()=>{screen="recetario";shell('<h1>Recetario ELESFIT.</h1><img class="product-cover" src="../assets/v/libro-recetas.webp" alt="Recetario ELESFIT"><p>80 recetas para comer rico y organizar tu semana. El producto digital y su entrega se mantienen en Hotmart.</p><p>En esta versión de la app no se realizan compras ni se entrega contenido adquirido.</p><div class="auth-links"><button id="platform-back">Volver a servicios</button></div>');root.querySelector("#platform-back").onclick=renderDashboard;};
  root.querySelector("#platform-refresh").onclick=()=>void refreshPlatform(true);
  if(firebaseConfig.projectId==="elesfit-90-staging"&&apiBase==="https://api-staging.elesfit.com.ar"){
    const second=secondEditionCardMarkup(platformAccess.secondEdition);
    if(second){
      root.querySelector(".platform-grid").insertAdjacentHTML("beforeend",second);
      root.querySelector("#open-e02").onclick=()=>{
        if(!platformAccess?.secondEdition||auth.currentUser?.uid!==platformUid)return;
        screen="edition-e02";
        shell('<h1>RETO ELESFIT 90 · E02</h1><p>7 de junio al 4 de septiembre de 2027.</p><p>Tu progreso de esta edición será independiente de tu historial anterior.</p><p>El mapa de E02 está en preparación.</p><button class="auth-primary" disabled>Mapa no disponible</button><div class="auth-links"><button id="platform-back">Volver a servicios</button></div>');
        root.querySelector("#platform-back").onclick=renderDashboard;
      };
    }
  }
  if(state==="pending"&&firebaseConfig.projectId==="elesfit-90-staging"&&apiBase==="https://api-staging.elesfit.com.ar"){
    const card=document.createElement("section");card.className="platform-card";card.innerHTML='<h2>Inscripción de prueba</h2><p>Solo para cuentas de prueba. No realices un pago con datos reales.</p><p id="sandbox-payment-status" role="status"></p><div class="auth-links"><button id="sandbox-order-create" type="button">Crear o recuperar orden de prueba</button><button id="sandbox-order-check" type="button">Verificar orden</button></div><a id="sandbox-order-link" hidden rel="noopener noreferrer">Abrir checkout de prueba</a>';root.querySelector(".platform-grid").after(card);
    const uid=platformUid,ticket=generation,status=card.querySelector("#sandbox-payment-status"),link=card.querySelector("#sandbox-order-link"),buttons=[...card.querySelectorAll("button")];
    const current=()=>card.isConnected&&screen==="dashboard"&&generation===ticket&&auth.currentUser?.uid===uid;
    const run=async action=>{if(!current())return;buttons.forEach(b=>b.disabled=true);link.hidden=true;link.removeAttribute("href");status.textContent="Verificando…";try{const result=action==="create"?await client.createSandboxOrder(uid):await client.reconcileSandboxOrder(uid);if(!current())return;status.textContent=result.entitlement==="granted"?"Inscripción de prueba habilitada.":result.state==="approved"?"Pago de prueba verificado; inscripción pendiente de habilitación.":result.state==="pending"?"Orden de prueba pendiente.":"La orden requiere revisión.";if(result.checkoutUrl){link.href=result.checkoutUrl;link.hidden=false;}if(result.entitlement==="granted")await refreshPlatform(true);}catch{if(current())status.textContent="Pago de prueba no disponible o pendiente de configuración.";}finally{if(current())buttons.forEach(b=>b.disabled=false);}};
    buttons[0].onclick=()=>void run("create");buttons[1].onclick=()=>void run("check");
  }
}
async function openReto(fresh=false){
  if(refreshing)return;
  if(!fresh)await refreshPlatform(false);
  const ctx=platformAccess,uid=platformUid,ticket=generation;
  if(!ctx||auth.currentUser?.uid!==uid)return;
  if(ctx.reto.state==="prelaunch"){
    bootIntro.dismiss();
    screen="prelaunch";prelaunchCleanup=mountPrelaunch(root,{projectId:firebaseConfig.projectId,uid,access:ctx,client,isCurrent:()=>generation===ticket&&auth.currentUser?.uid===uid&&screen==="prelaunch"&&platformAccess?.reto.state==="prelaunch",onRefresh:()=>void refreshPlatform(true),onBack:renderDashboard});return;
  }
  if(!["read-write","read-only"].includes(ctx.reto.state)||mountedUid)return;
  try{
    // A new device can recover an explicitly shared initial control. Never
    // replace any existing local controls, workouts or history automatically.
    try{
      const {key}=baselineKeys(firebaseConfig.projectId,uid,ctx.reto.editionId);
      const local=JSON.parse(localStorage.getItem(key)||"null");
      if(!local){const result=await client.getInitialControl();if(result.enabled&&result.baseline&&generation===ticket&&auth.currentUser?.uid===uid&&platformAccess===ctx)localStorage.setItem(key,JSON.stringify(mergeBaseline(null,result.baseline,ctx.reto.groupId)));}
    }catch{/* A sync failure cannot overwrite local training data. */}
    const module=await import("./legacy-app.js");
    if(generation!==ticket||auth.currentUser?.uid!==uid||platformAccess!==ctx)return;
    legacyCleanup=module.mountLegacyApp({uid,authorization:{authorized:true,editionId:ctx.reto.editionId,groupId:ctx.reto.groupId,access:ctx.reto.state,serverNow:ctx.serverNow},getServerNow:()=>{const latest=platformAccess||ctx;return latest.serverNow+Math.max(0,performance.now()-latest.receivedAt);},isCurrentSession:()=>generation===ticket&&auth.currentUser?.uid===uid&&mountedUid===uid&&screen==="map"&&platformAccess?.reto.groupId===ctx.reto.groupId&&platformAccess?.reto.state===ctx.reto.state,authClient:client,firebaseProjectId:firebaseConfig.projectId});
    bootIntro.dismiss();
    wantsServices(false);mountedUid=uid;screen="map";document.body.classList.add("authorized");root.hidden=true;
  }catch(error){errorReporter.report({kind:"error",errorName:error?.name,file:"auth-entry.js"});renderGate({state:"blocked",detail:"No se pudo abrir el reto."});}
}
async function refreshPlatform(forceRender=false){
  const uid=auth.currentUser?.uid,ticket=generation;if(!uid||refreshing)return;
  refreshing=true;let direct=false;
  try{
    const result=validatePlatformAccess(await client.getPlatformAccess());
    if(ticket!==generation||auth.currentUser?.uid!==uid)return;
    const prior=platformAccess?.reto;
    const changed=prior?.state!==result.reto.state||prior?.groupId!==result.reto.groupId||prior?.startAt!==result.reto.startAt||prior?.endAt!==result.reto.endAt;
    platformAccess=result;platformUid=uid;
    if(mountedUid&&changed){document.body.classList.remove("authorized");await cleanupMountedApp();location.reload();return;}
    direct=!prior&&!mountedUid&&screen==="login"&&!wantsServices()&&["read-write","read-only"].includes(result.reto.state);
    if(!direct&&!mountedUid&&(!["prelaunch","recetario"].includes(screen)||changed||forceRender))renderDashboard();
  }catch{
    if(ticket!==generation)return;platformAccess=null;stopPrelaunch();screen="blocked";document.body.classList.remove("authorized");
    if(mountedUid){await cleanupMountedApp();location.reload();return;}
    renderGate({state:"blocked",detail:"No se pudo verificar tu cuenta. Volvé a intentarlo con conexión."});
  }finally{if(ticket===generation)refreshing=false;}
  if(direct&&ticket===generation)await openReto(true);
}
try { await setPersistence(auth, browserLocalPersistence); onIdTokenChanged(auth,user=>{
  if (mountedUid && user?.uid !== mountedUid) {
    ++generation;document.body.classList.remove("authorized");const cleanup=legacyCleanup;legacyCleanup=null;mountedUid=null;
    void(async()=>{try{if(cleanup)await cleanup();}finally{location.reload();}})();return;
  }
  if(user?.uid!==platformUid){++generation;stopPrelaunch();platformAccess=null;platformUid=user?.uid||null;screen="login";refreshing=false;renderGate({state:user?"checking":"signed-out"});}
  if(user)void refreshPlatform();else renderGate({state:"signed-out"});
},()=>{++generation;stopPrelaunch();platformAccess=null;document.body.classList.remove("authorized");void cleanupMountedApp();renderGate({state:"blocked"});});
setInterval(()=>void refreshPlatform(),60000);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")void refreshPlatform();});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
catch (error) { errorReporter.report({ kind: "error", errorName: error?.name, file: "auth-entry.js" }); renderGate({ state: "blocked", detail: "No se pudo inicializar la autenticación segura. Intentá recargar la página." }); }
