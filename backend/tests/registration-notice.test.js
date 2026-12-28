import test from "node:test";
import assert from "node:assert/strict";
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
  const result = queueRegistrationNotice(env, {waitUntil: p => { task = p; }}, (url, init) => {
    request = { url, ...init };
    return new Response(null, { status: 200 });
  });
  assert.equal(result, undefined);
  await task;
  assert.equal(request.url, "https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage");
  assert.equal(request.method, "POST");
  assert.equal(request.redirect, "error");
  assert.ok(request.signal instanceof AbortSignal);
  assert.deepEqual(request.headers, { "Content-Type": "application/json" });
  assert.deepEqual(JSON.parse(request.body), {
    chat_id: "1", text: "ELESFIT · PRUEBA · Hay un registro nuevo.", protect_content: true,
  });
});

test("una falla del bot o del contexto no interrumpe el registro ni duplica el envío", async () => {
  let calls = 0;
  for (const fail of [true,false]) {
    let task;
    queueRegistrationNotice(env, {waitUntil: p => { task = p; if (fail) throw Error(); }}, async () => {
      calls++;
      if (fail) throw Error();
      return new Response(null, {status:429});
    });
    await assert.doesNotReject(task);
  }
  assert.equal(calls, 2);
});
