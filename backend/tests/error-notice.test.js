import test from "node:test";
import assert from "node:assert/strict";
import {
  ERROR_DEDUPE_WINDOW_MS,
  MAX_ERROR_ALERTS_PER_HOUR,
  MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR,
  resetErrorNoticeCache,
  sanitizeRoute,
  sanitizeFile,
  validateClientErrorPayload,
  buildServerErrorEvent,
  recordAndAlertError,
} from "../lib/error-notice.js";
import { handleApiRequest } from "../routes.js";
import worker from "../cloudflare-worker.js";
import { firestoreFields } from "../lib/firestore-rest.js";

const ORIGIN = "https://elesfit.com.ar";
const TOKEN = "1:" + "x".repeat(30);
const baseEnv = {
  ELESFIT_ENVIRONMENT: "staging",
  FIREBASE_PROJECT_ID: "elesfit-90-staging",
  TELEGRAM_BOT_TOKEN: TOKEN,
  TELEGRAM_CHAT_ID: "1",
  EDITION_LIMITER: { limit: async () => ({ success: true }) },
};

test("validateClientErrorPayload acepta solo campos técnicos permitidos y rechaza PII, texto humano y parámetros", () => {
  const valid = validateClientErrorPayload({
    source: "app",
    kind: "error",
    route: "/mapa/",
    errorName: "TypeError",
    file: "auth-entry.js",
    line: 42,
    status: 0,
  });
  assert.deepEqual(valid, {
    source: "app",
    kind: "error",
    route: "/mapa/",
    method: "",
    errorName: "TypeError",
    file: "auth-entry.js",
    line: 42,
    status: 0,
  });

  // Campos prohibidos (texto libre, usuario, correo, IP, stack, URL) deben rechazarse.
  for (const bad of [
    { source: "app", kind: "error", message: "texto escrito por persona" },
    { source: "app", kind: "error", stack: "Error at https://elesfit.com.ar/?token=abc" },
    { source: "app", kind: "error", email: "ficticio@example.invalid" },
    { source: "app", kind: "error", username: "ficticio" },
    { source: "app", kind: "error", ip: "203.0.113.10" },
    { source: "app", kind: "error", route: "/mapa/?email=a@b.invalid" },
    { source: "app", kind: "error", route: "/mapa/#secreto" },
    { source: "server", kind: "error" },
    { source: "otro", kind: "error" },
    { source: "panel", kind: "otro" },
  ]) {
    assert.throws(() => validateClientErrorPayload(bad), /Invalid error report/);
  }

  // Sanitización defensiva de nombre de error y ruta/archivo.
  const sanitized = validateClientErrorPayload({
    source: "panel",
    kind: "unhandledrejection",
    route: "/mapa/admin/",
    errorName: "TextoPrivadoDeUsuario",
    file: "https://otro.invalid/mal.js?secret=1",
  });
  assert.equal(sanitized.errorName, "UnknownError");
  assert.equal(sanitized.file, "mal.js");
  assert.equal(sanitizeRoute("https://elesfit.com.ar/mapa/?correo=a@b.invalid#x"), "/mapa/");
  assert.equal(sanitizeRoute("/mapa/persona@example.invalid"), "/unknown");
  assert.equal(sanitizeFile("not-a-script.txt"), "");
});

test("buildServerErrorEvent nunca conserva parámetros ni nombres de error libres", () => {
  const ev = buildServerErrorEvent({
    kind: "uncaught",
    route: "/admin/enrollments/lookup?username=ficticio",
    method: "GET",
    status: 500,
    errorName: "Error con texto de persona",
  });
  assert.deepEqual(ev, {
    source: "server",
    kind: "uncaught",
    route: "/admin/enrollments/lookup",
    method: "GET",
    errorName: "UnknownError",
    file: "",
    line: 0,
    status: 500,
  });
});

