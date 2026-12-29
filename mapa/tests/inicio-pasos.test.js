import test from "node:test";
import assert from "node:assert/strict";
import {
  START_METRICS_PRIVACY_TEXT,
  STEPS_SCREENSHOT_MISSING,
  STEPS_SCREENSHOT_LOADED,
  STEPS_APP_RECOMMENDATION,
  BACKUP_OFFER_PRIMARY,
  BACKUP_OFFER_LATER,
  BACKUP_RESTORE_TITLE,
  BACKUP_RESTORE_PRIMARY,
  BACKUP_RESTORE_EMPTY,
  BACKUP_LOCAL_ONLY_NOTE,
  BACKUP_REMIND_INTERVAL_MS,
  parseStartMetricInput,
  buildStartMetricsFields,
  applyStartMetrics,
  stepScreenshotState,
  manualStepScreenshotMarkup,
  shouldShowBackupOffer,
} from "../ui/inicio-pasos.js";
import { createAccountBackup } from "../data/account-backup.js";

test("4.1 Tu punto de partida conserva el texto aprobado, los campos de TESTS y los límites 0,1–500", () => {
  assert.equal(
    START_METRICS_PRIVACY_TEXT,
    "Es opcional y privado. Sirve para ver tu cambio. No se muestra en la comunidad ni en el ranking."
  );
  const tests = [
    ["peso", "Peso", "kg"],
    ["cin", "Cintura", "cm"],
    ["cad", "Cadera", "cm"],
    ["flex", "Flexiones máximas", "reps"],
  ];
  const fields = buildStartMetricsFields(tests);
  assert.deepEqual(fields, [
    { key: "peso", label: "Peso", unit: "kg" },
    { key: "cin", label: "Cintura", unit: "cm" },
    { key: "cad", label: "Cadera", unit: "cm" },
  ]);
  assert.deepEqual(parseStartMetricInput(""), { ok: true, value: "" });
  assert.deepEqual(parseStartMetricInput("74,50"), { ok: true, value: "74.5" });
  assert.equal(parseStartMetricInput("0").ok, false);
  assert.equal(parseStartMetricInput("500.1").ok, false);
  assert.equal(parseStartMetricInput("-5").ok, false);
  assert.equal(parseStartMetricInput("abc").ok, false);

  const state = { c: {} };
  const filled = applyStartMetrics(state, { goal: "muscle", peso: "74.5", cin: "86", cad: "" });
  assert.equal(filled, true);
  assert.equal(state.goal, "muscle");
  assert.deepEqual(state.c[1], { peso: "74.5", cin: "86" });
});

test("4.2 pasos a mano pide captura sin sensor, la oculta con sensor nativo y nunca dice verificado", () => {
  assert.equal(STEPS_SCREENSHOT_MISSING, "Falta tu captura");
  assert.equal(STEPS_SCREENSHOT_LOADED, "Captura cargada");
  assert.equal(
    STEPS_APP_RECOMMENDATION,
    "Podés usar la app que ya trae tu celular: Salud en iPhone, Samsung Health en Samsung o Google Fit en otros Android. Más adelante vamos a sumar la conexión automática."
  );

  // Android con sensor nativo: sigue automático y no pide captura
  assert.deepEqual(
    stepScreenshotState({ hasNativeSensor: true, hasScreenshot: false, weekSteps: [8000, 0, 0, 0, 0, 0, 0] }),
    { needed: false, loaded: false, label: "", hasSteps: false }
  );
  assert.equal(
    manualStepScreenshotMarkup({ weekNumber: 1, weekStateValue: "open", hasNativeSensor: true, hasScreenshot: false, weekSteps: [8000, 0, 0, 0, 0, 0, 0] }),
    ""
  );

  // iPhone / Android sin sensor: muestra Falta tu captura / Captura cargada y recomendación aprobada
  const missingHtml = manualStepScreenshotMarkup({
    weekNumber: 2,
    weekStateValue: "open",
    hasNativeSensor: false,
    hasScreenshot: false,
    weekSteps: [7500, 0, 0, 0, 0, 0, 0],
  });
  assert.ok(missingHtml.includes("Falta tu captura"));
  assert.ok(missingHtml.includes('data-pk="sc-2"'));
  assert.ok(missingHtml.includes(STEPS_APP_RECOMMENDATION));
  assert.doesNotMatch(missingHtml, /verificado/i);

  const loadedHtml = manualStepScreenshotMarkup({
    weekNumber: 2,
    weekStateValue: "open",
    hasNativeSensor: false,
    hasScreenshot: true,
    weekSteps: [7500, 0, 0, 0, 0, 0, 0],
  });
  assert.ok(loadedHtml.includes("Captura cargada"));
  assert.doesNotMatch(loadedHtml, /verificado/i);
});

