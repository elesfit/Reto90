/* Guía de inicio de Rafi (6 pantallas, una por función).
   - Usa el módulo reutilizable ./rafi.js (un solo contexto WebGL, liberado al cerrar).
   - Los textos aparecen de inmediato sin esperar a Rafi; fallback a ui/rafi/fijas/ si falta WebGL o algún archivo.
   - Accesible: diálogo modal, trampa de foco, foco en título al cambiar pantalla, soporte de botón Atrás y lector de pantalla. */
import { cargarDatosRafi, capasRafi, crearRafi, rafiFijaSrc } from "./rafi.js";

/** Título, texto, botón y qué señala Rafi: una pestaña de la barra (0 a 4) o «ayuda» (Mi cuenta, arriba). */
export const TEXTOS_GUIA = Object.freeze([
  ["Hola, soy Rafi", "Te voy a acompañar los 90 días del reto. Te muestro la app en 6 pasos cortos.", "Empezar"],
  ["Tu racha me enciende", "Los días de entreno, sumás cuando entrenás. Los de descanso, si llegás a tu meta de pasos. Solo se corta si faltás a un entreno. A los 7, 30, 60 y 90 días ganás un cofre.", "Siguiente"],
  ["Todo empieza en Hoy", "Ahí ves qué te toca, cargás tus pasos y marcás tu comida.", "Siguiente", 0],
  ["Entrená paso a paso", "En Entrenar está tu semana. Cada ejercicio te muestra cómo se hace, y vos anotás kilos y repeticiones.", "Siguiente", 1],
  ["Mirá cómo vas", "En Reto está el ranking, tu mapa de 13 semanas y tus logros. En Progreso, tu cambio desde el primer día.", "Siguiente", 2],
  ["El grupo te acompaña", "En Comunidad compartís con el grupo, solo si querés sumarte. ¿Tenés una duda? Tocá «Mi cuenta», arriba, y después «Ayuda».", "Ir a Hoy", 3],
].map(Object.freeze));
const ULTIMO = TEXTOS_GUIA.length - 1;

const FIJAS_RESPALDO = [
  rafiFijaSrc({ cara: "risa" }),
  rafiFijaSrc({ dia: 30 }),
  rafiFijaSrc({ cara: "calma" }),
  rafiFijaSrc({ dia: 14 }),
  rafiFijaSrc({ dia: 60 }),
  rafiFijaSrc({ cara: "risa" }),
];
const GRIS_SRC = rafiFijaSrc({ dia: 0 });

