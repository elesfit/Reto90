// Aviso de instalador nuevo, solo dentro de la app Android. Los cambios de la web llegan solos;
// esto se usa cuando cambia algo del instalador. Subir MINIMA recién cuando ese instalador ya esté publicado.
export const MINIMA = 0;
export const DESCARGA = "https://elesfit.com.ar/app/";
const CLAVE = "elesfit-app-aviso";

export function versionInstalada(ua = "") { const m = /\bELESFIT-Android\/(\d{1,9})\b/.exec(ua); return m ? Number(m[1]) : null; }
export function hayQueAvisar({ ua, minima = MINIMA, visto = null, hoy }) {
  const n = versionInstalada(ua);
  return n !== null && n < minima && visto !== `${minima}|${hoy}`;
}
export function avisarVersion(host = globalThis, minima = MINIMA) {
  const doc = host.document, hoy = new Date().toDateString();
  let visto = null; try { visto = host.localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ }
  if (!doc?.body || !hayQueAvisar({ ua: host.navigator?.userAgent, minima, visto, hoy })) return null;
  const d = doc.createElement("div"); d.className = "app-nueva"; d.setAttribute("role", "status");
  d.innerHTML = `<span><b>Hay una versión nueva</b>Instalala encima. No perdés tu avance.</span><a href="${DESCARGA}" target="_blank" rel="noopener">Actualizar</a><button type="button" aria-label="Cerrar">×</button>`;
  d.querySelector("button").addEventListener("click", () => { try { host.localStorage.setItem(CLAVE, `${minima}|${hoy}`); } catch { /* vuelve a aparecer */ } d.remove(); });
  // Fuera de <body>: antes de ingresar, la página oculta todo lo que no sea el acceso.
  doc.documentElement.append(d); return d;
}
