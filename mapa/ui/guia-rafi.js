/* Guía de Rafi sobre la app real: oscurece la pantalla, ilumina la función que explica y Rafi se asoma detrás de la tarjeta.
   - Usa ./rafi.js (un solo contexto WebGL, liberado al cerrar). El texto no lo espera: sin WebGL queda la imagen de ui/rafi/fijas/.
   - Accesible: diálogo modal, trampa de foco, foco en el título, botón Atrás y lector de pantalla.
   - abrir({ pasos, alFin }) usa el mismo globo para un aviso suelto de Rafi. */
import { cargarDatosRafi, capasRafi, crearRafi, rafiFijaSrc } from "./rafi.js";

/** `vista`: pantalla que se abre detrás. `foco`: elemento real que se ilumina. */
export const PASOS_GUIA = Object.freeze([
  { titulo: "¿Damos una vuelta{nombre}?", texto: "Te muestro la app en 6 pasos cortos.", boton: "Empezar", vista: "inicio", cara: "risa" },
  { titulo: "Tu día empieza acá", texto: "Tocá esta tarjeta y vas directo a tu entreno. Más abajo cargás tus pasos y marcás tu comida.", vista: "inicio", foco: "#go-week" },
  { titulo: "Tu racha me enciende", texto: "Sumás un día cuando entrenás y, en los de descanso, cuando llegás a tu meta de pasos. A los 7, 30, 60 y 90 días ganás un cofre.", vista: "inicio", foco: "#top-racha", cara: "racha" },
  { titulo: "Entrená paso a paso", texto: "Acá está tu semana. Cada ejercicio te muestra cómo se hace, y vos anotás kilos y repeticiones.", vista: "inicio", foco: '.nav [data-v="semana"]' },
  { titulo: "Seguí tu camino", texto: "Acá están el ranking, tu mapa de 13 semanas y tus logros.", vista: "reto", foco: '.nav [data-v="reto"]' },
  { titulo: "El grupo te acompaña", texto: "Compartí tus entrenos y alentá a los demás. Sumarte es opcional.", vista: "comunidad", foco: '.nav [data-v="comunidad"]' },
  { titulo: "Mirá cuánto cambiaste", texto: "Tus controles, tu fuerza y tus pasos desde el primer día. ¿Dudas? Entrá a «Mi cuenta», arriba, y tocá «Ayuda».", boton: "Ir a Hoy", vista: "progreso", foco: '.nav [data-v="progreso"]', cara: "risa" },
].map(Object.freeze));

const GRIS_SRC = rafiFijaSrc({ dia: 0 });
const fijaDe = (p) => rafiFijaSrc({ cara: p.cara === "risa" ? "risa" : "calma" });

