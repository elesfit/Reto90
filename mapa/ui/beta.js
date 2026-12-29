/* Interfaz de acceso anticipado (beta del 11 al 31 de enero en staging).
   Textos aprobados por Leandro; los días salen siempre de la hora del servidor. */
const AR_OFFSET_MS = 3 * 3600000;
const DAY_MS = 86400000;
export const BETA_CONTINUE_URL = "https://elesfit.com.ar/Reto90/";
export const BETA_WELCOME_LEAD = "Estás probando la app antes que nadie.";
export const BETA_WELCOME_BODY = "La usás completa y gratis hasta el 31 de enero. El 1 de febrero arranca el reto y todos empiezan de cero: tu avance, tus medallas y tus publicaciones de esta prueba se borran. Para seguir, inscribite antes del 31 de enero.";
export const BETA_CONSENT_TEXT = "Permito que ELESFIT comparta en sus redes lo que publique en la comunidad durante esta prueba. Puedo retirar el permiso cuando quiera.";
export const BETA_ENDED_TEXT = "La prueba terminó. ¡Gracias por ser de los primeros! El reto arranca el 1 de febrero.";
export const BETA_REMINDER_MILESTONES = Object.freeze([7, 3, 1]);

const arDayIndex = (ms) => Math.floor((ms - AR_OFFSET_MS) / DAY_MS);

export function computeBetaDaysLeft(endsAtIso, serverNowMs) {
  const cutoff = Date.parse(endsAtIso);
  if (!Number.isFinite(cutoff) || !Number.isFinite(serverNowMs)) return null;
  if (serverNowMs >= cutoff) return 0;
  return Math.max(0, arDayIndex(cutoff - 1) - arDayIndex(serverNowMs));
}

export function betaBannerText(daysLeft) {
  if (daysLeft === 0) return "Prueba gratis · hoy es el último día";
  if (daysLeft === 1) return "Prueba gratis · te queda 1 día";
  return `Prueba gratis · te quedan ${daysLeft} días`;
}

export function betaReminderCopy(daysLeft) {
  if (!BETA_REMINDER_MILESTONES.includes(daysLeft)) return null;
  const lead = daysLeft === 1 ? "Tu prueba termina mañana." : `Tu prueba termina en ${daysLeft} días.`;
  return {
    lead,
    body: "El 1 de febrero todos arrancan de cero. Si querés seguir, asegurá tu lugar.",
  };
}

export function betaEndedMarkup({ whatsappUrl }) {
  return `<section class="auth-card beta-ended-card" aria-label="Fin de la prueba">
    <div class="auth-brand"><svg class="mk" viewBox="0 0 856 653" aria-hidden="true" focusable="false"><use href="#m90"/></svg> RETO ELESFIT 90 · PRUEBA</div>
    <h1>La prueba terminó.</h1>
    <p id="beta-ended-copy">${BETA_ENDED_TEXT}</p>
    <div class="beta-ended-actions">
      <a class="beta-pill" id="beta-continue" href="${BETA_CONTINUE_URL}" target="_blank" rel="noopener noreferrer">Quiero seguir</a>
      <a class="beta-sec" id="beta-whatsapp" href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Escribir a Leandro</a>
    </div>
    <div class="auth-links"><button id="auth-logout" type="button">Cerrar sesión</button></div>
  </section>`;
}

/**
 * Monta la barra de cuenta regresiva en Hoy, el aviso del primer ingreso con
 * casilla opcional de permiso para redes, los avisos a 7/3/1 días (sin tapar
 * entrenamientos ni festejos) y el ajuste en Mi cuenta.
 */
