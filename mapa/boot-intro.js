// Control liviano de la animación de inicio (ef-boot) con Ráfaga gigante (mapa/ui/rafaga).
// Primera vez del día: secuencia completa (2,8 s). Luego o con reducir movimiento: logo fijo.
// Usa el día de racha guardado; si no hay, dia-7. Nunca demora la carga real y tocar la salta.

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_STREAK_KEY = "elesfit-boot-streak";
export const BOOT_EXIT_MS = 220;
export const RAFAGA_STAGES = Object.freeze([0, 1, 7, 14, 30, 60, 90]);
const SVG_NS = "http://www.w3.org/2000/svg";

// Medición real del dibujo visible (cuerpo sin resplandor) en el viewBox 520x520 de cada etapa.
export const RAFAGA_BODY_BOUNDS = Object.freeze({
  0: Object.freeze({ w: 178.9, top: 318.2, bottom: 461.0, eyesCy: 401.2 }),
  1: Object.freeze({ w: 100.4, top: 352.8, bottom: 461.0, eyesCy: 418.4 }),
  7: Object.freeze({ w: 129.3, top: 310.3, bottom: 461.0, eyesCy: 406.1 }),
  14: Object.freeze({ w: 162.7, top: 263.5, bottom: 461.0, eyesCy: 394.6 }),
  30: Object.freeze({ w: 209.5, top: 197.0, bottom: 461.0, eyesCy: 382.0 }),
  60: Object.freeze({ w: 261.1, top: 121.7, bottom: 461.0, eyesCy: 367.4 }),
  90: Object.freeze({ w: 344.7, top: 28.2, bottom: 461.0, eyesCy: 352.5 }),
});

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

export function computeRafagaLayout(stage, viewportWidth, viewportHeight) {
  const vw = Math.max(240, Number(viewportWidth) || 390);
  const vh = Math.max(400, Number(viewportHeight) || 844);
  const body = RAFAGA_BODY_BOUNDS[stage] || RAFAGA_BODY_BOUNDS[7];
  const targetBodyW = vw <= 560 ? vw * 1.30 : Math.min(vw * 0.56, vh * 0.80);
  const scale = targetBodyW / body.w;
  const svgSize = 520 * scale;
  const bodyH = (body.bottom - body.top) * scale;
  const eyesFromTip = (body.eyesCy - body.top) * scale;

  let tipY = vh * 0.40;
  const maxEyesY = vh <= 700 ? vh * 0.78 : vh * 0.86;
  if (tipY + eyesFromTip > maxEyesY) {
    tipY = Math.max(vh * 0.16, maxEyesY - eyesFromTip);
  }
  if (tipY + bodyH < vh + 24) {
    tipY = vh + 24 - bodyH;
  }

  const topSvg = tipY - body.top * scale;
  const eyesCyScreen = topSvg + body.eyesCy * scale;
  const faceCenterDy = (vh * 0.50) - eyesCyScreen;
  const offscreenY = (vh - tipY) + 48;

  const solidDownPx = Math.max(24, (body.bottom - body.eyesCy - 5) * scale);
  const solidHalfWPx = Math.max(24, (body.w * 0.46) * scale);
  const coverScale = Math.max((vh * 0.56) / solidDownPx, (vw * 0.56) / solidHalfWPx, 2.95);
  const midCoverScale = coverScale * 0.86;

  return {
    svgSize,
    topSvg,
    tipY,
    baseY: tipY + bodyH,
    bodyW: targetBodyW,
    eyesCyPct: (body.eyesCy / 520) * 100,
    faceCenterDy,
    offscreenY,
    coverScale,
    midCoverScale,
  };
}

export function bootLogoOnlyMarkup() {
  return `<div class="auth-status ef-boot ef-boot-skipped" role="status" aria-busy="true"><span class="sr-only">Cargando ELESFIT</span><div class="ef-boot-logo-wrap" aria-hidden="true"><div class="ef-boot-logo"><svg viewBox="200 300 856 653"><use class="ef-logo-fill" href="#m90" x="200" y="300" width="856" height="653"/></svg></div></div></div>`;
}

