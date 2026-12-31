/* Piezas de Hoy, Todo, Logros y el calendario de racha. Reciben datos y devuelven texto o HTML: no leen ni guardan nada. */
import { COFRES, cofreSrc } from "./cofres.js";

const nf = (n) => Math.round(n).toLocaleString("es-AR");
const dias = (n) => `${n} ${n === 1 ? "día" : "días"}`;
const juntar = (l) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} y ${l.at(-1)}`;

/** Lo de hoy: el entreno solo cuenta como pendiente los días de entreno. `sumado`: el día ya está en la racha. */
export function resumenHoy({ hayEntreno, entrenado, pasos, meta, comida, sumado }) {
  const cosas = [...(hayEntreno ? [[entrenado, "entrenar"]] : []), [pasos >= meta, `${nf(Math.max(0, meta - pasos))} pasos`], [comida, "marcar tu comida"]];
  const total = cosas.length, hechas = cosas.filter(([ok]) => ok).length, faltan = cosas.filter(([ok]) => !ok).map(([, t]) => t);
  const titulo = hechas === total ? "Día completo" : sumado ? "Tu racha ya sumó hoy" : hechas ? "Vas bien" : "Tu día empieza acá";
  const texto = hechas === total ? (hayEntreno ? "Entreno, pasos y comida al día." : "Pasos y comida al día.")
    : sumado ? `Para completar el día te ${faltan.length > 1 || /pasos$/.test(faltan[0]) ? "faltan" : "falta"} ${juntar(faltan)}.`
    : hayEntreno ? "Entrená hoy para sumar un día a tu racha." : `Te faltan ${nf(Math.max(0, meta - pasos))} pasos para sumar un día a tu racha.`;
  return { hechas, total, titulo, texto };
}
/** Rafi según la hora. Desde las 21 avisa lo que falta, con un botón; en los días sin pesas propone moverse suave. */
export function momentoRafi({ hora, hayEntreno, entrenado, pasos, meta, comida, sumado, racha }) {
  if (hora >= 21) {
    const queda = hora === 23 ? "Última hora del día" : `Quedan ${24 - hora} horas`, cuida = racha ? "cuidar tu racha" : "empezar tu racha";
    if (!sumado) return hayEntreno && !entrenado
      ? { tipo: "alerta", cara: "alerta", titulo: queda, texto: `Falta tu entreno para ${cuida}.`, accion: "entreno", boton: "Cargar entreno" }
      : { tipo: "alerta", cara: "alerta", titulo: queda, texto: `Te faltan ${nf(Math.max(0, meta - pasos))} pasos para ${cuida}.`, accion: "pasos", boton: "Cargar pasos" };
    return comida ? null : { tipo: "alerta", cara: "guino", titulo: queda, texto: "¿Cumpliste con la comida?", accion: "comida", boton: "Sí, marcarla" };
  }
  if (hayEntreno || entrenado) return null;
  return { tipo: "suave", cara: "cerrados", titulo: "Ideas para recuperar", texto: "Movete suave, sin exigirte.", ideas: [["Estirá 5 minutos"], ["Salí a caminar", "pasos"], ["Tomá agua", "agua"]], accion: "dias", boton: "Cambiar mis días de entreno" };
}
export const tarjetaMomento = ({ cara, titulo, texto, accion, boton, ideas }, dibujo) => `<img src="${dibujo(cara)}" alt=""><div><b>${titulo}</b><p>${texto}</p>${ideas ? `<ul>${ideas.map(([x, ico]) => `<li>${ico ? `<img src="assets/habitos/${ico}.webp" alt="" width="22" height="22">` : ""}${x}</li>`).join("")}</ul>` : ""}<button type="button" data-rh="${accion}"${ideas ? ' class="sec"' : ""}>${boton}</button></div>`;
export const tarjetaHoy = ({ hechas, total, titulo, texto }) => `<span class="dh-anillo" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="v" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="${hechas / total * 100} 100"${hechas ? "" : " hidden"}/></svg><b>${hechas}<i>/${total}</i></b></span><span><b>${titulo}</b><small>${texto}</small></span>`;

/** El próximo cofre. Se gana con la mejor racha, así que lo que falta se cuenta desde la racha de hoy. */
export function proximoCofre(racha, mejor) {
  const c = COFRES.find((x) => x.dias > mejor);
  return c ? { dias: c.dias, faltan: c.dias - racha, avance: Math.round(racha / c.dias * 100) } : null;
}
/** Desafío de fin de semana. Se ve desde el viernes hasta el domingo. */
export function tarjetaDesafio({ tipo, meta, hechos, i, guardado }) {
  const listo = hechos.every(Boolean), perdido = i === 6 && !hechos[0], dia = (x) => (x ? "hecho" : "pendiente");
  const que = tipo === "pasos" ? `${nf(meta)} pasos el sábado y el domingo` : "Marcá tu comida el sábado y el domingo";
  const pie = listo ? (guardado ? "Ganaste un Escudo extra. Se usa solo si lo necesitás." : "Desafío cumplido.") : perdido ? "Este no se dio. Pronto hay otro." : guardado ? "Ya tenés un Escudo extra guardado." : "Si lo cumplís, ganás un Escudo extra.";
  return `<img src="assets/medallas/escudo.webp" alt="" width="56" height="56"><span><b>${listo ? "Desafío cumplido" : "Desafío del fin de semana"}</b><small>${que}</small><small>${pie}</small></span><span class="fd-d"><i class="${hechos[0] ? "on" : ""}" aria-label="Sábado, ${dia(hechos[0])}">S</i><i class="${hechos[1] ? "on" : ""}" aria-label="Domingo, ${dia(hechos[1])}">D</i></span>`;
}
export const tarjetaCofre = (p) => `<img src="${cofreSrc(p.dias, false)}" alt="" width="64" height="64"><span><b>Próximo cofre: ${dias(p.dias)}</b><small>Te ${p.faltan === 1 ? "falta" : "faltan"} ${dias(p.faltan)} de racha</small><i class="pc-barra" aria-hidden="true"><i style="width:${p.avance}%"></i></i></span>`;

/* ---------- Logros ---------- */
const CANDADO = '<svg class="lg-candado" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
/** Ganadas primero; las demás, en el orden en que se ganan. */
export function listaLogros(cats, filtro) {
  const todas = cats.filter((c) => !filtro || c.id === filtro).flatMap((c) => c.items.map((x, nivel) => ({ ...x, cat: c.id, nivel })));
  return [...todas.filter((x) => x.on), ...todas.filter((x) => !x.on)];
}
export function chipsLogros(cats, filtro) {
  const chip = (id, t, n) => `<button type="button" data-logros="${id}" aria-pressed="${(filtro || "") === id}">${t}<i>${n}</i></button>`;
  const ganadas = (c) => c.items.filter((x) => x.on).length;
  return `<div class="lg-chips" role="group" aria-label="Elegir qué insignias ver">${chip("", "Todas", cats.reduce((a, c) => a + ganadas(c), 0))}${cats.map((c) => chip(c.id, c.t, ganadas(c))).join("")}</div>`;
}
export const tarjetaLogro = (x, imagen, esc) => `<li class="lg-c${x.on ? " on" : ""}">${x.on ? "" : CANDADO}${imagen}<b>${esc(x.name)}</b>${x.on ? `<small>${x.date ? `Ganada el ${x.date}` : "Ganada"}</small>` : `<small>${esc(x.how)}</small>${x.prog ? `<em>${esc(x.prog)}</em>` : ""}`}</li>`;

/* ---------- Calendario ---------- */
/** Los días cumplidos seguidos se unen en una banda, que se corta al final de cada fila. */
export function bandas(clases, inicio) {
  return clases.map((c, i) => {
    if (c !== "hit") return "";
    const col = (inicio + i) % 7;
    return `${col === 0 || clases[i - 1] !== "hit" ? " ini" : ""}${col === 6 || clases[i + 1] !== "hit" ? " fin" : ""}`;
  });
}
const TILDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg>';
export function detalleDia({ titulo, plan, entrenado, dificil, escudo, hoy, pasos, meta, comida, hit }) {
  const entreno = entrenado ? (plan ? "Entrenaste" : "Hiciste una sesión extra") : dificil ? "Hiciste tu Día Difícil" : !plan ? "Día de descanso" : hoy ? "Entreno pendiente" : "Sin entreno";
  const fila = (ok, t, nota) => `<li class="${ok ? "ok" : ""}"><span class="dd-m">${ok ? TILDE : ""}</span><span><b>${t}</b>${nota ? `<small>${nota}</small>` : ""}</span></li>`;
  const cierre = hit ? "Sumó un día a tu racha." : escudo ? "Tu Escudo cuidó la racha este día." : hoy ? "Todavía podés sumarlo a tu racha." : plan ? "No sumó a tu racha." : "No sumó, pero tampoco cortó tu racha.";
  return `<h3>${titulo}</h3><ul>${fila(entrenado || dificil, entreno)}${fila(pasos >= meta, `${nf(pasos)} pasos`, `Tu meta: ${nf(meta)}`)}${fila(comida, comida ? "Comida cumplida" : "Comida sin marcar")}</ul><p${escudo ? ' class="esc"' : ""}>${cierre}</p>`;
}
