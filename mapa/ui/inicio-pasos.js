/* Punto de partida inicial, captura semanal para pasos a mano y oferta/recuperación
   del respaldo en la cuenta. Funciona tanto en beta anticipada como en el reto. */
import { PROFILE_GOALS } from "../prelaunch.js";

export const START_METRICS_PRIVACY_TEXT =
  "Es opcional y privado. Sirve para ver tu cambio. No se muestra en la comunidad ni en el ranking.";
export const STEPS_SCREENSHOT_MISSING = "Falta tu captura";
export const STEPS_SCREENSHOT_LOADED = "Captura cargada";
export const STEPS_APP_RECOMMENDATION =
  "Podés usar la app que ya trae tu celular: Salud en iPhone, Samsung Health en Samsung o Google Fit en otros Android. Más adelante vamos a sumar la conexión automática.";
export const BACKUP_OFFER_PRIMARY = "Guardar mi avance en mi cuenta";
export const BACKUP_OFFER_LATER = "Ahora no";
export const BACKUP_RESTORE_TITLE = "Encontramos tu avance de esta etapa";
export const BACKUP_RESTORE_PRIMARY = "Recuperar mi avance";
export const BACKUP_RESTORE_EMPTY = "Empezar vacío";
export const BACKUP_LOCAL_ONLY_NOTE =
  "Las fotos de los controles, las capturas y las notas no se recuperan, porque quedan en el celular.";
export const BACKUP_REMIND_INTERVAL_MS = 7 * 86400000;

// Mismos límites que control inicial / assessment-service.js (0.1 a 500, hasta 2 decimales).
export const START_METRIC_KEYS = Object.freeze(["peso", "cin", "cad"]);
export const START_METRIC_MIN = 0.1;
export const START_METRIC_MAX = 500;

export function parseStartMetricInput(raw) {
  const clean = String(raw ?? "").trim().replace(",", ".");
  if (!clean) return { ok: true, value: "" };
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean) || clean.length > 12) {
    return { ok: false, error: "Ingresá un número válido (hasta 2 decimales)." };
  }
  const n = Number(clean);
  if (!Number.isFinite(n) || n < START_METRIC_MIN || n > START_METRIC_MAX) {
    return { ok: false, error: "Ingresá un valor entre 0,1 y 500." };
  }
  return { ok: true, value: String(n) };
}

export function buildStartMetricsFields(tests) {
  const byKey = new Map((tests || []).map((t) => [t[0], t]));
  return START_METRIC_KEYS.map((key) => {
    const t = byKey.get(key);
    return { key, label: t ? t[1] : key, unit: t ? t[2] : "" };
  });
}

export function applyStartMetrics(state, { goal, peso, cin, cad }) {
  const next = state;
  if (goal !== undefined && Object.hasOwn(PROFILE_GOALS, goal)) {
    next.goal = goal;
  }
  const updates = { peso, cin, cad };
  let filled = Boolean(goal);
  for (const key of START_METRIC_KEYS) {
    if (updates[key]) {
      next.c = next.c || {};
      next.c[1] = next.c[1] || {};
      next.c[1][key] = updates[key];
      filled = true;
    }
  }
  return filled;
}

export function stepScreenshotState({ hasNativeSensor, hasScreenshot, weekSteps, weekSources }) {
  // Con contador también hace falta si algún día de esa semana se escribió a mano.
  if (hasNativeSensor && !weekSources?.includes("manual")) {
    return { needed: false, loaded: false, label: "", hasSteps: false };
  }
  const hasSteps = Array.isArray(weekSteps) && weekSteps.some((v) => Number(v) > 0);
  const loaded = Boolean(hasScreenshot);
  return {
    needed: true,
    loaded,
    hasSteps,
    label: loaded ? STEPS_SCREENSHOT_LOADED : STEPS_SCREENSHOT_MISSING,
  };
}

