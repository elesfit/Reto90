import test from "node:test";
import assert from "node:assert/strict";
import { createErrorReporter, installErrorReporter, sanitizeClientRoute, sanitizeClientFile } from "../error-reporter.js";

test("reporta fallos de app y panel sin texto humano, PII ni parámetros de URL", () => {
  const sent = [];
  let clock = Date.parse("2026-12-28T12:00:00Z");
  const target = new EventTarget();
  const handle = installErrorReporter({
    source: "app",
    apiBase: "https://api-staging.elesfit.com.ar",
    target,
    now: () => clock,
    locationRef: { origin: "https://elesfit.com.ar", pathname: "/Reto90-staging/mapa/?email=persona@example.invalid#privado" },
    fetchImpl: async (url, init) => {
      sent.push({ url, init, body: JSON.parse(init.body) });
      return new Response(null, { status: 202 });
    },
  });

  const errEvent = new Event("error");
  errEvent.error = Object.assign(new TypeError("Hola soy Persona Ficticia correo@example.invalid"), { stack: "TypeError: secreto\n at https://elesfit.com.ar/?token=123" });
  errEvent.filename = "https://elesfit.com.ar/Reto90-staging/mapa/auth-entry.js?v=1";
  errEvent.lineno = 77;
  target.dispatchEvent(errEvent);

  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api-staging.elesfit.com.ar/v1/errors/report");
  assert.equal(sent[0].init.redirect, "manual");
  assert.deepEqual(sent[0].body, {
    source: "app",
    kind: "error",
    route: "/Reto90-staging/mapa/",
    errorName: "TypeError",
    file: "auth-entry.js",
    line: 77,
    status: 0,
  });
  const serialized = JSON.stringify(sent[0].body);
  assert.equal(serialized.includes("Persona"), false);
  assert.equal(serialized.includes("correo"), false);
  assert.equal(serialized.includes("token"), false);
  assert.equal(serialized.includes("?"), false);

  // El mismo error repetido dentro de la hora no se vuelve a enviar.
  clock += 5 * 60 * 1000;
  target.dispatchEvent(errEvent);
  assert.equal(sent.length, 1);

  // Pasada la hora vuelve a enviarse una vez.
  clock += 60 * 60 * 1000;
  target.dispatchEvent(errEvent);
  assert.equal(sent.length, 2);

  // Unhandled rejection también se reporta sin texto.
  const rejEvent = new Event("unhandledrejection");
  rejEvent.reason = new RangeError("dato cargado del alumno");
  target.dispatchEvent(rejEvent);
  assert.equal(sent.length, 3);
  assert.equal(sent[2].body.kind, "unhandledrejection");
  assert.equal(sent[2].body.errorName, "RangeError");

  handle.uninstall();
});

test("limita ráfagas y si falla el envío la app sigue funcionando sin lanzar errores", () => {
  let calls = 0;
  let clock = Date.parse("2026-12-28T13:00:00Z");
  const reporter = createErrorReporter({
    source: "panel",
    apiBase: "https://api-staging.elesfit.com.ar",
    now: () => clock,
    locationRef: { origin: "https://elesfit.com.ar", pathname: "/mapa/admin/" },
    fetchImpl: () => {
      calls++;
      if (calls === 1) throw new Error("fallo síncrono de red");
      return Promise.reject(new Error("fallo asíncrono de red"));
    },
  });

  // Hasta 5 distintos por minuto; los siguientes se frenan y ninguno arroja excepción.
  for (let line = 1; line <= 8; line++) {
    assert.doesNotThrow(() => reporter.report({ kind: "error", errorName: "Error", file: "admin.js", line }));
  }
  assert.equal(calls, 5);

  // Origen no permitido nunca envía.
  const blocked = createErrorReporter({
    source: "app",
    apiBase: "https://otro.invalid",
    fetchImpl: () => { throw new Error("no debe llamarse"); },
  });
  assert.equal(blocked.report({ kind: "error", errorName: "Error" }), false);

  // Sanitizadores descartan scripts de terceros o rutas con arroba.
  assert.equal(sanitizeClientFile("https://cdn.otro.invalid/x.js", "https://elesfit.com.ar"), "");
  assert.equal(sanitizeClientRoute("/mapa/usuario@example.invalid"), "/unknown");
});
