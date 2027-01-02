/* Las escenas de la app maestra. Cada una abre la app de verdad con una cuenta de ejemplo y muestra un solo momento.
   `dia`: día del reto, desde 0. `flojo`: semanas a medio hacer. `api` es lo que entrega mountLegacyApp. */
import { REGALOS } from "../ui/regalos.js";
import { COFRES } from "../ui/cofres.js";
import { FASES, JEFES } from "../ui/camino.js";
import { VISTAS } from "../ui/vistas-racha.js";
import { INSIGNIA_COM } from "../ui/personajes.js";

const CATEGORIAS = { ent: "Entrenos", rac: "Rachas", pas: "Pasos", hab: "Hábitos", ctl: "Controles", fas: "Fases" };
const NIVEL = ["I", "II", "III", "IV"];
const VISTA = { dormida: "Antes de empezar", cortada: "Racha cortada", manana: "A la mañana", tarde: "A la tarde", peligro: "En peligro", ultima: "Última oportunidad", hecho: "Ya entrenó", sumado: "Meta de pasos", descanso: "Día de descanso", escudo: "Cuidado por el Escudo", cofre: "Mañana hay cofre", hito: "Día especial", record: "Mejor racha", final: "Reto terminado" };
const NOMBRE_RACHA = { 1: "Primer día: se enciende", 3: "3 días: tres saltitos", 7: "7 días: rompe el hielo", 9: "9 días: el remolino", 11: "11 días: la barra", 14: "14 días: el capullo", 16: "16 días: la soga", 18: "18 días: la carrera", 21: "21 días: tres semanas", 23: "23 días: el trampolín", 25: "25 días: el aro", 28: "28 días: cuatro semanas", 30: "30 días: el primer mes", 32: "32 días: los bolos", 35: "35 días: cinco semanas", 37: "37 días: el globo", 39: "39 días: la batería", 42: "42 días: seis semanas", 44: "44 días: el martillo", 46: "46 días: la rampa", 49: "49 días: siete semanas", 51: "51 días: la bolsa", 53: "53 días: el paracaídas", 56: "56 días: ocho semanas", 58: "58 días: la honda", 60: "60 días: dos meses", 63: "63 días: nueve semanas", 65: "65 días: la ola", 67: "67 días: la hamaca", 70: "70 días: diez semanas", 72: "72 días: el yoyó", 75: "75 días: el volcán", 77: "77 días: once semanas", 79: "79 días: la caja sorpresa", 81: "81 días: el rulo", 84: "84 días: doce semanas", 86: "86 días: el muro", 88: "88 días: el cañón", 90: "90 días: los noventa" };
const racha = (d) => ({ id: `racha-${d}`, nombre: NOMBRE_RACHA[d] || `${d} días`, dia: d - 1, hacer: (a) => a.showStreakCelebration(a.racha(), a.racha() - 1, a.dias(), true) });
const aviso = (id, nombre, texto, tono) => ({ id: `aviso-${id}`, nombre, dia: 9, hacer: (a) => a.toast(texto, tono) });
const pantalla = (id, nombre, mas = {}) => ({ id: `pantalla-${id}`, nombre, dia: 25, hacer: (a) => a.go(id), ...mas });

