import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence, onIdTokenChanged,
  signInWithCustomToken, signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { firebaseConfig, apiBase } from "./firebase-config.js";
import { createAuthClient } from "./auth-client.js";
import { createProtectedBoot } from "./app-boot.js";

const root = document.getElementById("access-root");
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const client = createAuthClient({ firebaseAuth: auth, signInWithCustomToken, apiBase });
let mountedUid = null;
let legacyCleanup = null;
let formMode = "login";
let notice = "";

function shell(content) {
  root.hidden = false;
  root.innerHTML = `<section class="auth-card"><div class="auth-brand">ELESFIT 90 · ACCESO</div>${content}<div class="auth-note">ACCESO PERSONAL · EDICIÓN 2027</div></section>`;
}
function renderForm(mode = "login", message = "") {
  formMode = mode;
  const login = mode === "login", register = mode === "register";
  const title = login ? "Entrá a tu reto." : register ? "Solicitá tu acceso." : "Recuperá tu cuenta.";
  const intro = login ? "Ingresá con tu usuario y contraseña para validar tu inscripción."
    : register ? "Creá tu solicitud. El acceso se habilita cuando tu inscripción sea aprobada."
    : "Ingresá tu usuario. Si la cuenta existe, recibirás instrucciones para recuperar el acceso.";
  shell(`<h1>${title}</h1><p>${intro}</p><form id="auth-form" novalidate>
    <div class="auth-field"><label for="auth-username">Usuario</label><input id="auth-username" name="username" autocomplete="username" minlength="3" maxlength="24" required></div>
    ${register ? '<div class="auth-field"><label for="auth-email">Correo electrónico</label><input id="auth-email" name="email" type="email" autocomplete="email" required></div>' : ""}
    ${login || register ? `<div class="auth-field"><label for="auth-password">Contraseña</label><input id="auth-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="8" maxlength="128" required></div>` : ""}
    ${register ? '<div class="auth-field"><label for="auth-confirm">Repetí la contraseña</label><input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></div>' : ""}
    <button class="auth-primary" type="submit">${login ? "Ingresar" : register ? "Enviar solicitud" : "Solicitar recuperación"}</button>
    <p class="auth-error" id="auth-message" role="status"></p></form>
    <nav class="auth-links" aria-label="Opciones de acceso">${login ? '<button type="button" data-mode="register">Crear cuenta</button><button type="button" data-mode="recover">Olvidé mi contraseña</button>' : '<button type="button" data-mode="login">Volver a ingresar</button>'}</nav>`);
  root.querySelector("#auth-message").textContent = message;
  root.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => renderForm(button.dataset.mode)));
  root.querySelector("#auth-form").addEventListener("submit", submitForm);
}
async function submitForm(event) {
  event.preventDefault();
  const form = event.currentTarget, data = new FormData(form);
  const username = String(data.get("username") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  const button = form.querySelector("button[type=submit]"), message = form.querySelector("#auth-message");
  button.disabled = true; message.textContent = "Procesando…";
  try {
    if (formMode === "login") {
      await client.login({ username, password });
      message.textContent = "Validando tu inscripción…";
    } else if (formMode === "register") {
      const email = String(data.get("email") || "").trim(), confirm = String(data.get("confirm") || "");
      if (password !== confirm) throw new Error("Las contraseñas no coinciden.");
      await client.register({ username, email, password });
      renderForm("login", "Solicitud recibida. Cuando Leandro apruebe tu inscripción, vas a poder ingresar.");
    } else {
      await client.recover(username);
      renderForm("login", "Si la cuenta existe, recibirás instrucciones para recuperar el acceso.");
    }
  } catch (error) {
    message.textContent = error?.message || "No se pudo completar la operación. Intentá nuevamente.";
    button.disabled = false;
  }
}
async function cleanupMountedApp() {
  const cleanup = legacyCleanup;
  legacyCleanup = null;
  mountedUid = null;
  if (cleanup) { try { await cleanup(); } catch {} }
}
document.addEventListener("click", async event => {
  if (!event.target.closest("#auth-signout")) return;
  try { await cleanupMountedApp(); await signOut(auth); } finally { location.reload(); }
});

function renderGate({ state, detail }) {
  if (state === "ready" || state === "read-only") {
    document.body.classList.add("authorized"); root.hidden = true; return;
  }
  if (state === "checking" && mountedUid) return;
  document.body.classList.remove("authorized");
  if (state === "checking") shell('<div class="auth-status"><strong>Verificando acceso</strong><span>Comprobamos tu sesión y tu inscripción.</span></div>');
  else if (state === "signed-out") { renderForm("login", notice); notice = ""; }
  else {
    shell('<h1>Acceso no habilitado.</h1><p id="auth-gate-detail"></p><button class="auth-primary" id="auth-retry" type="button">Volver a intentar</button><div class="auth-links"><button id="auth-logout" type="button">Cerrar sesión</button></div>');
    root.querySelector("#auth-gate-detail").textContent = detail || "No pudimos validar tu acceso. Revisá tu conexión o volvé a iniciar sesión.";
    root.querySelector("#auth-retry").addEventListener("click", () => location.reload());
    root.querySelector("#auth-logout").addEventListener("click", async () => { try { await cleanupMountedApp(); await signOut(auth); } catch {} location.reload(); });
  }
}
const boot = createProtectedBoot({
  auth,
  onIdTokenChanged(instance, callback, onError) {
    return onIdTokenChanged(instance, user => {
      if (mountedUid && user?.uid !== mountedUid) {
        const cleanup = legacyCleanup;
        legacyCleanup = null;
        mountedUid = null;
        void (async () => { try { if (cleanup) await cleanup(); } finally { location.reload(); } })();
        return;
      }
      callback(user);
    }, onError);
  },
  authorizeEdition: async () => {
    const result = await client.authorizeEdition();
    return { authorized: result.ok === true, access: result.access, editionId: result.editionId, groupId: result.groupId };
  },
  async mountApp(context) {
    const module = await import("./legacy-app.js");
    legacyCleanup = module.mountLegacyApp({ ...context, authorization: { ...context.authorization, authorized: true }, authClient: client, firebaseProjectId: firebaseConfig.projectId });
    mountedUid = context.uid;
  },
  unmountApp() {
    const cleanup = legacyCleanup;
    legacyCleanup = null;
    mountedUid = null;
    return cleanup?.();
  },
  renderGate,
  signOut: async () => signOut(auth),
  expectedEditionId: "ELESFIT_90"
});
try { await setPersistence(auth, browserLocalPersistence); boot.start(); }
catch { renderGate({ state: "blocked", detail: "No se pudo inicializar la autenticación segura. Intentá recargar la página." }); }