function svgEl(doc, tag, attrs) {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function appendSmile(doc, ojos, cxL, cxR, cy) {
  const midX = (cxL + cxR) / 2;
  const smileY = cy + 28;
  const smile = svgEl(doc, "path", {
    class: "ef-rf-smile",
    d: `M${midX - 15} ${smileY} q15 15 30 0`,
  });
  smile.style.transformOrigin = `${midX}px ${smileY + 6}px`;
  ojos.append(smile);
}

function wireRafagaEyes(doc, svg, stage) {
  const ojos = svg.querySelector("[data-ojos]");
  if (!ojos) return;
  const groups = [...ojos.children].filter((n) => n.tagName.toLowerCase() === "g");

  if (groups.length >= 2) {
    let cxL = 123;
    let cxR = 193;
    let cy = 222;
    const sides = [
      { node: groups[0], eyeCls: "ef-rf-eye ef-rf-eye-l", lidCls: "ef-rf-lid ef-rf-lid-l", isRight: false },
      { node: groups[1], eyeCls: "ef-rf-eye ef-rf-eye-r", lidCls: "ef-rf-lid ef-rf-lid-r", isRight: true },
    ];
    for (const side of sides) {
      const ellipses = side.node.querySelectorAll("ellipse");
      const core = ellipses[ellipses.length - 1];
      const cx = Number(core?.getAttribute("cx") || (side.isRight ? 193 : 123));
      const ccy = Number(core?.getAttribute("cy") || 222);
      if (side.isRight) cxR = cx;
      else cxL = cx;
      cy = ccy;
      const wrap = svgEl(doc, "g", { class: side.eyeCls });
      wrap.style.transformOrigin = `${cx}px ${ccy}px`;
      side.node.replaceWith(wrap);
      wrap.append(side.node);
      ojos.append(svgEl(doc, "path", {
        class: side.lidCls,
        d: `M${cx - 15} ${ccy} c5 10 25 10 30 0`,
      }));
      if (side.isRight) {
        ojos.append(svgEl(doc, "path", {
          class: "ef-rf-wink-r",
          d: `M${cx - 16} ${ccy + 4} q16 -20 32 0`,
        }));
      }
    }
    appendSmile(doc, ojos, cxL, cxR, cy);
    svg.dataset.rafagaStage = String(stage);
    return;
  }

  // Etapa dia-0: trae dos <path> cerrados; se agregan los ojos blancos al abrir, guiñar y sonreír.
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
      d: "M176 234 q16 -20 32 0",
    }));
    appendSmile(doc, ojos, 124, 192, 230);
  }
  svg.dataset.rafagaStage = String(stage);
}

function applyRafagaLayout(mover, stage, win) {
  const layout = computeRafagaLayout(stage, win?.innerWidth, win?.innerHeight);
  mover.style.setProperty("--rf-svg-size", `${layout.svgSize.toFixed(1)}px`);
  mover.style.setProperty("--rf-top", `${layout.topSvg.toFixed(1)}px`);
  mover.style.setProperty("--rf-eyes-cy-pct", `${layout.eyesCyPct.toFixed(2)}%`);
  mover.style.setProperty("--rf-face-center-dy", `${layout.faceCenterDy.toFixed(1)}px`);
  mover.style.setProperty("--rf-offscreen-y", `${layout.offscreenY.toFixed(1)}px`);
  mover.style.setProperty("--rf-cover-scale", layout.coverScale.toFixed(2));
  mover.style.setProperty("--rf-mid-cover-scale", layout.midCoverScale.toFixed(2));
}

async function mountBootRafaga(bootEl, { doc, win, storage, fetchImpl = globalThis.fetch, onCleanup } = {}) {
  const mover = bootEl?.querySelector?.(".ef-boot-rafaga-mover");
  if (!bootEl || !mover || typeof fetchImpl !== "function") return false;
  const stage = resolveBootStreakStage({ storage });
  const src = rafagaStageSrc(stage);
  bootEl.dataset.rafagaStage = String(stage);
  applyRafagaLayout(mover, stage, win);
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
    mover.replaceChildren(imported);
    applyRafagaLayout(mover, stage, win);
    if (typeof win?.addEventListener === "function") {
      const onResize = () => {
        if (!bootEl.isConnected) {
          win.removeEventListener("resize", onResize);
          return;
        }
        applyRafagaLayout(mover, stage, win);
      };
      win.addEventListener("resize", onResize, { passive: true });
      onCleanup?.(() => win.removeEventListener("resize", onResize));
    }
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
  let cleanupResize = null;

  const isReduced = () => {
    try { return Boolean(win?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches); }
    catch { return false; }
  };

  function clearResize() {
    if (cleanupResize) { cleanupResize(); cleanupResize = null; }
  }

  function clearLeaving() {
    if (exitTimer) { clearTimeout(exitTimer); exitTimer = 0; }
    if (leavingEl) { leavingEl.remove(); leavingEl = null; }
  }

  function skip() {
    skipped = true;
    clearResize();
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
    void mountBootRafaga(initialBoot, {
      doc,
      win,
      storage,
      fetchImpl,
      onCleanup: (fn) => { cleanupResize = fn; },
    });
  }

  return Object.freeze({
    isActive() {
      return Boolean(root && !root.hidden && root.querySelector(".ef-boot"));
    },
    skip,
    dismiss() {
      clearResize();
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