// La fase 4 no tiene cierre propio: termina en la graduación.
export const GRUPOS = [
  { id: "racha", nombre: "Festejos de racha", escenas: [1, 3, 7, 9, 11, 14, 16, 18, 21, 23, 25, 28, 30, 32, 35, 37, 39, 42, 44, 46, 49, 51, 53, 56, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 81, 84, 86, 88, 90].map(racha) },
  { id: "momentos", nombre: "Momentos", escenas: [
    { id: "escudo", nombre: "El Escudo cuidó la racha", dia: 12, hacer: (a) => a.showWin({ momento: "escudo", dia: 11 }) },
    { id: "cortada", nombre: "Racha cortada", dia: 20, corta: true, hacer: (a) => a.showWin({ momento: "cortada", dias: 12 }) },
    { id: "laurel", nombre: "Entrada al podio", dia: 20, hacer: (a) => a.showWin({ podio: "laurel", puesto: 3, dias: 1 }) },
    { id: "corona", nombre: "Corona: 7 días en el podio", dia: 30, hacer: (a) => a.showWin({ podio: "corona", puesto: 1, dias: 7 }) },
    { id: "salto", nombre: "Salto de Rafi", dia: 9, hacer: async () => (await import("../ui/salto.js")).rafiSalta() },
    { id: "record", nombre: "Récord de peso", dia: 15, hacer: async () => (await import("../ui/record.js")).avisarRecord({ ejercicio: "Sentadilla goblet", valor: "24", unidad: "kg", antes: "22 kg", dias: 16 }) },
    { id: "pasos", nombre: "Llegó a los pasos", dia: 9, hacer: async (a) => { a.toast("¡Llegaste a tus 7.000 pasos!", "racha"); a.festejarAro("#h-steps"); (await import("../ui/salto.js")).rafiSalta(); } },
    { id: "graduacion", nombre: "Graduación: 90 días", dia: 89, hacer: (a) => a.showWin({ graduacion: true }) },
  ] },
  { id: "insignias", nombre: "Insignias del reto", escenas: Object.entries(CATEGORIAS).flatMap(([cat, t], c) => NIVEL.map((n, lvl) => ({ id: `ins-${cat}-${lvl}`, nombre: `${t} ${n}`, dia: 89,
    hacer: (a) => a.showWin({ list: [{ ...a.badgeData()[c].items[lvl], on: true, cat, lvl }] }) }))) },
  { id: "comunidad", nombre: "Insignias de comunidad", escenas: Object.entries(INSIGNIA_COM).flatMap(([cat, [arte, t]]) => NIVEL.map((n, lvl) => ({ id: `com-${cat}-${lvl}`, nombre: `${t} ${n}`, dia: 30,
    hacer: (a) => a.showWin({ list: [{ name: t, how: "Insignia de la comunidad.", on: true, community: true, src: `../assets/v/insignias/comunidad/insignia-${arte}-${lvl + 1}.webp` }] }) }))) },
  { id: "cofres", nombre: "Cofres", escenas: [...COFRES.map(({ dias }) => ({ id: `cofre-${dias}`, nombre: `Cofre de ${dias} días`, dia: dias - 1, hacer: (a) => a.showWin({ cofre: dias }) })),
    { id: "premios", nombre: "Marcos, fondos y títulos", dia: 89, abiertos: true, hacer: (a) => a.abrirPremios() }] },
  { id: "regalos", nombre: "Regalos de Rafi", escenas: [...REGALOS.map(({ n, nombre }) => ({ id: `regalo-${n}`, nombre: `${n}. ${nombre}`, dia: n * 7 - 1, hacer: (a) => a.showWin({ regalo: n }) })),
    { id: "ropero", nombre: "Ropero completo", dia: 89, abiertos: true, hacer: (a) => a.abrirRopero() }] },
  { id: "semanas", nombre: "Cierre de semana", escenas: [
    { id: "semana-completa", nombre: "Semana completa", dia: 21, hacer: (a) => a.showWin({ semana: 3 }) },
    { id: "semana-parcial", nombre: "Semana a medias", dia: 21, flojo: true, hacer: (a) => a.showWin({ semana: 3 }) },
  ] },
  { id: "jefes", nombre: "Jefes y fases", escenas: FASES.filter((f) => f.n < 4).flatMap((f) => { const n = f.semanas.at(-1), dia = Math.min(89, n * 7); return [
    { id: `jefe-${f.n}-gana`, nombre: `${JEFES[n].nombre}: vencido`, dia, hacer: (a) => a.showWin({ fase: n }) },
    { id: `jefe-${f.n}-pierde`, nombre: `${JEFES[n].nombre}: sin vencer`, dia, flojo: true, hacer: (a) => a.showWin({ fase: n }) },
  ]; }) },
  { id: "vistas", nombre: "Rafi según la racha", escenas: Object.keys(VISTAS).map((v) => ({ id: `vista-${v}`, nombre: VISTA[v] || v, dia: 15, hacer: (a) => a.verVista(v) })) },
  { id: "compartir", nombre: "Imágenes para compartir", escenas: [
    { id: "pub-racha", nombre: "Racha", dia: 29, hacer: (a) => a.shareStreak() },
    { id: "pub-progreso", nombre: "Progreso", dia: 44, hacer: (a) => a.shareProgress() },
    { id: "pub-entreno", nombre: "Entreno", dia: 9, hacer: (a) => a.shareWorkout(1, 0) },
    { id: "pub-insignia", nombre: "Insignia", dia: 29, hacer: (a) => a.shareBadge({ ...a.badgeData()[1].items[2], cat: "rac", lvl: 2 }) },
    { id: "pub-cofre", nombre: "Cofre", dia: 29, hacer: (a) => a.shareCofre(30) },
    { id: "pub-semana", nombre: "Semana", dia: 21, hacer: (a) => a.shareSemana(3) },
    ...FASES.filter((f) => f.n < 4).map((f) => ({ id: `pub-fase-${f.n}`, nombre: `Fase ${f.n}`, dia: Math.min(89, f.semanas.at(-1) * 7), hacer: (a) => a.shareFase(f.semanas.at(-1)) })),
    { id: "pub-diploma", nombre: "Diploma", dia: 89, hacer: (a) => a.shareDiploma() },
  ] },
  { id: "avisos", nombre: "Avisos de Rafi", escenas: [aviso("logro", "Logro", "Nueva insignia: Primer entrenamiento", "logro"), aviso("racha", "Racha", "¡Llegaste a tus 7.000 pasos!", "racha"), aviso("falta", "Falta algo", "Te falta entrenar hoy", "falta"), aviso("error", "Error", "No pudimos guardar. Probá de nuevo", "error"), aviso("info", "Información", "Listo. Rafi ya lo lleva puesto", "info")] },
  { id: "pantallas", nombre: "Pantallas", escenas: [
    pantalla("inicio", "Hoy, antes de entrenar", { falta: true }), { ...pantalla("inicio", "Hoy, todo hecho"), id: "pantalla-inicio-hecho" },
    { ...pantalla("mapa", "Mapa, antes de entrenar"), falta: true }, { ...pantalla("mapa", "Mapa, ya entrenó"), id: "pantalla-mapa-hecho" }, { ...pantalla("mapa", "Mapa terminado"), id: "pantalla-mapa-final", dia: 89 },
    pantalla("insignias", "Logros"), { ...pantalla("insignias", "Logros, todos ganados"), id: "pantalla-logros-todos", dia: 89 }, pantalla("racha", "Mi racha"), pantalla("semana", "Entrenar", { falta: true }),
    pantalla("progreso", "Progreso"), pantalla("comunidad", "Comunidad"), pantalla("perfil", "Perfil"), pantalla("nutricion", "Comida"), pantalla("anatomia", "Atlas"),
    { id: "guia", nombre: "Presentación de Rafi", dia: 0, falta: true, hacer: (a) => a.guia() },
    { id: "bienvenida", nombre: "Bienvenida", dia: 0, nuevo: true, hacer: () => {} },
  ] },
];
export const ESCENAS = GRUPOS.flatMap((g) => g.escenas.map((e) => ({ ...e, grupo: g.nombre })));
export const escena = (id) => ESCENAS.find((e) => e.id === id) || null;