test("deduplicación de 1 hora en memoria y compartida por Firestore, y reaviso pasada la hora", async () => {
  resetErrorNoticeCache();
  let clock = Date.parse("2026-12-28T10:00:00Z");
  const docs = new Map();
  let rev = 0;
  const sent = [];
  const loggedEvents = [];
  const deps = {
    now: () => clock,
    logEvent: e => loggedEvents.push(e),
    logStatus: () => {},
    send: async (url, init) => {
      sent.push({ url, init, body: JSON.parse(init.body) });
      return new Response(null, { status: 200 });
    },
    getPrivateDocument: async (_env, p) => docs.get(p) || null,
    commitPrivateWrites: async (_env, batch) => {
      for (const w of batch) {
        if (w.mode === "create" && docs.has(w.path)) return { committed: false };
        if (w.mode === "update" && docs.get(w.path)?.updateTime !== w.updateTime) return { committed: false };
      }
      for (const w of batch) {
        const prev = docs.get(w.path)?.fields || {};
        docs.set(w.path, { fields: { ...prev, ...w.fields }, updateTime: `rev-${++rev}` });
      }
      return { committed: true };
    },
    firestoreFields,
  };

  const event = { source: "app", kind: "error", route: "/mapa/", errorName: "TypeError", file: "auth-entry.js", line: 12, status: 0 };

  // 1) Primer aviso: se registra en Firestore y sale por Telegram.
  const first = await recordAndAlertError(baseEnv, event, deps);
  assert.equal(first.notified, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].init.redirect, "manual");
  assert.equal(sent[0].body.protect_content, true);
  assert.match(sent[0].body.text, /ELESFIT · PRUEBA · Error \[app\]/);
  assert.match(sent[0].body.text, /TypeError/);
  assert.match(sent[0].body.text, /auth-entry\.js:12/);

  // 2) Mismo error 10 minutos después en el mismo isolate: bloqueado.
  clock += 10 * 60 * 1000;
  const second = await recordAndAlertError(baseEnv, event, deps);
  assert.equal(second.notified, false);
  assert.equal(second.deduplicated, true);
  assert.equal(sent.length, 1);

  // 3) Otro isolate (caché limpia) a los 30 minutos: Firestore impide duplicar.
  resetErrorNoticeCache();
  clock += 20 * 60 * 1000;
  const third = await recordAndAlertError(baseEnv, event, deps);
  assert.equal(third.notified, false);
  assert.equal(third.deduplicated, true);
  assert.equal(sent.length, 1);
  const storedDoc = docs.get(`errorAlerts/${first.fingerprint}`);
  assert.equal(storedDoc.fields.count.integerValue, "2");

  // 4) Pasada 1 hora desde el primer aviso: vuelve a avisar una vez.
  clock += ERROR_DEDUPE_WINDOW_MS;
  const fourth = await recordAndAlertError(baseEnv, event, deps);
  assert.equal(fourth.notified, true);
  assert.equal(sent.length, 2);

  // 5) Carrera concurrente entre dos isolates: si commit devuelve committed:false, no duplica.
  resetErrorNoticeCache();
  clock += ERROR_DEDUPE_WINDOW_MS;
  const raced = await recordAndAlertError(baseEnv, event, {
    ...deps,
    commitPrivateWrites: async () => ({ committed: false }),
  });
  assert.equal(raced.notified, false);
  assert.equal(raced.deduplicated, true);
  assert.equal(sent.length, 2);
});

test("si falla Telegram o Firestore, no interrumpe la ejecución y registra solo el código de estado", async () => {
  resetErrorNoticeCache();
  const statuses = [];
  const res302 = await recordAndAlertError(baseEnv, {
    source: "panel", kind: "error", route: "/mapa/admin/", errorName: "Error",
  }, {
    logEvent: () => {},
    logStatus: s => statuses.push(s),
    getPrivateDocument: async () => { throw new Error("firestore down"); },
    send: async () => new Response("secreto", { status: 302, headers: { Location: "https://otro.invalid" } }),
  });
  assert.equal(res302.ok, true);
  assert.equal(res302.notified, false);
  assert.deepEqual(statuses, [302]);

  resetErrorNoticeCache();
  const resThrow = await recordAndAlertError(baseEnv, {
    source: "server", kind: "uncaught", route: "/auth/login", method: "POST", status: 500, errorName: "TypeError",
  }, {
    logEvent: () => {},
    logStatus: s => statuses.push(s),
    send: async () => { throw new Error("url con " + TOKEN); },
  });
  assert.equal(resThrow.ok, true);
  assert.equal(resThrow.notified, false);
  assert.deepEqual(statuses, [302, 0]);
});

