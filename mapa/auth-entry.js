import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import * as firebaseAuthSdk from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "./firebase-config.js";
import { createAuthClient, CURRENT_LEGAL_VERSION } from "./auth-client.js";
import { validatePlatformAccess, secondEditionCardMarkup } from "./platform-access.js";
import { mountPrelaunch, baselineKeys, mergeBaseline } from "./prelaunch.js";
import { dashboardCardsMarkup, qaAdminIconMarkup } from "./ui/platform-components.js";
import { installErrorReporter } from "./error-reporter.js";
import { clearDevice, resumeDeviceCleanup } from "./ui/borrar-cuenta.js";
import { bootIntro, bootLogoOnlyMarkup } from "./boot-intro.js";
import { betaEndedMarkup } from "./ui/beta.js";
import { createDevicePlatform } from "./device-platform.js";
import {
  isStagingGoogleConfig, canShowGoogleAuth, googleButtonMarkup,
  suggestUsernameFromGoogle, startGoogleSignIn, linkGoogleToCurrentUser,
} from "./google-auth.js";
import { avisarVersion } from "./ui/version-app.js";
import { encenderRafi, vigilarRafi } from "./ui/rafi-encendido.js";
import { vigilarVestidos } from "./ui/rafaga/vestidos.js";
import "./ui/vibrar.js";
import { rafiMarkup, ponerRafi, seguirTeclado, prepararSaludo, pantallaSaludo, saludoVisto } from "./ui/rafi-acceso.js";

const {
  getAuth, setPersistence, browserLocalPersistence, browserSessionPersistence, onIdTokenChanged,
  signInWithCustomToken, signOut,
  GoogleAuthProvider, signInWithPopup, signInWithCredential, linkWithCredential,
} = firebaseAuthSdk;

const errorReporter = installErrorReporter({ source: "app", apiBase });
const root = document.getElementById("access-root");
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const client = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
const devicePlatform = createDevicePlatform(window);
const stagingGoogle = isStagingGoogleConfig({ projectId: firebaseConfig.projectId, apiBase });
const showGoogleButton = canShowGoogleAuth({ projectId: firebaseConfig.projectId, apiBase, devicePlatform });
avisarVersion();
let mountedUid = null;
let legacyCleanup = null;
let formMode = "login";
let notice = "";
let platformAccess = null, platformUid = null, prelaunchCleanup = null, screen = "login", generation = 0;
let refreshing = false;
let googleFlowPending = false;
let pendingGoogleLink = null;
let pendingGoogleReg = null;

