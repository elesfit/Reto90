import { getPrivateDocument, commitPrivateWrites, firestoreFields } from "./firestore-rest.js";

export const ERROR_DEDUPE_WINDOW_MS = 60 * 60 * 1000;
export const MAX_ERROR_ALERTS_PER_HOUR = 10;
export const MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR = 10;
const MAX_ISOLATE_CACHE = 256;

const CLIENT_SOURCES = new Set(["app", "panel"]);
const ALL_SOURCES = new Set(["app", "panel", "server"]);
const CLIENT_KINDS = new Set(["error", "unhandledrejection", "api"]);
const SERVER_KINDS = new Set(["uncaught", "http-5xx"]);
const ALLOWED_METHODS = new Set(["", "GET", "POST", "OPTIONS"]);
const ALLOWED_ERROR_NAMES = new Set([
  "Error", "TypeError", "ReferenceError", "SyntaxError", "RangeError",
  "URIError", "EvalError", "DOMException", "AbortError", "NetworkError",
  "HttpError", "UnknownError",
]);
const ALLOWED_CLIENT_KEYS = new Set(["source", "kind", "route", "errorName", "file", "line", "status"]);

const isolateAlerts = new Map();
const isolateBudgets = new Map();

export function resetErrorNoticeCache() {
  isolateAlerts.clear();
  isolateBudgets.clear();
}

function rememberIsolateAlert(fingerprint, timestampMs) {
  isolateAlerts.delete(fingerprint);
  isolateAlerts.set(fingerprint, timestampMs);
  while (isolateAlerts.size > MAX_ISOLATE_CACHE) {
    const oldest = isolateAlerts.keys().next().value;
    isolateAlerts.delete(oldest);
  }
}

export function sanitizeRoute(raw) {
  if (typeof raw !== "string") return "/unknown";
  let value = raw.trim();
  if (!value) return "/unknown";
  // Nunca conservar origen, query string ni fragmento.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    try { value = new URL(value).pathname; } catch { return "/unknown"; }
  }
  value = value.split(/[?#]/, 1)[0].replace(/\/{2,}/g, "/");
  if (!value.startsWith("/")) value = "/" + value;
  if (value.length > 80 || value.includes("..") || value.includes("@") || value.includes("%")) return "/unknown";
  if (!/^\/[A-Za-z0-9/_.-]{0,79}$/.test(value)) return "/unknown";
  return value;
}

export function sanitizeFile(raw) {
  if (typeof raw !== "string" || !raw.trim()) return "";
  const clean = raw.trim().split(/[?#]/, 1)[0];
  const base = clean.split("/").pop() || "";
  if (!/^[A-Za-z0-9._-]{1,40}\.m?js$/.test(base)) return "";
  return base;
}

function sanitizeLine(raw) {
  if (raw === undefined || raw === null || raw === "") return 0;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw > 99999) return 0;
  return raw;
}

function sanitizeStatus(raw) {
  if (raw === undefined || raw === null || raw === 0) return 0;
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 500 || raw > 599) return 0;
  return raw;
}

export function sanitizeErrorName(raw) {
  return typeof raw === "string" && ALLOWED_ERROR_NAMES.has(raw) ? raw : "UnknownError";
}

export function validateClientErrorPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid error report");
  }
  for (const key of Object.keys(body)) {
    if (!ALLOWED_CLIENT_KEYS.has(key)) throw new Error("Invalid error report");
  }
  if (!CLIENT_SOURCES.has(body.source) || !CLIENT_KINDS.has(body.kind)) {
    throw new Error("Invalid error report");
  }
  if (body.route !== undefined && (typeof body.route !== "string" || body.route.includes("?") || body.route.includes("#") || body.route.length > 80)) {
    throw new Error("Invalid error report");
  }
  if (body.file !== undefined && typeof body.file !== "string") {
    throw new Error("Invalid error report");
  }
  if (body.line !== undefined && (!Number.isInteger(body.line) || body.line < 0 || body.line > 99999)) {
    throw new Error("Invalid error report");
  }
  if (body.status !== undefined && body.status !== 0 && (!Number.isInteger(body.status) || body.status < 500 || body.status > 599)) {
    throw new Error("Invalid error report");
  }
  return Object.freeze({
    source: body.source,
    kind: body.kind,
    route: sanitizeRoute(body.route || "/"),
    method: "",
    errorName: sanitizeErrorName(body.errorName),
    file: sanitizeFile(body.file),
    line: sanitizeLine(body.line),
    status: sanitizeStatus(body.status),
  });
}