export function mountBetaExperience({
  beta,
  initialConsent = null,
  storage = localStorage,
  storagePrefix,
  getServerNow,
  client,
  isBusy = () => false,
  isCurrent = () => true,
  toast = () => {},
}) {
  if (!beta?.active || !beta.endsAt) {
    const bar = document.getElementById("beta-bar");
    if (bar) bar.hidden = true;
    const card = document.getElementById("beta-consent-card");
    if (card) card.hidden = true;
    return { refresh() {}, dispose() {} };
  }

  const welcomeKey = `${storagePrefix}:beta-welcome-seen`;
  const remKey = (n) => `${storagePrefix}:beta-rem-${n}`;
  let disposed = false;
  let modalEl = null;
  let consentAllowed = initialConsent?.allowed === true;
  let consentSaving = false;
  let retryTimer = null;

  const currentDays = () => {
    const d = computeBetaDaysLeft(beta.endsAt, getServerNow());
    return d === null ? beta.daysLeft : d;
  };

  function paintBar() {
    const bar = document.getElementById("beta-bar");
    if (!bar) return;
    bar.hidden = false;
    bar.innerHTML = `<i aria-hidden="true"></i><span>${betaBannerText(currentDays())}</span>`;
  }

  function paintProfileConsent(statusMsg = "") {
    const card = document.getElementById("beta-consent-card");
    const chk = document.getElementById("beta-consent-chk");
    const txt = document.getElementById("beta-consent-text");
    const st = document.getElementById("beta-consent-status");
    if (!card || !chk) return;
    card.hidden = false;
    if (txt) txt.textContent = BETA_CONSENT_TEXT;
    if (!consentSaving) chk.checked = consentAllowed;
    chk.disabled = consentSaving;
    if (st && statusMsg) st.textContent = statusMsg;
  }

  async function persistConsent(allow, { silent = false } = {}) {
    if (typeof client?.setBetaSocialConsent !== "function") {
      consentAllowed = allow;
      paintProfileConsent(allow ? "Permiso guardado." : "Permiso retirado.");
      return;
    }
    consentSaving = true;
    paintProfileConsent("Guardando…");
    try {
      const res = await client.setBetaSocialConsent(allow);
      if (disposed || !isCurrent()) return;
      consentAllowed = res?.allowed === true;
      paintProfileConsent(consentAllowed ? "Permiso guardado." : "Permiso retirado.");
    } catch {
      if (disposed || !isCurrent()) return;
      paintProfileConsent("No se pudo guardar ahora. Probá de nuevo.");
      if (!silent) toast("No se pudo guardar el permiso. Probá de nuevo.");
    } finally {
      consentSaving = false;
      if (!disposed) paintProfileConsent();
    }
  }

  const profileChk = document.getElementById("beta-consent-chk");
  const onProfileChange = () => {
    if (!profileChk || consentSaving) return;
    void persistConsent(profileChk.checked);
  };
  profileChk?.addEventListener("change", onProfileChange);

  function closeModal() {
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  function openWelcomeModal() {
    closeModal();
    const wrap = document.createElement("div");
    wrap.id = "beta-modal";
    wrap.className = "beta-modal";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "beta-modal-title");
    wrap.innerHTML = `<div class="beta-box">
      <h2 id="beta-modal-title">Prueba anticipada</h2>
      <p><strong>${BETA_WELCOME_LEAD}</strong> ${BETA_WELCOME_BODY}</p>
      <label class="beta-consent" for="beta-welcome-consent">
        <input id="beta-welcome-consent" type="checkbox">
        <span>${BETA_CONSENT_TEXT}</span>
      </label>
      <div class="beta-acts">
        <button type="button" class="beta-pill" id="beta-welcome-ok">Entendido</button>
      </div>
    </div>`;
    document.body.append(wrap);
    modalEl = wrap;
    const chk = wrap.querySelector("#beta-welcome-consent");
    chk.checked = false;
    const okBtn = wrap.querySelector("#beta-welcome-ok");
    okBtn.addEventListener("click", async () => {
      try { storage.setItem(welcomeKey, "1"); } catch {}
      const wanted = chk.checked === true;
      closeModal();
      if (wanted) await persistConsent(true, { silent: false });
      scheduleCheck(400);
    });
    okBtn.focus({ preventScroll: true });
  }

  function openReminderModal(daysLeft) {
    const copy = betaReminderCopy(daysLeft);
    if (!copy) return;
    closeModal();
    const wrap = document.createElement("div");
    wrap.id = "beta-modal";
    wrap.className = "beta-modal";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "beta-modal-title");
    wrap.innerHTML = `<div class="beta-box">
      <h2 id="beta-modal-title">Tu prueba anticipada</h2>
      <p><strong>${copy.lead}</strong> ${copy.body}</p>
      <div class="beta-acts">
        <a class="beta-pill" id="beta-rem-go" href="${BETA_CONTINUE_URL}" target="_blank" rel="noopener noreferrer">Quiero seguir</a>
        <button type="button" class="beta-sec" id="beta-rem-later">Ahora no</button>
      </div>
    </div>`;
    document.body.append(wrap);
    modalEl = wrap;
    const markSeen = () => { try { storage.setItem(remKey(daysLeft), "1"); } catch {} };
    wrap.querySelector("#beta-rem-go").addEventListener("click", () => { markSeen(); closeModal(); });
    wrap.querySelector("#beta-rem-later").addEventListener("click", () => { markSeen(); closeModal(); });
    wrap.querySelector("#beta-rem-go").focus({ preventScroll: true });
  }

  function canShowOverlay() {
    if (disposed || !isCurrent() || modalEl) return false;
    if (isBusy()) return false;
    if (document.querySelector("#player.on, .streak-cel, dialog[open], .cs, .cm-sheet, #welcome.on, #share-dlg.on, #sheet.on, .ef-boot:not(.ef-boot-skipped)")) return false;
    return true;
  }

  function maybeShowNotice() {
    if (disposed || !isCurrent()) return;
    paintBar();
    paintProfileConsent();
    let seenWelcome = false;
    try { seenWelcome = storage.getItem(welcomeKey) === "1"; } catch {}
    if (!seenWelcome) {
      if (!canShowOverlay()) { scheduleCheck(1500); return; }
      openWelcomeModal();
      return;
    }
    const d = currentDays();
    if (BETA_REMINDER_MILESTONES.includes(d)) {
      let seenRem = false;
      try { seenRem = storage.getItem(remKey(d)) === "1"; } catch {}
      if (!seenRem) {
        if (!canShowOverlay()) { scheduleCheck(1500); return; }
        openReminderModal(d);
      }
    }
  }

  function scheduleCheck(ms) {
    clearTimeout(retryTimer);
    if (disposed) return;
    retryTimer = setTimeout(() => { if (!disposed) maybeShowNotice(); }, ms);
  }

  paintBar();
  paintProfileConsent();
  if (typeof client?.getBetaSocialConsent === "function" && !initialConsent) {
    client.getBetaSocialConsent().then((res) => {
      if (!disposed && isCurrent() && res?.ok) {
        consentAllowed = res.allowed === true;
        paintProfileConsent();
      }
    }).catch(() => {});
  }
  scheduleCheck(350);

  return {
    refresh() {
      if (disposed) return;
      paintBar();
      paintProfileConsent();
      maybeShowNotice();
    },
    dispose() {
      disposed = true;
      clearTimeout(retryTimer);
      closeModal();
      profileChk?.removeEventListener("change", onProfileChange);
      const bar = document.getElementById("beta-bar");
      if (bar) bar.hidden = true;
      const card = document.getElementById("beta-consent-card");
      if (card) card.hidden = true;
    },
  };
}
