/* Guía de Rafi sobre la app real: oscurece la pantalla, recuadra en rojo la función que explica y Rafi la cuenta al lado.
   - Usa ./rafi.js (un solo contexto WebGL, liberado al cerrar). El texto no lo espera: sin WebGL queda la imagen de ui/rafi/fijas/.
   - Accesible: diálogo modal, trampa de foco, foco en el título, botón Atrás y lector de pantalla.
   - abrir({ pasos, alFin }) usa el mismo globo para un aviso suelto de Rafi. */
import { cargarDatosRafi, capasRafi, crearRafi, rafiFijaSrc } from "./rafi.js";

/** `vista`: pantalla que se abre detrás. `foco`: elemento real que se ilumina. */
export const PASOS_GUIA = Object.freeze([
  { titulo: "¿Damos una vuelta{nombre}?", texto: "Te muestro la app en 6 pasos cortos.", boton: "Empezar", vista: "inicio", cara: "risa" },
  { titulo: "Tu día empieza acá", texto: "Tocá esta tarjeta y vas directo a tu entreno. Más abajo cargás tus pasos y marcás tu comida.", vista: "inicio", foco: "#go-week" },
  { titulo: "Tu racha me enciende", texto: "Sumás un día cuando entrenás y, en los de descanso, cuando llegás a tu meta de pasos. A los 7, 30, 60 y 90 días ganás un cofre.", vista: "inicio", foco: "#top-racha", cara: "racha" },
  { titulo: "Entrená paso a paso", texto: "Acá está tu semana. Cada ejercicio te muestra cómo se hace, y vos anotás kilos y repeticiones.", vista: "semana", foco: '.nav [data-v="semana"]' },
  { titulo: "Seguí tu camino", texto: "Acá están el ranking, tu mapa de 13 semanas y tus logros.", vista: "reto", foco: '.nav [data-v="reto"]' },
  { titulo: "El grupo te acompaña", texto: "Compartí tus entrenos y alentá a los demás. Sumarte es opcional.", vista: "comunidad", foco: '.nav [data-v="comunidad"]' },
  { titulo: "Mirá cuánto cambiaste", texto: "Tus controles, tu fuerza y tus pasos desde el primer día. ¿Dudas? Entrá a «Mi cuenta», arriba, y tocá «Ayuda».", boton: "Ir a Hoy", vista: "progreso", foco: '.nav [data-v="progreso"]', cara: "risa" },
].map(Object.freeze));

const GRIS_SRC = rafiFijaSrc({ dia: 0 });
const fijaDe = (p) => rafiFijaSrc({ cara: p.cara === "risa" ? "risa" : "calma" });

/** Alto máximo del recuadro, en pantallas: de algo muy largo se resalta el comienzo. */
const TOPE = 0.42;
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