// Quien ya tiene el reto en marcha entra directo a Hoy. Los servicios se ven solo si los pide desde Perfil.
const SERVICES_KEY = "elesfit-ver-servicios";
const wantsServices = value => { try { if (value === undefined) return sessionStorage.getItem(SERVICES_KEY) === "1"; if (value) sessionStorage.setItem(SERVICES_KEY, "1"); else sessionStorage.removeItem(SERVICES_KEY); } catch {} return false; };
/** Quien no quiere quedar conectado (un celular prestado) entra solo hasta cerrar la app. */
const MANTENER_KEY = "elesfit-mantener-sesion";
const mantener = value => { try { if (value === undefined) return localStorage.getItem(MANTENER_KEY) !== "no"; localStorage.setItem(MANTENER_KEY, value ? "si" : "no"); } catch {} return true; };
const aplicarSesion = () => setPersistence(auth, mantener() ? browserLocalPersistence : browserSessionPersistence);
const guardarEleccion = async () => { const c = root.querySelector("#auth-mantener"); if (c) { mantener(c.checked); await aplicarSesion(); } };
/** El ojito: muestra u oculta lo escrito en cada campo de contraseña. */
function ponerOjitos() {
  for (const input of root.querySelectorAll('input[type="password"]')) {
    const caja = document.createElement("div"), b = document.createElement("button");
    caja.className = "auth-clave"; b.type = "button"; b.className = "auth-ojo";
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="raya" d="M4 4l16 16"/></svg>';
    const ver = si => { input.type = si ? "text" : "password"; b.setAttribute("aria-pressed", String(si)); b.setAttribute("aria-label", si ? "Ocultar contraseña" : "Mostrar contraseña"); };
    input.setAttribute("autocapitalize", "none"); input.setAttribute("spellcheck", "false");
    input.before(caja); caja.append(input, b); ver(false);
    b.addEventListener("click", () => ver(input.type === "password"));
    // Al enviar vuelve a taparse, así el navegador ofrece guardarla y no queda a la vista.
    input.form?.addEventListener("submit", () => ver(false), true);
  }
}
// Solo en la web de prueba: la app instalada y producción no lo muestran.
const iconoAdmin = () => devicePlatform.native ? "" : qaAdminIconMarkup({projectId:firebaseConfig.projectId,apiBase});
function shell(content, kind = "") {
  if (!content.includes("ef-boot")) bootIntro.dismiss();
  root.hidden = false;
  root.innerHTML = `<section class="auth-card ${kind}"><div class="auth-brand"><img src="../assets/logo-elesfit.png" alt="ELESFIT"> ELESFIT · ACCESO</div>${content.includes("ef-boot") ? "" : iconoAdmin()}${content}<div class="auth-legal"><a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> · <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Privacidad</a></div><div class="auth-note">TU CUENTA · TUS SERVICIOS</div></section>`;
  ponerOjitos();
}
/** Ingresar, Crear cuenta y sus pasos de Google: una sola pantalla, de borde a borde y con Rafi mirando. */
const CONSENTIMIENTO = '<div class="auth-consent"><label for="auth-legal-accept"><input id="auth-legal-accept" name="legalAccepted" type="checkbox" required><span>Leí y acepto los <a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> y la <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Política de Privacidad</a>.</span></label></div>';
const ICONOS = { username: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>', email: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>', password: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2"/>' };
const campo = (nombre, texto, atributos) => `<div class="auth-field"><label class="sr-only" for="auth-${nombre}">${texto}</label><svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg><input id="auth-${nombre}" name="${nombre}" placeholder="${texto}" ${atributos} required></div>`;
const campoUsuario = () => campo("username", "Usuario", 'autocomplete="username" autocapitalize="none" spellcheck="false" minlength="3" maxlength="24"');
seguirTeclado(root);
encenderRafi(root);
vigilarRafi();
vigilarVestidos();
function pantallaAcceso({ titulo, texto = "", volver, contenido }) {
  bootIntro.dismiss();
  root.hidden = false;
  root.innerHTML = `<section class="auth-card auth-limpia"><header><button type="button" class="auth-back" ${volver}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m6-6-6 6 6 6"/></svg>Volver</button><img src="../assets/logo-elesfit.png" alt="ELESFIT"></header>
    <div class="auth-asoma">${rafiMarkup()}</div><div class="auth-hoja"><h1>${titulo}</h1>${texto ? `<p class="auth-texto">${texto}</p>` : ""}${contenido}</div></section>`;
  ponerOjitos();
  ponerRafi(root);
}
function renderWelcomeAccess() {
  bootIntro.dismiss();
  root.hidden = false;
  root.innerHTML = `<section class="auth-hero" aria-label="Acceso a ELESFIT">
    ${iconoAdmin()}
    <div class="auth-hero-top">
      <img class="auth-hero-logo" src="../assets/logo-elesfit.png" alt="ELESFIT">
      <span class="auth-hero-tag">ELESFIT</span>
    </div>
    ${rafiMarkup("recibe")}
    <div class="auth-hero-bottom">
      <div class="auth-hero-actions">
        ${showGoogleButton ? googleButtonMarkup("Continuar con Google") : ""}
        <button type="button" class="auth-pill auth-pill-primary" data-open-form="login">${showGoogleButton ? "Ingresar con usuario" : "Ingresar"}</button>
        <button type="button" class="auth-crear" data-open-form="register">Crear cuenta</button>
      </div>
      <p class="auth-error" id="auth-message" role="status"></p>
      <div class="auth-legal"><a href="legal.html#terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> · <a href="legal.html#privacidad" target="_blank" rel="noopener noreferrer">Privacidad</a></div>
    </div>
  </section>`;
  root.querySelectorAll("[data-open-form]").forEach(button =>
    button.addEventListener("click", () => renderForm(button.dataset.openForm))
  );
  root.querySelector("#auth-google")?.addEventListener("click", () => void handleGoogleSignInClick());
}
function renderForm(mode = "login", message = "") {
  formMode = mode;
  const login = mode === "login", register = mode === "register";
  const conGoogle = (login || register) && showGoogleButton;
  pantallaAcceso({
    titulo: login ? "Bienvenido a ELESFIT." : register ? "Creá tu cuenta." : "Recuperá tu cuenta.",
    texto: login || register ? "" : "Ingresá tu usuario. Si la cuenta existe, recibirás instrucciones para recuperar el acceso.",
    volver: "data-auth-back",
    contenido: `<form id="auth-form" novalidate>
    ${campoUsuario()}
    ${register ? campo("email", "Correo electrónico", 'type="email" autocomplete="email"') : ""}
    ${login || register ? campo("password", "Contraseña", `type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="8" maxlength="128"`) : ""}
    ${register ? CONSENTIMIENTO : ""}
    ${login ? `<label class="auth-mantener"><input id="auth-mantener" type="checkbox"${mantener() ? " checked" : ""}><span>Mantener la sesión abierta</span></label>` : ""}
    <button class="auth-primary" type="submit">${login ? "Ingresar" : register ? "Enviar solicitud" : "Solicitar recuperación"}</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    ${conGoogle ? `<div class="auth-divider" role="separator">${login ? "o continuá con" : "o registrate con"}</div><div class="auth-social">${googleButtonMarkup("Google")}</div>` : ""}
    <nav class="auth-links" aria-label="Opciones de acceso">${login ? '<button type="button" data-mode="register">Crear cuenta</button><button type="button" data-mode="recover">Olvidé mi contraseña</button><button type="button" data-reenviar hidden>Reenviar el correo de confirmación</button>' : `<button type="button" data-mode="login">${register ? "Ya tengo cuenta" : "Volver a ingresar"}</button>`}</nav>`,
  });
  root.querySelector("#auth-message").textContent = message;
  root.querySelector("#auth-message").dataset.state = "notice";
  root.querySelector("[data-auth-back]")?.addEventListener("click", renderWelcomeAccess);
  root.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => renderForm(button.dataset.mode)));
  root.querySelector("#auth-form").addEventListener("submit", submitForm);
  root.querySelector("[data-reenviar]")?.addEventListener("click", reenviarCorreo);
  root.querySelector("#auth-google")?.addEventListener("click", () => void handleGoogleSignInClick());
}

