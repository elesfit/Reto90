import { deploymentOf, productionOpen } from "./deployment.js";

function defaultLog(status) {
  console.warn("telegram-notice", status);
}

// El aviso es opcional. No recibe la solicitud, la respuesta ni datos del alumno.
export function queueRegistrationNotice(env, ctx, send = fetch, log = defaultLog) {
  if (!productionOpen(env, "registrationNotice") ||
      typeof ctx?.waitUntil !== "function") return;
  const token = env.TELEGRAM_BOT_TOKEN;
  const chat = env.TELEGRAM_CHAT_ID;
  // Solo chat privado. No aceptar grupos, canales, alias ni partes de una URL.
  if (typeof token !== "string" || !/^\d{1,16}:[A-Za-z0-9_-]{20,100}$/.test(token) ||
      typeof chat !== "string" || !/^[1-9]\d{0,15}$/.test(chat)) return;

  async function notify() {
    try {
      const result = await send(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST", redirect: "manual", signal: AbortSignal.timeout(4000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chat, text: `ELESFIT · ${deploymentOf(env) === "staging" ? "PRUEBA · " : ""}Hay un registro nuevo.`, protect_content: true }),
      });
      const status = typeof result?.status === "number" ? result.status : 0;
      await result?.body?.cancel?.();
      if (status < 200 || status >= 300) {
        try { log(status); } catch {}
      }
    } catch {
      // No registrar el error ni la URL (incluye el secreto). El alta ya se confirmó.
      try { log(0); } catch {}
    }
  }
  try { ctx.waitUntil(notify()); } catch { /* El aviso nunca condiciona el alta. */ }
}
