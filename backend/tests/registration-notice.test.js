import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { queueRegistrationNotice } from "../lib/registration-notice.js";

const env = {
  ELESFIT_ENVIRONMENT: "staging", FIREBASE_PROJECT_ID: "elesfit-90-staging",
  TELEGRAM_BOT_TOKEN: "1:" + "x".repeat(30), TELEGRAM_CHAT_ID: "1",
};

test("sin ambos secretos válidos, chat privado y entorno de prueba no hay envío", () => {
  let calls = 0;
  const hit = () => { calls++; };
  for (const override of [
    { TELEGRAM_BOT_TOKEN: undefined }, { TELEGRAM_CHAT_ID: undefined },
    { TELEGRAM_CHAT_ID: "-1" }, { TELEGRAM_BOT_TOKEN: env.TELEGRAM_BOT_TOKEN + "/" },
    { ELESFIT_ENVIRONMENT: "production" }, { FIREBASE_PROJECT_ID: "otro" },
  ]) queueRegistrationNotice({ ...env, ...override }, {waitUntil: hit}, hit);
  queueRegistrationNotice(env, undefined, hit);
  assert.equal(calls, 0);
});

test("el aviso va en segundo plano con texto fijo, sin reenviar headers, datos ni seguir redirecciones", async () => {
  let task, request;
  const logged = [];
  const result = queueRegistrationNotice(env, {waitUntil: p => { task = p; }}, (url, init) => {
    request = { url, ...init };
    return new Response(null, { status: 200 });
  }, status => logged.push(status));
  assert.equal(result, undefined);
  await task;
  assert.equal(request.url, "https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage");
  assert.equal(request.method, "POST");
  assert.equal(request.redirect, "manual");
  assert.ok(request.signal instanceof AbortSignal);
  assert.deepEqual(request.headers, { "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(request.body), {
    chat_id: "1", text: "ELESFIT · PRUEBA · Hay un registro nuevo.", protect_content: true,
  });
  assert.deepEqual(logged, []);
});

test("una falla o redirección del bot no interrumpe el registro y registra solo el código de estado", async () => {
  const logged = [];
  let calls = 0;
  for (const outcome of ["throw", 302, 429, 500]) {
    let task;
    queueRegistrationNotice(env, {waitUntil: p => { task = p; if (outcome === "throw") throw Error("waitUntil"); }}, async () => {
      calls++;
      if (outcome === "throw") throw Error("secret-in-error:" + env.TELEGRAM_BOT_TOKEN);
      return new Response("body-con-detalle", {
        status: outcome,
        headers: outcome === 302 ? { Location: "https://otro.invalid" } : {},
      });
    }, status => logged.push(status));
    await assert.doesNotReject(task);
  }
  assert.equal(calls, 4);
  assert.deepEqual(logged, [0, 302, 429, 500]);
});

test("el registro por defecto solo emite el código de estado y nunca el secreto ni el cuerpo", async () => {
  const originalWarn = console.warn;
  const entries = [];
  console.warn = (...args) => entries.push(args);
  try {
    let task;
    queueRegistrationNotice(env, { waitUntil: p => { task = p; } }, async () => new Response("detalle-privado", { status: 302, headers: { Location: "https://otro.invalid" } }));
    await task;
  } finally {
    console.warn = originalWarn;
  }
  assert.deepEqual(entries, [["telegram-notice", 302]]);
  const serialized = JSON.stringify(entries);
  assert.equal(serialized.includes(env.TELEGRAM_BOT_TOKEN), false);
  assert.equal(serialized.includes("detalle-privado"), false);
  assert.equal(serialized.includes("api.telegram.org"), false);
});

async function listBackendSourceFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "tests" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listBackendSourceFiles(full));
    else if (/\.(?:m?js)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('ningún archivo de producción en backend usa redirect:"error" (Cloudflare Workers no lo admite)', async () => {
  const backendRoot = fileURLToPath(new URL("..", import.meta.url));
  const files = await listBackendSourceFiles(backendRoot);
  assert.ok(files.length > 0);
  const offenders = [];
  for (const file of files) {
    const source = await readFile(file, "utf8");
    if (/\bredirect\s*:\s*["'`]error["'`]/.test(source)) {
      offenders.push(path.relative(backendRoot, file));
    }
  }
  assert.deepEqual(offenders, []);
});
