// Control liviano de la animación de inicio (ef-boot) con Ráfaga gigante (mapa/ui/rafaga).
// Primera vez del día: secuencia completa (2,8 s). Luego o con reducir movimiento: logo fijo.
// Usa el día de racha guardado; si no hay, dia-7. Nunca demora la carga real y tocar la salta.

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_STREAK_KEY = "elesfit-boot-streak";
const BOOT_DURATION_MS = 2800;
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
  const vw = Number(viewportWidth) || 390;
  const vh = Number(viewportHeight) || 844;
  // La punta asoma al 40% y la expresión queda centrada, independientemente
  // de la relación de aspecto y de la altura de la llama de cada etapa.
  const tipY = vh * .4;
  const eyesY = vh * .57;
  const split = vh * .54;
  return {
    tipY, eyesY, split,
    bodyWidth: vw * (stage >= 30 ? 1.64 : 1.34),
    top: split - 2 * (split - tipY),
    faceSize: Math.min(vw, vh * .6),
    offscreenY: vh - tipY + 24,
    faceCenterDy: vh / 2 - eyesY,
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

function mountExpression(doc, ojos, cxL, cxR, cy) {
  const midX = (cxL + cxR) / 2;
  // La expresión conserva su proporción mientras el fuego se acerca.
  const face = svgEl(doc, "svg", {
    class: "ef-boot-face", "aria-hidden": "true",
    viewBox: [midX - 90, cy - 90, 180, 180].join(" "),
  });
  ojos.ownerSVGElement.after(face);
  face.append(ojos);
  ojos.style.transformOrigin = `${midX}px ${cy}px`;
  const smileY = cy + 28;
  const smile = svgEl(doc, "path", {
    class: "ef-rf-smile",
    d: `M${midX - 15} ${smileY} q15 15 30 0`,
  });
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
    mountExpression(doc, ojos, cxL, cxR, cy);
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
    mountExpression(doc, ojos, 124, 192, 230);
  }
  svg.dataset.rafagaStage = String(stage);
}

// Dos ventanas sobre un único dibujo. Arriba se ve desde el halo hasta los
// ojos. Abajo se prolonga solo el color de la cara, sin llegar al mentón.
// El recorte sigue al dibujo durante todo el acercamiento.
function frameFlame(doc, zoom, imported, stage) {
  const { w, top, eyesCy, bottom } = RAFAGA_BODY_BOUNDS[stage];
  const x = 260 - w;
  const height = (eyesCy - top) * 2;
  const drawing = imported.querySelector("[data-pose]").parentNode;
  drawing.id = "ef-boot-drawing";
  imported.classList.add("ef-boot-body");
  imported.setAttribute("preserveAspectRatio", "none");
  imported.setAttribute("viewBox", [x, eyesCy - height, w * 2, height].join(" "));
  const lower = svgEl(doc, "svg", {
    class: "ef-boot-lower", "aria-hidden": "true", preserveAspectRatio: "none",
    viewBox: [x, eyesCy, w * 2, (bottom - eyesCy) * .44].join(" "),
  });
  lower.append(svgEl(doc, "use", { href: "#ef-boot-drawing" }));
  zoom.append(lower);
}

function applyRafagaLayout(mover, stage, win) {
  const { bodyWidth, top, split, eyesY, faceSize, offscreenY, faceCenterDy } =
    computeRafagaLayout(stage, win?.innerWidth, win?.innerHeight);
  mover.style.setProperty("--rf-width", bodyWidth + "px");
  mover.style.setProperty("--rf-top", top + "px");
  mover.style.setProperty("--rf-split", split + "px");
  // Compensa la perspectiva de la parte superior en el punto medio (la punta).
  mover.style.setProperty("--rf-taper", -1.2 / (split - top));
  mover.style.setProperty("--rf-eyes", eyesY + "px");
  mover.style.setProperty("--rf-face-size", faceSize + "px");
  mover.style.setProperty("--rf-face-center-dy", faceCenterDy + "px");
  mover.style.setProperty("--rf-offscreen-y", offscreenY + "px");
}

async function mountBootRafaga(bootEl, { doc, win, storage, fetchImpl = globalThis.fetch, onCleanup } = {}) {
  const mover = bootEl?.querySelector?.(".ef-boot-rafaga-mover");
  if (!bootEl || !mover || typeof fetchImpl !== "function") return false;
  const stage = resolveBootStreakStage({ storage });
  const src = rafagaStageSrc(stage);
  bootEl.dataset.rafagaStage = String(stage);
  try {
    const res = await fetchImpl(src);
    if (!res?.ok) return false;
    const text = await res.text();
    if (!bootEl.isConnected || bootEl.classList.contains("ef-boot-skipped")) return false;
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
    const zoom = doc.createElement("div");
    zoom.className = "ef-boot-zoom";
    mover.replaceChildren(zoom, imported);
    wireRafagaEyes(doc, imported, stage);
    zoom.append(imported);

    frameFlame(doc, zoom, imported, stage);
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
    return true;
  } catch {
    if (bootEl.isConnected) bootEl.classList.add("ef-boot-skipped");
    return false;
  }
}

export function createBootIntro(root, { doc = globalThis.document, win = globalThis.window, storage = globalThis.localStorage, fetchImpl = globalThis.fetch } = {}) {
  const boot = root?.querySelector(".ef-boot");
  const motion = win?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const full = boot && doc.documentElement.dataset.efBoot === "full" && !motion?.matches;
  let finished = !full;
  let appReady = false;
  let cleanupResize;
  let timer;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    cleanupResize?.();
    motion?.removeEventListener?.("change", skip);
    boot.removeEventListener("click", skip);
    if (appReady) boot.remove();
  }

  function skip() {
    boot?.classList.add("ef-boot-skipped");
    finish();
  }

  if (full) {
    // El acceso puede reemplazar su contenido o esconderse antes del último
    // cuadro. Mantenemos un único SVG, sin clonar ni reiniciar la animación.
    boot.id = "ef-boot-intro";
    doc.body.append(boot);
    boot.addEventListener("click", skip);
    motion?.addEventListener?.("change", skip);
    // Si el recurso no llega, no retenemos la app esperando un dibujo.
    const deadline = performance.now() + BOOT_DURATION_MS;
    timer = setTimeout(skip, 400);
    void mountBootRafaga(boot, {
      doc, win, storage, fetchImpl,
      onCleanup: (fn) => { cleanupResize = fn; },
    }).then(ready => {
      if (!ready || finished) return skip();
      clearTimeout(timer);
      const remaining = deadline - performance.now();
      if (remaining < 2400) return skip();
      // El rebote termina a los 6/7 de la línea de tiempo. Reservamos los
      // últimos 400 ms para el logo incluso si hubo que descargar el SVG.
      boot.style.setProperty("--rf-duration", ((remaining - 400) * 7 / 6) + "ms");
      boot.classList.add("ef-boot-ready");
      timer = setTimeout(finish, remaining);
    });
  }

  return Object.freeze({
    isActive() {
      return Boolean((full && !appReady) || (root && !root.hidden && root.querySelector(".ef-boot")));
    },
    skip,
    dismiss() {
      appReady = true;
      if (finished) boot?.remove();
    },
  });
}