/** Dónde va la explicación: debajo de lo que se resalta si entra; si no, del lado con más lugar. Medidas en px. */
export function ubicarGlobo(foco, alto, pantalla, rafi) {
  const borde = 12, aire = 16;
  if (!foco) return { arriba: Math.max(borde + rafi, (pantalla.h - alto + rafi) / 2), lado: "" };
  const debajo = pantalla.h - foco.y - foco.h - aire - borde, encima = foco.y - aire - borde;
  const abajo = debajo >= alto || debajo >= encima;
  const libre = abajo ? foco.y + foco.h + aire : foco.y - aire - alto;
  return { arriba: Math.max(borde, Math.min(pantalla.h - alto - borde, libre)), lado: abajo ? "abajo" : "arriba" };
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

  /** `sobre`: explica lo que ya está abierto, sin cerrar la hoja de atrás. */
  function abrir({ pasos: propios = null, alFin = null, sobre = false } = {}) {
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

    // En pantallas bajas el recuadro se achica para que la tarjeta entre al lado.
    const tope = (nodo) => Math.max(110, Math.min(innerHeight * TOPE, innerHeight - globo.offsetHeight - 40 - techoDe(nodo)));
    // En una hoja, el techo es el borde de abajo de su cabecera, que queda fija al desplazar.
    const techoDe = (nodo) => { const cab = nodo?.closest(".sheet")?.querySelector(".grab"); return cab ? Math.ceil(cab.getBoundingClientRect().bottom) + 6 : 88; };

    /** Lo que se explica tiene que verse entero y dejar lugar para la tarjeta. El menú y la cabecera están fijos. */
    function acercar(nodo) {
      if (nodo.closest(".nav, .top")) return;
      const techo = techoDe(nodo), h = globo.offsetHeight + 30, r = nodo.getBoundingClientRect(), fin = Math.min(r.bottom, r.top + tope(nodo));
      if (r.top >= techo && (fin + h <= innerHeight || (fin <= innerHeight - 96 && r.top >= h))) return;
      const previo = nodo.style.scrollMarginTop;
      nodo.style.scrollMarginTop = `${techo + 6 - Math.max(0, nodo.closest(".sheet")?.getBoundingClientRect().top ?? 0)}px`;
      nodo.scrollIntoView({ block: "start", behavior: "instant" });
      nodo.style.scrollMarginTop = previo;
    }

    /** Ilumina el elemento real y acomoda la tarjeta y a Rafi a su alrededor. */
    function ubicar() {
      if (!estado.viva) return;
      const p = pasos[estado.paso], ancho = innerWidth, alto = innerHeight;
      const nodo = p.foco ? [...document.querySelectorAll(p.foco)].find((x) => x.getClientRects().length) : null;
      const enMenu = Boolean(nodo?.closest(".nav"));
      el.classList.toggle("centro", !nodo);
      if (nodo) acercar(nodo);
      const r = nodo ? nodo.getBoundingClientRect() : null;
      let foco = null;
      if (r) {
        // El ícono de la pestaña abierta sobresale de la barra: el círculo lo incluye.
        const sube = enMenu ? Math.min(r.top, ...[...nodo.querySelectorAll("svg")].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect().top)) : 0;
        const d = enMenu ? Math.max(r.width, r.bottom - sube) + 8 : 0, m = 6;
        foco = enMenu ? { x: Math.max(3, Math.min(ancho - d - 3, r.left + r.width / 2 - d / 2)), y: (sube + r.bottom) / 2 - d / 2, w: d, h: d } : { x: Math.max(4, r.left - m), y: r.top - m, w: Math.min(ancho - 4, r.right + m) - Math.max(4, r.left - m), h: Math.min(r.height, tope(nodo)) + m * 2 };
      }
      focoEl.classList.toggle("nada", !foco);
      const f = foco || { x: ancho / 2, y: alto / 2, w: 0, h: 0 };
      focoEl.style.cssText = `transform:translate(${f.x}px,${f.y}px);width:${f.w}px;height:${f.h}px;border-radius:${enMenu ? "50%" : `${Math.min(f.h / 2, Math.max(18, (parseFloat(getComputedStyle(nodo || el).borderTopLeftRadius) || 16) + 6))}px`}`;
      const cx = f.x + f.w / 2, g = globo.getBoundingClientRect(), rafiAlto = foco ? 0 : escena.offsetHeight * 0.84;
      const { arriba } = ubicarGlobo(foco, globo.offsetHeight, { h: alto }, rafiAlto);
      globo.style.top = `${arriba}px`;
      // Rafi cambia de lado en cada paso, salvo que lo explicado esté de un solo lado: ahí se para enfrente y lo mira.
      const derecha = cx < ancho * 0.42 || (cx <= ancho * 0.58 && estado.paso % 2 === 0);
      el.classList.toggle("derecha", Boolean(foco) && derecha);
      if (foco) {
        const rx = derecha ? g.right - 52 : g.left + 52, ry = arriba + g.height - 70;
        estado.hacia = [Math.max(-0.95, Math.min(0.95, (cx - rx) / 160)), Math.max(-0.95, Math.min(0.95, (f.y + f.h / 2 - ry) / 160))];
      } else estado.hacia = [0, 0];
    }

    function pintar(n, t) {
      if (!estado.viva || !estado.rafi || !estado.datos || !ctx) return false;
      const e = actuarGuia(pasos[n].cara, t, estado.hacia);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 480, 600);
      // Junto a la tarjeta aparece de un salto; en la bienvenida se asoma por detrás.
      const junto = Boolean(pasos[n].foco), salto = junto ? Math.max(0.02, resorte(t * 1.4)) : 1;
      ctx.translate(240, 515 + (junto ? 0 : e.y));
      ctx.scale(e.ex * salto, e.ey * salto);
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
      const plegado = p.abre ? document.querySelector(p.abre) : null;
      if (plegado) plegado.open = true;
      el.dataset.paso = String(estado.paso);
      h1.textContent = p.titulo.replace("{nombre}", quien ? `, ${quien}` : "");
      desc.textContent = p.texto;
      btnIr.textContent = p.boton || (estado.paso === ultimo ? "Listo" : "Siguiente");
      textoEl.scrollTop = 0;
      pasoEl.textContent = propios ? (ultimo ? `${estado.paso + 1} de ${ultimo + 1}` : "") : estado.paso ? `${estado.paso} de ${ultimo}` : "";
      btnAntes.hidden = estado.paso === 0;
      btnSaltar.textContent = p.otro || "Saltar";
      btnSaltar.hidden = estado.paso === ultimo && !p.otro;
      if (!estado.usandoCanvas) mostrarFija(estado.paso);
      ubicar();
      if (estado.usandoCanvas && reducirMovimiento()) pintar(estado.paso, QUIETO);
      enfocarTitulo();
      // La pantalla de atrás puede terminar de acomodarse después (datos, tipografías).
      for (const ms of [120, 350, 600, 1000]) setTimeout(ubicar, ms);
    }

    addEventListener("resize", ubicar, { signal });
    // Si cambia el alto de la tarjeta (letra grande, tipografía que llega tarde) se vuelve a acomodar.
    if (typeof ResizeObserver === "function") {
      const medidor = new ResizeObserver(() => ubicar());
      medidor.observe(globo);
      signal.addEventListener("abort", () => medidor.disconnect());
    }

    // Los textos y la imagen fija aparecen de inmediato, sin esperar a WebGL ni a rafi-fuego.json.
    alAbrir({ sobre });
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
