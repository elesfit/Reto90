// Este módulo se ejecuta antes de Firebase. El acceso y la presentación comparten una sola instancia.
import { etapas, fija, cargarTira, indice, pintarCuadro, motorRafi } from "./ui/rafaga/rafi.js";

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_STREAK_KEY = "elesfit-boot-streak";
export const BOOT_DURATION_MS = 2800;
export const RAFAGA_STAGES = etapas;

// WebP 480 × 600, alfa > 210 sin el halo. El último píxel del cuerpo queda antes de bottom.
export const RAFAGA_BODY_BOUNDS = Object.freeze({
  0:  { w: 251, top: 263, bottom: 507, eyesCy: 418 },
  1:  { w: 251, top: 261, bottom: 508, eyesCy: 411 },
  7:  { w: 251, top: 258, bottom: 508, eyesCy: 411 },
  14: { w: 251, top: 236, bottom: 508, eyesCy: 411 },
  30: { w: 251, top: 214, bottom: 508, eyesCy: 411 },
  60: { w: 250, top: 194, bottom: 508, eyesCy: 411 },
  90: { w: 250, top: 175, bottom: 508, eyesCy: 411 },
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

export function bootLogoOnlyMarkup() {
  return `<div class="auth-status ef-boot ef-boot-skipped" role="status" aria-busy="true"><span class="sr-only">Cargando ELESFIT</span><div class="ef-boot-logo-wrap" aria-hidden="true"><div class="ef-boot-logo"><img src="../assets/logo-elesfit.png" alt=""></div></div></div>`;
}

export const rafagaStageSrc = stage => fija(etapas.includes(stage) ? stage : 7);
const paso = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function computeRafagaLayout(stage, width, height) {
  const body = RAFAGA_BODY_BOUNDS[stage] || RAFAGA_BODY_BOUNDS[90];
  // También en los extremos del teléfono hay que esconder la curva inferior.
  const bodyWidth = Math.max(width * 1.75, height * .91);
  const eyesY = height * .76;
  const scale = bodyWidth / body.w;
  return { bodyWidth, eyesY, scale, offscreenY: height - eyesY + 345 * scale,
    tipY: eyesY - (body.eyesCy - body.top) * scale, faceCenterDy: height / 2 - eyesY };
}

export function poseInicio(t) {
  const cara = t < .61 ? "cerrados" : t < .69 ? "medio" : t < .93 ? "calma" :
    t < 1.02 ? "cerrados" : t < 1.22 ? "calma" : t < 1.52 ? "guino" : t < 1.65 ? "calma" : "risa";
  const acercar = paso(1.68, 2.14, t);
  const juntar = paso(1.89, 2.14, t);
  // El giro de los ojos continúa en el monograma, con una sola escala para ambos ejes.
  const apertura = paso(2.10, 2.37, t);
  const logo = t < 2.29 ? 1.055 * paso(2.10, 2.29, t) : 1 + .055 * (1 - paso(2.29, 2.4, t));
  return { cara, acercar, juntar, logo, apertura, subida: 1 - (1 - paso(0, .61, t)) ** 2 };
}

function animar(boot, win) {
  const canvas = boot.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const marca = boot.querySelector(".ef-boot-logo-wrap");
  const foto = new Image();
  foto.src = fija(90, false, "cerrados");
  let motor, tira, anterior = 0, muestras = 0;
  let raf, cancelado = false, layout, w, h;
  const inicio = win.performance.now();
  function ajustar() {
    w = win.innerWidth;
    h = win.innerHeight;
    const ratio = Math.min(win.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    layout = computeRafagaLayout(90, w, h);
  }
  ajustar();
  win.addEventListener("resize", ajustar);
  function usarTira() {
    motor?.liberar();
    motor = null;
    if (!cancelado) cargarTira(90).then(im => { if (!cancelado) tira = im; }, () => {});
  }
  motorRafi(288, () => cancelado, foto).then(m => {
    if (cancelado) return m?.liberar();
    if (!m) return usarTira();
    motor = m;
  }).catch(usarTira);

  function cuadro(ms) {
    if (cancelado) return;
    const t = Math.max(0, (ms - inicio) / 1000);
    const { cara, acercar, juntar, logo, apertura, subida } = poseInicio(t);
    const zoom = 1 + 3.8 * acercar;
    const { eyesY, scale, offscreenY, faceCenterDy } = layout;
    const y = eyesY + faceCenterDy * acercar + (1 - subida) * offscreenY;
    if (motor || tira || foto.naturalWidth) {
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, y);
      ctx.scale(scale * zoom, scale * zoom);
      ctx.translate(-240, -411);
      const foco = Math.min(.78, w / (scale * 305));
      const listo = motor?.pintar(ctx, t, {
        cara, llama: 1,
        gesto: {
          desplazamiento: -70, foco: acercar, giro: -Math.PI * juntar,
          escala: foco * (1 + .22 * acercar) * (1 - juntar) / zoom,
        },
      });
      if (!boot.dataset.rafagaStage && (listo || foto.naturalWidth || tira)) boot.dataset.rafagaStage = "90";
      if (!listo) {
        if (tira) pintarCuadro(ctx, tira, indice(t), 0, 0, 480);
        else if (foto.naturalWidth) ctx.drawImage(foto, -8, 0);
      } else if (!anterior) anterior = ms;
      else if (++muestras >= 8) {
        if (muestras * 1000 < 24 * (ms - anterior)) motor.reducir();
        muestras = 0;
        anterior = ms;
      }
    }
    if (apertura > 0) {
      canvas.parentElement.style.setProperty("--apertura", (apertura * 120 - 20) + "%");
      marca.style.transform = t >= 2.4 ? "none" : `rotate(${(1 - logo) * 18}deg) scale(${logo})`;
    }
    if (t < 2.4) raf = win.requestAnimationFrame(cuadro);
    else detener();
  }
  function detener() {
    cancelado = true;
    win.cancelAnimationFrame(raf);
    win.removeEventListener("resize", ajustar);
    motor?.liberar();
    motor = tira = null;
  }
  boot.classList.add("ef-boot-ready");
  raf = win.requestAnimationFrame(cuadro);
  return detener;
}
export function createBootIntro(root, { doc = globalThis.document, win = globalThis.window } = {}) {
  const boot = root?.querySelector(".ef-boot");
  const motion = win?.matchMedia?.("(prefers-reduced-motion: reduce)");
  const full = boot && doc.documentElement.dataset.efBoot === "full" && !motion?.matches;
  let finished = !full;
  let appReady = false;
  let detener;
  let timer, primerCuadro;

  function skip() {
    if (finished) return;
    finished = true;
    win.clearTimeout(timer);
    win.clearTimeout(primerCuadro);
    detener?.();
    // Si se suspendieron los cuadros, dejar siempre la marca completa mientras carga el acceso.
    if (!appReady) {
      boot.classList.add("ef-boot-skipped");
      boot.querySelector(".ef-boot-logo-wrap").style.removeProperty("transform");
    }
    motion?.removeEventListener?.("change", skip);
    boot.removeEventListener("click", skip);
    if (appReady) boot.remove();
  }

  if (full) {
    // El acceso puede reemplazar su contenido o esconderse antes del último
    // cuadro. Mantenemos un único lienzo, sin clonar ni reiniciar la animación.
    boot.id = "ef-boot-intro";
    doc.body.append(boot);
    boot.addEventListener("click", skip);
    motion?.addEventListener?.("change", skip);
    timer = win.setTimeout(skip, BOOT_DURATION_MS);
    try { detener = animar(boot, win); } catch { skip(); }
  }
  return Object.freeze({
    isActive() {
      return Boolean((full && !appReady) || (root && !root.hidden && root.querySelector(".ef-boot")));
    },
    skip,
    dismiss() {
      appReady = true;
      if (finished) boot?.remove();
      else if (!boot.dataset.rafagaStage && !primerCuadro) {
        // Un acceso rápido puede adelantarse a la decodificación de la foto precargada.
        primerCuadro = win.setTimeout(() => { if (!boot.dataset.rafagaStage) skip(); }, 200);
      }
    },
  });
}
export const bootIntro = typeof document === "undefined" ? null :
  createBootIntro(document.getElementById("access-root"));
