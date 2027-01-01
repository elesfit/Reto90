// El fuego de Rafi siempre encendido. Dos piezas:
// 1. vigilarRafi: cada dibujo quieto de Rafi que aparece en pantalla pasa a su versión animada (ui/rafaga/vivas).
//    El quieto queda mientras carga, sin conexión, con datos limitados o con movimiento reducido.
// 2. encenderRafi: fuego en vivo para el acceso, donde la cara es un dibujo aparte que acompaña al cuerpo.
import { motorRafi } from "./rafaga/rafi.js";

const QUIETO = /ui\/rafi\/fijas\/|ui\/rafaga\/fijas\/|assets\/rafi\//;
const NOMBRE = /\/((?:chico-)?dia-[1-9]\d*|cara-(?:calma|cerrados|guino|risa|sorpresa|triste)|chico-(?:calma|cerrados|risa|triste)|alerta|celebra|enfocado)\.webp$/;
// Los niveles que faltan están apagados y las piezas con movimiento propio ya se animan solas.
const SIN_FUEGO = "[data-quieta],.rk-niv .falta img,.rf-bola,.gr-fija";

/** Ruta animada que le corresponde a un dibujo quieto, o nada si no tiene. */
export function rutaViva(src) {
  const nombre = QUIETO.test(src || "") && NOMBRE.exec(src)?.[1];
  return nombre ? `ui/rafaga/vivas/${nombre}.webp` : "";
}

export function vigilarRafi(doc = document, ventana = window) {
  const quieto = ventana.matchMedia("(prefers-reduced-motion: reduce)");
  if (quieto.matches || ventana.navigator.connection?.saveData) return;
  const listas = new Map();
  const cargar = ruta => listas.get(ruta) || listas.set(ruta, new Promise((bien, mal) => {
    const im = new ventana.Image(); im.onload = () => bien(ruta); im.onerror = () => { listas.delete(ruta); mal(); }; im.src = ruta;
  })).get(ruta);
  const vista = new ventana.IntersectionObserver(entradas => {
    for (const { target: img, isIntersecting } of entradas) {
      if (!isIntersecting) continue;
      vista.unobserve(img);
      const antes = img.getAttribute("src"), ruta = rutaViva(antes);
      if (ruta && !img.matches(SIN_FUEGO)) cargar(ruta).then(() => { if (img.isConnected && img.getAttribute("src") === antes) img.src = ruta; }, () => {});
    }
  }, { rootMargin: "120px" });
  const mirar = img => { if (rutaViva(img.getAttribute("src"))) { vista.unobserve(img); vista.observe(img); } };
  const revisar = nodo => { if (nodo.nodeType !== 1) return; if (nodo.localName === "img") mirar(nodo); else nodo.querySelectorAll("img").forEach(mirar); };
  new ventana.MutationObserver(cambios => {
    for (const c of cambios) if (c.type === "attributes") mirar(c.target); else c.addedNodes.forEach(revisar);
  }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  revisar(doc.body);
}

/** Mantiene un solo fuego en vivo para el Rafi del acceso que esté a la vista y lo libera al salir. */
export function encenderRafi(root, ventana = window) {
  const doc = root.ownerDocument, quieto = ventana.matchMedia("(prefers-reduced-motion: reduce)");
  const actual = () => root.hidden ? null : root.querySelector(".rafi-vivo");
  let motor, pedido = 0, cuadroPedido = 0, lienzo, ctx, dueno, mira = [0, 0], anterior = 0, muestras = 0, desde = 0;
  function apagar() {
    pedido++; ventana.cancelAnimationFrame(cuadroPedido); cuadroPedido = 0;
    motor?.liberar(); motor = lienzo = ctx = dueno = null;
  }
  function cuadro(ms) {
    cuadroPedido = 0;
    const el = actual();
    if (!el || quieto.matches) return apagar();
    if (!doc.hidden && motor) {
      if (el !== dueno) {
        dueno = el; lienzo ||= Object.assign(doc.createElement("canvas"), { width: 480, height: 600 });
        ctx ||= lienzo.getContext("2d"); el.querySelector("img").after(lienzo);
      }
      // La sombra de la cara acompaña a los ojos.
      const cara = el.dataset.cara, x = Number(el.style.getPropertyValue("--mira")) || 0;
      const meta = cara === "mirando" ? [x * .5, .35] : cara === "nomira" ? [-.7, .1] : [0, 0];
      mira = mira.map((v, i) => v + (meta[i] - v) * .14);
      // La foto coincide con el cuadro 8: el cambio no se nota.
      desde ||= ms - 8000 / 24;
      ctx.clearRect(0, 0, 480, 600);
      const lugar = motor.pintar(ctx, (ms - desde) / 1000, { cara: "calma", mira, sinRasgos: true });
      if (lugar) {
        el.classList.add("encendido");
        el.querySelector("svg").style.cssText = `translate:${lugar.x}% ${lugar.y}%;rotate:${lugar.giro}deg`;
        if (!anterior) anterior = ms;
        else if (++muestras >= 12) { if (muestras * 1000 < 24 * (ms - anterior)) motor.reducir(); muestras = 0; anterior = ms; }
      }
    } else anterior = muestras = 0;
    cuadroPedido = ventana.requestAnimationFrame(cuadro);
  }
  function revisar() {
    if (!actual() || quieto.matches || cuadroPedido) return;
    const mio = ++pedido, foto = new ventana.Image(); foto.src = "ui/rafaga/fijas/cuerpo.webp";
    anterior = muestras = desde = 0;
    cuadroPedido = ventana.requestAnimationFrame(cuadro);
    motorRafi(384, () => mio !== pedido, foto).then(m => { if (mio !== pedido) m?.liberar(); else motor = m; }, () => { /* queda la imagen */ });
  }
  new ventana.MutationObserver(revisar).observe(root, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  revisar();
}
