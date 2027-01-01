// Este módulo se ejecuta antes de Firebase. El acceso y la presentación comparten una sola instancia.
import { sonarInicio } from "./ui/sonidos.js";
import { etapas, fija, cargarTira, indice, pintarCuadro, motorRafi } from "./ui/rafaga/rafi.js";

export const BOOT_DAY_KEY = "elesfit-boot-day";
export const BOOT_STREAK_KEY = "elesfit-boot-streak";
export const BOOT_DURATION_MS = 2800;
export const RAFAGA_STAGES = etapas;

// WebP 480 × 600, alfa > 210 sin el halo. El último píxel del cuerpo queda antes de bottom.
// `w` es el cuerpo, que tapa la pantalla; `ancho` suma las estrellas de los costados.
export const RAFAGA_BODY_BOUNDS = Object.freeze({
  vivo: { w: 250, top: 175, bottom: 508, eyesCy: 411 }, // el que se mueve en la presentación
  0:  { w: 130, top: 380, bottom: 508, eyesCy: 465 },
  1:  { w: 144, top: 365, bottom: 508, eyesCy: 454 },
  3:  { w: 159, top: 343, bottom: 508, eyesCy: 448 },
  7:  { w: 175, top: 316, bottom: 508, eyesCy: 442 },
  14: { w: 189, top: 288, bottom: 508, eyesCy: 435 },
  21: { w: 207, top: 254, bottom: 508, eyesCy: 428 },
  30: { w: 225, top: 220, bottom: 508, eyesCy: 421 },
  60: { w: 242, top: 174, bottom: 508, eyesCy: 414 },
  75: { w: 260, top: 143, bottom: 508, eyesCy: 407 },
  90: { w: 276, ancho: 352, top: 119, bottom: 508, eyesCy: 397 },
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
  const body = RAFAGA_BODY_BOUNDS[stage] || RAFAGA_BODY_BOUNDS.vivo;
  // También en los extremos del teléfono hay que esconder la curva inferior.
  const bodyWidth = Math.max(width * 1.75, height * .91);
  const eyesY = height * .76;
  const scale = bodyWidth / body.w;
  return { bodyWidth, eyesY, scale, offscreenY: height - eyesY + Math.max(345, body.eyesCy - body.top + 10) * scale,
    tipY: eyesY - (body.eyesCy - body.top) * scale, faceCenterDy: height / 2 - eyesY };
}

export function poseInicio(t) {
  const cara = t < .61 ? "cerrados" : t < .69 ? "medio" : t < .93 ? "calma" :
    t < 1.02 ? "cerrados" : t < 1.22 ? "calma" : t < 1.52 ? "guino" : t < 1.65 ? "calma" : "risa";
  const acercar = paso(1.6, 2.06, t);
  const trazo = Math.max(0, Math.min(1, (t - 1.76) / (2.3 - 1.76)));
  const escalaEF = 1 + .055 * (paso(2.12, 2.3, t) - paso(2.3, 2.4, t));
  return { cara, acercar, trazo, escalaEF, subida: 1 - (1 - paso(0, .61, t)) ** 2 };
}

// La cara de «risa» tiene cinco trazos cerrados. Muestreamos el contorno
// real de cada uno de izquierda a derecha, por arriba y por abajo.
function perfil(d) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const largo = path.getTotalLength();
  const muestras = 64;
  const puntos = Array.from({ length: muestras }, (_, i) => path.getPointAtLength(largo * i / muestras));
  const izq = puntos.reduce((a, p, i) => p.x < puntos[a].x ? i : a, 0);
  const der = puntos.reduce((a, p, i) => p.x > puntos[a].x ? i : a, 0);
  const borde = sentido => {
    const n = ((der - izq) * sentido + muestras) % muestras;
    return Array.from({ length: n + 1 }, (_, i) => puntos[(izq + i * sentido + muestras) % muestras]);
  };
  const a = borde(1), b = borde(-1);
  return a[Math.floor(a.length / 2)].y < b[Math.floor(b.length / 2)].y ? [a,b] : [b,a];
}

// Las secciones salen del alfa del logo llevado a 240 × 117. Solo se
// leen una vez. En reposo se muestra el propio PNG a su escala natural.
export function seccionesEF(imagen) {
  const lienzo = document.createElement("canvas");
  lienzo.width = 240;
  lienzo.height = 117;
  const ctx = lienzo.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagen, 0, 0, 240, 117);
  const { data } = ctx.getImageData(0, 0, 240, 117);
  function fila(y, inicio = 0, fin = 240, borde = y) {
    const alfa = x => data[4 * (y * 240 + x) + 3];
    while (inicio < fin && alfa(inicio) < 128) inicio++;
    while (fin > inicio && alfa(fin - 1) < 128) fin--;
    return [inicio, fin, borde];
  }
  // Tomar las filas interiores para evitar los píxeles semitransparentes del borde.
  const [, extremo] = fila(88, 152);
  const [punta] = fila(113, 165);
  return [
    [fila(4, 0, 102, 3), fila(29, 0, 114, 30)], // párpados
    [fila(4, 102, 240, 3), fila(30, 114, 240, 32)],
    [fila(46, 0, 240, 45), fila(71, 0, 240, 73)], // boca
    [fila(89, 0, 150, 88), fila(113, 0, 165, 114)],
    [fila(73, 0, 240, 71), [punta, extremo, 114, 90]], // lengua → diagonal
    [fila(32), fila(43)], // unión de las dos barras
  ];
}

