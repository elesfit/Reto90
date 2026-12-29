// Rafi. Una sola fuente de imágenes y coordenadas para la interfaz y las animaciones.
export const etapas = Object.freeze([0, 1, 7, 14, 30, 60, 90]);
export const etapa = dias => etapas.filter(d => d <= dias).pop() ?? 0;
const carpeta = "ui/rafaga/";
export function fija(dias, chica = false, cara = "") {
  const dia = etapa(dias);
  // El único dibujo realmente apagado es día 0. Chico-cerrados está encendido.
  if (!dia) return carpeta + "fijas/dia-0.webp";
  if (chica) {
    const gesto = ["cerrados", "risa", "triste"].includes(cara) ? cara : "calma";
    return carpeta + "fijas/chico-" + gesto + ".webp";
  }
  return carpeta + "fijas/" + (cara ? "cara-" + cara : "dia-" + dia) + ".webp";
}

export function cargarTira(dias) {
  const imagen = new Image();
  imagen.decoding = "async";
  imagen.src = carpeta + "tiras/dia-" + etapa(dias) + ".webp";
  return imagen.decode().then(() => imagen);
}

// El reloj manda, incluso si el navegador omite cuadros.
export const indice = segundos => Math.floor(segundos * 24) % 72;
export function pintarCuadro(ctx, tira, i, x = 0, y = 0, ancho = 240) {
  ctx.drawImage(tira, i % 9 * 240, Math.floor(i / 9) * 300, 240, 300, x, y, ancho, ancho * 1.25);
}

// Sin reloj propio. Cada pantalla decide cuándo está visible y puede dibujar.
export function figuraRafi(dias, chica) {
  const nodo = document.createElement("span");
  nodo.style.cssText = "display:block;position:relative;width:100%;height:100%;pointer-events:none;transform-origin:50% 85%";
  const foto = new Image();
  foto.alt = "";
  foto.decoding = "async";
  foto.src = fija(dias, chica);
  foto.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain";
  nodo.append(foto);
  let solicitada = false, tira, ctx, ultimo = -1;
  function pintar(seg, quieta) {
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
    if (!ctx) {
      const canvas = document.createElement("canvas");
      canvas.width = 240;
      canvas.height = 300;
      canvas.style.cssText = foto.style.cssText;
      ctx = canvas.getContext("2d");
      if (!ctx) { tira = null; return; }
      nodo.append(canvas);
    }
    ctx.clearRect(0, 0, 240, 300);
    pintarCuadro(ctx, tira, i);
    ultimo = i;
    foto.hidden = true;
    ctx.canvas.hidden = false;
  }
  return { nodo, pintar };
}
