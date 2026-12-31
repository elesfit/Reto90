import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const mfMod = createRequire(import.meta.url)("miniflare");
const { Miniflare, convertV4MiniflareOptions } = mfMod;
const deploymentSource = await readFile(new URL("../lib/deployment.js", import.meta.url), "utf8");
const noticeSource = await readFile(new URL("../lib/registration-notice.js", import.meta.url), "utf8");

const TOKEN = "1:" + "x".repeat(30);
const CHAT_ID = "1";

const harnessScript = `
import { queueRegistrationNotice } from "./registration-notice.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/check-redirect-error") {
      try {
        await fetch("https://api.telegram.org/ping", { redirect: "error" });
        return Response.json({ rejected: false });
      } catch (err) {
        return Response.json({ rejected: true, name: err?.name || "" });
      }
    }
    const logged = [];
    const pending = [];
    queueRegistrationNotice(env, { waitUntil: p => pending.push(p) }, fetch, status => logged.push(status));
    await Promise.all(pending);
    return Response.json({ ok: true, logged });
  },
};
`;

test("workerd rechaza redirect:\"error\" y ejecuta queueRegistrationNotice con redirect:\"manual\" sin seguir redirecciones", async () => {
  const outboundCalls = [];
  let nextResponse = () => new Response(JSON.stringify({ ok: true }), { status: 200 });

  const v4Opts = {
    compatibilityDate: "2026-12-01",
    modules: [
      { type: "ESModule", path: "index.js", contents: harnessScript },
      { type: "ESModule", path: "registration-notice.js", contents: noticeSource },
      { type: "ESModule", path: "deployment.js", contents: deploymentSource },
    ],
    bindings: {
      ELESFIT_ENVIRONMENT: "staging",
      FIREBASE_PROJECT_ID: "elesfit-90-staging",
      TELEGRAM_BOT_TOKEN: TOKEN,
      TELEGRAM_CHAT_ID: CHAT_ID,
    },
    outboundService: async (request) => {
      const bodyText = await request.text();
      outboundCalls.push({
        url: request.url,
        method: request.method,
        contentType: request.headers.get("content-type"),
        body: bodyText,
      });
      return nextResponse();
    },
  };
  const mf = new Miniflare(typeof convertV4MiniflareOptions === "function" ? convertV4MiniflareOptions(v4Opts) : v4Opts);

  try {
    // 1) Confirmamos que workerd real rechaza redirect:"error".
    const checkRes = await mf.dispatchFetch("https://api-staging.elesfit.com.ar/check-redirect-error");
    assert.equal(checkRes.status, 200);
    const checkData = await checkRes.json();
    assert.equal(checkData.rejected, true);
    assert.equal(outboundCalls.length, 0);

    // 2) Éxito 200 en workerd real: envía el aviso fijo sin registrar fallos.
    const okRes = await mf.dispatchFetch("https://api-staging.elesfit.com.ar/trigger");
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { ok: true, logged: [] });
    assert.equal(outboundCalls.length, 1);
    assert.equal(outboundCalls[0].url, `https://api.telegram.org/bot${TOKEN}/sendMessage`);
    assert.equal(outboundCalls[0].method, "POST");
    assert.equal(outboundCalls[0].contentType, "application/json");
    assert.deepEqual(JSON.parse(outboundCalls[0].body), {
      chat_id: CHAT_ID,
      text: "ELESFIT · PRUEBA · Hay un registro nuevo.",
      protect_content: true,
    });

    // 3) Redirección 302 en workerd real: NO sigue la redirección y registra solo 302.
    nextResponse = () => new Response("no-seguir", {
      status: 302,
      headers: { Location: "https://otro.invalid/redirect" },
    });
    const redirRes = await mf.dispatchFetch("https://api-staging.elesfit.com.ar/trigger");
    assert.equal(redirRes.status, 200);
    assert.deepEqual(await redirRes.json(), { ok: true, logged: [302] });
    assert.equal(outboundCalls.length, 2, "no debe seguir redirecciones 3xx");

    // 4) Error 429 en workerd real: registra solo 429.
    nextResponse = () => new Response("detalle-interno-telegram", { status: 429 });
    const limitRes = await mf.dispatchFetch("https://api-staging.elesfit.com.ar/trigger");
    assert.equal(limitRes.status, 200);
    assert.deepEqual(await limitRes.json(), { ok: true, logged: [429] });
    assert.equal(outboundCalls.length, 3);
  } finally {
    await mf.dispose();
  }
});
