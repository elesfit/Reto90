// Control liviano de la animación de inicio (ef-boot) con Ráfaga (mapa/ui/rafaga).
// Primera vez del día: secuencia completa (2,75 s, máx. 2,8 s). Luego o con reducir movimiento: logo fijo.
// Usa el día de racha guardado; si no hay, dia-7. Nunca demora la carga real y tocar la salta.

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_STREAK_KEY = "elesfit-boot-streak";
export const BOOT_EXIT_MS = 220;
export const RAFAGA_STAGES = Object.freeze([0, 1, 7, 14, 30, 60, 90]);
const STAGE_ZOOM = Object.freeze({ 0: 1.34, 1: 1.54, 7: 1.44, 14: 1.24, 30: 1.08, 60: 0.96, 90: 0.86 });
const SVG_NS = "http://www.w3.org/2000/svg";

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

export function stageForStreak(days) {
  if (!Number.isFinite(days) || days < 0) return 7;
  const n = Math.floor(days);
  let matched = 0;
  for (const s of RAFAGA_STAGES) {
    if (s <= n) matched = s;
  }
  return matched;
}

export function resolveBootStreakStage({ storage = globalThis.localStorage } = {}) {
  try {
    const raw = storage?.getItem?.(BOOT_STREAK_KEY);
    if (raw !== null && raw !== undefined && /^\d+$/.test(String(raw).trim())) {
      return stageForStreak(Number(String(raw).trim()));
    }
    const len = typeof storage?.length === "number" ? storage.length : 0;
    let found = null;
    for (let i = 0; i < len; i++) {
      const key = storage.key?.(i);
      if (typeof key !== "string" || !/^elesfit-streak-cel:.*:avisos$/.test(key)) continue;
      const parsed = JSON.parse(storage.getItem(key) || "null");
      if (Number.isInteger(parsed?.streak) && parsed.streak >= 0) {
        found = found === null ? parsed.streak : Math.max(found, parsed.streak);
      }
    }
    if (found !== null) return stageForStreak(found);
  } catch {
    // Sin acceso a storage: usa etapa por defecto.
  }
  return 7;
}

export function rafagaStageSrc(stage) {
  const safe = RAFAGA_STAGES.includes(stage) ? stage : 7;
  return `ui/rafaga/dia-${safe}.svg`;
}

export function bootLogoOnlyMarkup() {
  return `<div class="auth-status ef-boot ef-boot-skipped" role="status" aria-busy="true"><span class="sr-only">Cargando ELESFIT</span><div class="ef-boot-scene" aria-hidden="true"><div class="ef-boot-logo-wrap"><div class="ef-boot-logo"><svg viewBox="200 300 856 653"><use class="ef-logo-fill" href="#m90" x="200" y="300" width="856" height="653"/></svg></div></div></div></div>`;
}