async function cancelGoogleFlow(targetMode = "login") {
  pendingGoogleLink = null;
  pendingGoogleReg = null;
  googleFlowPending = false;
  if (auth.currentUser) {
    try { await signOut(auth); } catch {}
  }
  renderForm(targetMode);
}

function renderGoogleLinkForm({ mode, email = "", message = "" }) {
  const needsUsername = mode === "credential";
  pantallaAcceso({
    titulo: "Vinculá tu cuenta.", volver: "data-google-cancel",
    texto: "Este correo ya tiene una cuenta con contraseña. Ingresá tu contraseña actual para vincular Google a tu misma cuenta y conservar tu avance.",
    contenido: `<div class="auth-readonly" id="auth-google-summary" hidden><b>Cuenta de Google</b><span id="auth-google-email"></span></div><form id="auth-google-link-form" novalidate>
    ${needsUsername ? campoUsuario() : ""}
    ${campo("password", "Contraseña actual", 'type="password" autocomplete="current-password" minlength="1" maxlength="128"')}
    <button class="auth-primary" type="submit">Confirmar y vincular Google</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    <nav class="auth-links" aria-label="Opciones de acceso"><button type="button" data-google-recover>Olvidé mi contraseña</button><button type="button" data-google-cancel>Cancelar</button></nav>`,
  });
  if (email) {
    root.querySelector("#auth-google-summary").hidden = false;
    root.querySelector("#auth-google-email").textContent = email;
  }
  root.querySelector("#auth-message").textContent = message;
  root.querySelector("#auth-message").dataset.state = "notice";
  root.querySelectorAll("[data-google-cancel]").forEach(btn => btn.addEventListener("click", () => void cancelGoogleFlow("login")));
  root.querySelector("[data-google-recover]")?.addEventListener("click", () => void cancelGoogleFlow("recover"));
  root.querySelector("#auth-google-link-form").addEventListener("submit", submitGoogleLinkForm);
}

