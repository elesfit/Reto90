/* Corre dentro de la página ya armada: pone la cuenta de ejemplo, monta la app y abre la escena pedida. */
import { mountLegacyApp } from "../legacy-app.js";
import { vigilarRafi } from "../ui/rafi-encendido.js";
import { vigilarVestidos } from "../ui/rafaga/vestidos.js";
import { cuenta, escena } from "./escenas.js";

const { id, inicio } = window.__escena, e = escena(id), proyecto = "elesfit-90-staging", uid = "maestra";
const DIA = 864e5, hora = e.hora ?? 13, parado = new Date(`${inicio}T00:00:00-03:00`).getTime() + e.dia * DIA + hora * 36e5, desde = performance.now();
const ahora = () => parado + performance.now() - desde, clave = `elesfit-mapa-v1:${proyecto}:${uid}:ELESFIT_90`;
localStorage.setItem(clave, JSON.stringify(cuenta(e)));
// Todo figura como ya festejado: así la única ventana que se abre es la de la escena.
const vistas = ["ent", "rac", "pas", "hab", "ctl", "fas"].flatMap((c) => [0, 1, 2, 3].map((n) => `${c}-${n}`));
localStorage.setItem(`elesfit-streak-cel:${proyecto}:${uid}:ELESFIT_90:avisos`, JSON.stringify({ badges: vistas, streak: e.corta ? 2 : 999, cofres: [7, 30, 60, 90], regalos: Array.from({ length: 12 }, (_, i) => i + 1), cierre: 13, graduado: true, badgeDay: e.dia }));
const raiz = document.getElementById("access-root"); if (raiz) { raiz.replaceChildren(); raiz.hidden = true; }
document.body.classList.add("authorized");
// Lo mismo que prende el acceso en la app de verdad: sin esto Rafi queda quieto.
vigilarRafi(); vigilarVestidos();
const avisar = (estado) => parent.postMessage({ maestra: estado, id }, location.origin);
try {
  mountLegacyApp({ uid, onDeleted() {}, firebaseProjectId: proyecto, authClient: null, getServerNow: ahora, isCurrentSession: () => true,
    authorization: { authorized: true, editionId: "ELESFIT_90", groupId: "ene27", access: "read-write", serverNow: parado, beta: null, betaSocialConsent: null },
    maestra: (api) => setTimeout(async () => { try { await e.hacer(api); avisar("lista"); } catch (error) { console.error(error); avisar("error"); } }, 350) });
} catch (error) { console.error(error); avisar("error"); }
