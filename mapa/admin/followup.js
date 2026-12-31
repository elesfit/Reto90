// «Para escribirles»: quién faltó a sus últimos entrenos. Todo con textContent.
const MENSAJE = "¡Hola! Soy Leandro, de ELESFIT. ¿Cómo venís con el reto? Vi que no cargaste los últimos entrenos. Si la semana viene complicada, hoy alcanza con 15 minutos. ¿Te ayudo a retomar?";
/** Sin número: el panel no guarda teléfonos. WhatsApp abre el mensaje y se elige el contacto. */
export const enlaceWhatsapp = (texto = MENSAJE) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
export function detalle(p) {
  const cuantos = p.more ? `${p.missed} entrenos o más` : p.missed === 1 ? "1 entreno" : `${p.missed} entrenos seguidos`;
  const ultimo = p.lastDay ? `Último: día ${p.lastDay}` : p.more ? "Sin entrenos en 3 semanas" : "Todavía no registró entrenos";
  const fecha = p.lastSync ? ` · Datos del ${new Date(p.lastSync).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })}` : "";
  return [`Le faltan ${cuantos}`.replace("Le faltan 1 entreno", "Le falta 1 entreno"), ultimo + fecha];
}
export function mountFollowup({ admin, make, sesion, root = document }) {
  const $ = (id) => root.querySelector(id), lista = $("#followup-items"), estado = $("#followup-status"), grupo = $("#followup-group");
  let turno = 0;
  const clear = () => { turno++; lista.replaceChildren(); estado.textContent = ""; };
  async function load() {
    clear(); const t = turno, uid = sesion(); if (!uid) return;
    estado.textContent = "Consultando…";
    try {
      const r = await admin.getFollowup(grupo.value); if (t !== turno || sesion() !== uid) return;
      for (const p of r.people) {
        const fila = make("div", `fu-fila${p.missed > 1 ? " urgente" : ""}`), datos = make("div", ""), [falta, ultimo] = detalle(p), a = make("a", "fu-wa", "Escribirle");
        datos.append(make("b", "", p.name), make("span", "", falta), make("small", "", ultimo));
        a.href = enlaceWhatsapp(); a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", `Escribirle a ${p.name} por WhatsApp`);
        fila.append(datos, a); lista.append(fila);
      }
      if (r.withoutBackup.length) {
        const d = make("details", "fu-sin"); d.append(make("summary", "", `Sin datos para seguir: ${r.withoutBackup.length}`), make("p", "", r.withoutBackup.map((x) => x.name + (x.damaged ? " (datos en revisión)" : "")).join(", ")), make("small", "", "No activaron el respaldo o sus datos no se pudieron leer.")); lista.append(d);
      }
      estado.textContent = r.day < 1 ? "La edición todavía no empezó." : r.people.length ? `Al día: ${r.onTrack}` : r.onTrack ? `Todos al día: ${r.onTrack}` : "Todavía no hay entrenos para revisar.";
    } catch { if (t === turno) estado.textContent = "No se pudo consultar. Tocá Actualizar para probar de nuevo."; }
  }
  grupo.addEventListener("change", () => void load());
  return { load, clear };
}