const lim = (n) => Math.max(0, Math.min(1, n));
const paso = (a, b, t) => { const u = lim((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const resorte = (t) => (t <= 0 ? 0 : 1 - Math.exp(-6 * t) * Math.cos(9 * t));
const parpadeo = (t, c) => { const u = Math.abs(t - c); return u < 0.05 ? "cerrados" : u < 0.11 ? "medio" : ""; };

/** Qué hace Rafi: se asoma, mira lo que explica y, según el paso, se enciende o festeja. `hacia`: dirección del foco, de -1 a 1. */
export function actuarGuia(cara, t, hacia = [0, 0]) {
  const e = { cara: "calma", llama: 1, mira: [0, 0], y: 0, ex: 1, ey: 1, gris: 0 };
  const r = resorte(t - 0.08);
  e.y = (1 - r) * 330;
  e.ey = 1 + 0.08 * (1 - r);
  e.ex = 1 - 0.05 * (1 - r);
  const mirar = paso(0.45, 0.85, t) * (1 - 0.75 * paso(3.6, 4, t % 6) * (1 - paso(4.9, 5.3, t % 6)));
  e.mira = [hacia[0] * mirar, hacia[1] * mirar];
  e.cara = t < 0.3 ? "cerrados" : parpadeo(t % 6, 3.6) || parpadeo(t % 6, 5) || "calma";
  if (cara === "risa" && t > 0.9 && t % 6 < 3.4) e.cara = "risa";
  if (cara === "racha") {
    e.gris = 1 - paso(0.9, 1.35, t);
    e.llama = 0.42 + 0.58 * lim(resorte((t - 1) * 0.8));
    const s = Math.sin(Math.PI * lim((t - 1) / 0.5)) * 0.07;
    e.ey += s;
    e.ex -= s * 0.7;
    if (t < 1.55) e.cara = "cerrados";
    else if (t > 2 && t < 3.4) e.cara = "risa";
  }
  return e;
}

/** Dónde va la tarjeta: del lado libre del foco, sin salirse de la pantalla. Medidas en px. */
export function ubicarGlobo(foco, alto, pantalla, rafi) {
  const borde = 12;
  if (!foco) return { arriba: Math.max(borde + rafi, (pantalla.h - alto + rafi) / 2), flecha: "" };
  const abajo = foco.y + foco.h / 2 < pantalla.h / 2;
  const libre = abajo ? foco.y + foco.h + Math.max(rafi * 0.45, rafi + 8 - foco.y - foco.h) : foco.y - 20 - alto;
  const tope = pantalla.h - alto - borde;
  return { arriba: Math.max(borde, Math.min(tope, libre)), flecha: abajo ? "arriba" : "abajo" };
}

/** Controlador de la guía de inicio. Mantiene a lo sumo una instancia y un contexto WebGL abiertos. */
export function crearControladorGuia({
  contenedor = () => document.body,
  alTerminar = () => {},
  alSaltar = () => {},
  alAbrir = () => {},
  alCerrar = () => {},
  alPaso = () => {},
  nombre = () => "",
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
    alCerrar(motivo, s.suelto);
    if (motivo === "terminar") alTerminar();
    else if (motivo === "saltar") alSaltar();
    s.alFin?.(motivo);
    return true;
  }

  function abrir({ pasos: propios = null, alFin = null } = {}) {
    const pasos = propios || PASOS_GUIA, ultimo = pasos.length - 1;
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
    el.innerHTML = `<i class="gr-foco" aria-hidden="true"></i>
    <div class="gr-globo">
      <div class="gr-escena" aria-hidden="true">
        <canvas width="480" height="600" hidden aria-hidden="true"></canvas>
        <img class="gr-fija" alt="" decoding="async" aria-hidden="true">
      </div>
      <i class="gr-flecha" aria-hidden="true"></i>
      <div class="gr-tarjeta">
        <div class="gr-arriba"><p class="gr-paso" role="status"></p><button type="button" class="gr-saltar">Saltar</button></div>
        <div class="gr-texto"><h1 id="gr-titulo" tabindex="-1"></h1><p id="gr-desc"></p></div>
        <div class="gr-botones"><button type="button" class="gr-antes" hidden>Anterior</button><button type="button" class="gr-ir"></button></div>
      </div>
    </div>`;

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
    const focoEl = q(".gr-foco");
    const globo = q(".gr-globo");
    const escena = q(".gr-escena");
    const flecha = q(".gr-flecha");
    const textoEl = q(".gr-texto");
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
      hacia: [0, 0],
      suelto: Boolean(propios),
      alFin,
    };
    activa = estado;

    function enfocarTitulo() {
      try { h1.focus({ preventScroll: true }); } catch {}
    }

    /** Ilumina el elemento real y acomoda tarjeta, flecha y Rafi a su alrededor. */
    function ubicar() {
      if (!estado.viva) return;
      const p = pasos[estado.paso], ancho = innerWidth, alto = innerHeight;
      const nodo = p.foco ? document.querySelector(p.foco) : null;
      const enMenu = Boolean(nodo?.closest(".nav"));
      let r = nodo?.getClientRects().length ? nodo.getBoundingClientRect() : null;
      // Una tarjeta de la página se acerca arriba para que entre la explicación; el menú y la cabecera están fijos.
      if (r && !enMenu && !nodo.closest(".top") && r.top > 96 && r.bottom + 330 > alto) {
        scrollBy({ top: Math.min(r.top - 84, r.bottom + 330 - alto), behavior: "instant" });
        r = nodo.getBoundingClientRect();
      }
      let foco = null;
      if (r) {
        // El ícono de la pestaña abierta sobresale de la barra: el círculo lo incluye.
        const sube = enMenu ? Math.min(r.top, ...[...nodo.querySelectorAll("svg")].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect().top)) : 0;
        const d = enMenu ? Math.max(r.width, r.bottom - sube) + 8 : 0, m = 6;
        foco = enMenu ? { x: Math.max(3, Math.min(ancho - d - 3, r.left + r.width / 2 - d / 2)), y: (sube + r.bottom) / 2 - d / 2, w: d, h: d } : { x: r.left - m, y: r.top - m, w: r.width + m * 2, h: r.height + m * 2 };
      }
      focoEl.classList.toggle("nada", !foco);
      const f = foco || { x: ancho / 2, y: alto / 2, w: 0, h: 0 };
      focoEl.style.cssText = `transform:translate(${f.x}px,${f.y}px);width:${f.w}px;height:${f.h}px;border-radius:${enMenu ? "50%" : `${Math.min(f.h / 2, 34)}px`}`;
      el.classList.toggle("centro", !foco);
      const cx = f.x + f.w / 2, g = globo.getBoundingClientRect(), rafiAlto = escena.offsetHeight * 0.84;
      const { arriba, flecha: lado } = ubicarGlobo(foco, globo.offsetHeight, { h: alto }, rafiAlto);
      globo.style.top = `${arriba}px`;
      flecha.className = `gr-flecha ${lado}`;
      flecha.style.left = `${Math.max(28, Math.min(g.width - 28, cx - g.left))}px`;
      // Rafi va del lado opuesto al foco, así no lo tapa y lo mira en diagonal.
      const derecha = cx < ancho * 0.56;
      el.classList.toggle("derecha", Boolean(foco) && derecha);
      if (foco) {
        const rx = derecha ? g.right - 70 : g.left + 70, ry = arriba - 30;
        estado.hacia = [Math.max(-0.95, Math.min(0.95, (cx - rx) / 160)), Math.max(-0.95, Math.min(0.95, (f.y + f.h / 2 - ry) / 160))];
      } else estado.hacia = [0, 0];
    }

    function pintar(n, t) {
      if (!estado.viva || !estado.rafi || !estado.datos || !ctx) return false;
      const e = actuarGuia(pasos[n].cara, t, estado.hacia);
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

      return true;
    }

    function mostrarFija(n) {
      fija.src = fijaDe(pasos[n]);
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
        pintar(estado.paso, QUIETO);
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
      estado.paso = Math.max(0, Math.min(ultimo, i));
      estado.t0 = performance.now();
      const p = pasos[estado.paso], quien = String(nombre() || "").trim().split(/\s+/)[0].slice(0, 16);
      alPaso(p);
      el.dataset.paso = String(estado.paso);
      h1.textContent = p.titulo.replace("{nombre}", quien ? `, ${quien}` : "");
      desc.textContent = p.texto;
      btnIr.textContent = p.boton || "Siguiente";
      textoEl.scrollTop = 0;
      pasoEl.textContent = estado.paso && !propios ? `${estado.paso} de ${ultimo}` : "";
      btnAntes.hidden = estado.paso === 0;
      btnSaltar.textContent = p.otro || "Saltar";
      btnSaltar.hidden = estado.paso === ultimo && !p.otro;
      if (!estado.usandoCanvas) mostrarFija(estado.paso);
      ubicar();
      if (estado.usandoCanvas && reducirMovimiento()) pintar(estado.paso, QUIETO);
      enfocarTitulo();
      // La pantalla de atrás puede terminar de acomodarse después (datos, tipografías).
      for (const ms of [120, 600]) setTimeout(ubicar, ms);
    }

    addEventListener("resize", ubicar, { signal });
    // Si cambia el alto de la tarjeta (letra grande, tipografía que llega tarde) se vuelve a acomodar.
    if (typeof ResizeObserver === "function") {
      const medidor = new ResizeObserver(() => ubicar());
      medidor.observe(globo);
      signal.addEventListener("abort", () => medidor.disconnect());
    }

    // Los textos y la imagen fija aparecen de inmediato, sin esperar a WebGL ni a rafi-fuego.json.
    alAbrir();
    irAPaso(0);

    btnIr.addEventListener("click", () => {
      if (estado.paso < ultimo) irAPaso(estado.paso + 1);
      else cerrar("terminar");
    }, { signal });

    btnAntes.addEventListener("click", () => irAPaso(estado.paso - 1), { signal });
    btnSaltar.addEventListener("click", () => cerrar("saltar"), { signal });

    // Trampa de foco y Escape dentro del diálogo.
    document.addEventListener("keydown", (e) => {
      if (!estado.viva) return;
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar(estado.paso === ultimo ? "terminar" : "saltar");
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
