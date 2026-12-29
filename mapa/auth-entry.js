import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, onIdTokenChanged,
  signInWithCustomToken, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "./firebase-config.js";
import { createAuthClient, CURRENT_LEGAL_VERSION } from "./auth-client.js";
import { validatePlatformAccess, secondEditionCardMarkup } from "./platform-access.js";
import { mountPrelaunch, baselineKeys, mergeBaseline } from "./prelaunch.js";
import { dashboardCardsMarkup, qaAdminLinkMarkup } from "./ui/platform-components.js";
import { installErrorReporter } from "./error-reporter.js";
import { createBootIntro, bootLogoOnlyMarkup } from "./boot-intro.js";
import { betaEndedMarkup } from "./ui/beta.js";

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
    <div class="auth-field"><label for="auth-username">Usuario</label><input id="auth-username" name="username" autocomplete="username" minlength="3" maxlength="24" required></div>
    ${register ? '<div class="auth-field"><label for="auth-email">Correo electrónico</label><input id="auth-email" name="email" type="email" autocomplete="email" required></div>' : ""}
    ${login || register ? `<div class="auth-field"><label for="auth-password">Contraseña</label><input id="auth-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="8" maxlength="128" required></div>` : ""}
    ${register ? '<div class="auth-field"><label for="auth-confirm">Repetí la contraseña</label><input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></div>' : ""}
    ${register ? '<div class="auth-consent"><label for="auth-legal-accept"><input id="auth-legal-accept" name="legalAccepted" type="checkbox" required><span>Leí y acepto los <a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> y la <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Política de Privacidad</a>.</span></label></div>' : ""}
    <button class="auth-primary" type="submit">${login ? "Ingresar" : register ? "Enviar solicitud" : "Solicitar recuperación"}</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    <nav class="auth-links" aria-label="Opciones de acceso">${login ? '<button type="button" data-mode="register">Crear cuenta</button><button type="button" data-mode="recover">Olvidé mi contraseña</button>' : '<button type="button" data-mode="login">Volver a ingresar</button>'}</nav>`);
  root.querySelector("#auth-message").textContent = message;
  root.querySelector("#auth-message").dataset.state = "notice";
  root.querySelector("[data-auth-back]")?.addEventListener("click", renderWelcomeAccess);
  root.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => renderForm(button.dataset.mode)));
  root.querySelector("#auth-form").addEventListener("submit", submitForm);
}
async function submitForm(event) {
  event.preventDefault();
  const form = event.currentTarget, data = new FormData(form);
  const username = String(data.get("username") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  const button = form.querySelector("button[type=submit]"), message = form.querySelector("#auth-message");
  button.disabled = true; form.setAttribute("aria-busy","true");message.dataset.state="loading";message.textContent = "Procesando…";
  try {
    if (formMode === "login") {
      await client.login({ username, password });
      if(form.isConnected)message.textContent = "Validando tu inscripción…";
    } else if (formMode === "register") {
      const email = String(data.get("email") || "").trim(), confirm = String(data.get("confirm") || "");
      if (password !== confirm) throw new Error("Las contraseñas no coinciden.");
      const legalAccepted = form.querySelector("#auth-legal-accept")?.checked === true;
      if (!legalAccepted) throw new Error("Tenés que aceptar los Términos y condiciones y la Política de Privacidad.");
      await client.register({ username, email, password, legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION });
      if(form.isConnected)renderForm("login", "Cuenta creada. Verificá tu correo para ingresar a ELESFIT. El reto se habilita cuando Leandro apruebe tu inscripción.");
    } else {
      await client.recover(username);
      if(form.isConnected)renderForm("login", "Si la cuenta existe, recibirás instrucciones para recuperar el acceso.");
    }
  } catch (error) {
    if(form.isConnected){message.dataset.state="error";message.textContent = error?.message || "No se pudo completar la operación. Intentá nuevamente.";button.disabled=false;form.removeAttribute("aria-busy");}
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
function renderBetaEnded() {
  stopPrelaunch();
  bootIntro.dismiss();
  screen = "beta-ended";
  document.body.classList.remove("authorized");
  root.hidden = false;
  const whatsappUrl = `https://wa.me/5491169128457?text=${encodeURIComponent("Hola Leandro, terminé la prueba de ELESFIT 90 y quiero consultar por el reto.")}`;
  root.innerHTML = betaEndedMarkup({ whatsappUrl });
}
function renderDashboard(){
  stopPrelaunch();
  const state=platformAccess.reto.state;
  if(state==="beta-ended"){renderBetaEnded();return;}
  screen="dashboard";document.body.classList.remove("authorized");
  shell(`<h1>Tu ELESFIT.</h1><p>Elegí tu servicio y seguí avanzando.</p><div class="platform-grid">${dashboardCardsMarkup(state)}</div><div class="auth-links"><button id="platform-refresh">Actualizar acceso</button><button id="auth-logout">Cerrar sesión</button></div>`, "svc");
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
  if(ctx.reto.state==="beta-ended"){renderBetaEnded();return;}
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
    legacyCleanup=module.mountLegacyApp({uid,authorization:{authorized:true,editionId:ctx.reto.editionId,groupId:ctx.reto.groupId,access:ctx.reto.state,serverNow:ctx.serverNow,beta:ctx.reto.beta||null,betaSocialConsent:ctx.reto.betaSocialConsent||null},getServerNow:()=>{const latest=platformAccess||ctx;return latest.serverNow+Math.max(0,performance.now()-latest.receivedAt);},isCurrentSession:()=>generation===ticket&&auth.currentUser?.uid===uid&&mountedUid===uid&&screen==="map"&&platformAccess?.reto.groupId===ctx.reto.groupId&&platformAccess?.reto.state===ctx.reto.state,authClient:client,firebaseProjectId:firebaseConfig.projectId});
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
    const changed=prior?.state!==result.reto.state||prior?.groupId!==result.reto.groupId||prior?.startAt!==result.reto.startAt||prior?.endAt!==result.reto.endAt||prior?.beta?.ended!==result.reto.beta?.ended;
    platformAccess=result;platformUid=uid;
    if(mountedUid&&changed){document.body.classList.remove("authorized");await cleanupMountedApp();location.reload();return;}
    if(result.reto.state==="beta-ended"){renderBetaEnded();return;}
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