test("POST /v1/errors/report aplica origen, límite de pedidos, tamaño y validación estricta", async () => {
  resetErrorNoticeCache();
  const post = (body, { origin = ORIGIN, url = "https://api-staging.elesfit.com.ar/v1/errors/report" } = {}) =>
    new Request(url, {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  // Origen no permitido -> 403
  assert.equal((await handleApiRequest(post({ source: "app", kind: "error" }, { origin: "https://otro.invalid" }), baseEnv)).status, 403);
  // Sin limiter -> 503 (fail closed)
  assert.equal((await handleApiRequest(post({ source: "app", kind: "error" }), { ...baseEnv, EDITION_LIMITER: undefined })).status, 503);
  // Limiter saturado -> 429
  assert.equal((await handleApiRequest(post({ source: "app", kind: "error" }), { ...baseEnv, EDITION_LIMITER: { limit: async () => ({ success: false }) } })).status, 429);
  // URL con query params -> 400
  assert.equal((await handleApiRequest(post({ source: "app", kind: "error" }, { url: "https://api-staging.elesfit.com.ar/v1/errors/report?x=1" }), baseEnv)).status, 400);
  // Campo extra (PII/texto) -> 400
  assert.equal((await handleApiRequest(post({ source: "app", kind: "error", message: "hola" }), baseEnv)).status, 400);

  // Reporte válido -> 202 y aviso en segundo plano por Telegram
  const origFetch = globalThis.fetch;
  const telegramHits = [];
  globalThis.fetch = async (url, init) => {
    telegramHits.push({ url, init, body: JSON.parse(init.body) });
    return new Response(null, { status: 200 });
  };
  try {
    const tasks = [];
    const okRes = await worker.fetch(post({
      source: "panel", kind: "error", route: "/mapa/admin/", errorName: "ReferenceError", file: "admin.js", line: 88,
    }), baseEnv, { waitUntil: p => tasks.push(p) });
    assert.equal(okRes.status, 202);
    await Promise.all(tasks);
    assert.equal(telegramHits.length, 1);
    assert.equal(telegramHits[0].init.redirect, "manual");
    assert.match(telegramHits[0].body.text, /\[panel\]/);
    assert.match(telegramHits[0].body.text, /admin\.js:88/);

    // Error 5xx del servidor también dispara aviso (y no repite en la misma hora).
    const serverTasks = [];
    const req503 = new Request("https://api-staging.elesfit.com.ar/v1/platform/access", {
      method: "GET",
      headers: { Origin: ORIGIN, Authorization: "Bearer " + "a".repeat(120) },
    });
    const res503 = await worker.fetch(req503, { ...baseEnv, EDITION_LIMITER: undefined }, { waitUntil: p => serverTasks.push(p) });
    assert.equal(res503.status, 503);
    await Promise.all(serverTasks);
    assert.equal(telegramHits.length, 2);
    assert.match(telegramHits[1].body.text, /\[server\]/);
    assert.match(telegramHits[1].body.text, /503/);
    assert.match(telegramHits[1].body.text, /GET \/v1\/platform\/access/);

    // Repetición inmediata del mismo 503 no reenvía Telegram.
    const serverTasks2 = [];
    await worker.fetch(req503, { ...baseEnv, EDITION_LIMITER: undefined }, { waitUntil: p => serverTasks2.push(p) });
    await Promise.all(serverTasks2);
    assert.equal(telegramHits.length, 2);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("100 reportes con líneas distintas mandan como mucho 11 mensajes (10 + 1 'Hay más errores') y topan documentos nuevos en errorAlerts entre isolates", async () => {
  resetErrorNoticeCache();
  let clock = Date.parse("2026-12-28T14:00:00Z");
  const docs = new Map();
  let rev = 0;
  const sent = [];

  const deps = {
    now: () => clock,
    logEvent: () => {},
    logStatus: () => {},
    send: async (_url, init) => {
      sent.push(JSON.parse(init.body));
      return new Response(null, { status: 200 });
    },
    getPrivateDocument: async (_env, p) => docs.get(p) || null,
    commitPrivateWrites: async (_env, batch) => {
      for (const w of batch) {
        if (w.mode === "create" && docs.has(w.path)) return { committed: false };
        if (w.mode === "update" && docs.get(w.path)?.updateTime !== w.updateTime) return { committed: false };
      }
      for (const w of batch) {
        const prev = docs.get(w.path)?.fields || {};
        docs.set(w.path, { fields: { ...prev, ...w.fields }, updateTime: `rev-${++rev}` });
      }
      return { committed: true };
    },
    firestoreFields,
  };

  for (let line = 1; line <= 100; line++) {
    // Limpia la caché en memoria en cada reporte para simular 100 conexiones/isolates distintos.
    resetErrorNoticeCache();
    await recordAndAlertError(baseEnv, {
      source: "app",
      kind: "error",
      route: "/mapa/",
      errorName: "TypeError",
      file: "auth-entry.js",
      line,
      status: 0,
    }, deps);
  }

  const errorAlertDocs = [...docs.keys()].filter(k => k.startsWith("errorAlerts/"));
  const budgetDocs = [...docs.keys()].filter(k => k.startsWith("errorAlertBudgets/"));
  assert.equal(errorAlertDocs.length, MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR);
  assert.equal(budgetDocs.length, 1);
  assert.equal(docs.get(budgetDocs[0]).fields.sentCount.integerValue, String(MAX_ERROR_ALERTS_PER_HOUR));
  assert.equal(docs.get(budgetDocs[0]).fields.newDocCount.integerValue, String(MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR));
  assert.equal(docs.get(budgetDocs[0]).fields.overflowNotified.booleanValue, true);

  assert.equal(sent.length, 11);
  assert.equal(sent.filter(m => /Hay más errores/.test(m.text)).length, 1);
  assert.match(sent[10].text, /Hay más errores/);

  // Al cambiar a la hora siguiente se reanudan los avisos con un presupuesto nuevo.
  clock += ERROR_DEDUPE_WINDOW_MS;
  resetErrorNoticeCache();
  const nextHour = await recordAndAlertError(baseEnv, {
    source: "app",
    kind: "error",
    route: "/mapa/",
    errorName: "TypeError",
    file: "auth-entry.js",
    line: 101,
    status: 0,
  }, deps);
  assert.equal(nextHour.notified, true);
  assert.equal(sent.length, 12);
  assert.equal([...docs.keys()].filter(k => k.startsWith("errorAlerts/")).length, 11);
});

test("100 reportes con líneas distintas sin Firestore (respaldo en memoria) mandan como mucho 11 mensajes", async () => {
  resetErrorNoticeCache();
  let clock = Date.parse("2026-12-28T16:00:00Z");
  const sent = [];
  const deps = {
    now: () => clock,
    logEvent: () => {},
    logStatus: () => {},
    send: async (_url, init) => {
      sent.push(JSON.parse(init.body));
      return new Response(null, { status: 200 });
    },
  };

  for (let line = 1; line <= 100; line++) {
    await recordAndAlertError(baseEnv, {
      source: "panel",
      kind: "error",
      route: "/mapa/admin/",
      errorName: "Error",
      file: "admin.js",
      line,
      status: 0,
    }, deps);
  }
  assert.equal(sent.length, 11);
  assert.equal(sent.filter(m => /Hay más errores/.test(m.text)).length, 1);
});

test("dos isolates simultáneos al llegar al tope envían un solo aviso de 'Hay más errores'", async () => {
  resetErrorNoticeCache();
  const clock = Date.parse("2026-12-28T18:00:00Z");
  const hourBucket = Math.floor(clock / ERROR_DEDUPE_WINDOW_MS);
  const budgetPath = `errorAlertBudgets/staging_${hourBucket}`;
  const docs = new Map([
    [budgetPath, {
      fields: firestoreFields({
        env: "staging", hourBucket, sentCount: MAX_ERROR_ALERTS_PER_HOUR,
        newDocCount: MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR, overflowNotified: false, updatedAt: new Date(clock),
      }),
      updateTime: "rev-10",
    }],
  ]);
  let rev = 10;
  const sent = [];
  const deps = {
    now: () => clock,
    logEvent: () => {},
    logStatus: () => {},
    send: async (_url, init) => { sent.push(JSON.parse(init.body)); return new Response(null, { status: 200 }); },
    getPrivateDocument: async (_env, p) => docs.get(p) || null,
    commitPrivateWrites: async (_env, batch) => {
      for (const w of batch) {
        if (w.mode === "create" && docs.has(w.path)) return { committed: false };
        if (w.mode === "update" && docs.get(w.path)?.updateTime !== w.updateTime) return { committed: false };
      }
      for (const w of batch) {
        const prev = docs.get(w.path)?.fields || {};
        docs.set(w.path, { fields: { ...prev, ...w.fields }, updateTime: `rev-${++rev}` });
      }
      return { committed: true };
    },
    firestoreFields,
  };

  await Promise.all([
    recordAndAlertError(baseEnv, { source: "app", kind: "error", route: "/mapa/", errorName: "Error", file: "auth-entry.js", line: 501 }, deps),
    recordAndAlertError(baseEnv, { source: "app", kind: "error", route: "/mapa/", errorName: "Error", file: "auth-entry.js", line: 502 }, deps),
  ]);
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /Hay más errores/);
  assert.equal([...docs.keys()].filter(k => k.startsWith("errorAlerts/")).length, 0);
});