/** Datos inventados de una persona de ejemplo, con la misma forma que guarda la app. */
export function cuenta({ dia = 0, flojo = false, corta = false, falta = false, abiertos = false, nuevo = false } = {}) {
  const base = { v: 1, guiaRafi: nuevo ? 0 : 2, name: nuevo ? "" : "Atleta de ejemplo", lugar: "gym", grupo: "ene27", L: {}, shop: {}, bk: 0, c: {}, f: {}, sets: {}, w: {},
    guias: { inicio: 1, semana: 1, reto: 1, comunidad: 1, progreso: 1, todo: 1, racha: 1 } };
  if (nuevo) return base;
  base.yo = { avatar: "rafaga", color: "rojo" };
  for (let n = 1; n <= Math.floor(dia / 7) + 1 && n <= 13; n++) {
    const w = { s: [0, 0, 0, 0], ci: 0, ct: 0, nt: "", p: [0, 0, 0, 0, 0, 0, 0], h: [0, 0, 0, 0, 0, 0, 0], sd: [null, null, null, null], sessionModalities: ["gym", "gym", "gym", "gym"] };
    for (let i = 0; i < 7; i++) {
      const j = (n - 1) * 7 + i; if (j > dia || (falta && j === dia) || (corta && j > 11) || (flojo && i > 2)) continue;
      w.p[i] = 12400 + (j * 373) % 2600; w.h[i] = 1;
      const s = [0, 2, 4].indexOf(i); if (s >= 0) { w.s[s] = 1; w.sd[s] = i; }
    }
    if (!flojo && !corta && dia >= Math.min(89, n * 7 - 1)) w.ci = 1;
    base.w[n] = w;
  }
  // Los controles completos hacen falta para ver ganadas las semanas 1, 5, 9 y 13.
  if (!flojo) for (const n of [1, 5, 9, 13]) if ((n - 1) * 7 <= dia) {
    base.c[n] = { peso: String(82 - n * .4), cin: String(92 - n * .5), cad: "98", flex: String(18 + n), sent: String(38 + n), pla: String(70 + n * 6), gob: String(20 + n), gkg: "16" }; base.f[n] = { fr: 1, pe: 1, es: 1 };
  }
  const serie = (kg, reps) => Array.from({ length: 3 }, () => ({ kg, reps, done: 1 }));
  for (const [j, kg] of ["18", "40", "45", "60", "35"].entries()) base.sets[`f1a|${j}|1|0`] = serie(kg, "12");
  if (abiertos) {
    base.regalos = { abiertos: REGALOS.map((r) => r.n), podio: ["laurel", "corona"], diasPodio: [1, 2, 3, 4, 5, 6, 7], lugar: 1, puesto: "corona" };
    base.cofres = { abiertos: COFRES.map((c) => c.dias), marco: 90, fondo: 90, titulo: 90 };
  }
  return base;
}
