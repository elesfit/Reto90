import test from "node:test";
import assert from "node:assert/strict";
import {
  BETA_CONTINUE_URL,
  BETA_WELCOME_LEAD,
  BETA_WELCOME_BODY,
  BETA_CONSENT_TEXT,
  BETA_ENDED_TEXT,
  computeBetaDaysLeft,
  betaBannerText,
  betaReminderCopy,
  betaEndedMarkup,
} from "../ui/beta.js";
import { validatePlatformAccess } from "../platform-access.js";

test("textos aprobados de la beta coinciden exactamente con el pedido de Leandro", () => {
  assert.equal(BETA_WELCOME_LEAD, "Estás probando la app antes que nadie.");
  assert.equal(
    BETA_WELCOME_BODY,
    "La usás completa y gratis hasta el 31 de enero. El 1 de febrero arranca el reto y todos empiezan de cero: tu avance, tus medallas y tus publicaciones de esta prueba se borran. Para seguir, inscribite antes del 31 de enero.",
  );
  assert.equal(
    BETA_CONSENT_TEXT,
    "Permito que ELESFIT comparta en sus redes lo que publique en la comunidad durante esta prueba. Puedo retirar el permiso cuando quiera.",
  );
  assert.equal(
    BETA_ENDED_TEXT,
    "La prueba terminó. ¡Gracias por ser de los primeros! El reto arranca el 1 de febrero.",
  );
  assert.equal(BETA_CONTINUE_URL, "https://elesfit.com.ar/Reto90/");
});

test("cuenta regresiva en Hoy y avisos a 7, 3 y 1 días usan la hora del servidor en AR", () => {
  const cutoff = "2027-02-01T03:00:00.000Z";
  assert.equal(computeBetaDaysLeft(cutoff, Date.parse("2027-01-24T12:00:00-03:00")), 7);
  assert.equal(computeBetaDaysLeft(cutoff, Date.parse("2027-01-28T12:00:00-03:00")), 3);
  assert.equal(computeBetaDaysLeft(cutoff, Date.parse("2027-01-30T12:00:00-03:00")), 1);
  assert.equal(computeBetaDaysLeft(cutoff, Date.parse("2027-01-31T23:59:59-03:00")), 0);
  assert.equal(betaBannerText(7), "Prueba gratis · te quedan 7 días");
  assert.equal(betaBannerText(1), "Prueba gratis · te queda 1 día");
  assert.equal(betaBannerText(0), "Prueba gratis · hoy es el último día");

  assert.deepEqual(betaReminderCopy(7), {
    lead: "Tu prueba termina en 7 días.",
    body: "El 1 de febrero todos arrancan de cero. Si querés seguir, asegurá tu lugar.",
  });
  assert.deepEqual(betaReminderCopy(3), {
    lead: "Tu prueba termina en 3 días.",
    body: "El 1 de febrero todos arrancan de cero. Si querés seguir, asegurá tu lugar.",
  });
  assert.deepEqual(betaReminderCopy(1), {
    lead: "Tu prueba termina mañana.",
    body: "El 1 de febrero todos arrancan de cero. Si querés seguir, asegurá tu lugar.",
  });
  assert.equal(betaReminderCopy(5), null);
  assert.equal(betaReminderCopy(0), null);
});

test("pantalla de fin de prueba incluye Quiero seguir y Escribir a Leandro", () => {
  const html = betaEndedMarkup({ whatsappUrl: "https://wa.me/5491169128457" });
  assert.match(html, /La prueba terminó\. ¡Gracias por ser de los primeros! El reto arranca el 1 de febrero\./);
  assert.match(html, /https:\/\/elesfit\.com\.ar\/Reto90\//);
  assert.match(html, /Quiero seguir/);
  assert.match(html, /Escribir a Leandro/);
  assert.match(html, /https:\/\/wa\.me\/5491169128457/);
});

test("validatePlatformAccess acepta beta activa y beta-ended y rechaza inconsistencias", () => {
  const ended = validatePlatformAccess({
    ok: true,
    serverNow: "2027-02-01T03:00:00.000Z",
    modules: {
      reto90: {
        editionId: "ELESFIT_90",
        state: "beta-ended",
        groupId: "ene27",
        startAt: "2027-01-11T03:00:00.000Z",
        endAt: "2027-04-11T03:00:00.000Z",
        beta: { active: false, ended: true, endsAt: "2027-02-01T03:00:00.000Z", daysLeft: 0 },
      },
      coaching: { state: "development", allowed: false },
    },
  });
  assert.equal(ended.reto.state, "beta-ended");
  assert.throws(() => validatePlatformAccess({
    ok: true,
    serverNow: "2027-02-01T02:59:59.000Z",
    modules: {
      reto90: {
        editionId: "ELESFIT_90",
        state: "beta-ended",
        beta: { active: false, ended: true, endsAt: "2027-02-01T03:00:00.000Z", daysLeft: 0 },
      },
      coaching: { state: "development", allowed: false },
    },
  }));
});