async function submitGoogleLinkForm(event) {
  event.preventDefault();
  const form = event.currentTarget, data = new FormData(form);
  const password = String(data.get("password") || "");
  const username = String(data.get("username") || "").trim().toLowerCase();
  const button = form.querySelector("button[type=submit]"), message = form.querySelector("#auth-message");
  button.disabled = true; form.setAttribute("aria-busy", "true"); message.dataset.state = "loading"; message.textContent = "Verificando contraseña…";
  try {
    if (!password) throw new Error("Ingresá tu contraseña actual.");
    if (pendingGoogleLink?.mode === "credential") {
      if (!username) throw new Error("Ingresá tu usuario actual.");
      await client.login({ username, password });
      await linkGoogleToCurrentUser({ firebaseAuth: auth, linkWithCredential, credential: pendingGoogleLink.credential });
      await client.confirmGoogleLink({ password });
    } else {
      await client.confirmGoogleLink({ password });
    }
    pendingGoogleLink = null;
    googleFlowPending = false;
    platformUid = auth.currentUser?.uid || null;
    if (form.isConnected) message.textContent = "Cuenta vinculada. Validando tu inscripción…";
    await refreshPlatform(true);
  } catch (error) {
    if (form.isConnected) {
      message.dataset.state = "error";
      message.textContent = error?.status === 401
        ? "Contraseña incorrecta. Revisá tus datos e intentá nuevamente."
        : (error?.message || "No se pudo vincular tu cuenta. Intentá nuevamente.");
      button.disabled = false;
      form.removeAttribute("aria-busy");
    }
  }
}

function renderGoogleRegisterForm({ email = "", displayName = "", message = "" }) {
  const suggested = suggestUsernameFromGoogle({ displayName, email });
  pantallaAcceso({
    titulo: "Completá tu registro.", volver: "data-google-cancel",
    texto: "Elegí tu usuario y aceptá los términos para enviar tu solicitud con tu cuenta de Google.",
    contenido: `<div class="auth-readonly"><b id="auth-google-name"></b><span id="auth-google-email"></span></div><form id="auth-google-register-form" novalidate>
    ${campoUsuario()}
    ${CONSENTIMIENTO}
    <button class="auth-primary" type="submit">Enviar solicitud</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    <nav class="auth-links" aria-label="Opciones de acceso"><button type="button" data-google-cancel>Usar otra cuenta</button></nav>`,
  });
  root.querySelector("#auth-google-name").textContent = displayName || "Cuenta de Google";
  root.querySelector("#auth-google-email").textContent = email;
  root.querySelector("#auth-username").value = suggested;
  root.querySelector("#auth-message").textContent = message;
  root.querySelector("#auth-message").dataset.state = "notice";
  root.querySelectorAll("[data-google-cancel]").forEach(btn => btn.addEventListener("click", () => void cancelGoogleFlow("register")));
  root.querySelector("#auth-google-register-form").addEventListener("submit", submitGoogleRegisterForm);
}