export function manualStepScreenshotMarkup({ weekNumber, weekStateValue, hasNativeSensor, hasScreenshot, weekSteps, weekSources, readOnly = false }) {
  const info = stepScreenshotState({ hasNativeSensor, hasScreenshot, weekSteps, weekSources });
  if (!info.needed) return "";
  const key = `sc-${weekNumber}`;
  const locked = weekStateValue === "fut";
  const pick = locked
    ? `<p class="ip-sc-foot">Se habilita cuando empieza la semana.</p>`
    : readOnly
      ? `<p class="ip-sc-foot">Esta etapa está en modo de solo lectura.</p>`
      : `<label class="pic wide ip-sc-pick${info.loaded ? " has" : ""}" data-pk="${key}"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>${info.loaded ? "Cambiar la captura semanal de pasos" : "Subir captura semanal de pasos (queda en este celular)"}</span><input type="file" accept="image/jpeg,image/png,image/webp" data-ph="${key}"></label>`;
  return `<div class="ip-sc-card" data-sc-card="${key}">
    <div class="ip-sc-head">
      <h5 class="ip-sc-title">Captura semanal de pasos</h5>
      <span class="ip-sc-badge${info.loaded ? " ok" : ""}" data-sc-status="${key}" role="status">${info.label}</span>
    </div>
    <details class="ip-sc-mas"><summary><span>Subí una captura semanal de tu app de salud</span><i role="img" aria-label="Más información">ⓘ</i></summary>
    <p class="ip-sc-desc">Cargás tus pasos a mano. Subí una captura por semana del resumen de otra app donde se vean los días y los pasos. Tus pasos se guardan igual y cuentan para tu racha. Para el ranking, los que escribís a mano suman cuando Leandro revisa la captura.</p>
    <p class="ip-sc-rec">${STEPS_APP_RECOMMENDATION}</p>
    <p class="ip-sc-foot">La captura queda en tu celular y se incluye cuando tocás «Mandar mi semana a Leandro».</p></details>
    ${pick}
  </div>`;
}

export function shouldShowBackupOffer({ enabled, on, restoreCount, readOnly, nowMs, nextRemindAt, pendingAfterStart }) {
  if (!enabled || on || restoreCount > 0 || readOnly) return false;
  if (pendingAfterStart) return true;
  if (Number.isFinite(nextRemindAt) && nextRemindAt > 0 && nowMs >= nextRemindAt) return true;
  return false;
}

function createModalHost(id, labelledBy) {
  const el = document.createElement("div");
  el.id = id;
  el.className = "ip-modal scrim on";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", labelledBy);
  return el;
}

/**
 * Coordina:
 * - 4.1 Pantalla opcional «Tu punto de partida» (después de bienvenida / guía de Rafi)
 * - 4.3 Oferta del respaldo en cuenta en el primer ingreso (y recordatorio semanal)
 * - 4.3 Oferta de recuperación «Encontramos tu avance de esta etapa» al reinstalar
 */