export function buildServerErrorEvent({ kind = "uncaught", route = "/", method = "", status = 500, errorName = "Error" } = {}) {
  return Object.freeze({
    source: "server",
    kind: SERVER_KINDS.has(kind) ? kind : "uncaught",
    route: sanitizeRoute(route),
    method: ALLOWED_METHODS.has(method) ? method : "",
    errorName: sanitizeErrorName(errorName),
    file: "",
    line: 0,
    status: Number.isInteger(status) && status >= 500 && status <= 599 ? status : 500,
  });
}

function normalizeEvent(raw) {
  if (!raw || typeof raw !== "object" || !ALL_SOURCES.has(raw.source)) {
    return buildServerErrorEvent({});
  }
  if (raw.source === "server") return buildServerErrorEvent(raw);
  return Object.freeze({
    source: raw.source,
    kind: CLIENT_KINDS.has(raw.kind) ? raw.kind : "error",
    route: sanitizeRoute(raw.route),
    method: "",
    errorName: sanitizeErrorName(raw.errorName),
    file: sanitizeFile(raw.file),
    line: sanitizeLine(raw.line),
    status: sanitizeStatus(raw.status),
  });
}

export async function errorFingerprint(envTag, event) {
  const canonical = [
    envTag, event.source, event.kind, event.method,
    event.route, event.errorName, event.file, event.line, event.status,
  ].join("|");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export function formatErrorAlertText(envTag, event) {
  const prefix = envTag === "staging" ? "ELESFIT · PRUEBA · Error" : "ELESFIT · Error";
  const lines = [
    `${prefix} [${event.source}]`,
    `Tipo: ${event.kind} · ${event.errorName}${event.status ? ` · ${event.status}` : ""}`,
    `Ruta: ${event.method ? `${event.method} ` : ""}${event.route}`,
  ];
  if (event.file) {
    lines.push(`Archivo: ${event.file}${event.line ? `:${event.line}` : ""}`);
  }
  return lines.join("\n");
}

export function formatOverflowAlertText(envTag) {
  const prefix = envTag === "staging" ? "ELESFIT · PRUEBA · Aviso de errores" : "ELESFIT · Aviso de errores";
  return `${prefix}\nHay más errores. Se alcanzó el tope de avisos por hora; silencio hasta la próxima hora.`;
}

function validTelegramConfig(env) {
  const token = env?.TELEGRAM_BOT_TOKEN;
  const chat = env?.TELEGRAM_CHAT_ID;
  if (typeof token !== "string" || !/^\d{1,16}:[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  if (typeof chat !== "string" || !/^[1-9]\d{0,15}$/.test(chat)) return null;
  return { token, chat };
}

function hasFirestoreConfig(env) {
  return typeof env?.FIREBASE_SERVICE_ACCOUNT_JSON === "string" && env.FIREBASE_SERVICE_ACCOUNT_JSON.length > 20;
}

function getLocalBudget(envTag, hourBucket) {
  const current = isolateBudgets.get(envTag);
  if (current && current.hourBucket === hourBucket) return current;
  const fresh = { hourBucket, sentCount: 0, newDocCount: 0, overflowNotified: false };
  isolateBudgets.set(envTag, fresh);
  return fresh;
}

function syncLocalBudget(envTag, hourBucket, state) {
  isolateBudgets.set(envTag, {
    hourBucket,
    sentCount: state.sentCount,
    newDocCount: state.newDocCount,
    overflowNotified: state.overflowNotified,
  });
}

async function sendTelegramText(env, text, d) {
  const telegram = validTelegramConfig(env);
  if (!telegram) return false;
  try {
    const res = await d.send(`https://api.telegram.org/bot${telegram.token}/sendMessage`, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: telegram.chat,
        text,
        protect_content: true,
      }),
    });
    const status = typeof res?.status === "number" ? res.status : 0;
    await res?.body?.cancel?.();
    if (status < 200 || status >= 300) {
      try { d.logStatus(status); } catch {}
      return false;
    }
    return true;
  } catch {
    try { d.logStatus(0); } catch {}
    return false;
  }
}

