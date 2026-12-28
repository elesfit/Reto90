// Control liviano de la animación de inicio (ef-boot).
// Primera vez del día: secuencia completa (máx. 4 s). Después o con reducir movimiento: logo fijo.
// Nunca demora la carga real: al estar lista la app sale con transición corta y tocar la salta.

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_EXIT_MS = 220;

export function localDayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function resolveBootMode({ storage = globalThis.localStorage, reducedMotion = false, now = new Date() } = {}) {
  if (reducedMotion) return "logo";
  const today = localDayKey(now);
  try {
    if (storage?.getItem(BOOT_DAY_KEY) === today) return "logo";
    storage?.setItem(BOOT_DAY_KEY, today);
    return "full";
  } catch {
    return "logo";
  }
}

export function bootLogoOnlyMarkup() {
  return `<div class="auth-status ef-boot ef-boot-skipped" role="status" aria-busy="true"><span class="sr-only">Cargando ELESFIT</span><div class="ef-boot-scene" aria-hidden="true"><div class="ef-boot-logo-wrap"><div class="ef-boot-logo"><svg viewBox="200 300 856 653"><use class="ef-logo-fill" href="#m90" x="200" y="300" width="856" height="653"/></svg></div></div></div></div>`;
}

export function createBootIntro(root, { doc = globalThis.document, win = globalThis.window } = {}) {
  let skipped = false;
  let leavingEl = null;
  let exitTimer = 0;

  const isReduced = () => {
    try { return Boolean(win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches); }
    catch { return false; }
  };

  function clearLeaving() {
    if (exitTimer) { clearTimeout(exitTimer); exitTimer = 0; }
    if (leavingEl) { leavingEl.remove(); leavingEl = null; }
  }

  function skip() {
    skipped = true;
    clearLeaving();
    const active = root?.querySelector(".ef-boot");
    if (active) active.classList.add("ef-boot-skipped");
  }

  function onTap(event) {
    if (!event.target?.closest?.(".ef-boot")) return;
    skip();
  }

  root?.addEventListener("pointerdown", onTap, { passive: true });
  root?.addEventListener("click", onTap);

  return Object.freeze({
    isActive() {
      return Boolean(root && !root.hidden && root.querySelector(".ef-boot"));
    },
    skip,
    dismiss() {
      const current = root?.querySelector(".ef-boot");
      if (!current) return;
      clearLeaving();
      if (skipped || isReduced() || !doc?.body) return;
      // Congela el cuadro exacto en una capa no bloqueante mientras la pantalla real ya está activa.
      const times = typeof current.getAnimations === "function"
        ? current.getAnimations({ subtree: true }).map(a => a.currentTime)
        : [];
      const overlay = current.cloneNode(true);
      overlay.removeAttribute("role");
      overlay.removeAttribute("aria-busy");
      overlay.setAttribute("aria-hidden", "true");
      overlay.classList.add("ef-boot-leaving");
      leavingEl = overlay;
      doc.body.appendChild(overlay);
      if (times.length && typeof overlay.getAnimations === "function") {
        overlay.getAnimations({ subtree: true }).forEach((a, i) => {
          if (times[i] != null) { a.currentTime = times[i]; a.pause(); }
        });
      }
      const startFade = () => { if (leavingEl === overlay) overlay.classList.add("ef-boot-out"); };
      if (typeof win?.requestAnimationFrame === "function") win.requestAnimationFrame(startFade);
      else startFade();
      exitTimer = setTimeout(clearLeaving, BOOT_EXIT_MS + 40);
    },
  });
}
