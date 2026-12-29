/**
 * Flujo cliente de acceso con Google (solo staging).
 *
 * - Usa Firebase Auth Web SDK con popup (`signInWithPopup` + `GoogleAuthProvider`)
 *   y vincula cuentas existentes con `linkWithCredential` siempre tras confirmar
 *   la contraseña actual.
 * - Oculta el botón dentro del WebView de la app de Android (donde Google bloquea
 *   el acceso web) y deja el adaptador listo para un futuro plugin nativo.
 */

export const STAGING_PROJECT_ID = "elesfit-90-staging";
export const STAGING_API_BASE = "https://api-staging.elesfit.com.ar";

export function isStagingGoogleConfig({ projectId, apiBase } = {}) {
  return projectId === STAGING_PROJECT_ID && apiBase === STAGING_API_BASE;
}

export function canShowGoogleAuth({ projectId, apiBase, devicePlatform } = {}) {
  if (!isStagingGoogleConfig({ projectId, apiBase })) return false;
  const authCaps = devicePlatform?.auth;
  if (!authCaps) return false;
  return authCaps.webGoogleSupported === true || authCaps.nativeGoogleAvailable === true;
}

export function suggestUsernameFromGoogle({ displayName = "", email = "" } = {}) {
  const emailLocal = String(email || "").split("@")[0] || "";
  const raw = String(displayName || "").trim() || emailLocal;
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/^[._-]+|[._-]+$/g, "")
    .replace(/\.{2,}/g, ".")
    .slice(0, 24);
  if (/^[a-z0-9][a-z0-9._-]{2,23}$/.test(cleaned)) return cleaned;
  const fallback = emailLocal
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "")
    .replace(/^[._-]+/, "")
    .slice(0, 24);
  return /^[a-z0-9][a-z0-9._-]{2,23}$/.test(fallback) ? fallback : "";
}

export function googleButtonMarkup() {
  return `<button type="button" class="auth-google" id="auth-google"><svg class="auth-google-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.28 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1z"/><path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95z"/></svg><span>Continuar con Google</span></button><div class="auth-divider" aria-hidden="true"><span>o con tu usuario</span></div>`;
}

export async function startGoogleSignIn({
  firebaseAuth,
  GoogleAuthProvider,
  signInWithPopup,
  nativeGoogleSignIn = null,
} = {}) {
  // Punto de extensión listo para un futuro plugin nativo de Google Sign-In en Android.
  if (typeof nativeGoogleSignIn === "function") {
    const nativeResult = await nativeGoogleSignIn();
    return { ok: true, user: nativeResult?.user || firebaseAuth?.currentUser || null };
  }
  if (!firebaseAuth || typeof GoogleAuthProvider !== "function" || typeof signInWithPopup !== "function") {
    throw new Error("El acceso con Google no está disponible en este navegador.");
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters?.({ prompt: "select_account" });
  try {
    const result = await signInWithPopup(firebaseAuth, provider);
    return { ok: true, user: result?.user || firebaseAuth.currentUser || null };
  } catch (error) {
    const code = String(error?.code || "");
    if (code === "auth/account-exists-with-different-credential") {
      const credential = typeof GoogleAuthProvider.credentialFromError === "function"
        ? GoogleAuthProvider.credentialFromError(error)
        : null;
      return {
        ok: false,
        kind: "account-exists-different-credential",
        credential,
        email: typeof error?.customData?.email === "string" ? error.customData.email : "",
      };
    }
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      return { ok: false, kind: "cancelled" };
    }
    if (code === "auth/popup-blocked") {
      throw new Error("Tu navegador bloqueó la ventana de Google. Habilitá ventanas emergentes o ingresá con tu correo.");
    }
    throw new Error("No se pudo continuar con Google. Probá de nuevo o ingresá con tu correo.");
  }
}

export async function linkGoogleToCurrentUser({ firebaseAuth, linkWithCredential, credential } = {}) {
  const user = firebaseAuth?.currentUser;
  if (!user || typeof linkWithCredential !== "function" || !credential) {
    throw new Error("No se pudo vincular tu cuenta de Google. Intentá nuevamente.");
  }
  await linkWithCredential(user, credential);
  return { ok: true, uid: user.uid };
}