const defaultDeps = {
  send: (...args) => fetch(...args),
  now: () => Date.now(),
  getPrivateDocument,
  commitPrivateWrites,
  firestoreFields,
  logEvent: event => console.error("error-event", JSON.stringify(event)),
  logStatus: status => console.warn("telegram-error-notice", status),
};

export async function recordAndAlertError(env, rawEvent, deps = {}) {
  const d = { ...defaultDeps, ...deps };
  const envTag = env?.ELESFIT_ENVIRONMENT === "staging" ? "staging" : "production";
  const event = normalizeEvent(rawEvent);
  const nowMs = d.now();
  const hourBucket = Math.floor(nowMs / ERROR_DEDUPE_WINDOW_MS);
  const fingerprint = await errorFingerprint(envTag, event);

  try { d.logEvent({ env: envTag, fingerprint, ...event }); } catch {}

  const cachedAt = isolateAlerts.get(fingerprint);
  if (cachedAt !== undefined && nowMs - cachedAt < ERROR_DEDUPE_WINDOW_MS) {
    return { ok: true, fingerprint, notified: false, deduplicated: true, throttled: false };
  }

  const cachedBudget = isolateBudgets.get(envTag);
  if (cachedBudget && cachedBudget.hourBucket === hourBucket && cachedBudget.overflowNotified) {
    return { ok: true, fingerprint, notified: false, deduplicated: false, throttled: true };
  }

  let decision = "skip";
  let fallbackMemory = false;
  const useFirestore = hasFirestoreConfig(env) || deps.getPrivateDocument !== undefined;

  if (useFirestore) {
    const budgetPath = `errorAlertBudgets/${envTag}_${hourBucket}`;
    const docPath = `errorAlerts/${fingerprint}`;
    const nowDate = new Date(nowMs);
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const budgetDoc = await d.getPrivateDocument(env, budgetPath);
        const sentCount = Number(budgetDoc?.fields?.sentCount?.integerValue || 0) || 0;
        const newDocCount = Number(budgetDoc?.fields?.newDocCount?.integerValue || 0) || 0;
        const overflowNotified = budgetDoc?.fields?.overflowNotified?.booleanValue === true;

        syncLocalBudget(envTag, hourBucket, { sentCount, newDocCount, overflowNotified });
        if (overflowNotified) {
          return { ok: true, fingerprint, notified: false, deduplicated: false, throttled: true };
        }

        const existing = await d.getPrivateDocument(env, docPath);
        const lastAlertMs = Date.parse(existing?.fields?.lastAlertAt?.timestampValue || "");
        const prevCount = Number(existing?.fields?.count?.integerValue || 0) || 0;

        if (Number.isFinite(lastAlertMs) && nowMs - lastAlertMs < ERROR_DEDUPE_WINDOW_MS) {
          rememberIsolateAlert(fingerprint, lastAlertMs);
          try {
            await d.commitPrivateWrites(env, [{
              mode: "update",
              path: docPath,
              updateTime: existing.updateTime,
              fields: d.firestoreFields({ count: prevCount + 1, lastSeenAt: nowDate }),
            }]);
          } catch {}
          return { ok: true, fingerprint, notified: false, deduplicated: true, throttled: false };
        }

        const budgetFull = sentCount >= MAX_ERROR_ALERTS_PER_HOUR;
        const newDocCapFull = !existing && newDocCount >= MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR;

        if (budgetFull || newDocCapFull) {
          const overflowFields = d.firestoreFields({
            env: envTag,
            hourBucket,
            sentCount,
            newDocCount,
            overflowNotified: true,
            updatedAt: nowDate,
          });
          const budgetWrite = budgetDoc
            ? { mode: "update", path: budgetPath, updateTime: budgetDoc.updateTime, fields: overflowFields }
            : { mode: "create", path: budgetPath, fields: overflowFields };
          const commit = await d.commitPrivateWrites(env, [budgetWrite]);
          if (commit?.committed === true) {
            syncLocalBudget(envTag, hourBucket, { sentCount, newDocCount, overflowNotified: true });
            decision = "overflow";
            break;
          }
          continue;
        }

        const firstSeenRaw = existing?.fields?.firstSeenAt?.timestampValue;
        const firstSeenDate = firstSeenRaw && Number.isFinite(Date.parse(firstSeenRaw)) ? new Date(firstSeenRaw) : nowDate;
        const errorFields = d.firestoreFields({
          env: envTag,
          source: event.source,
          kind: event.kind,
          route: event.route,
          method: event.method,
          errorName: event.errorName,
          file: event.file,
          line: event.line,
          status: event.status,
          count: prevCount + 1,
          firstSeenAt: firstSeenDate,
          lastSeenAt: nowDate,
          lastAlertAt: nowDate,
        });
        const errorWrite = existing
          ? { mode: "update", path: docPath, updateTime: existing.updateTime, fields: errorFields }
          : { mode: "create", path: docPath, fields: errorFields };

        const nextSentCount = sentCount + 1;
        const nextNewDocCount = newDocCount + (existing ? 0 : 1);
        const budgetFields = d.firestoreFields({
          env: envTag,
          hourBucket,
          sentCount: nextSentCount,
          newDocCount: nextNewDocCount,
          overflowNotified: false,
          updatedAt: nowDate,
        });
        const budgetWrite = budgetDoc
          ? { mode: "update", path: budgetPath, updateTime: budgetDoc.updateTime, fields: budgetFields }
          : { mode: "create", path: budgetPath, fields: budgetFields };

        const commit = await d.commitPrivateWrites(env, [errorWrite, budgetWrite]);
        if (commit?.committed === true) {
          syncLocalBudget(envTag, hourBucket, {
            sentCount: nextSentCount,
            newDocCount: nextNewDocCount,
            overflowNotified: false,
          });
          rememberIsolateAlert(fingerprint, nowMs);
          decision = "alert";
          break;
        }
      }
      if (decision === "skip") {
        // Contención concurrente: otro isolate ya actualizó el estado de esta ventana.
        return { ok: true, fingerprint, notified: false, deduplicated: true, throttled: false };
      }
    } catch {
      // Si Firestore falla, aplicamos el mismo tope horario en memoria para no perder el aviso ni inundar Telegram.
      fallbackMemory = true;
    }
  }

  if (!useFirestore || fallbackMemory) {
    const localBudget = getLocalBudget(envTag, hourBucket);
    if (localBudget.overflowNotified) {
      return { ok: true, fingerprint, notified: false, deduplicated: false, throttled: true };
    }
    if (localBudget.sentCount >= MAX_ERROR_ALERTS_PER_HOUR || localBudget.newDocCount >= MAX_NEW_ERROR_ALERT_DOCS_PER_HOUR) {
      localBudget.overflowNotified = true;
      decision = "overflow";
    } else {
      localBudget.sentCount += 1;
      localBudget.newDocCount += 1;
      rememberIsolateAlert(fingerprint, nowMs);
      decision = "alert";
    }
  }

  if (decision === "overflow") {
    const notified = await sendTelegramText(env, formatOverflowAlertText(envTag), d);
    return { ok: true, fingerprint, notified, deduplicated: false, throttled: true, overflowNotice: true };
  }

  const notified = await sendTelegramText(env, formatErrorAlertText(envTag, event), d);
  return { ok: true, fingerprint, notified, deduplicated: false, throttled: false };
}

export function queueErrorAlert(env, ctx, rawEvent, deps) {
  if (typeof ctx?.waitUntil !== "function") return;
  try {
    ctx.waitUntil(recordAndAlertError(env, rawEvent, deps).catch(() => {}));
  } catch {}
}
