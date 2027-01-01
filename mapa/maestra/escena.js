/* Arma la app de verdad dentro de esta página, con una cuenta de ejemplo y sin conexión con ninguna cuenta real:
   la memoria del navegador se reemplaza por una que dura lo que dura la escena, y no hay cliente de servidor. */
import { puedeVerse } from "./permiso.js";

const pedido = new URLSearchParams(location.search), id = pedido.get("e"), tema = pedido.get("tema") === "light" ? "light" : "dark";
const memoria = () => { const m = new Map(); return { getItem: (k) => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => void m.set(String(k), String(v)), removeItem: (k) => void m.delete(String(k)), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
if (puedeVerse(location)) {
  const local = memoria(), sesion = memoria();
  Object.defineProperty(window, "localStorage", { configurable: true, value: local });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: sesion });
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register: async () => null, ready: new Promise(() => {}), controller: null, addEventListener() {}, removeEventListener() {} } });
  // Sin este reemplazo la app podría guardar en la cuenta real: mejor no abrir nada.
  if (window.localStorage !== local || window.sessionStorage !== sesion) throw new Error("No se pudo separar la memoria de ejemplo");
  local.setItem("elesfit-theme", tema); local.setItem("e90-hero", pedido.get("quien") === "f" ? "f" : "m");
  const [pagina, codigo] = await Promise.all(["../index.html", "../legacy-app.js"].map(async (u) => { const r = await fetch(new URL(u, location.href)); if (!r.ok) throw new Error("No se pudo abrir la app"); return r.text(); }));
  window.__escena = { id, inicio: /id:"ene27"[^}]*inicio:"(\d{4}-\d\d-\d\d)"/.exec(codigo)[1] };
  const base = new URL("../", location.href).href;
  const armada = pagina.replace(/<head>/i, `<head><base href="${base}">`).replace(/<script type="module" src="boot-intro\.js"><\/script>/, "").replace(/<script type="module" src="auth-entry\.js"><\/script>/, '<script type="module" src="maestra/montar.js"></script>');
  document.open(); document.write(armada); document.close();
}