async function submitGoogleRegisterForm(event) {
  event.preventDefault();
  const form = event.currentTarget, data = new FormData(form);
  const username = String(data.get("username") || "").trim().toLowerCase();
  const legalAccepted = form.querySelector("#auth-legal-accept")?.checked === true;
  const button = form.querySelector("button[type=submit]"), message = form.querySelector("#auth-message");
  button.disabled = true; form.setAttribute("aria-busy", "true"); message.dataset.state = "loading"; message.textContent = "Creando tu solicitud…";
  try {
    if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) {
      throw new Error("Elegí un usuario de 3 a 24 caracteres (letras, números, punto, guión o guión bajo).");
    }
    if (!legalAccepted) throw new Error("Tenés que aceptar los Términos y condiciones y la Política de Privacidad.");
    await client.registerGoogle({ username, legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION });
    pendingGoogleReg = null;
    googleFlowPending = false;
    prepararSaludo(username); root.innerHTML = pantallaSaludo();
    platformUid = auth.currentUser?.uid || null;
    await refreshPlatform(true);
  } catch (error) {
    if (form.isConnected) {
      message.dataset.state = "error";
      message.textContent = error?.status === 409
        ? "Ese nombre de usuario ya está en uso. Probá con otro."
        : (error?.message || "No se pudo completar el registro. Intentá nuevamente.");
      button.disabled = false;
      form.removeAttribute("aria-busy");
    }
  }
}

async function resolveGoogleSession(user) {
  if (!stagingGoogle || !user) { void refreshPlatform(); return; }
  googleFlowPending = true;
  try {
    const status = await client.getGoogleStatus();
    if (auth.currentUser?.uid !== user.uid) return;
    if (status.status === "ready") {
      googleFlowPending = false;
      if (screen === "login" && root.querySelector(".auth-limpia,.auth-hero")) { prepararSaludo((user.displayName || "").split(" ")[0]); root.innerHTML = pantallaSaludo(); }
      platformUid = user.uid;
      await refreshPlatform(true);
      return;
    }
    if (status.status === "requires-password-link") {
      pendingGoogleLink = { mode: "server-confirm", credential: null, email: user.email || "" };
      renderGoogleLinkForm({ mode: "server-confirm", email: user.email || "" });
      return;
    }
    if (status.status === "needs-registration") {
      pendingGoogleReg = { email: status.email || user.email || "", displayName: status.displayName || user.displayName || "" };
      renderGoogleRegisterForm(pendingGoogleReg);
      return;
    }
    googleFlowPending = false;
    renderGate({ state: "blocked", detail: "No pudimos validar tu cuenta de Google." });
  } catch {
    googleFlowPending = false;
    renderGate({ state: "blocked", detail: "No pudimos verificar tu cuenta de Google. Volvé a intentarlo con conexión." });
  }
}