test("4.3 oferta de respaldo semanal, textos aprobados, Empezar vacío no borra y aislamiento de etapa/edición", async () => {
  assert.equal(BACKUP_OFFER_PRIMARY, "Guardar mi avance en mi cuenta");
  assert.equal(BACKUP_OFFER_LATER, "Ahora no");
  assert.equal(BACKUP_RESTORE_TITLE, "Encontramos tu avance de esta etapa");
  assert.equal(BACKUP_RESTORE_PRIMARY, "Recuperar mi avance");
  assert.equal(BACKUP_RESTORE_EMPTY, "Empezar vacío");
  assert.ok(BACKUP_LOCAL_ONLY_NOTE.includes("fotos de los controles"));
  assert.ok(BACKUP_LOCAL_ONLY_NOTE.includes("capturas"));
  assert.ok(BACKUP_LOCAL_ONLY_NOTE.includes("notas"));

  const now = Date.parse("2027-02-05T12:00:00Z");
  assert.equal(shouldShowBackupOffer({ enabled: true, on: false, restoreCount: 0, readOnly: false, nowMs: now, nextRemindAt: 0, pendingAfterStart: true }), true);
  assert.equal(shouldShowBackupOffer({ enabled: true, on: false, restoreCount: 0, readOnly: false, nowMs: now, nextRemindAt: now + BACKUP_REMIND_INTERVAL_MS, pendingAfterStart: false }), false);
  assert.equal(shouldShowBackupOffer({ enabled: true, on: false, restoreCount: 0, readOnly: false, nowMs: now + BACKUP_REMIND_INTERVAL_MS, nextRemindAt: now + BACKUP_REMIND_INTERVAL_MS, pendingAfterStart: false }), true);
  assert.equal(shouldShowBackupOffer({ enabled: true, on: true, restoreCount: 0, readOnly: false, nowMs: now, nextRemindAt: now - 1000, pendingAfterStart: true }), false);

  // Aislamiento de etapa/edición y dismissRestore sin borrar nada en la cuenta
  let writes = 0;
  const remoteWeek = {
    day: 1,
    sessions: [1, 0, 0, 0],
    habits: { daily: [1, 0, 0, 0, 0, 0, 0], steps: [8200, 0, 0, 0, 0, 0, 0], checkIn: 0 },
    loads: {},
  };
  const makeClient = (meta) => ({
    getWeeklyProgress: async () => ({ enabled: true, data: remoteWeek, revision: "2027-02-02T10:00:00Z", ...meta }),
    saveWeeklyProgress: async () => { writes++; return { enabled: true, data: remoteWeek, revision: "r2" }; },
    getAssessment: async () => ({ data: null, revision: null, ...meta }),
    saveAssessment: async () => { writes++; return { data: null, revision: null }; },
    getCurrentGoal: async () => ({ goal: "muscle", revision: "2027-02-02T10:00:00Z", ...meta }),
    saveCurrentGoal: async () => { writes++; return { goal: "muscle", revision: "r2" }; },
  });
  const mem = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };

  // Otra edición o etapa: no ofrece recuperar nada
  for (const foreignMeta of [
    { editionId: "ELESFIT_90_E02", groupId: "ene27", stage: "reto" },
    { editionId: "ELESFIT_90", groupId: "abr27", stage: "reto" },
    { editionId: "ELESFIT_90", groupId: "ene27", stage: "beta" },
  ]) {
    let state = { w: {}, L: {}, sets: {}, c: {}, lugar: "gym" };
    const bk = createAccountBackup({
      client: makeClient(foreignMeta),
      uid: "u1",
      storage: mem(),
      storageKey: "k",
      scope: { editionId: "ELESFIT_90", groupId: "ene27", stage: "reto" },
      getState: () => state,
      setState: (s) => { state = s; },
      getWeek: () => 1,
      isCurrent: () => true,
    });
    const v = await bk.start();
    assert.equal(v.restore, 0, `no debe ofrecer datos ajenos (${JSON.stringify(foreignMeta)})`);
  }

  // Misma etapa y edición: ofrece recuperar, y Empezar vacío (dismissRestore) NO borra nada remoto
  let state = { w: {}, L: {}, sets: {}, c: {}, lugar: "gym" };
  const bkSame = createAccountBackup({
    client: makeClient({ editionId: "ELESFIT_90", groupId: "ene27", stage: "reto" }),
    uid: "u1",
    storage: mem(),
    storageKey: "k2",
    scope: { editionId: "ELESFIT_90", groupId: "ene27", stage: "reto" },
    getState: () => state,
    setState: (s) => { state = s; },
    getWeek: () => 1,
    isCurrent: () => true,
  });
  assert.equal((await bkSame.start()).restore, 2);
  const dismissed = bkSame.dismissRestore();
  assert.equal(dismissed.restore, 0);
  assert.equal(dismissed.on, false);
  assert.equal(writes, 0, "Empezar vacío nunca escribe ni borra en la cuenta");
});
