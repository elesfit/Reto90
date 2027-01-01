/* Vibración corta al tocar. La persona la puede apagar en «Apariencia»; en iPhone no existe y no pasa nada. */
const CLAVE = "elesfit-vibrar";
export const hayVibracion = () => typeof globalThis.navigator?.vibrate === "function";
export const vibracionActiva = () => { try { return localStorage.getItem(CLAVE) !== "no"; } catch { return true; } };
export function ponerVibracion(si) { try { localStorage.setItem(CLAVE, si ? "si" : "no"); } catch { /* sin almacenamiento */ } }
export function vibrar(patron = 15) { try { if (hayVibracion() && vibracionActiva()) navigator.vibrate(patron); } catch { /* sin vibración */ } }
// Los archivos que se cargan sin módulos (descanso, reproductor y fluidez) la usan desde acá.
globalThis.vibrar = vibrar;

// Los botones principales vibran apenas al tocarlos. Si la acción tiene su propio patrón, ese reemplaza a este.
const PRINCIPALES = ".btn:not(.ghost,.sec),.sc-go,.pl-big,.tr-start,.auth-primary,.auth-pill-primary,.auth-google";
if (typeof document !== "undefined") document.addEventListener("click", (e) => { if (e.target.closest?.(PRINCIPALES)) vibrar(15); }, true);
