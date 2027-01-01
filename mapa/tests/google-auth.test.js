import test from "node:test";
import assert from "node:assert/strict";
import { createDevicePlatform } from "../device-platform.js";
import { createAuthClient } from "../auth-client.js";
import {
  isStagingGoogleConfig,
  canShowGoogleAuth,
  suggestUsernameFromGoogle,
  googleButtonMarkup,
  startGoogleSignIn,
  linkGoogleToCurrentUser,
} from "../google-auth.js";

test("el botón de Google solo se habilita en staging web y se oculta en producción y en Android WebView", () => {
  const stagingCfg = { projectId: "elesfit-90-staging", apiBase: "https://api-staging.elesfit.com.ar" };
  const prodCfg = { projectId: "elesfit-90", apiBase: "https://api.elesfit.com.ar" };

  assert.equal(isStagingGoogleConfig(stagingCfg), true);
  assert.equal(isStagingGoogleConfig(prodCfg), false);

  const webMobile = createDevicePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36" },
  });
  assert.equal(webMobile.auth.webGoogleSupported, true);
  assert.equal(webMobile.auth.nativeGoogleAvailable, false);
  assert.equal(webMobile.auth.nativeGoogleSignIn, null);
  assert.equal(canShowGoogleAuth({ ...stagingCfg, devicePlatform: webMobile }), true);
  assert.equal(canShowGoogleAuth({ ...prodCfg, devicePlatform: webMobile }), false);

  // App Android (Capacitor): oculta el botón web y deja listo el hueco para plugin nativo
  const capacitorAndroid = createDevicePlatform({
    Capacitor: { getPlatform: () => "android", isPluginAvailable: () => false },
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8)" },
  });
  assert.equal(capacitorAndroid.auth.webGoogleSupported, false);
  assert.equal(canShowGoogleAuth({ ...stagingCfg, devicePlatform: capacitorAndroid }), false);

  // WebView embebido de Android (; wv)): también oculta el botón web
  const androidWebView = createDevicePlatform({
    navigator: { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.0.0 Mobile Safari/537.36" },
  });
  assert.equal(androidWebView.auth.webGoogleSupported, false);
  assert.equal(canShowGoogleAuth({ ...stagingCfg, devicePlatform: androidWebView }), false);
});

test("suggestUsernameFromGoogle genera usuarios válidos a partir de nombre o correo", () => {
  assert.equal(suggestUsernameFromGoogle({ displayName: "Sofía Pérez", email: "sofi@example.invalid" }), "sofia.perez");
  assert.equal(suggestUsernameFromGoogle({ displayName: "", email: "lucas.90@example.invalid" }), "lucas.90");
  assert.equal(suggestUsernameFromGoogle({ displayName: "A", email: "x@example.invalid" }), "");
});

test("googleButtonMarkup usa el ícono oficial y permite un texto corto", () => {
  const html = googleButtonMarkup();
  assert.ok(html.includes("Continuar con Google"));
  assert.match(googleButtonMarkup("Google"), /<\/svg>Google<\/button>$/);
  assert.ok(html.includes('id="auth-google"'));
});