async function handleGoogleSignInClick() {
  const googleBtn = root.querySelector("#auth-google");
  const message = root.querySelector("#auth-message");
  if (googleBtn) googleBtn.disabled = true;
  if (message) { message.dataset.state = "loading"; message.textContent = "Abriendo Google…"; }
  googleFlowPending = true;
  try {
    // Sin esperar: el navegador solo deja abrir la ventana de Google justo después del toque.
    void guardarEleccion().catch(() => {});
    const result = await startGoogleSignIn({
      firebaseAuth: auth,
      GoogleAuthProvider,
      signInWithPopup,
      signInWithCredential,
      apiKey: firebaseConfig.apiKey,
      nativeGoogleSignIn: devicePlatform.auth?.nativeGoogleSignIn || null,
    });
    if (!result.ok && result.kind === "cancelled") {
      googleFlowPending = false;
      if (googleBtn?.isConnected) googleBtn.disabled = false;
      if (message?.isConnected) { message.dataset.state = "notice"; message.textContent = ""; }
      return;
    }
    if (!result.ok && result.kind === "account-exists-different-credential") {
      pendingGoogleLink = { mode: "credential", credential: result.credential, email: result.email || "" };
      renderGoogleLinkForm({ mode: "credential", email: result.email || "" });
      return;
    }
    const user = result.user || auth.currentUser;
    if (!user) throw new Error("No se pudo iniciar sesión con Google.");
    await resolveGoogleSession(user);
  } catch (error) {
    googleFlowPending = false;
    if (googleBtn?.isConnected) googleBtn.disabled = false;
    if (message?.isConnected) {
      message.dataset.state = "error";
      message.textContent = error?.message || "No se pudo continuar con Google.";
    }
  }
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
      await guardarEleccion();
      prepararSaludo(username);
      try { await client.login({ username, password }); } catch (error) { prepararSaludo(null); throw error; }
    } else if (formMode === "register") {
      const email = String(data.get("email") || "").trim();
      const legalAccepted = form.querySelector("#auth-legal-accept")?.checked === true;
      if (!legalAccepted) throw new Error("Tenés que aceptar los Términos y condiciones y la Política de Privacidad.");
      await client.register({ username, email, password, legalAccepted: true, legalVersion: CURRENT_LEGAL_VERSION });
      if(form.isConnected){renderForm("login", "Cuenta creada. Abrí el correo que te mandamos y confirmá tu cuenta para ingresar. El reto se habilita cuando Leandro apruebe tu inscripción.");root.querySelector("[data-reenviar]").hidden=false;}
    } else {
      await client.recover(username);
      if(form.isConnected)renderForm("login", "Si la cuenta existe, recibirás instrucciones para recuperar el acceso.");
    }
  } catch (error) {
    if(form.isConnected){message.dataset.state="error";message.textContent = error?.message || "No se pudo completar la operación. Intentá nuevamente.";button.disabled=false;form.removeAttribute("aria-busy");
      // El servidor no dice cuál de las dos cosas pasó, para no revelar cuentas.
      if(formMode==="login"&&error?.status===401){message.textContent="El usuario o la contraseña no coinciden, o todavía no confirmaste tu correo.";root.querySelector("[data-reenviar]").hidden=false;}}
  }
}
async function reenviarCorreo(event) {
  const boton = event.currentTarget, form = root.querySelector("#auth-form"), message = form.querySelector("#auth-message");
  const username = form.elements.username.value.trim().toLowerCase(), password = form.elements.password.value;
  const decir = (estado, texto) => { message.dataset.state = estado; message.textContent = texto; };
  if (!username || !password) { decir("error", "Escribí tu usuario y tu contraseña, y volvé a tocar «Reenviar el correo de confirmación»."); form.elements[username ? "password" : "username"].focus(); return; }
  boton.disabled = true; decir("loading", "Procesando…");
  try {
    await client.resendVerification({ username, password });
    if (form.isConnected) decir("notice", "Si los datos son correctos y falta confirmar el correo, te lo mandamos de nuevo. Revisá también la carpeta de spam.");
  } catch (error) {
    if (form.isConnected) decir("error", error?.status === 429 ? "Ya lo pediste varias veces. Esperá unos minutos y probá de nuevo." : "No se pudo enviar. Revisá tu conexión y probá de nuevo.");
  } finally { boton.disabled = false; }
}
async function afterDeletion(uid, pending) {
  ++generation;
  platformAccess = null;
  document.body.classList.remove("authorized");
  await cleanupMountedApp();
  let msg = pending ? "Se bloqueó el acceso. Quedó pendiente completar el borrado." : "Tu cuenta se borró.";
  try { await clearDevice(firebaseConfig.projectId,uid); }
  catch { msg += " Cerrá las demás pestañas y volvé a abrir la app para limpiar este dispositivo."; }
  try { if (auth.currentUser?.uid === uid) await signOut(auth); }
  finally { sessionStorage.setItem("ef-erased",msg); location.reload(); }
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
  wantsServices(false);googleFlowPending=false;pendingGoogleLink=null;pendingGoogleReg=null;++generation;platformAccess=null;document.body.classList.remove("authorized"); stopPrelaunch();
  try { await cleanupMountedApp(); await signOut(auth); } finally { location.reload(); }
});

