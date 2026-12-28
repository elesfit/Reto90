// Reporte mínimo de fallos de la app y el panel.
// Nunca envía usuario, correo, IP, datos cargados, parámetros de URL ni textos escritos por personas.
const ALLOWED_API_HOSTS = new Set(["api.elesfit.com.ar", "api-staging.elesfit.com.ar"]);
const ALLOWED_SOURCES = new Set(["app", "panel"]);
const ALLOWED_KINDS = new Set(["error", "unhandledrejection", "api"]);
const ALLOWED_ERROR_NAMES = new Set([
  "Error", "TypeError", "ReferenceError", "SyntaxError", "RangeError",
  "URIError", "EvalError", "DOMException", "AbortError", "NetworkError",
  "HttpError", "UnknownError",
]);
const DEDUPE_MS = 60 * 60 * 1000;
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 5;

function normalizeBase(apiBase) {
  try {
    const url = new URL(apiBase);
    if (url.protocol !== "https:" || !ALLOWED_API_HOSTS.has(url.hostname) || url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function sanitizeClientRoute(pathname) {
  if (typeof pathname !== "string") return "/unknown";
  const clean = pathname.split(/[?#]/, 1)[0].replace(/\/{2,}/g, "/").trim();
  if (!clean || clean.length > 80 || clean.includes("..") || clean.includes("@") || clean.includes("%")) return "/unknown";
  const withSlash = clean.startsWith("/") ? clean : `/${clean}`;
  return /^\/[A-Za-z0-9/_.-]{0,79}$/.test(withSlash) ? withSlash : "/unknown";
}

export function sanitizeClientFile(filename, origin) {
  if (typeof filename !== "string" || !filename) return "";
  try {
    const parsed = new URL(filename, origin || "https://elesfit.com.ar");
    if (origin && parsed.origin !== origin) return "";
    const base = parsed.pathname.split("/").pop() || "";
    return /^[A-Za-z0-9._-]{1,40}\.m?js$/.test(base) ? base : "";
  } catch {
    return "";
  }
}

export function sanitizeClientErrorName(name) {
  return typeof name === "string" && ALLOWED_ERROR_NAMES.has(name) ? name : "UnknownError";
}

export function createErrorReporter({
  source,
  apiBase,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  locationRef = globalThis.location,
} = {}) {
  const base = normalizeBase(apiBase);
  const safeSource = ALLOWED_SOURCES.has(source) ? source : null;
  const seen = new Map();
  let recent = [];
  let inFlight = false;

  function report({ kind = "error", errorName, file = "", line = 0, status = 0 } = {}) {
    if (!base || !safeSource || typeof fetchImpl !== "function" || inFlight) return false;
    try {
      const safeKind = ALLOWED_KINDS.has(kind) ? kind : "error";
      const safeRoute = sanitizeClientRoute(locationRef?.pathname || "/");
      const safeName = sanitizeClientErrorName(errorName);
      const safeFile = sanitizeClientFile(file, locationRef?.origin);
      const safeLine = Number.isInteger(line) && line >= 0 && line <= 99999 ? line : 0;
      const safeStatus = Number.isInteger(status) && status >= 500 && status <= 599 ? status : 0;

      const key = `${safeSource}|${safeKind}|${safeRoute}|${safeName}|${safeFile}|${safeLine}|${safeStatus}`;
      const ts = now();
      const prev = seen.get(key);
      if (prev !== undefined && ts - prev < DEDUPE_MS) return false;

      recent = recent.filter(t => ts - t < WINDOW_MS);
      if (recent.length >= MAX_PER_WINDOW) return false;

      seen.set(key, ts);
      if (seen.size > 128) seen.delete(seen.keys().next().value);
      recent.push(ts);

      const payload = {
        source: safeSource,
        kind: safeKind,
        route: safeRoute,
        errorName: safeName,
        file: safeFile,
        line: safeLine,
        status: safeStatus,
      };
      inFlight = true;
      try {
        Promise.resolve(fetchImpl(`${base}/v1/errors/report`, {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          cache: "no-store",
          redirect: "manual",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })).catch(() => {});
      } finally {
        inFlight = false;
      }
      return true;
    } catch {
      inFlight = false;
      return false;
    }
  }

  return Object.freeze({ report });
}

export function installErrorReporter({
  source,
  apiBase,
  target = globalThis,
  fetchImpl = globalThis.fetch,
  now = () => Date.now(),
  locationRef = globalThis.location,
} = {}) {
  const reporter = createErrorReporter({ source, apiBase, fetchImpl, now, locationRef });
  if (!target || typeof target.addEventListener !== "function") return reporter;

  const onError = (event) => {
    try {
      reporter.report({
        kind: "error",
        errorName: event?.error?.name || "Error",
        file: event?.filename || "",
        line: typeof event?.lineno === "number" ? event.lineno : 0,
      });
    } catch {}
  };
  const onRejection = (event) => {
    try {
      const reason = event?.reason;
      reporter.report({
        kind: "unhandledrejection",
        errorName: reason && typeof reason === "object" ? reason.name : "UnknownError",
      });
    } catch {}
  };

  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onRejection);
  return Object.freeze({
    report: reporter.report,
    uninstall() {
      target.removeEventListener("error", onError);
      target.removeEventListener("unhandledrejection", onRejection);
    },
  });
}
