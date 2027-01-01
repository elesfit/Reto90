// Rafi. Una sola fuente de imágenes y coordenadas para la interfaz y las animaciones.
// Diez niveles: el lugar en la lista es el nivel, el valor es el día de racha en que se llega.
import { PUESTOS, dibujarPuesto, puestoSrc } from "./puestos.js";
export const etapas = Object.freeze([0, 1, 3, 7, 14, 21, 30, 60, 75, 90]);
export const etapa = dias => etapas.filter(d => d <= dias).pop() ?? 0;
export const nivelDe = dias => etapas.indexOf(etapa(dias)) + 1;
const carpeta = "ui/rafaga/";
/** Desde los 30 días la llama cambia de color. Las caras y el motor en vivo quedan rojos: son el Rafi de siempre. */
export const colorDe = dias => dias >= 90 ? "galaxia" : dias >= 75 ? "dorado" : dias >= 60 ? "violeta" : dias >= 30 ? "azul" : "";
export function fija(dias, chica = false, cara = "") {
  const dia = etapa(dias);
  if (!dia || !cara) return carpeta + "fijas/" + (chica ? "chico-dia-" : "dia-") + dia + ".webp";
  if (chica) return carpeta + "fijas/chico-" + (["cerrados", "risa", "triste"].includes(cara) ? cara : "calma") + ".webp";
  return carpeta + "fijas/cara-" + cara + ".webp";
}

export function cargarTira(dias) {
  const imagen = new Image();
  imagen.decoding = "async";
  imagen.src = carpeta + "tiras/" + (dias === "vivo" ? dias : "dia-" + etapa(dias)) + ".webp";
  return imagen.decode().then(() => imagen);
}

// El reloj manda, incluso si el navegador omite cuadros.
export const indice = segundos => Math.floor(segundos * 24) % 72;
export function pintarCuadro(ctx, tira, i, x = 0, y = 0, ancho = 240) {
  ctx.drawImage(tira, i % 9 * 240, Math.floor(i / 9) * 300, 240, 300, x, y, ancho, ancho * 1.25);
}

// El accesorio que eligió la persona. Lo llevan todas las figuras, salvo las que piden uno propio.
const artes = new Map();
let puesto = null;
function arteDe(id) {
  if (!PUESTOS[id]) return null;
  if (!artes.has(id)) { const im = new Image(); im.decoding = "async"; im.src = puestoSrc(id); artes.set(id, im); }
  return artes.get(id);
}
export function vestirRafi(id) { puesto = PUESTOS[id] ? id : null; if (puesto) arteDe(puesto); }

// Sin reloj propio. Cada pantalla decide cuándo está visible y puede dibujar.
export function figuraRafi(dias, chica, propio) {
  const nodo = document.createElement("span");
  nodo.style.cssText = "display:block;position:relative;width:100%;height:100%;pointer-events:none;transform-origin:50% 85%";
  const foto = new Image();
  foto.alt = "";
  if (!chica) foto.dataset.quieta = "";
  foto.decoding = "async";
  foto.src = fija(dias, chica);
  foto.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain";
  nodo.append(foto);
  let solicitada = false, tira, ctx, ultimo = -1;
  let quietoCon = null;
  const llevo = () => propio === undefined ? puesto : propio;
  function lienzo() {
    if (ctx) return ctx;
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 300;
    canvas.style.cssText = foto.style.cssText;
    ctx = canvas.getContext("2d");
    if (ctx) nodo.append(canvas);
    return ctx;
  }
  // Con movimiento reducido, el accesorio va sobre la foto: el cuadro 8 del ciclo.
  function vestirQuieto(id) {
    const arte = arteDe(id);
    if (!foto.naturalWidth || !arte.naturalWidth) {
      if (quietoCon !== id) { quietoCon = id; Promise.all([foto.decode(), arte.decode()]).then(() => { if (quietoCon === id) vestirQuieto(id); }, () => { /* queda la foto */ }); }
      return;
    }
    if (!lienzo()) return;
    quietoCon = id; ultimo = -1;
    ctx.clearRect(0, 0, 240, 300);
    ctx.drawImage(foto, 0, 0, 240, 300);
    dibujarPuesto(ctx, arte, id, etapa(dias), 8);
    foto.hidden = true;
    ctx.canvas.hidden = false;
  }
  function pintar(seg, quieta) {
    if (quieta && !chica && dias && llevo()) return vestirQuieto(llevo());
    quietoCon = null;
    if (quieta || chica || !dias) {
      if (ctx) {
        ctx.canvas.hidden = true;
        foto.hidden = false;
        ultimo = -1;
      }
      return;
    }
    if (!solicitada && foto.complete && nodo.isConnected) {
      solicitada = true;
      cargarTira(dias).then(img => { tira = img; }, () => { /* queda la foto */ });
    }
    const i = indice(seg);
    if (!tira || ultimo === i) return;
    if (!lienzo()) { tira = null; return; }
    ctx.clearRect(0, 0, 240, 300);
    pintarCuadro(ctx, tira, i);
    if (llevo()) dibujarPuesto(ctx, arteDe(llevo()), llevo(), etapa(dias), i);
    ultimo = i;
    foto.hidden = true;
    ctx.canvas.hidden = false;
  }
  return { nodo, pintar };
}

// El motor en vivo nunca se descarga para el bucle de la racha.
export async function motorRafi(lado, cancelado, foto) {
  const [real, { capasRafi }] = await Promise.all([
    import("./rafi-real.js"), import("./rafi-fuego.js"),
  ]);
  if (cancelado()) return null;
  let vivo = real.crearRafi(lado), tira, fondo, respaldo;
  function liberar() {
    vivo?.liberar();
    vivo = tira = fondo = null;
  }
  // En equipos sin GPU o demasiado lentos se usa el mismo día 90, a 24 fps.
  function usarTira() {
    if (respaldo) return;
    respaldo = true;
    const imagen = new Image();
    imagen.src = carpeta + "fondo-rasgos.webp";
    imagen.decode().then(() => { if (!cancelado()) fondo = imagen; }, () => {});
    cargarTira("vivo").then(im => {
      if (cancelado()) return;
      vivo?.liberar();
      vivo = null;
      tira = im;
    }, () => { /* Sin conexión se conserva la imagen fija. */ });
  }
  if (!vivo) usarTira();
  function reducir() {
    if (!vivo) return;
    if (lado <= 192) usarTira();
    else { lado = 192; vivo.reducir(lado); }
  }
  function pintar(ctx, seg, { cara, llama = 1, gesto, mira, sinRasgos }) {
    if (vivo?.perdido()) { liberar(); usarTira(); }
    if (!vivo && !tira && !(foto?.naturalWidth && fondo)) return false;
    // La foto cerrada coincide con el instante 8 del ciclo.
    const i = tira ? indice(seg) : 8;
    const capas = capasRafi(vivo ? seg : i / 24, { cara, llama });
    if (sinRasgos) capas.expresion = real.SIN_RASGOS;
    if (gesto) real.colocarRasgos(capas, gesto);
    if (vivo) vivo.pintar(ctx, capas, seg, { llama, lado: 480, mira });
    else {
      if (tira) pintarCuadro(ctx, tira, i, 0, 0, 480);
      else ctx.drawImage(foto, 0, 0);
      if (fondo) real.rasgosSobreTira(ctx, fondo, i, capas);
    }
    return sinRasgos ? real.lugarCara(capas) : true;
  }
  return { pintar, liberar, reducir };
}