function renderGate({ state, detail }) {
  document.body.classList.remove("authorized");
  if (state === "checking") { if (!bootIntro.isActive()) { const hola = pantallaSaludo(); if (hola) root.innerHTML = hola; else shell(bootLogoOnlyMarkup()); } }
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
  bootIntro.skip();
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
    legacyCleanup=module.mountLegacyApp({uid,onDeleted:pending=>afterDeletion(uid,pending),authorization:{authorized:true,editionId:ctx.reto.editionId,groupId:ctx.reto.groupId,access:ctx.reto.state,serverNow:ctx.serverNow,beta:ctx.reto.beta||null,betaSocialConsent:ctx.reto.betaSocialConsent||null},getServerNow:()=>{const latest=platformAccess||ctx;return latest.serverNow+Math.max(0,performance.now()-latest.receivedAt);},isCurrentSession:()=>generation===ticket&&auth.currentUser?.uid===uid&&mountedUid===uid&&screen==="map"&&platformAccess?.reto.groupId===ctx.reto.groupId&&platformAccess?.reto.state===ctx.reto.state,authClient:client,firebaseProjectId:firebaseConfig.projectId});
    bootIntro.dismiss();
    wantsServices(false);mountedUid=uid;screen="map";document.body.classList.add("authorized");root.hidden=true;
  }catch(error){errorReporter.report({kind:"error",errorName:error?.name,file:"auth-entry.js"});renderGate({state:"blocked",detail:"No se pudo abrir el reto."});}
}
async function refreshPlatform(forceRender=false){
  const uid=auth.currentUser?.uid,ticket=generation;if(!uid||refreshing)return;
  refreshing=true;let direct=false;
  try{
    const result=validatePlatformAccess(await client.getPlatformAccess());
    await saludoVisto();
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
try {
  await resumeDeviceCleanup(firebaseConfig.projectId);
  if (sessionStorage.getItem("ef-erased")) {
    notice = sessionStorage.getItem("ef-erased");
    sessionStorage.removeItem("ef-erased");
  }
} catch {}
try { await aplicarSesion(); onIdTokenChanged(auth,user=>{
  if (mountedUid && user?.uid !== mountedUid) {
    ++generation;document.body.classList.remove("authorized");const cleanup=legacyCleanup;legacyCleanup=null;mountedUid=null;
    void(async()=>{try{if(cleanup)await cleanup();}finally{location.reload();}})();return;
  }
  if (googleFlowPending) return;
  if(user?.uid!==platformUid){++generation;stopPrelaunch();platformAccess=null;platformUid=user?.uid||null;screen="login";refreshing=false;renderGate({state:user?"checking":"signed-out"});}
  if(user){
    const isGoogleUser = stagingGoogle && Array.isArray(user.providerData) && user.providerData.some(p => p?.providerId === "google.com");
    if (isGoogleUser) void resolveGoogleSession(user);
    else void refreshPlatform();
  }else renderGate({state:"signed-out"});
},()=>{++generation;stopPrelaunch();platformAccess=null;document.body.classList.remove("authorized");void cleanupMountedApp();renderGate({state:"blocked"});});
setInterval(()=>{if(!googleFlowPending)void refreshPlatform();},60000);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!googleFlowPending)void refreshPlatform();});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
catch (error) { errorReporter.report({ kind: "error", errorName: error?.name, file: "auth-entry.js" }); renderGate({ state: "blocked", detail: "No se pudo inicializar la autenticación segura. Intentá recargar la página." }); }