const mezclar = (a, b, t) => a + (b - a) * t;

function formarEF(ctx, perfiles, bandas, avance, ancho) {
  const origen = ctx.getTransform();
  const { width, height } = ctx.canvas;
  ctx.resetTransform();
  ctx.fillStyle = `rgba(0,0,0,${paso(0, .76, avance)})`;
  ctx.fillRect(0, 0, width, height);
  const escala = ancho / 240;
  const xEF = x => width / 2 + (x - 120) * escala;
  const yEF = y => height / 2 + (y - 58.5) * escala;

  // El trazo de cada párpado se endereza y se ensancha. La sonrisa
  // lo sigue unas décimas después, sin que ningún trazo colapse a cero.
  const color = paso(.08, .8, avance);
  perfiles.forEach((perfil, i) => {
    const u = paso(i * .035, .84 + i * .04, avance);
    ctx.fillStyle = i === 4 ? "#E6454D" :
      `rgb(${255-25*color},${255-186*color},${255-178*color})`;
    ctx.beginPath();
    perfil.forEach((borde, j) => {
      const [inicio, fin, arriba, abajo = arriba] = bandas[i][j];
      for (let k = 0; k < borde.length; k++) {
        const n = j ? borde.length - 1 - k : k;
        const p = borde[n];
        const f = n / (borde.length - 1);
        const x = mezclar(inicio, fin, f);
        const y = mezclar(arriba, abajo, f);
        ctx.lineTo(mezclar(origen.a*p.x + origen.c*p.y + origen.e, xEF(x), u),
          mezclar(origen.b*p.x + origen.d*p.y + origen.f, yEF(y), u));
      }
    });
    ctx.closePath();
    ctx.fill();
  });
  // La diagonal se prolonga desde el párpado derecho hacia la sonrisa.
  const unir = paso(.73, .98, avance);
  if (unir > 0) {
    const [[a,b,y], [c,d,z]] = bandas[5];
    ctx.beginPath();
    ctx.moveTo(xEF(a), yEF(y - 4));
    ctx.lineTo(xEF(b), yEF(y - 4));
    ctx.lineTo(xEF(mezclar(b,d,unir)), yEF(mezclar(y - 4,z + 4,unir)));
    ctx.lineTo(xEF(mezclar(a,c,unir)), yEF(mezclar(y - 4,z + 4,unir)));
    ctx.fill();
  }
}

function animar(boot, win) {
  const canvas = boot.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const marca = boot.querySelector(".ef-boot-logo-wrap");
  const imagen = marca.querySelector("img");
  let perfiles, bandas;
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
    layout = computeRafagaLayout("vivo", w, h);
  }
  ajustar();
  win.addEventListener("resize", ajustar);
  function usarTira() {
    motor?.liberar();
    motor = null;
    if (!cancelado) cargarTira(90, true).then(im => { if (!cancelado) tira = im; }, () => {});
  }
  motorRafi(288, () => cancelado, foto).then(m => {
    if (cancelado) return m?.liberar();
    if (!m) return usarTira();
    motor = m;
  }).catch(usarTira);

  function cuadro(ms) {
    if (cancelado) return;
    const t = Math.max(0, (ms - inicio) / 1000);
    const { cara, acercar, trazo, escalaEF, subida } = poseInicio(t);
    if (trazo === 1) {
      // Entrega en el mismo centro, tamaño y color. Nunca se superponen.
      ctx.resetTransform();
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      marca.style.transform = escalaEF === 1 ? "none" : `scale(${escalaEF})`;
      if (t < 2.4) raf = win.requestAnimationFrame(cuadro);
      else detener();
      return;
    }
    if (!bandas && t > .7 && imagen.naturalWidth) bandas = seccionesEF(imagen);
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
          desplazamiento: -70, foco: acercar, giro: 0,
          escala: foco * (1 + .1 * acercar) / zoom,
          trazar: trazo > 0 && bandas ? (ctx, risa) => {
            if (!perfiles) {
              const [labio, izq, der] = risa.ojos.match(/M[^Z]+Z/g);
              perfiles = [izq, der, labio, risa.boca, risa.lengua].map(perfil);
            }
            formarEF(ctx, perfiles, bandas, trazo, Math.min(.4 * w, 180) * canvas.width / w * escalaEF);
          } : null,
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
    raf = win.requestAnimationFrame(cuadro);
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
    try { detener = animar(boot, win); void sonarInicio(); } catch { skip(); }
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