function svgEl(doc, tag, attrs) {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function wireRafagaEyes(doc, svg, stage) {
  const ojos = svg.querySelector("[data-ojos]");
  if (!ojos) return;
  const groups = [...ojos.children].filter((n) => n.tagName.toLowerCase() === "g");

  if (groups.length >= 2) {
    const sides = [
      { node: groups[0], eyeCls: "ef-rf-eye ef-rf-eye-l", lidCls: "ef-rf-lid ef-rf-lid-l", isRight: false },
      { node: groups[1], eyeCls: "ef-rf-eye ef-rf-eye-r", lidCls: "ef-rf-lid ef-rf-lid-r", isRight: true },
    ];
    for (const side of sides) {
      const ellipses = side.node.querySelectorAll("ellipse");
      const core = ellipses[ellipses.length - 1];
      const cx = Number(core?.getAttribute("cx") || (side.isRight ? 193 : 123));
      const cy = Number(core?.getAttribute("cy") || 222);
      const wrap = svgEl(doc, "g", { class: side.eyeCls });
      wrap.style.transformOrigin = `${cx}px ${cy}px`;
      side.node.replaceWith(wrap);
      wrap.append(side.node);
      ojos.append(svgEl(doc, "path", {
        class: side.lidCls,
        d: `M${cx - 15} ${cy} c5 12 25 12 30 0`,
      }));
      if (side.isRight) {
        ojos.append(svgEl(doc, "path", {
          class: "ef-rf-wink-r",
          d: `M${cx - 15} ${cy + 4} q15 -20 30 0`,
        }));
      }
    }
    return;
  }

  // Etapa dia-0: trae dos <path> cerrados; se agregan los ojos blancos al abrir y guiñar.
  const paths = [...ojos.children].filter((n) => n.tagName.toLowerCase() === "path");
  if (paths.length >= 2) {
    paths[0].setAttribute("class", "ef-rf-lid ef-rf-lid-l");
    paths[1].setAttribute("class", "ef-rf-lid ef-rf-lid-r");
    for (const [cx, cy, cls, rot] of [
      [124, 230, "ef-rf-eye ef-rf-eye-l", -6],
      [192, 230, "ef-rf-eye ef-rf-eye-r", 6],
    ]) {
      const wrap = svgEl(doc, "g", { class: cls });
      wrap.style.transformOrigin = `${cx}px ${cy}px`;
      const tilt = svgEl(doc, "g", { transform: `rotate(${rot} ${cx} ${cy})` });
      tilt.append(svgEl(doc, "ellipse", { cx, cy, rx: 17, ry: 20, fill: "#FFFFFF" }));
      wrap.append(tilt);
      ojos.append(wrap);
    }
    ojos.append(svgEl(doc, "path", {
      class: "ef-rf-wink-r",
      d: "M177 234 q15 -20 30 0",
    }));
  }
  svg.dataset.rafagaStage = String(stage);
}

async function mountBootRafaga(bootEl, { doc, win, storage, fetchImpl = globalThis.fetch } = {}) {
  const host = bootEl?.querySelector?.(".ef-boot-rafaga-zoom");
  if (!bootEl || !host || typeof fetchImpl !== "function") return false;
  const stage = resolveBootStreakStage({ storage });
  const src = rafagaStageSrc(stage);
  bootEl.dataset.rafagaStage = String(stage);
  host.style.setProperty("--ef-rf-zoom", String(STAGE_ZOOM[stage] || 1.44));
  try {
    const res = await fetchImpl(src);
    if (!res?.ok || !bootEl.isConnected || bootEl.classList.contains("ef-boot-skipped")) return false;
    const text = await res.text();
    const Parser = win?.DOMParser || globalThis.DOMParser;
    const parsed = new Parser().parseFromString(text, "image/svg+xml");
    const svg = parsed?.documentElement;
    if (!svg || svg.tagName.toLowerCase() !== "svg" || svg.querySelector("script")) {
      bootEl.classList.add("ef-boot-skipped");
      return false;
    }
    const imported = doc.importNode ? doc.importNode(svg, true) : svg;
    imported.removeAttribute("width");
    imported.removeAttribute("height");
    imported.setAttribute("aria-hidden", "true");
    wireRafagaEyes(doc, imported, stage);
    host.replaceChildren(imported);
    bootEl.classList.add("ef-boot-ready");
    return true;
  } catch {
    if (bootEl.isConnected) bootEl.classList.add("ef-boot-skipped");
    return false;
  }
}

export function createBootIntro(root, { doc = globalThis.document, win = globalThis.window, storage = globalThis.localStorage, fetchImpl = globalThis.fetch } = {}) {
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

  const initialBoot = root?.querySelector(".ef-boot");
  if (initialBoot && doc?.documentElement?.getAttribute("data-ef-boot") === "full" && !isReduced()) {
    void mountBootRafaga(initialBoot, { doc, win, storage, fetchImpl });
  }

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
        ? current.getAnimations({ subtree: true }).map((a) => a.currentTime)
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