test("startGoogleSignIn usa popup, captura account-exists-with-different-credential y linkGoogleToCurrentUser vincula el mismo UID", async () => {
  class FakeProvider {
    setCustomParameters(params) { this.params = params; }
    static credentialFromError(err) { return err.pendingCredential || null; }
  }
  const pendingCred = { providerId: "google.com", idToken: "fake-google-id-token" };
  const conflict = await startGoogleSignIn({
    firebaseAuth: { currentUser: null },
    GoogleAuthProvider: FakeProvider,
    signInWithPopup: async () => {
      throw Object.assign(new Error("exists"), {
        code: "auth/account-exists-with-different-credential",
        customData: { email: "ana@example.invalid" },
        pendingCredential: pendingCred,
      });
    },
  });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.kind, "account-exists-different-credential");
  assert.equal(conflict.email, "ana@example.invalid");
  assert.equal(conflict.credential, pendingCred);

  let linkedArgs = null;
  const currentUser = { uid: "uid-existente-1" };
  const linked = await linkGoogleToCurrentUser({
    firebaseAuth: { currentUser },
    linkWithCredential: async (u, c) => { linkedArgs = { u, c }; },
    credential: conflict.credential,
  });
  assert.deepEqual(linked, { ok: true, uid: "uid-existente-1" });
  assert.equal(linkedArgs.u, currentUser);
  assert.equal(linkedArgs.c, pendingCred);

  // Popup cerrado por la persona: cancelado sin error
  const cancelled = await startGoogleSignIn({
    firebaseAuth: { currentUser: null },
    GoogleAuthProvider: FakeProvider,
    signInWithPopup: async () => { throw Object.assign(new Error("closed"), { code: "auth/popup-closed-by-user" }); },
  });
  assert.deepEqual(cancelled, { ok: false, kind: "cancelled" });

  // Popup bloqueado: mensaje claro
  await assert.rejects(
    startGoogleSignIn({
      firebaseAuth: { currentUser: null },
      GoogleAuthProvider: FakeProvider,
      signInWithPopup: async () => { throw Object.assign(new Error("blocked"), { code: "auth/popup-blocked" }); },
    }),
    /bloqueó la ventana de Google/
  );
});

test("auth-client rechaza las rutas de Google en producción", async () => {
  const prodClient = createAuthClient({
    firebaseAuth: { currentUser: { uid: "u1", getIdToken: async () => "t" } },
    signInWithCustomToken: async () => {},
    fetchImpl: async () => { throw new Error("never called"); },
    apiBase: "https://api.elesfit.com.ar",
  });
  await assert.rejects(prodClient.getGoogleStatus(), /solo en prueba/);
  await assert.rejects(prodClient.confirmGoogleLink({ password: "Clave-123" }), /solo en prueba/);
  await assert.rejects(prodClient.registerGoogle({ username: "ana.test", legalAccepted: true }), /solo en prueba/);
});

test("en la app instalada entra con la cuenta del celular y avisa cada problema", async () => {
  const nativa = createDevicePlatform({ Capacitor: { getPlatform: () => "android", isPluginAvailable: n => n === "GoogleAcceso", Plugins: { GoogleAcceso: { entrar: async () => ({ idToken: "t" }) } } } });
  assert.equal(nativa.auth.nativeGoogleAvailable, true);
  const fetchImpl = async () => ({ ok: true, json: async () => ({ authUri: "https://accounts.google.com/?client_id=1-a.apps.googleusercontent.com" }) });
  const base = { firebaseAuth: {}, apiKey: "k", fetchImpl, GoogleAuthProvider: { credential: idToken => ({ idToken }) }, signInWithCredential: async (_a, c) => ({ user: { uid: c.idToken } }), nativeGoogleSignIn: nativa.auth.nativeGoogleSignIn };
  assert.deepEqual(await startGoogleSignIn(base), { ok: true, user: { uid: "t" } });
  const falla = code => async () => { throw Object.assign(new Error("x"), { code }); };
  assert.deepEqual(await startGoogleSignIn({ ...base, nativeGoogleSignIn: falla("CANCELADO") }), { ok: false, kind: "cancelled" });
  await assert.rejects(startGoogleSignIn({ ...base, nativeGoogleSignIn: falla("SIN_CUENTA") }), /No encontramos una cuenta/);
  await assert.rejects(startGoogleSignIn({ ...base, nativeGoogleSignIn: falla("GOOGLE") }), /No se pudo continuar/);
  await assert.rejects(startGoogleSignIn({ ...base, fetchImpl: async () => ({ ok: false }) }), /No se pudo preparar/);
  const choque = await startGoogleSignIn({ ...base, signInWithCredential: falla("auth/account-exists-with-different-credential") });
  assert.deepEqual([choque.kind, choque.credential], ["account-exists-different-credential", { idToken: "t" }]);
});
