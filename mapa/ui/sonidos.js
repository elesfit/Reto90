/* Sonidos cortos de la app. Son opcionales: si están apagados, o si el navegador no puede reproducir
   el archivo, no pasa nada. Cada sonido es un archivo de mapa/sonidos/ (ver CREDITS.md ahí). */
const ARCHIVOS = { confirmar: "confirmar", cambio: "cambio", aviso: "aviso" };
const VOLUMEN = 0.6;
let activo = true;
let ahora = null; // solo para pruebas: reemplazo de `new Audio`

export const sonidosActivos = () => activo;
export const ponerSonidos = (valor) => { activo = Boolean(valor); };
export const usarReproductorDePrueba = (fabrica) => { ahora = fabrica; };

/** Reproduce un sonido. Devuelve false si no suena (apagado, nombre desconocido o sin soporte). */
export function sonar(nombre) {
  const archivo = ARCHIVOS[nombre];
  if (!activo || !archivo) return false;
  try {
    const url = new URL(`sonidos/${archivo}.ogg`, document.baseURI).href;
    const a = ahora ? ahora(url) : new Audio(url);
    a.volume = VOLUMEN;
    const p = a.play?.();
    if (p && typeof p.catch === "function") p.catch(() => {}); // el navegador puede pedir un toque antes
    return true;
  } catch {
    return false;
  }
}