// Los mismos íconos que el menú de verdad: se copian de ahí para que no queden distintos.
const iconoDelMenu = (i) => document.querySelectorAll?.(".nav button .nav-inactivo")[i]?.outerHTML.replace(/ class="[^"]*"/, "");
const ICONO_CUENTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>';
const TABS_APP = [
  ["Hoy", '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'],
  ["Entrenar", '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'],
  ["Reto", '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 20h8"/>'],
  ["Comunidad", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>'],
  ["Progreso", '<path d="M3 20h18M5 16l5-5 4 3 6-7M15 7h5v5"/>'],
];

const lim = (n) => Math.max(0, Math.min(1, n));
const paso = (a, b, t) => { const u = lim((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const resorte = (t) => (t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(9 * t));
const entre = (t, a, b) => paso(a, a + 0.32, t) * (1 - paso(b, b + 0.32, t));
const parpadeo = (t, c) => { const u = Math.abs(t - c); return u < 0.05 ? "cerrados" : u < 0.11 ? "medio" : ""; };
export const T3 = 5.2;

/** Qué hace Rafi en cada pantalla (tiempos y movimientos aprobados). */
export function actuarGuia(n, t) {
  const e = { cara: "calma", llama: 1, mira: [0, 0], y: 0, ex: 1, ey: 1, gris: 0, focoTab: 0, focoAyuda: 0 };
  if (n === 0) {
    const r = resorte(t - 0.1);
    e.y = (1 - r) * 620;
    e.ey = 1 + 0.10 * (1 - r);
    e.ex = 1 - 0.06 * (1 - r);
    e.cara = t < 0.75 ? "cerrados" : t < 0.83 ? "medio" : parpadeo(t, 1.7) || (t > 2.2 && t < 4 ? "risa" : parpadeo(t % 4, 3.4) || "calma");
  }
  if (n === 1) {
    e.gris = 1 - paso(0.9, 1.35, t);
    const r = resorte((t - 1) * 0.8);
    e.llama = 0.42 + 0.58 * Math.min(1.04, Math.max(0, r));
    const s = Math.sin(Math.PI * lim((t - 1) / 0.5)) * 0.07;
    e.ey = 1 + s;
    e.ex = 1 - s * 0.7;
    e.cara = t < 1.55 ? "cerrados" : t < 1.63 ? "medio" : t > 2.1 && t < 3.9 ? "risa" : parpadeo(t % 4, 1) || "calma";
  }
  if (n >= 2) {
    // Mira la pestaña que se explica. En la última, además, el botón de Mi cuenta.
    const u = ((t % T3) + T3) % T3, ultimo = n === ULTIMO;
    const tab = ultimo ? entre(u, 0.5, 2) : entre(u, 0.5, 3.6), ayuda = ultimo ? entre(u, 2.6, 4.1) : 0;
    const lado = (TEXTOS_GUIA[n][3] - 2) * 0.31;
    e.mira = [lado * tab + (-0.95) * ayuda, tab - ayuda];
    e.cara = parpadeo(u, 0.5) || parpadeo(u, 2.55) || parpadeo(u, 4.3) || "calma";
    e.focoTab = tab;
    e.focoAyuda = ayuda;
  }
  return e;
}

const CUADRO_QUIETO = [3, 3, 1, 1, 1, 1];

/** Controlador de la guía de inicio. Mantiene a lo sumo una instancia y un contexto WebGL abiertos. */
export function crearControladorGuia({
  contenedor = () => document.body,
  alTerminar = () => {},
  alSaltar = () => {},
  alAbrir = () => {},
  alCerrar = () => {},
  cargarDatos = cargarDatosRafi,
  crearRenderer = crearRafi,
  reducirMovimiento = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
} = {}) {
  let activa = null;

  function cerrar(motivo = "cerrar") {
    if (!activa) return false;
    const s = activa;
    activa = null;
    s.viva = false;
    if (s.raf) cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.eventos.abort();
    if (s.rafi) {
      try { s.rafi.destruir?.(); } catch {}
      s.rafi = null;
    }
    if (s.aux) { s.aux.width = 0; s.aux.height = 0; s.aux = null; s.auxCtx = null; }
    s.el.remove();
    for (const [nodo, previo] of s.inertes) nodo.inert = previo;
    if (s.focoPrevio && s.focoPrevio.isConnected) {
      try { s.focoPrevio.focus({ preventScroll: true }); } catch {}
    }
    alCerrar(motivo);
    if (motivo === "terminar") alTerminar();
    else if (motivo === "saltar") alSaltar();
    return true;
  }

  function abrir() {
    if (activa) cerrar("reemplazo");
    const host = typeof contenedor === "function" ? contenedor() : contenedor;
    if (!host) return null;

    const focoPrevio = document.activeElement;
    const el = document.createElement("div");
    el.className = "gr-guia";
    el.id = "guia-rafi";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "gr-titulo");
    el.dataset.paso = "0";
    el.innerHTML = `<div class="gr-marco">
      <div class="gr-arriba">
        <span class="gr-ayuda" hidden aria-hidden="true">${ICONO_CUENTA}</span>
        <div class="gr-puntos" aria-hidden="true">${"<i></i>".repeat(TEXTOS_GUIA.length)}</div>
        <button type="button" class="gr-saltar">Saltar</button>
      </div>
      <div class="gr-escena" aria-hidden="true">
        <canvas width="480" height="600" hidden aria-hidden="true"></canvas>
        <img class="gr-fija" alt="" decoding="async" aria-hidden="true">
      </div>
      <div class="gr-texto">
        <h1 id="gr-titulo" tabindex="-1"></h1>
        <p id="gr-desc"></p>
      </div>
      <p class="gr-paso" role="status"></p>
      <div class="gr-botones"><button type="button" class="gr-antes" hidden>Anterior</button><button type="button" class="gr-ir"></button></div>
    </div>
    <div class="gr-barra" hidden aria-hidden="true"><div class="gr-barra-wrap">${TABS_APP.map(([label, path], i) => `<span class="gr-tab">${iconoDelMenu(i) || `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`}<span>${label}</span></span>`).join("")}</div></div>`;

    const inertes = [];
    for (const hijo of [...host.children]) {
      if (hijo === el) continue;
      inertes.push([hijo, Boolean(hijo.inert)]);
      hijo.inert = true;
    }
    host.append(el);

    const q = (sel) => el.querySelector(sel);
    const cv = q("canvas");
    const ctx = cv.getContext?.("2d") || null;
    const fija = q(".gr-fija");
    const h1 = q("#gr-titulo");
    const desc = q("#gr-desc");
    const btnIr = q(".gr-ir");
    const btnAntes = q(".gr-antes");
    const btnSaltar = q(".gr-saltar");
    const pasoEl = q(".gr-paso");
    const tabs = [...el.querySelectorAll(".gr-tab")];
    const ayudaEl = q(".gr-ayuda");
    const barraEl = q(".gr-barra");
    const textoEl = q(".gr-texto");
    const puntos = [...el.querySelectorAll(".gr-puntos i")];
    const eventos = new AbortController();
    const { signal } = eventos;

    const estado = {
      viva: true,
      el,
      inertes,
      focoPrevio,
      eventos,
      paso: 0,
      t0: performance.now(),
      raf: 0,
      rafi: null,
      datos: null,
      grisImg: null,
      grisLista: false,
      aux: null,
      auxCtx: null,
      usandoCanvas: false,
    };
    activa = estado;

    function enfocarTitulo() {
      try { h1.focus({ preventScroll: true }); } catch {}
    }

    function pintar(n, t) {
      if (!estado.viva || !estado.rafi || !estado.datos || !ctx) return false;
      const e = actuarGuia(n, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 480, 600);
      ctx.translate(240, 515 + e.y);
      ctx.scale(e.ex, e.ey);
      ctx.translate(-240, -515);

      if (e.gris >= 1 && estado.grisLista) {
        ctx.globalAlpha = 1;
        ctx.drawImage(estado.grisImg, 0, 0, 480, 600);
      } else if (e.gris > 0 && estado.grisLista) {
        if (!estado.aux) {
          estado.aux = document.createElement("canvas");
          estado.aux.width = 480;
          estado.aux.height = 600;
          estado.auxCtx = estado.aux.getContext("2d");
        }
        estado.auxCtx.clearRect(0, 0, 480, 600);
        estado.rafi.pintar(estado.auxCtx, capasRafi(t, { cara: e.cara, llama: e.llama }, estado.datos), t, { llama: e.llama, mira: e.mira });
        ctx.save();
        ctx.globalAlpha = 1 - e.gris;
        ctx.drawImage(estado.aux, 0, 0);
        ctx.globalAlpha = e.gris;
        ctx.drawImage(estado.grisImg, 0, 0, 480, 600);
        ctx.restore();
      } else {
        estado.rafi.pintar(ctx, capasRafi(t, { cara: e.cara, llama: e.llama }, estado.datos), t, { llama: e.llama, mira: e.mira });
      }

      // Al entrar sube desde atrás del texto: el borde de abajo se desvanece, nunca se ve cortado.
      if (e.y > 1) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const g = ctx.createLinearGradient(0, 470, 0, 575);
        g.addColorStop(0, "#000");
        g.addColorStop(1, "#0000");
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 480, 600);
        ctx.globalCompositeOperation = "source-over";
      }

      if (n >= 2) {
        barraEl.classList.toggle("foco", e.focoTab > 0.35);
        ayudaEl.classList.toggle("foco", e.focoAyuda > 0.35);
      } else {
        barraEl.classList.remove("foco");
        ayudaEl.classList.remove("foco");
      }
      return true;
    }

    function mostrarFija(n) {
      fija.src = FIJAS_RESPALDO[n] || FIJAS_RESPALDO[0];
      fija.hidden = false;
      cv.hidden = true;
      estado.usandoCanvas = false;
    }

    function mostrarCanvas() {
      if (!estado.usandoCanvas) {
        estado.usandoCanvas = true;
        cv.hidden = false;
        fija.hidden = true;
      }
    }

    function actualizarMovimiento() {
      if (!estado.viva) return;
      if (estado.raf) { cancelAnimationFrame(estado.raf); estado.raf = 0; }
      if (!estado.rafi || !estado.datos) {
        mostrarFija(estado.paso);
        return;
      }
      if (reducirMovimiento()) {
        mostrarCanvas();
        pintar(estado.paso, CUADRO_QUIETO[estado.paso]);
        return;
      }
      if (document.hidden) return;
      mostrarCanvas();
      const cuadro = (ahora) => {
        if (!estado.viva || document.hidden || reducirMovimiento()) { estado.raf = 0; return; }
        pintar(estado.paso, Math.max(0, (ahora - estado.t0) / 1000));
        estado.raf = requestAnimationFrame(cuadro);
      };
      estado.raf = requestAnimationFrame(cuadro);
    }

    function irAPaso(i) {
      estado.paso = Math.max(0, Math.min(ULTIMO, i));
      estado.t0 = performance.now();
      const [titulo, parrafo, boton] = TEXTOS_GUIA[estado.paso];
      el.dataset.paso = String(estado.paso);
      h1.textContent = titulo;
      desc.textContent = parrafo;
      btnIr.textContent = boton;
      textoEl.scrollTop = 0;
      puntos.forEach((d, k) => d.classList.toggle("si", k === estado.paso));
      const esFinal = estado.paso === ULTIMO, tab = TEXTOS_GUIA[estado.paso][3];
      pasoEl.textContent = `Paso ${estado.paso + 1} de ${TEXTOS_GUIA.length}`;
      btnAntes.hidden = estado.paso === 0;
      tabs.forEach((x, k) => x.classList.toggle("on", k === tab || (tab === 2 && k === 4)));
      btnSaltar.hidden = esFinal;
      ayudaEl.hidden = !esFinal;
      barraEl.hidden = tab === undefined;
      barraEl.classList.remove("foco");
      ayudaEl.classList.remove("foco");
      if (!estado.usandoCanvas) mostrarFija(estado.paso);
      else if (reducirMovimiento()) pintar(estado.paso, CUADRO_QUIETO[estado.paso]);
      enfocarTitulo();
    }

    // Los textos y la imagen fija aparecen de inmediato, sin esperar a WebGL ni a rafi-fuego.json.
    irAPaso(0);

    btnIr.addEventListener("click", () => {
      if (estado.paso < ULTIMO) irAPaso(estado.paso + 1);
      else cerrar("terminar");
    }, { signal });

    btnAntes.addEventListener("click", () => irAPaso(estado.paso - 1), { signal });
    btnSaltar.addEventListener("click", () => cerrar("saltar"), { signal });

    // Trampa de foco y Escape dentro del diálogo.
    document.addEventListener("keydown", (e) => {
      if (!estado.viva) return;
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar(estado.paso === ULTIMO ? "terminar" : "saltar");
        return;
      }
      if (e.key !== "Tab") return;
      const enfocables = [btnSaltar, btnAntes, btnIr].filter((b) => b && !b.hidden && !b.disabled);
      if (!enfocables.length) return;
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const actual = document.activeElement;
      if (!el.contains(actual) || actual === h1) {
        e.preventDefault();
        (e.shiftKey ? ultimo : primero).focus();
      } else if (e.shiftKey && actual === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && actual === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }, { signal });

    document.addEventListener("visibilitychange", () => {
      if (!estado.viva) return;
      if (document.hidden) {
        if (estado.raf) { cancelAnimationFrame(estado.raf); estado.raf = 0; }
      } else {
        actualizarMovimiento();
      }
    }, { signal });

    const mediaReduce = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
    mediaReduce?.addEventListener?.("change", actualizarMovimiento, { signal });

    // Precargar dia-0.webp para el paso 2 y levantar WebGL en segundo plano sin bloquear los textos.
    if (typeof Image === "function") {
      const gris = new Image();
      gris.onload = () => { estado.grisImg = gris; estado.grisLista = true; };
      gris.src = GRIS_SRC;
    }

    void Promise.resolve()
      .then(() => cargarDatos())
      .then((datos) => {
        if (!estado.viva) return;
        const renderer = crearRenderer(480);
        if (!renderer) {
          mostrarFija(estado.paso);
          return;
        }
        estado.datos = datos;
        estado.rafi = renderer;
        actualizarMovimiento();
      })
      .catch(() => {
        if (estado.viva) mostrarFija(estado.paso);
      });

    estado.irAPaso = irAPaso;
    estado.pintar = pintar;
    alAbrir();
    return {
      paso: () => estado.paso,
      irAPaso,
      cerrar,
    };
  }

  /** Botón Atrás del teléfono: vuelve una pantalla y recién en la primera cierra la guía. */
  function atras() {
    if (!activa) return false;
    if (activa.paso > 0) {
      activa.irAPaso(activa.paso - 1);
      return "paso";
    }
    cerrar("saltar");
    return "cerrada";
  }

  return Object.freeze({
    abrir,
    cerrar,
    atras,
    abierta: () => Boolean(activa),
    paso: () => (activa ? activa.paso : -1),
    destruir: () => cerrar("destruir"),
  });
}