export function mountInicioPasos({
  tests,
  storage = localStorage,
  storagePrefix,
  getState,
  onSaveStartMetrics,
  getBackup,
  hasWorkout = () => true,
  getServerNow,
  isReadOnly = () => false,
  isBusy = () => false,
  isCurrent = () => true,
  onBackupChanged = () => {},
  onRecovered = () => {},
  toast = () => {},
}) {
  const startDoneKey = `${storagePrefix}:start-metrics-done`;
  const startPendingKey = `${storagePrefix}:start-metrics-pending`;
  const backupPendingKey = `${storagePrefix}:backup-offer-pending`;
  const backupNextKey = `${storagePrefix}:backup-offer-next`;
  const fields = buildStartMetricsFields(tests);

  let disposed = false;
  let activeModal = null;
  let activeKind = null;
  let retryTimer = null;
  let restorePromptDismissed = false;

  function readFlag(key) {
    try { return storage.getItem(key); } catch { return null; }
  }
  function writeFlag(key, value) {
    try {
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, String(value));
    } catch {}
  }

  function closeModal() {
    if (activeModal) {
      activeModal.remove();
      activeModal = null;
      activeKind = null;
    }
  }

  function scheduleCheck(delay = 500) {
    if (disposed || retryTimer) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      if (!disposed && isCurrent()) evaluate();
    }, delay);
  }

  function blockingOverlayOpen() {
    const boot = document.querySelector(".ef-boot:not(.ef-boot-skipped)");
    if (boot && getComputedStyle(boot).display !== "none" && boot.offsetParent !== null) return true;
    if (document.querySelector("#guia-rafi, .guia-ov, #beta-modal, #welcome.on")) return true;
    return isBusy();
  }

  function openStartMetricsModal() {
    closeModal();
    const state = getState();
    const c1 = state.c?.[1] || {};
    const wrap = createModalHost("inicio-partida-modal", "ip-partida-title");
    const box = document.createElement("div");
    box.className = "ip-box";

    const title = document.createElement("h2");
    title.id = "ip-partida-title";
    title.textContent = "Tu punto de partida";

    const lead = document.createElement("p");
    lead.className = "ip-lead";
    lead.textContent = START_METRICS_PRIVACY_TEXT;

    const form = document.createElement("form");
    form.className = "ip-form";
    form.noValidate = true;

    const goalField = document.createElement("div");
    goalField.className = "ip-field";
    const goalLabel = document.createElement("label");
    goalLabel.setAttribute("for", "ip-goal");
    goalLabel.textContent = "Objetivo (opcional)";
    const goalSelect = document.createElement("select");
    goalSelect.id = "ip-goal";
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = "Sin definir por ahora";
    goalSelect.append(emptyOpt);
    for (const [k, label] of Object.entries(PROFILE_GOALS)) {
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = label;
      goalSelect.append(opt);
    }
    goalSelect.value = state.goal && Object.hasOwn(PROFILE_GOALS, state.goal) ? state.goal : "";
    goalField.append(goalLabel, goalSelect);

    const grid = document.createElement("div");
    grid.className = "ip-grid";
    const inputs = {};
    const placeholders = { peso: "Ej. 74,5", cin: "Ej. 86", cad: "Ej. 98" };
    for (const f of fields) {
      const field = document.createElement("div");
      field.className = "ip-field";
      const lbl = document.createElement("label");
      lbl.setAttribute("for", `ip-${f.key}`);
      lbl.textContent = `${f.label} (${f.unit})`;
      const inp = document.createElement("input");
      inp.id = `ip-${f.key}`;
      inp.type = "text";
      inp.setAttribute("inputmode", "decimal");
      inp.autocomplete = "off";
      inp.placeholder = placeholders[f.key] || "";
      inp.value = c1[f.key] ? String(c1[f.key]) : "";
      inputs[f.key] = inp;
      field.append(lbl, inp);
      grid.append(field);
    }

    const hint = document.createElement("p");
    hint.className = "ip-hint";
    hint.textContent = "Cintura a la altura del ombligo, sin apretar la cinta. Lo que cargues acá queda listo en tu control inicial.";

    const errEl = document.createElement("p");
    errEl.className = "ip-err";
    errEl.id = "ip-partida-err";
    errEl.setAttribute("role", "alert");
    errEl.hidden = true;

    const acts = document.createElement("div");
    acts.className = "ip-acts";
    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.id = "ip-partida-save";
    saveBtn.className = "ip-pill";
    saveBtn.textContent = "Guardar y seguir";

    const skipBtn = document.createElement("button");
    skipBtn.type = "button";
    skipBtn.id = "ip-partida-skip";
    skipBtn.className = "ip-sec";
    skipBtn.textContent = "Saltear por ahora";

    acts.append(saveBtn, skipBtn);
    form.append(goalField, grid, hint, errEl, acts);
    box.append(title, lead, form);
    wrap.append(box);
    document.body.append(wrap);
    activeModal = wrap;
    activeKind = "start-metrics";

    const finish = () => {
      writeFlag(startDoneKey, "1");
      writeFlag(startPendingKey, null);
      closeModal();
      writeFlag(backupPendingKey, "1");
      scheduleCheck(220);
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      errEl.hidden = true;
      errEl.textContent = "";
      const parsed = { goal: goalSelect.value };
      for (const f of fields) {
        const res = parseStartMetricInput(inputs[f.key].value);
        if (!res.ok) {
          errEl.textContent = `${f.label}: ${res.error}`;
          errEl.hidden = false;
          inputs[f.key].focus();
          return;
        }
        parsed[f.key] = res.value;
      }
      const filled = applyStartMetrics(getState(), parsed);
      onSaveStartMetrics(filled);
      finish();
    });

    skipBtn.addEventListener("click", () => {
      finish();
    });
  }

  function openBackupOfferModal() {
    closeModal();
    const wrap = createModalHost("inicio-backup-modal", "ip-backup-title");
    const box = document.createElement("div");
    box.className = "ip-box";

    const title = document.createElement("h2");
    title.id = "ip-backup-title";
    title.textContent = "Guardá tu avance en tu cuenta";

    const lead = document.createElement("p");
    lead.className = "ip-lead";
    lead.textContent =
      "Si cambiás de celular o reinstalás la app, podés recuperar tus entrenamientos, pasos, hábitos, objetivo y medidas de esta etapa.";

    const note = document.createElement("p");
    note.className = "ip-note";
    note.textContent = BACKUP_LOCAL_ONLY_NOTE;

    const acts = document.createElement("div");
    acts.className = "ip-acts";
    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.id = "ip-backup-enable";
    okBtn.className = "ip-pill";
    okBtn.textContent = BACKUP_OFFER_PRIMARY;

    const laterBtn = document.createElement("button");
    laterBtn.type = "button";
    laterBtn.id = "ip-backup-later";
    laterBtn.className = "ip-sec";
    laterBtn.textContent = BACKUP_OFFER_LATER;

    acts.append(okBtn, laterBtn);
    box.append(title, lead, note, acts);
    wrap.append(box);
    document.body.append(wrap);
    activeModal = wrap;
    activeKind = "backup-offer";

    okBtn.addEventListener("click", async () => {
      const backup = getBackup();
      if (!backup) { closeModal(); return; }
      okBtn.disabled = true;
      laterBtn.disabled = true;
      okBtn.textContent = "Activando…";
      try {
        await backup.turnOn();
        if (disposed || !isCurrent()) return;
        writeFlag(backupPendingKey, null);
        writeFlag(backupNextKey, null);
        closeModal();
        onBackupChanged();
        toast("Tu avance se guarda en tu cuenta.");
      } catch {
        if (disposed || !isCurrent()) return;
        okBtn.disabled = false;
        laterBtn.disabled = false;
        okBtn.textContent = BACKUP_OFFER_PRIMARY;
        toast("No pudimos activar el respaldo ahora. Probá más tarde.");
      }
    });

    laterBtn.addEventListener("click", () => {
      writeFlag(backupPendingKey, null);
      writeFlag(backupNextKey, String(getServerNow() + BACKUP_REMIND_INTERVAL_MS));
      closeModal();
    });
  }

  function openRestoreModal() {
    closeModal();
    const wrap = createModalHost("inicio-restore-modal", "ip-restore-title");
    const box = document.createElement("div");
    box.className = "ip-box";

    const title = document.createElement("h2");
    title.id = "ip-restore-title";
    title.textContent = BACKUP_RESTORE_TITLE;

    const lead = document.createElement("p");
    lead.className = "ip-lead";
    lead.textContent =
      "Tenés entrenamientos, pasos, hábitos, objetivo o medidas guardados en tu cuenta para esta etapa.";

    const note = document.createElement("p");
    note.className = "ip-note";
    note.textContent = BACKUP_LOCAL_ONLY_NOTE;

    const acts = document.createElement("div");
    acts.className = "ip-acts";
    const recBtn = document.createElement("button");
    recBtn.type = "button";
    recBtn.id = "ip-restore-go";
    recBtn.className = "ip-pill";
    recBtn.textContent = BACKUP_RESTORE_PRIMARY;

    const emptyBtn = document.createElement("button");
    emptyBtn.type = "button";
    emptyBtn.id = "ip-restore-empty";
    emptyBtn.className = "ip-sec";
    emptyBtn.textContent = BACKUP_RESTORE_EMPTY;

    acts.append(recBtn, emptyBtn);
    box.append(title, lead, note, acts);
    wrap.append(box);
    document.body.append(wrap);
    activeModal = wrap;
    activeKind = "restore";

    recBtn.addEventListener("click", async () => {
      const backup = getBackup();
      if (!backup) { closeModal(); return; }
      recBtn.disabled = true;
      emptyBtn.disabled = true;
      recBtn.textContent = "Recuperando…";
      try {
        await backup.recover();
        if (disposed || !isCurrent()) return;
        writeFlag(startDoneKey, "1");
        writeFlag(startPendingKey, null);
        writeFlag(backupPendingKey, null);
        writeFlag(backupNextKey, null);
        closeModal();
        onRecovered();
      } catch {
        if (disposed || !isCurrent()) return;
        recBtn.disabled = false;
        emptyBtn.disabled = false;
        recBtn.textContent = BACKUP_RESTORE_PRIMARY;
        toast("No pudimos recuperar tu avance ahora. Probá de nuevo.");
      }
    });

    emptyBtn.addEventListener("click", () => {
      restorePromptDismissed = true;
      const backup = getBackup();
      backup?.dismissRestore?.();
      closeModal();
      onBackupChanged();
      toast("Empezás vacío en este celular. Lo de tu cuenta no se borró.");
    });
  }

  function evaluate() {
    if (disposed || !isCurrent()) return;
    if (activeModal && activeModal.isConnected && activeModal.classList.contains("on")) return;
    if (activeModal && !activeModal.classList.contains("on")) {
      activeModal.remove();
      activeModal = null;
      activeKind = null;
    }

    const backup = getBackup();
    const v = backup?.view?.() || null;

    // 1. Reinstalación / celular nuevo con avance en la misma etapa: prioridad alta.
    if (v?.enabled && v.restore > 0 && !restorePromptDismissed) {
      const boot = document.querySelector(".ef-boot:not(.ef-boot-skipped)");
      const bootVisible = boot && getComputedStyle(boot).display !== "none" && boot.offsetParent !== null;
      if (bootVisible || document.querySelector("#beta-modal")) {
        scheduleCheck(450);
        return;
      }
      openRestoreModal();
      return;
    }

    // 2. Tu punto de partida (después de bienvenida y guía de Rafi, salteable).
    if (readFlag(startPendingKey) === "1" && readFlag(startDoneKey) !== "1" && !isReadOnly()) {
      if (blockingOverlayOpen()) {
        scheduleCheck(500);
        return;
      }
      openStartMetricsModal();
      return;
    }

    // 3. Oferta de respaldo en la cuenta (primer ingreso o recordatorio semanal).
    if (v) {
      const nextRemindAt = Number(readFlag(backupNextKey) || 0);
      // El primer ofrecimiento espera al primer entreno guardado: recién ahí hay algo que perder.
      const pendingAfterStart = readFlag(backupPendingKey) === "1" && hasWorkout();
      if (shouldShowBackupOffer({
        enabled: v.enabled,
        on: v.on,
        restoreCount: v.restore,
        readOnly: isReadOnly(),
        nowMs: getServerNow(),
        nextRemindAt,
        pendingAfterStart,
      })) {
        if (blockingOverlayOpen()) {
          scheduleCheck(500);
          return;
        }
        openBackupOfferModal();
      }
    }
  }

  return {
    onWelcomeFinished() {
      if (readFlag(startDoneKey) !== "1" && !isReadOnly()) {
        writeFlag(startPendingKey, "1");
      } else {
        writeFlag(backupPendingKey, "1");
      }
      scheduleCheck(200);
    },
    onBackupStateChange() {
      scheduleCheck(150);
    },
    evaluate,
    isModalOpen() {
      return Boolean(activeModal && activeModal.isConnected && activeModal.classList.contains("on"));
    },
    dispose() {
      disposed = true;
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
      closeModal();
    },
  };
}
