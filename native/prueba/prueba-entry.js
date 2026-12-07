// App de prueba ELESFIT: monta la app completa sin login ni servidor.
// Los datos quedan solo en este teléfono. El reto de prueba arranca el lunes
// de la semana en que se abrió por primera vez (fecha de Argentina), así los
// pasos del sensor coinciden con el día del reto.
import { mountLegacyApp } from "./legacy-app.js";

const PROJECT = "elesfit-prueba-local", UID = "prueba-local", EDITION = "ELESFIT_90";
const KEY = `elesfit-mapa-v1:${PROJECT}:${UID}:${EDITION}`;
const argDate = (t = Date.now()) => new Date(t - 3 * 36e5).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
function lunesISO() { const d = argDate(), wd = (new Date(d + "T00:00:00Z").getUTCDay() + 6) % 7; return argDate(Date.parse(d + "T03:00:00Z") - wd * 864e5); }

let inicio = null;
try { inicio = localStorage.getItem("e90-prueba-inicio"); } catch {}
if (!/^\d{4}-\d\d-\d\d$/.test(inicio || "")) { inicio = lunesISO(); try { localStorage.setItem("e90-prueba-inicio", inicio); } catch {} }
globalThis.E90_PRUEBA_INICIO = inicio; // legacy-app.js (copia de prueba) usa esta fecha para el grupo ene27

// La app de prueba se sirve desde el teléfono: no registrar service worker.
if (navigator.serviceWorker) navigator.serviceWorker.register = () => Promise.resolve();

document.body.classList.add("authorized", "prueba");
document.getElementById("access-root")?.setAttribute("hidden", "");

// Mapa nuevo dentro de «Mi recorrido»
const vm = document.getElementById("v-mapa");
const frame = document.createElement("iframe");
frame.id = "prueba-mapa"; frame.title = "Mapa del recorrido"; frame.src = "prototipos/recorrido-sprites.html?modo=app";
frame.setAttribute("scrolling", "no");
vm.querySelector(".map-intro")?.after(frame);
vm.classList.add("con-mapa-nuevo");
globalThis.E90_APP = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } },
  today() { return daysBetween(inicio, argDate()); },
  openWeek(n) { document.querySelector(`#path [data-w="${n}"]`)?.click(); },
  resize(h) { frame.style.height = Math.ceil(h) + "px"; },
};
const refreshMap = () => { try { frame.contentWindow?.E90_REFRESH?.(); } catch {} };
new MutationObserver(() => { if (vm.classList.contains("on")) refreshMap(); }).observe(vm, { attributes: true, attributeFilter: ["class"] });
// Al cerrar la hoja de la semana (por ejemplo, después de cargar pasos desde el mapa)
const sheet = document.getElementById("sheet");
if (sheet) new MutationObserver(() => { if (!sheet.classList.contains("on") && vm.classList.contains("on")) refreshMap(); }).observe(sheet, { attributes: true, attributeFilter: ["class"] });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && vm.classList.contains("on")) refreshMap(); });

// Aviso de prueba y reinicio, en «Más»
const perfil = document.getElementById("v-perfil");
if (perfil) {
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = `<h3>App de <em>prueba</em></h3><p class="small">Sin login ni servidor: tus datos quedan solo en este teléfono. El reto de prueba arrancó el lunes ${inicio.split("-").reverse().join("/")}. Ranking, respaldo en cuenta y envío de fotos no funcionan en esta versión.</p><button class="btn" id="prueba-reset" type="button">Reiniciar prueba</button>`;
  perfil.querySelector(".sh")?.after(card);
  card.querySelector("#prueba-reset").onclick = () => {
    if (!confirm("¿Borrar todos los datos de prueba de este teléfono?")) return;
    try { Object.keys(localStorage).filter(k => k.startsWith("elesfit-") || k.startsWith("e90-")).forEach(k => localStorage.removeItem(k)); indexedDB.databases?.().then(l => l.forEach(d => d.name && indexedDB.deleteDatabase(d.name))); } catch {}
    setTimeout(() => location.reload(), 300);
  };
}

mountLegacyApp({
  uid: UID,
  authorization: { authorized: true, editionId: EDITION, groupId: "ene27", access: "read-write", serverNow: Date.now() },
  getServerNow: () => Date.now(),
  firebaseProjectId: PROJECT,
  isCurrentSession: () => true,
});
