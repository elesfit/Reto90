// Avisos con la app cerrada sin la app de Android: iPhone con la web agregada al inicio. Mismo trato que el plugin de Android.
// El texto queda en este celular (lo muestra sw.js); al servidor van solo la dirección de avisos y los horarios.
const CAJA = "elesfit-avisos";
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function avisosWeb({ host = globalThis, api = "", enviar, corre = () => 0 }) {
  const sw = host.navigator?.serviceWorker, N = host.Notification, hay = !!sw && !!N && "PushManager" in host;
  const iphone = /iPhone|iPad|iPod/.test(host.navigator?.userAgent || "");
  if (!api || typeof enviar !== "function" || (!hay && !iphone)) return null;
  let clave = "", mandado = "", turno = Promise.resolve();
  const pedirClave = async () => { if (!clave) { const r = await host.fetch(`${api}/v1/reto90/push`, { credentials: "omit", cache: "no-store" }); clave = r.ok ? (await r.json()).clave || "" : ""; } return clave; };
  const registro = () => sw.ready, url = (reg, n) => new URL(`./__avisos/${n}`, reg.scope).href;
  const guardar = async (reg, n, v) => (await host.caches.open(CAJA)).put(url(reg, n), new host.Response(JSON.stringify(v)));
  const borrar = async (reg, n) => (await host.caches.open(CAJA)).delete(url(reg, n));
  const permiso = () => hay && N.permission === "granted";
  async function programar({ lista, canal, grupo, visto }) {
    if (!hay || !await pedirClave()) return;
    const reg = await registro(), activo = permiso() && (lista.length > 0 || canal);
    let sub = await reg.pushManager.getSubscription();
    if (!activo) { await borrar(reg, "lista"); if (sub) { await enviar({ borrar: true }); await sub.unsubscribe(); } mandado = ""; return; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(clave) });
    await guardar(reg, "lista", { lista, canal, api, grupo, ...(visto === undefined ? {} : { visto }) });
    const cuerpo = { endpoint: sub.endpoint, horas: lista.map((a) => Math.round(a.at - corre())), canal, visto: visto || "" };
    const huella = JSON.stringify({ ...cuerpo, horas: cuerpo.horas.map((h) => Math.round(h / 6e4)) });
    if (huella !== mandado) { await enviar(cuerpo); mandado = huella; }
  }
  return {
    async estado() {
      if (!await pedirClave()) return { disponible: false };
      return hay ? { permiso: permiso() } : { disponible: false, nota: "Para recibir avisos con la app cerrada en tu iPhone, tocá Compartir y «Agregar a inicio». Después abrí ELESFIT desde ese ícono." };
    },
    // El permiso se pide antes de cualquier espera: el iPhone solo lo acepta como respuesta a un toque.
    async pedir() { const r = await N.requestPermission(); return { permiso: r === "granted", bloqueado: r === "denied" }; },
    programar: (x) => (turno = turno.catch(() => {}).then(() => programar(x))),
    async widget() {},
    async destino() { if (!hay) return null; const reg = await registro(), c = await host.caches.open(CAJA), r = await c.match(url(reg, "destino")); if (!r) return null; const d = await r.json(); await borrar(reg, "destino"); return Date.now() - d.t < 12e4 ? d : null; },
    async addListener(_n, fn) { if (!hay) return { remove() {} }; const f = (e) => { if (e.data?.tipo === "aviso") { void registro().then((reg) => borrar(reg, "destino")).catch(() => {}); fn(e.data); } }; sw.addEventListener("message", f); return { remove: () => sw.removeEventListener("message", f) }; },
    // Al cerrar sesión el celular deja de recibirlos; el servidor borra la dirección cuando deja de responder.
    cancelar: () => (turno = turno.catch(() => {}).then(async () => { if (!hay) return; const reg = await registro(); await borrar(reg, "lista"); await (await reg.pushManager.getSubscription())?.unsubscribe(); mandado = ""; })),
  };
}
