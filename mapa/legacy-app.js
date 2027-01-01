import { projectTrainingWeek, planWeeklyReconciliation, restoreTrainingWeek, normalizeTrainingWeek,recordDailySteps,challengeDayIndex,captureSessionModality,hasSessionRecord } from "./data/weekly-progress-sync.js";
import { sonarEfecto, TIPOS, ponerSonidos, ponerTipo, prepararSonidos, probarTipo, sonar, sonarToque, sonidosActivos, tipoActivo } from "./ui/sonidos.js";
import { hayVibracion, ponerVibracion, vibracionActiva, vibrar } from "./ui/vibrar.js";
import { comparables, montarAntesDespues, tarjetaAntesDespues } from "./ui/antes-despues.js";
import { abrirGraduacion, resumenGraduacion, seGradua } from "./ui/graduacion.js";
import { pintarNutricion, pintarReceta } from "./ui/nutricion.js";
import { montarAtlas } from "./ui/atlas.js";
import { PERSONAJES, fraseDe } from "./data/frases-mapa.js";
import { montarCamino, poseJefe, tocarJefe, detalleJefe, barraVida, vidaJefe, FASES, JEFES } from "./ui/camino.js";
import { PROFILE_GOALS } from "./prelaunch.js";
import { createDevicePlatform } from "./device-platform.js";
import { iniciarCarga, terminarCarga, quitarAviso, rankingGris } from "./ui/carga.js";
import { mountCommunity } from "./ui/comunidad.js";
import { figura, aspecto, avatar, selector } from "./ui/personajes.js";
import { mountProgressChart } from "./ui/progreso.js";
import { rollNumber } from "./ui/numeros.js";
import { openStudio, closeStudio, studioOpen, pilotoLocal, HANDLE } from "./ui/compartir.js";
import { cierreFase, cierrePendiente, cierreSemana, faseDe, resumenCierre } from "./ui/cierres.js";
import { DIAS, montarDias, nombrarDias } from "./ui/dias-entreno.js";
import { DESAFIOS, PASOS_META, PLAN_BASE, adelantado, diaDeSesion, planSemana, planValido, sesionDe, cuenta, cumpleDesafio, diaDesafio, dificil, entreno, esDiaDeEntreno, faseDe as faseDeSemana, mejorRacha, puedeSerDificil, rachaEn, recorrido, tramoDe } from "./data/racha.js";
import { podioDe, tabla as tablaRanking } from "./ui/podio.js";
import { bandas, chipsLogros, detalleDia, listaLogros, momentoRafi, proximoCofre, tarjetaCofre, tarjetaLogro, tarjetaDesafio, tarjetaMomento } from "./ui/pantallas.js";
import { colorDe } from "./ui/rafaga/rafi.js";
import { PODIO, REGALOS, abrirRegalo, aperturaRegalo, avisoRegalo, cajaSrc, celda as celdaRegalo, encima, estadoRegalos, juntarConCuenta, leerRegalos, paraLaCuenta, ponerPuesto, recuperarRegalos, ropero, sumarPodio, tiraPodio, vestir } from "./ui/regalos.js";
import { rafiSalta } from "./ui/salto.js";
import { estadoRacha, etapa, festejarRafaga, montarRafaga, nivelDe, nivelesRafi, rafagaCard, rafagaImg, rafagaSrc } from "./ui/racha.js";
import { avisoRafi } from "./ui/aviso-rafi.js";
import { montarAvisos } from "./ui/avisos.js";
import { avisosWeb } from "./ui/avisos-web.js";
import { recordatorios } from "./data/recordatorios.js";
import { puestoEn } from "./ui/rafaga/puestos.js";
import { encender as encenderPanel, titular } from "./ui/fiesta.js";
import { caraRafi, efectoVista, fraseVista, momentoRacha, rafiVista, tocarVista, VISTAS, vistaRacha } from "./ui/vistas-racha.js";
import { abrirCofre, avanceCofres, ceremonia, elegirPremios, emparejarPremios, estadoCofres, fondo, cofreSrc, leerCofres, pista, premiosEnCuenta, recuperarCofres, retrato, titulo, usarPieza } from "./ui/cofres.js";
import { marcarHora, enCurso, minutosDe, kilosMovidos, historial, cargasPorEjercicio, grupoPrincipal, GRUPOS, resumenSesion, escribirDetalle, esRecord, kilos } from "./data/entreno-historial.js";
import { avisarRecord, cerrarRecord, recordAbierto } from "./ui/record.js";
import { cuerpo, encender, juntar, nombres } from "./ui/cuerpo.js";
import { RUTINA_MUSCULOS } from "./data/rutina-musculos.js";
import { exerciseLogMode, setIsComplete, setSummary, prefillNextSet } from "./data/exercise-log-mode.js";
import { createAccountBackup } from "./data/account-backup.js";
import {resultadoFinal} from "./ui/resultado-final.js";
import { mountChanges } from "./ui/cambios.js";
import { mountDeletion } from "./ui/borrar-cuenta.js";
import { mountBetaExperience } from "./ui/beta.js";
import { mountInicioPasos, manualStepScreenshotMarkup, STEPS_SCREENSHOT_LOADED, STEPS_SCREENSHOT_MISSING, BACKUP_LOCAL_ONLY_NOTE } from "./ui/inicio-pasos.js";
import { crearControladorGuia } from "./ui/guia-rafi.js";
import { RECORRIDOS } from "./ui/recorridos.js";

/**
 * Aplicación heredada encapsulada: solo se evalúa mediante import dinámico
 * después de que Firebase + Worker autoricen UID y edición.
 * El progreso y las fotos se particionan por UID/edición.
 */
export function mountLegacyApp({ uid, onDeleted, authorization, authClient: rankingClient, firebaseProjectId, getServerNow, isCurrentSession = () => false, maestra = null } = {}) {
  if (typeof uid !== "string" || !uid || typeof firebaseProjectId !== "string" || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(firebaseProjectId) || authorization?.authorized !== true ||
      authorization.editionId !== "ELESFIT_90" ||
      !["read-write", "read-only"].includes(authorization.access)) {
    throw new Error("No se puede montar el mapa sin una autorización válida.");
  }
  const editionId = authorization.editionId;
  const STAGING = firebaseProjectId === "elesfit-90-staging";
  // Cada sesión guarda sus cargas por separado: es el formato que entiende el respaldo en la cuenta.
  const SESSION_RECORDS = STAGING || firebaseProjectId === "elesfit-90";
  // Figuras de los ejercicios: en todos los entornos, con el OK de Leandro del 26/12/2026.
  // Los pasos escritos aprobados también. TECHNIQUE_PILOT solo prende medios en piloto (hoy, ninguno).
  const TECHNIQUE_PILOT = ["elesfit-90-staging", "elesfit-preview"].includes(firebaseProjectId);
  if (!Number.isFinite(authorization.serverNow)) throw new Error("Fecha de servidor no disponible");
  /* ====== CONFIGURACIÓN ====== */
  const CONFIG = {
    whatsapp: "5491169128457",
    grupos: [
      {id:"ene27", label:"Febrero 2027 · 1 de febrero", inicio:"2027-02-01"},
      {id:"abr27", label:"Mayo 2027 · 10 de mayo", inicio:"2027-05-10"}
    ]
  };
  /* =========================== */
  const R = {"f1a": [["Sentadilla goblet", "Sentadilla goblet con mochila o mancuerna", "3 × 10–15"], ["Press de pecho en máquina", "Flexiones inclinadas en mesa o banco", "3 × 10–15"], ["Remo en polea sentado", "Remo con mancuerna o banda", "3 × 10–15"], ["Hip thrust en máquina o banco", "Puente de glúteos", "3 × 12–15"], ["Plancha", "Plancha", "3 × 20–40 s"]], "f1b": [["Prensa", "Zancada estática", "3 × 10–15"], ["Jalón al pecho", "Remo con banda o remo invertido bajo una mesa firme", "3 × 10–15"], ["Peso muerto rumano con mancuernas", "Peso muerto rumano con mochila", "3 × 10–15"], ["Press de hombro con mancuernas, sentado", "Press de hombro con banda o mancuernas", "3 × 10–15"], ["Dead bug", "Dead bug", "3 × 8 por lado"]], "f2a": [["Sentadilla con barra o en Smith", "Sentadilla búlgara", "3 × 8–12"], ["Press de banca con mancuernas", "Flexiones (completas o de rodillas)", "3 × 8–12"], ["Remo con barra", "Remo unilateral con mancuerna o mochila", "3 × 8–12"], ["Curl femoral en máquina", "Curl femoral deslizante con toalla", "3 × 10–12"], ["Elevaciones laterales", "Elevaciones laterales con banda o botellas", "3 × 12–15"], ["Curl de bíceps con mancuernas", "Curl de bíceps con banda o mochila", "2 × 10–12"]], "f2b": [["Peso muerto rumano con barra", "Peso muerto rumano a una pierna", "3 × 8–12"], ["Jalón al pecho o dominadas asistidas", "Dominadas asistidas con banda o remo invertido", "3 × 8–12"], ["Press inclinado con mancuernas", "Flexiones lentas (3 segundos al bajar)", "3 × 8–12"], ["Zancadas caminando", "Zancadas hacia atrás", "3 × 10 por pierna"], ["Extensión de tríceps en polea", "Fondos en silla", "2 × 10–12"], ["Plancha lateral", "Plancha lateral", "3 × 20–30 s por lado"]], "f3a": [["Sentadilla con barra o en Smith", "Sentadilla búlgara", "4 × 6–10"], ["Press de banca con mancuernas", "Flexiones (completas o de rodillas)", "4 × 6–10"], ["Remo con barra", "Remo unilateral con mancuerna o mochila", "4 × 6–10"], ["Curl femoral en máquina", "Curl femoral deslizante con toalla", "3 × 10–15"], ["Elevaciones laterales", "Elevaciones laterales con banda o botellas", "3 × 10–15"], ["Curl de bíceps con mancuernas", "Curl de bíceps con banda o mochila", "3 × 10–15"]], "f3b": [["Peso muerto rumano con barra", "Peso muerto rumano a una pierna", "4 × 6–10"], ["Jalón al pecho o dominadas asistidas", "Dominadas asistidas con banda o remo invertido", "4 × 6–10"], ["Press inclinado con mancuernas", "Flexiones lentas (3 segundos al bajar)", "4 × 6–10"], ["Zancadas caminando", "Zancadas hacia atrás", "3 × 10–12 por pierna"], ["Extensión de tríceps en polea", "Fondos en silla", "3 × 10–15"], ["Plancha lateral", "Plancha lateral", "3 × 30–40 s por lado"]], "fc": [["Hip thrust", "Puente de glúteos a una pierna", "3 × 10–15"], ["Elevaciones laterales", "Elevaciones laterales con banda", "3 × 12–15"], ["Curl de bíceps + extensión de tríceps (alternados)", "Igual, con banda", "3 × 10–12"], ["Abdominal en polea o crunch", "Crunch inverso", "3 × 12–15"]]};
  const SHOP = {"Proteínas":["Pechuga o muslo de pollo","Carne magra (nalga, peceto)","Huevos (maple)","Atún al natural (latas)","Merluza (filet)","Yogur natural","Queso untable o cottage","Lentejas o garbanzos"],
  "Hidratos":["Arroz","Fideos","Papa y batata","Avena","Pan integral","Bananas","Fruta de estación"],
  "Verduras":["Lechuga y tomate","Zanahoria","Zapallito y calabaza","Cebolla y morrón","Brócoli o espinaca","Verduras congeladas"],
  "Otros":["Aceite de oliva","Maní o frutos secos","Especias (orégano, pimentón, ajo)","Limón","Caldo casero o en cubos bajos en sodio"]};
  const HABITS = ["Proteína en cada comida y 2 litros de agua","+ verdura dos veces por día y menos picoteo","+ planificar la semana y manejar el fin de semana"];
  const PASOS = PASOS_META;
  const nf = v => Number(v).toLocaleString("es-AR");
  const CONTROL = {1:"Día 1",5:"Día 30",9:"Día 60",13:"Día 90"};
  const KEY = `elesfit-mapa-v1:${firebaseProjectId}:${uid}:${editionId}`;
  const clockAnchor = performance.now();
  const serverNow = typeof getServerNow === "function" ? getServerNow : () => authorization.serverNow + Math.max(0, performance.now() - clockAnchor);
  const TESTS = [["peso","Peso","kg"],["cin","Cintura","cm"],["cad","Cadera","cm"],["flex","Flexiones máximas","reps"],["sent","Sentadillas en 60 s","reps"],["pla","Plancha","seg"],["gob","Goblet: reps máx.","reps"],["gkg","Goblet: peso usado","kg"]];
  const POSES = [["fr","Frente"],["pe","Perfil"],["es","Espalda"]];
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const ICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  
  /* ---------- datos ---------- */
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch(e) { S = null; }
  if (!S) S = {v:1, name:"", lugar:"gym", grupo:authorization.groupId, w:{}, L:{}, shop:{}, bk:0};
  const teniaEstadoPrevio = Boolean(S.name || Object.keys(S.w || {}).length || Object.keys(S.c || {}).length || S.bk);
  S.grupo = authorization.groupId; // The server-approved cohort is authoritative, never localStorage.
  S.c = S.c || {}; S.f = S.f || {}; S.nh = S.nh || {}; S.nplan = S.nplan || {}; S.sets = S.sets || {}; S.sn = S.sn || {}; S.q = S.q || []; S.up = S.up || {}; S.id = S.id || Math.random().toString(36).slice(2, 10);
  const persistLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) { toast("No se pudo guardar en este navegador"); } };
  let guiaRemotaProm = null, guiaSyncEnVuelo = false;
  const syncGuiaVistaRemota = async () => {
    if (guiaSyncEnVuelo || disposed || !isCurrentSession() || typeof rankingClient?.saveGuideState !== "function") return;
    guiaSyncEnVuelo = true;
    try {
      const r = await rankingClient.saveGuideState(uid);
      if (r?.seen && S.guiaRafiPend) { delete S.guiaRafiPend; persistLocal(); }
    } catch { /* queda pendiente para el próximo inicio */ }
    finally { guiaSyncEnVuelo = false; }
  };
  const marcarGuiaVista = () => {
    if (!S.guiaRafi || !S.guiaRafiPend) { S.guiaRafi ||= 1; S.guiaRafiPend = 1; persistLocal(); }
    void syncGuiaVistaRemota();
  };
  // Regalos y cofres viajan con la cuenta: se juntan al entrar y se mandan al cambiar.
  let premiosReloj = null, premiosEnVuelo = false;
  async function mandarPremios(){
    if (premiosEnVuelo || disposed || !S.premiosPend || !isCurrentSession() || typeof rankingClient?.premios !== "function") return;
    premiosEnVuelo = true; const envio = paraLaCuenta(S);
    try { const r = await rankingClient.premios(uid, envio); if (r?.guardado && !disposed && JSON.stringify(envio) === JSON.stringify(paraLaCuenta(S))) { delete S.premiosPend; persistLocal(); } }
    catch { /* queda pendiente para el próximo inicio */ }
    finally { premiosEnVuelo = false; }
  }
  const premiosCambiaron = () => { S.premiosPend = 1; clearTimeout(premiosReloj); premiosReloj = setTimeout(() => void mandarPremios(), 1500); };
  async function traerPremios(){
    if (disposed || typeof rankingClient?.premios !== "function") return;
    let cuenta; try { cuenta = await rankingClient.premios(uid); } catch { return; }
    if (disposed || !isCurrentSession() || !Array.isArray(cuenta?.abiertos)) return;
    const antes = JSON.stringify(paraLaCuenta(S)), falta = juntarConCuenta(S, cuenta, !!S.premiosPend);
    if (falta) S.premiosPend = 1; else delete S.premiosPend;
    persistLocal(); if (JSON.stringify(paraLaCuenta(S)) !== antes) { pintarRegalos(); pintarCofres(); }
    if (falta) void mandarPremios();
  }
  let disposed=false;
  const final=resultadoFinal({host:$("#eps-monolito-host"),client:rankingClient,uid,
    active:()=>STAGING&&ENDED&&today()>=90&&authorization.groupId==="ene27"&&!disposed&&isCurrentSession()&&document.visibilityState==="visible"});
  function clearMonolito(){final.clear();}
  function monolitoVisibility(){if(document.visibilityState==="visible")void final.refresh();else clearMonolito();}
  document.addEventListener("visibilitychange",monolitoVisibility);
  let accountBackup = null; // se crea al final, cuando la pantalla ya existe
  // El desafío vale con lo cargado entre el sábado y el domingo: el lunes ya no cambia.
  const anotarFinde = () => { const t = today(), n = Math.floor(t / 7) + 1, w = S.w?.[n]; if (!w || !DESAFIOS[n] || t % 7 < 5) return; if (cumpleDesafio(k => S.w[k], n)) w.finde = 1; else if (w.finde) w.finde = 0; };
  const save = () => { if (READ_ONLY) return; anotarFinde(); accountBackup?.touch(); maybeCelebrateStreak(); programarAvisos(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) { toast("No se pudo guardar en este navegador"); } };
  // Marca breve «Guardado ✓» junto al campo que se acaba de guardar (el guardado es automático).
  const savedMark = host => { if (READ_ONLY || !host) return; let m = host.querySelector(".svd"); if (!m) { m = document.createElement("span"); m.className = "svd"; m.setAttribute("aria-live", "polite"); host.appendChild(m); } m.textContent = "Guardado ✓"; m.classList.add("on"); clearTimeout(m._t); m._t = setTimeout(() => m.classList.remove("on"), 1800); };
  const W = n => { const w = (S.w[n] = S.w[n] || {s:[0,0,0,0], h:[0,0,0,0,0,0,0], ci:0, ct:0, nt:""}); w.p = w.p || [0,0,0,0,0,0,0]; return w; };
  const C = n => (S.c[n] = S.c[n] || {});
  const today = () => Math.floor((serverNow() - startDate()) / 864e5);           // día del reto, 0 = primer lunes
  const dayAbs = (n,i) => (n-1)*7 + i;
  const dayState = (n,i) => { const t = today(), a = dayAbs(n,i); return a >= 90 || a > t ? "fut" : t - a > 1 ? "past" : "open"; };
  const weekState = n => { const t = today(), a = dayAbs(n,0); return t < a ? "fut" : t > a + 8 ? "closed" : "open"; };
  const dayOk = (w,i,n) => (w.p && w.p[i] >= PASOS[phaseOf(n)-1]) && !!w.h[i];
  const habitDays = (n) => { const w = S.w[n]; if (!w) return 0; let k = 0; for (let i=0;i<7;i++) if (dayOk(w,i,n)) k++; return k; };
  const needT = () => TESTS.filter(t => S.lugar === "casa" ? !t[0].startsWith("g") : true);
  function ctMissing(n){
    const c = S.c[n] || {}, f = S.f[n] || {}, m = [];
    needT().forEach(t => { if (!(+c[t[0]] > 0)) m.push(t[1].toLowerCase()); });
    POSES.forEach(p => { if (!f[p[0]]) m.push("foto de " + p[1].toLowerCase()); });
    return m;
  }
  /** Lo que falta del control, en pocas palabras: «Te faltan 2 datos y 3 fotos». */
  function ctFalta(n){
    const fotos = POSES.filter(p => !S.f[n]?.[p[0]]).length, datos = ctMissing(n).length - fotos;
    const partes = [datos && `${datos} ${datos === 1 ? "dato" : "datos"}`, fotos && `${fotos} ${fotos === 1 ? "foto" : "fotos"}`].filter(Boolean);
    return partes.length ? `Te ${datos + fotos === 1 ? "falta" : "faltan"} ${partes.join(" y ")}` : "Completo";
  }
  const ctFrom = n => new Date(weekStart(n).getTime() - (n === 1 ? 3 : 0) * 864e5);
  const ctOpen = n => today() >= dayAbs(n,0) - (n === 1 ? 3 : 0);
  const ctDone = n => !!CONTROL[n] && ctMissing(n).length === 0;
  const trainingKey = (r,j,n,slot) => `${r}|${j}|${n}${SESSION_RECORDS?`|${slot}`:""}`;
  const loadsOf = (r,n,slot) => R[r].filter((e,j) => S.L[trainingKey(r,j,n,slot)]).length;
  const sessionEditable = (n,slot) => !READ_ONLY&&isCurrentSession()&&(!SESSION_RECORDS||(weekState(n)==="open"&&today()>=dayAbs(n,n===13&&slot===2?4:0)));
  const needLoads = r => Math.ceil(R[r].length / 2);
  const grupo = () => CONFIG.grupos.find(g => g.id === S.grupo) || CONFIG.grupos[0];
  const startDate = () => new Date(grupo().inicio + "T00:00:00-03:00");
  // Terminado el día 90 queda un día más para la última carga (Términos). Ese día se cargan
  // registros y controles; objetivo, ranking y comunidad ya están cerrados.
  const ENDED = authorization.access === "read-only", LAST_CALL = ENDED && today() === 90, READ_ONLY = ENDED && !LAST_CALL;
  if (READ_ONLY) document.body.classList.add("read-only");
  const phaseOf = faseDeSemana;
  const fmt = d => d.toLocaleDateString("es-AR", {day:"numeric", month:"short"}).replace(".", "");
  const weekStart = n => new Date(startDate().getTime() + (n-1)*7*864e5);
  /* ---------- Días de entreno: cada persona elige tres. Cada semana guarda los suyos y qué día se hizo cada sesión. ---------- */
  const planBase = p => p.join() === PLAN_BASE.join();
  const misDias = () => { if (planValido(S.dias)) return S.dias; for (let n = 13; n >= 1; n--) if (planValido(S.w[n]?.plan)) return S.w[n].plan; return PLAN_BASE; };
  // La semana en curso toma los días elegidos; una semana ya empezada conserva los suyos.
  const planDeSemana = n => planSemana(S.w[n]?.plan ?? (n >= Math.floor(today() / 7) + 1 ? misDias() : PLAN_BASE), n);
  function sellarPlan(){ const n = Math.floor(today() / 7) + 1; if (READ_ONLY || n < 1 || n > 13 || S.w[n]?.plan || planBase(misDias())) return; W(n).plan = [...misDias()]; persistLocal(); accountBackup?.touch(); }
  /** Los días nuevos valen desde ya si la semana todavía no se jugó; si no, desde el lunes. Devuelve desde cuándo. */
  function elegirDias(p){
    if (READ_ONLY || !planValido(p)) return "";
    const n = Math.floor(today() / 7) + 1, i = today() % 7, antes = planDeSemana(Math.max(1, Math.min(13, n)));
    const jugada = n >= 1 && n <= 13 && ((S.w[n]?.s || []).some(Boolean) || (streakDays(currentWeek()) > 0 && [...antes, ...p].some(d => d < i)));
    if (n >= 1 && n <= 13) { const w = W(n); if (jugada) w.plan ??= [...antes]; else { w.plan = [...p]; if (w.dificil) w.dificil = w.dificil.map((v, d) => p.includes(d) ? v : 0); } }
    S.dias = [...p]; save(); return jugada && n < 13 ? "el lunes" : "hoy";
  }
  /** La primera vez que se carga algo de una sesión queda anotado el día. Después se puede corregir. */
  function anotarDia(n, x){
    const w = W(n); if (!slots(n)[x] || w.s[x] || Number.isInteger(w.sd?.[x])) return;
    const i = today() - dayAbs(n,0), max = n === 13 ? 5 : 6;
    w.sd ??= [null,null,null,null]; w.sd[x] = i > max ? diaDeSesion(k => ({plan:planDeSemana(k)}), n, x) : Math.max(0, i);
  }
  function selectorDia(n, x){
    if (!sessionEditable(n, x) || weekState(n) !== "open") return "";
    const i = today() - dayAbs(n,0), max = Math.min(n === 13 ? 5 : 6, Math.max(0, i)), va = S.w[n]?.sd?.[x] ?? (S.w[n]?.s?.[x] || i > 6 ? diaDeSesion(k => ({...S.w[k], plan:planDeSemana(k)}), n, x) : max);
    return `<label class="tr-dia"><span>Día del entreno</span><select data-dia="${x}">${DIAS.slice(0, max + 1).map((d, k) => `<option value="${k}"${k === Math.min(va, max) ? " selected" : ""}>${k === i ? `Hoy, ${d.toLowerCase()}` : d}</option>`).join("")}</select></label>`;
  }
  function slots(n){
    const p = phaseOf(n), plan = planDeSemana(n);
    if (n === 13) return [{d:DIAS[plan[0]], t:"Rutina A · mitad de las series", r:"f3a", half:1},{d:DIAS[plan[1]], t:"Rutina B · mitad de las series", r:"f3b", half:1},{d:"Viernes", t:"Pruebas finales, fotos y medidas", r:null}];
    const L = n % 2 ? ["A","B","A"] : ["B","A","B"], D = plan.map(d => DIAS[d]);
    const out = L.map((l,i) => ({d:D[i], t:"Rutina " + l, r:"f" + p + l.toLowerCase()}));
    if (p === 3) out.push({d:plan.includes(5) ? "Extra · opcional" : "Sábado · opcional", t:"Día C · 30 minutos", r:"fc", opt:1});
    return out;
  }
  // La ficha, el anillo y el porcentaje usan los mismos requisitos.
  function requisitosSemana(n) {
    const w = S.w[n], dias = habitDays(n);
    const items = slots(n).slice(0,3).map(({r},i) => ({
      texto: r ? "Entreno " + (i+1) : "Pruebas finales", hecho: !!w?.s[i],
      accion: r ? `data-act="train" data-i="${i}"` : 'data-act="control"', vence: !!r
    }));
    items.push(
      { texto:dias >= 5 ? `Hábitos · ${dias} días` : `Hábitos · ${dias}/5 días`, hecho:dias >= 5, vence:true, accion:'data-act="jump" data-to="wk-habits"' },
      { texto:"Check-in", hecho:!!w?.ci, accion:'data-act="jump" data-to="wk-ci"' }
    );
    if (CONTROL[n]) items.push({ texto:"Control " + CONTROL[n].toLowerCase(), hecho:!!w && ctDone(n), accion:'data-act="control"' });
    return items;
  }
  function weekPct(n){
    if (!S.w[n]) return 0;
    const requisitos = requisitosSemana(n);
    return Math.round(requisitos.filter(r => r.hecho).length/requisitos.length*100);
  }
  const phasePct = p => { const ws = p===1?[1,2,3,4]:p===2?[5,6,7,8]:[9,10,11,12,13]; return Math.round(ws.reduce((a,n)=>a+weekPct(n),0)/ws.length); };
  const totalPct = () => { let a=0; for (let n=1;n<=13;n++) a+=weekPct(n); return Math.round(a/13); };
  function currentWeek(){
    const d = today();
    if (d < 0) return {n:1, before:-d};
    return {n:Math.min(13, Math.floor(d/7)+1), day:d+1};
  }
  // Medalla de fase (regla de Leandro, 26/12): promedio de la fase de 80% o más. Sale al cierre:
  // cuando la última semana también llega a 80% o cuando ya terminó.
  const phaseWon = (pcts, ended) => pcts.reduce((a, b) => a + b, 0) / pcts.length >= 80 && (ended || pcts[pcts.length-1] >= 80);
  function faseSuperada(fase,c){
    return phaseWon(fase.semanas.map(weekPct), c.n > fase.semanas.at(-1) || ENDED);
  }
  const promedioFase = f => Math.floor(f.semanas.reduce((a, n) => a + weekPct(n), 0) / f.semanas.length);
  function medals(){
    const w1 = S.w[1], t = n => S.w[n] ? S.w[n].s.slice(0,3).filter(Boolean).length : 0;
    const won = ws => phaseWon(ws.map(weekPct), currentWeek().n > ws[ws.length-1]);
    return [
      {k:"S1", t:"Semana 1", on: t(1) === 3},
      {k:"F1", t:"Fase 1", on: won([1,2,3,4])},
      {k:"F2", t:"Fase 2", on: won([5,6,7,8])},
      {k:"90", t:"Día 90", on: won([9,10,11,12]) && S.w[13] && S.w[13].s[2] && ctDone(13)}
    ];
  }
  
  /* ---------- render mapa ---------- */
  // Anillos de Hoy: el arco avanza de 0 a 100 y, completo, muestra la tilde.
  function setRing(btn, arc, pct){
    if (!btn || !arc) return;
    const p = Math.max(0, Math.min(100, pct || 0));
    arc.style.strokeDashoffset = String(100 - p);
    btn.classList.toggle("zero", p === 0);
    btn.classList.toggle("done", p >= 100);
  }
  function paintHomeFood(){
    const btn = $("#h-food-btn"), st = $("#h-food-st");
    if (!btn || !st) return;
    const t = todaySlot(), done = !!(t && S.w[t.n] && S.w[t.n].h && S.w[t.n].h[t.i]);
    btn.setAttribute("aria-pressed", String(done));
    st.textContent = !t ? (currentWeek().before ? "Desde el día 1" : LAST_CALL ? "Cargar ›" : "Terminado") : done ? "Cumplida hoy" : "Marcar";
    setRing(btn, $("#h-food-arc"), done ? 100 : 0);
    pintarDia();
  }
  /** En Hoy: el consejo de Rafi, el desafío del finde y cuánto falta para el próximo cofre. */
  function pintarDia(){
    const t = todaySlot(), cofre = $("#prox-cofre"), caja = $("#hoy-caja"); if (!cofre) return;
    const momento = $("#rafi-hora"); pintarBento();
    cofre.hidden = true; caja?.classList.remove("junta"); if (!t) { for (const x of [momento, $("#finde")]) if (x) x.hidden = true; return; }
    const j = (t.n - 1) * 7 + t.i, w = S.w[t.n] || {}, r = recorrido(semanaDe, j), px = proximoCofre(r.racha, r.mejor);
    const hoy = {hayEntreno:planDay(j), entrenado:dayTrained(j), sumado:dayHit(j), pasos:+(w.p?.[t.i] || 0), meta:PASOS[phaseOf(t.n)-1], comida:!!w.h?.[t.i]};
    const finde = $("#finde"), desafio = finde && !READ_ONLY && t.i >= 4 ? DESAFIOS[t.n] : null;
    if (finde) { finde.hidden = !desafio; if (desafio) finde.innerHTML = tarjetaDesafio({tipo:desafio, meta:hoy.meta, hechos:[5,6].map(i => diaDesafio(semanaDe, t.n, i)), i:t.i, guardado:r.extra}); }
    const m = READ_ONLY || !momento ? null : momentoRafi({...hoy, hora:horaArg(), racha:r.racha});
    if (momento) {
      const dibujo = m ? tarjetaMomento(m, cara => cara === "alerta" ? "assets/rafi/alerta.webp" : rafagaSrc(1, false, cara)) : "";
      momento.hidden = !m; momento.classList.toggle("alerta", m?.tipo === "alerta"); caja?.classList.toggle("junta", m?.tipo === "suave");
      if (momento.dataset.html !== dibujo) { momento.innerHTML = dibujo; momento.dataset.html = dibujo; }
    }
    if (px) { cofre.innerHTML = tarjetaCofre(px); cofre.hidden = false; }
  }
  function irAMisDias(){ go("perfil"); const s = $("#pf-sec-entreno"); if (!s) return; s.open = true; setTimeout(() => s.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block:"start"}), 80); }
  function pintarMisDias(){
    const caja = $("#pf-dias"); if (!caja) return; const pie = $("#pf-dias-pie"); pie.textContent = "";
    montarDias(caja, {elegidos:misDias(), alCambiar:p => { if (p.length < 3 || p.join() === misDias().join()) { pie.textContent = ""; return; } const desde = elegirDias(p); if (desde) { pie.textContent = desde === "hoy" ? "Guardado. Vale desde esta semana." : "Guardado. Esta semana ya empezó: vale desde el lunes."; renderHome(); } }});
  }
  const horaArg = () => new Date(serverNow() - 3 * 36e5).getUTCHours();
  /** El total de logros en Hoy. La racha ya está en la barra de arriba. */
  function pintarBento(){
    const items = badgeData(currentWeek()).flatMap(x => x.items), l = $("#h-logros"); if (l) l.textContent = `${items.filter(x => x.on).length} de ${items.length}`;
  }
  $("#rafi-hora")?.addEventListener("click", e => {
    const b = e.target.closest("[data-rh]"), t = todaySlot(); if (!b || !t) return;
    if (b.dataset.rh === "dias") { irAMisDias(); return; }
    if (b.dataset.rh === "comida") $("#h-food-btn").click(); else if (b.dataset.rh === "pasos") $("#h-steps").click(); else openDay(t.n, t.i);
  });
  function pintarTodo(){
    const yo = $("#todo-yo"); if (!yo) return;
    const c = currentWeek(), pos = dayPos(c), st = streakAt(pos), dia = c.before ? 0 : Math.min(90, c.day), items = badgeData(c).flatMap(x => x.items);
    yo.innerHTML = `${retrato(caraPremio(), leerCofres(S).marco)}<span><b>${esc((S.name || "").trim() || "Tu perfil")}</b><small>${c.before ? `Arrancás en ${c.before} ${c.before === 1 ? "día" : "días"}` : c.day > 91 ? "Reto terminado" : `Día ${dia} de 90 · Fase ${phaseOf(c.n)}`}</small><i class="pc-barra" aria-hidden="true"><i style="width:${Math.round(dia / 90 * 100)}%"></i></i></span>`;
    $("#todo-racha").textContent = st ? `${st} ${st === 1 ? "día" : "días"}` : "Empezá hoy"; $("#todo-logros").textContent = `${items.filter(x => x.on).length} de ${items.length}`;
    $("#todo-logros-b").style.width = `${items.length ? items.filter(x => x.on).length / items.length * 100 : 0}%`; $("#todo-llama").classList.toggle("sin", !st);
  }
  function comoVaLaRacha(){
    const pos = dayPos(currentWeek()), r = recorrido(semanaDe, pos);
    const cuentaDesde = j => { for (let x = j + 1; x <= pos; x++) if (dayHit(x)) return true; return false; };
    return estadoRacha({racha:r.racha, reservas:r.reservas, extras:r.extras, pos, cuentaDesde, hoyFalta:!ENDED && planDay(pos) && !dayHit(pos), hora:horaArg()});
  }
  function paintTopStreak(){
    vestir(S);
    const btn = $("#top-racha"); if (!btn) return;
    const st = streakDays(currentWeek()), lit = st > 0 ? "1" : "0";
    try { localStorage.setItem("elesfit-boot-streak", String(st)); } catch {}
    $("#top-racha-n").textContent = st; $("#top-racha-u").textContent = st === 1 ? "día" : "días";
    const cofre = cofres().some(x => x.estado === "listo"); btn.classList.toggle("cf-hay", cofre);
    btn.setAttribute("aria-label", `Mi racha: ${st} ${st === 1 ? "día" : "días"}${cofre ? ". Tenés un cofre para abrir" : ""}`);
    btn.dataset.lit = lit; btn.dataset.racha = comoVaLaRacha().estado;
    const lleva = st ? leerRegalos(S).puesto : null, ico = `${etapa(st)}${lleva || ""}`;
    if (btn.dataset.etapa !== ico) { btn.dataset.etapa = ico; $("#top-racha-ico").innerHTML = flame(st) + (lleva ? encima(lleva, `chico-dia-${etapa(st)}`) : ""); }
  }
  /* ---------- Día Difícil: 15 minutos de la rutina de hoy. Cuida la racha, no es un entreno ni suma puntos. ---------- */
  function diaDificil(){
    const t = todaySlot(); if (!t || READ_ONLY || !isCurrentSession()) return null;
    const j = (t.n - 1) * 7 + t.i, w = S.w[t.n], usado = [0,1,2,3,4,5,6].find(i => w?.dificil?.[i]);
    const x = [0,1,2].find(k => !w?.s?.[k]); if (x === undefined || !puedeSerDificil(semanaDe, j) || entreno(semanaDe, j) || (usado !== undefined && usado !== t.i)) return null;
    return {...t, x, hecho:dificil(semanaDe, j)};
  }
  function pintarDificil(){
    const b = $("#h-dificil"), d = diaDificil(); if (!b) return;
    b.hidden = !d; if (d) b.textContent = d.hecho ? "Día difícil hecho. Tu racha sigue" : "¿Día difícil? Hacé solo 15 minutos";
  }
  function abrirDificil(){
    const d = diaDificil(); if (!d) return;
    const s = slots(d.n)[d.x], casa = S.lugar === "casa";
    openW = d.n;
    showSheet("dificil", "Día difícil", "15 minutos y tu racha sigue", `<ol class="dif-l">${R[s.r].slice(0,3).map(e => `<li><b>${esc(casa ? e[1] : e[0])}</b><small>2 series de ${esc(e[2].split("×").pop().trim())}${/[a-z]/.test(e[2].split("×").pop()) ? "" : " repeticiones"}</small></li>`).join("")}</ol>
      <p class="small">Son los 3 primeros ejercicios de tu ${esc(s.t.split(" · ")[0])}. Descansá un minuto entre series.</p>
      <button type="button" class="btn" data-act="dificil">${d.hecho ? "Lo marqué sin querer" : "Listo, lo hice"}</button>
      <button type="button" class="btn-text" data-act="train" data-i="${d.x}">Mejor hago el entreno completo</button>
      <p class="small dif-n">Podés usarlo una vez por semana. Suma un día a tu racha, pero no cuenta como entreno ni da puntos.</p>`);
  }
  $("#h-dificil")?.addEventListener("click", abrirDificil);
  function renderHome(){
    sellarPlan();
    pintarDificil();
    const c = currentWeek(), tp = totalPct();
    $("#h-name").innerHTML = S.name ? "Hola, <em>" + esc(S.name) + "</em>" : "Hola";
    if (c.before) { if ($("#h-when")) $("#h-when").textContent = grupo().label.split(" · ")[0]; $("#h-st").textContent = "Faltan " + c.before + (c.before===1?" día":" días") + " para arrancar."; }
    else if (c.day > 91) { if ($("#h-when")) $("#h-when").textContent = "Reto terminado"; $("#h-st").textContent = "Completaste los 90 días."; }
    else { if ($("#h-when")) $("#h-when").textContent = "Día " + Math.min(90,c.day) + " de 90 · Fase " + phaseOf(c.n); $("#h-st").textContent = "Semana " + c.n + " de 13 · Fase " + phaseOf(c.n); }
    if ($("#home-day")) $("#home-day").textContent = c.before ? "—" : Math.min(90,c.day);
    if ($("#h-pct")) $("#h-pct").innerHTML = tp + "<span>%</span>";
    requestAnimationFrame(() => { if ($("#ptop")) $("#ptop").style.width = tp + "%"; });
    $("#go-week .week-action").textContent = c.before ? "Ver mi semana 1" : "Empezar";
    const M = medals();
    paintBackupAlert(tp > 0);
    if ($("#last-call")) $("#last-call").hidden = !LAST_CALL;
    const nk = [1,5,9,13].find(k => !ctDone(k) && ctOpen(k));
    if ($("#ctl-card")) {
      $("#ctl-card").innerHTML = nk ? `<div class="hoy-row hoy-ctl"><button type="button" class="hoy-main" data-ctl="${nk}"><span class="punto-falta" aria-hidden="true"></span><span class="hoy-tx"><b>Control del ${CONTROL[nk].toLowerCase()}</b><small>${ctFalta(nk)}</small></span><span class="hoy-act">Completar ›</span></button></div>` : "";
    }
    const waUrl = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hola Leandro, tengo una duda del Reto ELESFIT 90")}`;
    for (const x of ["#top-help","#todo-wa"]) if ($(x)) $(x).href = waUrl;
    const prog = $('.nav [data-v="progreso"]'); if (prog) { prog.classList.toggle("con-falta", !!nk); prog.setAttribute("aria-label", nk ? "Progreso. Te falta completar un control" : "Progreso"); }
    renderPath(c);
    const sessions=Object.values(S.w).reduce((a,w)=>a+(w.s||[]).filter(Boolean).length,0), habits=Object.values(S.w).reduce((a,w)=>a+(w.h||[]).filter(Boolean).length,0), steps=Object.values(S.w).reduce((a,w)=>a+(w.p||[]).reduce((x,y)=>x+(+y||0),0),0);
    if($("#home-workouts"))$("#home-workouts").textContent=sessions;
    if($("#home-habits"))$("#home-habits").textContent=(habits?Math.round(habits/Math.max(1,Object.values(S.w).reduce((a,w)=>a+(w.h||[]).length,0))*100):0)+"%";
    if($("#home-steps"))$("#home-steps").textContent=steps>=1000?(steps/1000).toFixed(1).replace(".",",")+"k":steps;
    paintHomeSteps();bootHomeSteps();paintHomeFood();paintTopStreak();
    renderV2(c); paintMe();
    const hd = $("#h-day"); if (hd) hd.textContent = c.before ? "Arrancás en " + c.before + (c.before===1?" día":" días") : c.day > 91 ? "Reto terminado" : "Día " + Math.min(90,c.day) + " de 90 · Fase " + phaseOf(c.n);
    // Número de día grande en lugar de una foto.
    const big = $("#h-big"), dn = c.before ? 0 : Math.min(90, Math.max(0, c.day));
    if (big) big.innerHTML = c.before ? `<b>${c.before}</b><small>${c.before===1?"día":"días"} para<br>arrancar</small>` : c.day > 91 ? "<b>90</b><small>días<br>Reto terminado</small>" : `<b>Día ${dn}</b><small>de 90 · Semana ${c.n} · Fase ${phaseOf(c.n)}</small>`;
  }
  /* ---------- Inicio v2: días, pasos, kcal aproximadas, barras y racha ---------- */
  function lastWeight(){ for (let n=13;n>=1;n--){ const v = parseFloat((S.c[n]&&S.c[n].peso) || (S.w[n]&&S.w[n].pw)); if (v > 0) return v; } return 0; }
  // posición de hoy dentro de los 91 días (-1 antes de arrancar)
  const dayPos = c => c.before ? -1 : Math.min(90, c.day - 1);
  function dayDone(j){ const k = Math.floor(j/7)+1, i = j%7, wk = S.w[k]; return !!(wk && wk.h && dayOk(wk,i,k)); }
  // La regla de la racha vive en data/racha.js: el servidor usa la misma para comprobar los premios.
  const semanaDe = k => S.w[k], dayTrained = j => entreno(semanaDe, j), dayHit = j => cuenta(semanaDe, j), planDay = j => esDiaDeEntreno(semanaDe, j) && (dayTrained(j) || !adelantado(semanaDe, j));
  function streakAt(pos){ return rachaEn(semanaDe, pos); }
  function streakDays(c){ return streakAt(dayPos(c)); }
  function bestStreak(pos){ return mejorRacha(semanaDe, pos); }
  /* ---------- Cofres de racha: se ganan con la mejor racha y viajan con el avance de este celular ---------- */
  const cofres = () => estadoCofres(S, bestStreak(dayPos(currentWeek())));
  // Terminado el reto ya no se guarda avance, pero un cofre ganado se puede abrir y usar igual.
  function guardarCofres(){
    premiosCambiaron();
    if (!READ_ONLY) save();
    else try { localStorage.setItem(KEY, JSON.stringify({...JSON.parse(localStorage.getItem(KEY) || "{}"), cofres:S.cofres})); } catch { toast("No se pudo guardar en este navegador"); }
    pintarCofres();
  }
  /* ---------- Regalos: uno por semana completa. Son accesorios para Rafi y quedan en este celular ---------- */
  const regalos = () => estadoRegalos(S, weekPct, n => weekState(n) === "closed");
  function guardarRegalos(){
    premiosCambiaron();
    if (!READ_ONLY) persistLocal();
    else try { localStorage.setItem(KEY, JSON.stringify({...JSON.parse(localStorage.getItem(KEY) || "{}"), regalos:S.regalos})); } catch { toast("No se pudo guardar en este navegador"); }
    pintarRegalos();
  }
  function pintarRegalos(){ paintTopStreak(); if (viewNow === "inicio") renderV2(currentWeek()); if (viewNow === "racha") renderStreak(); if ($("#v-mapa").classList.contains("on")) renderPath(currentWeek()); }
  const ponerse = id => { if (ponerPuesto(S, id)) guardarRegalos(); };
  const abrirRopero = () => ropero({lista:regalos, leer:() => leerRegalos(S), racha:streakDays(currentWeek()), alCambiar:ponerse, alAbrir:n => showRegalo(n, true)});
  function showRegalo(n, suelto = false){
    closeStreakCelebration();
    const {id, nombre} = REGALOS[n - 1], abrir = () => { abrirRegalo(S, n); guardarRegalos(); sonar("regalo"); vibrar([40, 60, 40, 60, 140]); };
    streakCelClose = aperturaRegalo({id, titulo:`¡Semana ${n} completa!`, bajada:"Te ganaste un regalo. Tocalo para abrirlo", racha:streakDays(currentWeek()), alAbrir:abrir,
      alUsar:() => { ponerse(id); toast("Listo. Rafi ya lo lleva puesto"); }, alCerrar:() => { streakCelClose = null; if (!suelto || winQueue.length) nextWin(winQueue.shift()); }});
    if (!streakCelClose) { abrir(); toast(`Ganaste: ${nombre}`); nextWin(winQueue.shift()); }
  }
  /** La caja al final de la semana en el festejo de la racha. */
  function regaloFestejo(){
    const c = currentWeek(), g = !c.before && regalos()[c.n - 1]; if (!g) return null;
    const q = requisitosSemana(c.n); return {texto:g.estado === "cerrado" ? `${q.filter(x => x.hecho).length}/${q.length}` : "Tuyo", src:g.estado === "abierto" ? `assets/regalos/${g.id}.webp` : cajaSrc()};
  }
  function showMomento({momento, dia, dias}){
    closeStreakCelebration();
    const cortada = momento === "cortada", mejor = bestStreak(dayPos(currentWeek())), d = new Date(startDate().getTime() + (dia || 0) * 864e5);
    sonar(cortada ? "racha-perdida" : "rafi-animo");
    streakCelClose = momentoRacha({vista:momento, puesto:leerRegalos(S).puesto, nivel:streakDays(currentWeek()),
      titulo:cortada ? `Tu racha de ${dias} días se apagó` : "Tu Escudo cuidó la racha",
      texto:cortada ? `Tu mejor marca sigue guardada: ${mejor} días. Con tu próximo entreno la volvemos a prender.` : `El ${fmt(d)} faltó el entreno y el Escudo lo cubrió. Seguimos desde hoy.`,
      boton:cortada ? "Volver a prenderla" : "Seguir la racha", alIr:() => go("semana", true), alCerrar:cerrarCierre});
    if (!streakCelClose) cerrarCierre();
  }
  /* ---------- Podio: laureles al entrar y corona al mantenerse. El puesto sale siempre de la tabla del servidor ---------- */
  let podioNuevo = null;
  function mirarPodio(t){
    if (ENDED || t?.provisional !== true || !Array.isArray(t.rows)) return;
    const yo = t.rows.find(r => r?.me), esta = !!yo && podioDe(t.rows).includes(yo), dia = t.throughDay, antes = leerRegalos(S).lugar;
    if (!esta && !antes) return;
    const gana = esta ? sumarPodio(S, dia) : null, lugar = esta ? yo.rank : null;
    if (gana || antes !== lugar) { S.regalos = {...leerRegalos(S), lugar}; }
    if (esta) premiosCambiaron(); persistLocal(); if (gana) { podioNuevo = {podio:gana, puesto:yo.rank, dias:leerRegalos(S).diasPodio.length}; maybeCelebrateStreak(900); }
    else if (esta && antes !== lugar) toast(!antes ? `Volviste al podio: puesto ${lugar}` : lugar < antes ? `Subiste al puesto ${lugar} del podio` : `Seguís en el podio: puesto ${lugar}`);
  }
  /** Una vez por día, sin entrar al ranking: así el podio avisa solo. */
  async function revisarPodio(){
    const clave = winKey() + ":podio", hoyEs = String(today());
    if (ENDED || disposed || today() < 0 || !S.rankingConsent || typeof rankingClient?.getEpsRanking !== "function") return;
    try { if (localStorage.getItem(clave) === hoyEs) return; const t = await rankingClient.getEpsRanking(uid); if (disposed || !isCurrentSession()) return; localStorage.setItem(clave, hoyEs); mirarPodio(t); } catch { /* se intenta en la próxima visita */ }
  }
  function showPodio({podio, puesto, dias}){
    closeStreakCelebration(); sonar("podio"); vibrar([60, 40, 60, 40, 180]);
    const entra = podio === "laurel";
    streakCelClose = aperturaRegalo({id:podio, caja:false, puesto, racha:streakDays(currentWeek()), titulo:entra ? "¡Estás en el podio!" : `¡${dias} días en el podio!`,
      bajada:entra ? `Puesto ${puesto} de la tabla de hoy` : `Te mantuviste entre los tres primeros. Hoy, puesto ${puesto}`, alAbrir:() => {}, alUsar:() => { ponerse(podio); toast("Listo. Rafi ya lo lleva puesto"); }, alCerrar:cerrarCierre});
    if (!streakCelClose) { toast(entra ? "¡Estás en el podio!" : `¡${dias} días en el podio!`); cerrarCierre(); }
  }
  function verRegalo(n){
    const g = regalos()[n - 1]; if (!g) return;
    if (g.estado === "listo") { showRegalo(n, true); return; }
    if (g.estado === "abierto") { abrirRopero(); return; }
    const q = requisitosSemana(n);
    avisoRegalo({n, estado:g.estado, hechos:q.filter(x => x.hecho).length, total:q.length, faltan:q.filter(x => !x.hecho).map(x => x.texto), alIr:() => openWeek(n), alVer:abrirRopero});
  }
  document.addEventListener("click", tocarRegalo);
  function tocarRegalo(e){ const b = e.target.closest("[data-regalo]"); if (b) verRegalo(+b.dataset.regalo); else if (e.target.closest("[data-ropero]")) abrirRopero(); }
  function pintarCofres(){ paintTopStreak(); if (viewNow === "racha") renderStreak(); if (viewNow === "perfil") renderPremios(); community.repintarPersona(); }
  function showCofre(dias, desdeRacha = false){
    closeStreakCelebration();
    const abrir = () => { abrirCofre(S, dias); guardarCofres(); sonar("cofre"); vibrar([60, 40, 120]); };
    streakCelClose = ceremonia({dias, puesto:leerRegalos(S).puesto, alAbrir:abrir, alCompartir:() => shareCofre(dias),
      alUsar:() => { for (const p of ["marco","fondo","titulo"]) usarPieza(S, p, dias); guardarCofres(); toast("Listo. Miralo en tu perfil"); void community.avisoPremios(); },
      alCerrar:() => { streakCelClose = null; if (!desdeRacha || winQueue.length) nextWin(winQueue.shift()); }});
    if (!streakCelClose) { abrir(); toast(`Abriste el cofre de ${dias} días`); nextWin(winQueue.shift()); }
  }
  const caraPremio = () => meUrl ? `<img class="cf-foto" src="${meUrl}" alt="">` : S.yo ? avatar(miLook()) : `<span class="cf-ini">${profileInitial() ? esc(profileInitial()) : PERSON_ICO}</span>`;
  const abrirPremios = () => elegirPremios({leer:() => leerCofres(S), cara:caraPremio(), nombre:(S.name || "").trim() || "Tu perfil", alCambiar:(pieza, dias) => { if (usarPieza(S, pieza, dias)) guardarCofres(); }, aviso:() => community.avisoPremios()});
  document.addEventListener("click", tocarCofre);
  function tocarCofre(e){
    if (e.target.closest("[data-premios]")) { abrirPremios(); return; }
    const b = e.target.closest(".rk-r[data-cofre]"); if (!b) return;
    const dias = +b.dataset.cofre; if (cofres().find(x => x.dias === dias)?.estado === "listo") showCofre(dias, true); else abrirPremios();
  }
  const RES = "../assets/v/recursos/";
  // Rafi, la llama de la racha: crece con los días y duerme en gris cuando no hay racha.
  const flame = (st = 1) => rafagaImg(st);
  const rafiVestido = st => rafagaImg(st, false) + puestoEn(leerRegalos(S).puesto, "dia-" + etapa(st));
  const PERSON_ICO = '<svg class="me-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>';
  const profileInitial = () => (S.name || "").trim().charAt(0).toUpperCase();
  /* ---------- Festejo de racha: una vez por día cuando el día queda completo ---------- */
  let streakCelEl = null, streakCelKeyDown = null, streakCelClose = null;
  function isTodayComplete(){
    // El festejo sale cuando el día cuenta para la racha, con la misma regla.
    const t = todaySlot(); if (!t) return false;
    return dayHit((t.n - 1) * 7 + t.i);
  }
  function streakCelKey(){ return `elesfit-streak-cel:${firebaseProjectId}:${uid}:${authorization.editionId}:${stepDate()}`; }
  function closeStreakCelebration(){
    if (streakCelKeyDown) { document.removeEventListener("keydown", streakCelKeyDown); streakCelKeyDown = null; }
    if (streakCelClose) { const close = streakCelClose; streakCelClose = null; close(); }
    if (streakCelEl) { streakCelEl.remove(); streakCelEl = null; }
  }
  function showStreakCelebration(st, prev, days, todayDone = true){
    closeStreakCelebration();
    sonar(nivelDe(st) > nivelDe(prev) ? "nivel" : "racha"); // con cada nivel Rafi cambia de tamaño y suena distinto
    streakCelClose = festejarRafaga({st, days, regalo:regaloFestejo(), alCerrar:() => { streakCelClose = null; nextWin(winQueue.shift()); },
      alCompartir:() => { streakCelClose = null; const win = winQueue.shift(); shareStreak(); nextWin(win); }});
    if (streakCelClose) { encenderPanel($("dialog.rf-fiesta[open]"), {colores:["#FF8A3C", "#FFC54D", "#FF5722", "#fff"]}); return; }
    // Celulares sin ventanas nativas: el festejo simple.
    const el = document.createElement("div");
    el.className = "streak-cel";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Festejo de racha");
    const dayRow = days.map(d =>
      `<div class="sc-day ${d.done ? "on" : ""}${d.today ? " today" : ""}"><span>${d.label}</span><i>${d.done ? ICK : ""}</i></div>`
    ).join("");
    el.innerHTML = `<div class="sc-card">
      <span class="sc-kicker">${todayDone ? "DÍA COMPLETO" : "TU RACHA SUBIÓ"}</span>
      <div class="sc-flame" aria-hidden="true">${rafagaImg(st, false)}<i class="sc-spark"></i><i class="sc-spark"></i><i class="sc-spark"></i><i class="sc-spark"></i><i class="sc-spark"></i></div>
      <div class="sc-num" aria-live="polite"><span class="sc-prev" aria-hidden="true">${prev}</span><b class="sc-cur">${st}</b></div>
      <p class="sc-sub">${st === 1 ? "día de racha" : "días de racha"}</p>
      <div class="sc-week" aria-label="Días de la semana">${dayRow}</div>
      <button type="button" class="sc-go" id="sc-continue">Seguir</button><button type="button" class="bc-all" id="sc-share">Compartir mi racha</button>
    </div>`;
    openCelebration(el);
    el.querySelector("#sc-share").addEventListener("click", shareStreak);
  }
  // Si hay otro aviso esperando (cofre o insignia), sale cuando no tapa nada.
  var winHeld = false;
  // La primera insignia del día tiene su ventana; las que lleguen más tarde, un aviso chico.
  const showWin = win => { if (win.graduacion) showGraduacion(); else if (win.semana) showCierre(win.semana); else if (win.fase) showCierreFase(win.fase); else if (win.cofre) showCofre(win.cofre); else if (win.regalo) showRegalo(win.regalo); else if (win.momento) showMomento(win); else if (win.podio) showPodio(win); else if (win.chico) toast(win.list.length === 1 ? `Nueva insignia: ${win.list[0].name}` : `Ganaste ${win.list.length} insignias más`); else showBadgeCelebration(win); };
  function nextWin(win){ winHeld = false; if (!win || disposed || !isCurrentSession()) return; if (winsBusy()) { winHeld = true; setTimeout(nextWin, 700, win); return; } showWin(win); }
  const semanaCerrada = n => { const w = S.w[n] || {}; return resumenCierre({n, entrenos:(w.s || []).slice(0,3).filter(Boolean).length, meta:3, pasos:Array.from({length:7}, (_, i) => +w.p?.[i] || 0), dias:habitDays(n), pct:weekPct(n)}); };
  const quienVa = () => { try { return localStorage.getItem("e90-hero") === "f" ? "mujer" : "hombre"; } catch { return "hombre"; } };
  const cerrarCierre = () => { streakCelClose = null; nextWin(winQueue.shift()); };
  function showCierre(n){
    const r = semanaCerrada(n); if (!r) { cerrarCierre(); return; }
    streakCelClose = cierreSemana(r, {arte:arteFase(n), salta:!leerRegalos(S).puesto, rafi:rafiVestido(streakDays(currentWeek())), alCompartir:() => shareSemana(r), alCerrar:cerrarCierre});
    if (!streakCelClose) cerrarCierre();
  }
  function showCierreFase(n){
    const f = faseDe(n), ganada = faseSuperada(f, currentWeek());
    streakCelClose = cierreFase(f, ganada, {alCompartir:() => shareFase(f), alCerrar:cerrarCierre,
      escena:{quien:quienVa(), rafi:rafiVestido(Math.max(1, streakDays(currentWeek()))), promedio:promedioFase(f)}});
    if (!streakCelClose) cerrarCierre(); else if (ganada) { sonar("nivel"); vibrar([60, 40, 120]); }
  }
  function openCelebration(el){
    document.body.appendChild(el);
    streakCelEl = el;
    const finish = () => { closeStreakCelebration(); if (winQueue.length) showWin(winQueue.shift()); };
    el.querySelector("#sc-continue").addEventListener("click", finish);
    el.addEventListener("click", e => { if (e.target === el) finish(); });
    streakCelKeyDown = e => { if (e.key === "Escape" && !studioOpen()) finish(); };
    document.addEventListener("keydown", streakCelKeyDown);
    el.tabIndex = -1; el.focus?.();
  }
  /* ---------- Campanita, avisos con la app cerrada y cuadro del teléfono ---------- */
  var avisosReloj = null;
  const avisosClave = `${KEY}:avisos`, telefono = createDevicePlatform(window),
    avisosTelefono = telefono.notifications.plugin || (telefono.native ? null : avisosWeb({api:rankingClient?.apiBase, enviar:typeof rankingClient?.push === "function" ? b => rankingClient.push(uid, b) : null, corre:() => Date.now() - serverNow()}));
  const irAviso = a => { if (a === "canal") { community.canal(); go("comunidad"); } else if (["semana", "inicio", "racha", "insignias", "ranking", "mapa", "comunidad", "avisos"].includes(a)) go(a); };
  const avisos = montarAvisos({boton:$("#top-av"), caja:$("#av-box"), plugin:avisosTelefono, ahora:serverNow, ir:irAviso, aviso:m => toast(m), alCambiar:() => programarAvisos(0),
    guardado:(() => { try { return JSON.parse(localStorage.getItem(avisosClave) || "null"); } catch { return null; } })(),
    guardar:g => { try { localStorage.setItem(avisosClave, JSON.stringify(g)); } catch { /* sin lugar: se vuelven a armar */ } }});
  // Los calcula este celular con lo cargado. En iPhone se mandan solo los horarios (ui/avisos-web.js).
  function programarAvisos(espera = 1500){
    if (!avisosTelefono || disposed) return;
    clearTimeout(avisosReloj); avisosReloj = setTimeout(async () => {
      await avisos.listo; if (disposed || !isCurrentSession()) return;
      const a = avisos.ajustes(), c = currentWeek(), pos = dayPos(c), st = c.before ? 0 : streakDays(c), toca = today() >= 0 && !ENDED;
      const rutina = j => { const n = Math.floor(j / 7) + 1, x = planDeSemana(n).indexOf(j % 7); return x < 0 ? "" : slots(n)[x]?.t.split(" · ")[0] || ""; };
      const lista = ENDED ? [] : recordatorios({ajustes:a, inicio:startDate().getTime(), ahora:serverNow(), corre:Date.now() - serverNow(), racha:st, dia:j => ({entreno:planDay(j), hecho:dayTrained(j), cuenta:dayHit(j), rutina:rutina(j)})});
      let visto; try { visto = localStorage.getItem(`${avisosClave}:canal`) ?? undefined; } catch { /* sin almacenamiento */ }
      try {
        await avisosTelefono.programar({lista, canal:a.activo && a.leandro && !!rankingClient?.apiBase, api:rankingClient?.apiBase || "", grupo:authorization.groupId, ...(visto === undefined ? {} : {visto})});
        const hecho = toca && dayHit(pos), plan = toca && planDay(pos);
        await avisosTelefono.widget({racha:st, dia:stepDate(), etapa:`dia-${etapa(st)}`, hecho, texto:!toca ? (c.before ? `El reto empieza en ${c.before} ${c.before === 1 ? "día" : "días"}` : "Reto terminado") : hecho ? "Hoy ya cuenta" : plan ? `Hoy toca ${rutina(pos) || "entrenar"}` : "Hoy cuenta con tus pasos"});
      } catch { /* instalador viejo: se usa al actualizar */ }
    }, espera);
  }
  async function mirarNovedades(){
    if (disposed || typeof rankingClient?.community !== "function") return;
    const [canal, gente] = await Promise.allSettled([rankingClient.community("channel"), rankingClient.community("friends")]); if (disposed || !isCurrentSession()) return;
    const nuevos = [];
    if (canal.status === "fulfilled" && Array.isArray(canal.value?.messages)) {
      const m = canal.value.messages; try { localStorage.setItem(`${avisosClave}:canal`, m[0]?.id || ""); } catch { /* sin almacenamiento */ }
      for (const x of m.slice(0, 8)) nuevos.push({id:`leandro-${x.id}`, tipo:"leandro", titulo:"Mensaje de Leandro", texto:x.text, t:Date.parse(x.createdAt) || undefined});
    }
    if (gente.status === "fulfilled") for (const p of gente.value?.people || []) if (p.state === "recibida") nuevos.push({id:`pedido-${p.who}`, tipo:"comunidad", titulo:`${p.name || "Alguien"} te mandó una solicitud`, texto:"Respondé desde Comunidad."});
    avisos.sumar(nuevos); programarAvisos(0);
  }
  const volvio = () => { if (document.visibilityState === "visible") void mirarNovedades(); };
  document.addEventListener("visibilitychange", volvio);
  let abrirAviso = null;
  if (avisosTelefono) {
    Promise.resolve(avisosTelefono.destino?.()).then(r => { if (!disposed && r?.ir) irAviso(r.ir); }).catch(() => {});
    Promise.resolve(avisosTelefono.addListener?.("abrir", r => { if (!disposed) irAviso(r?.ir); })).then(h => { abrirAviso = h; }).catch(() => {});
  }
  function quitarAvisos(){
    clearTimeout(avisosReloj); document.removeEventListener("visibilitychange", volvio); avisos.quitar(); void abrirAviso?.remove?.();
    void Promise.resolve(avisosTelefono?.cancelar?.()).catch(() => {});
  }
  /* ---------- Avisos de logros: racha que sube e insignias nuevas ----------
     Se revisa después de cada guardado y al abrir la app, sin importar qué día
     se haya cargado. Espera a que la persona termine de escribir o de entrenar. */
  var winTimer = null, winQueue = [], communityWins = [];
  const winKey = () => `elesfit-streak-cel:${firebaseProjectId}:${uid}:${authorization.editionId}:avisos`;
  function maybeCelebrateStreak(wait = 450){ clearTimeout(winTimer); winTimer = setTimeout(checkWins, wait); }
  function winsBusy(){
    const a = document.activeElement, sheet = $("#sheet");
    if (document.querySelector(".resultado-final[open]") || guiaRafi?.abierta() || streakCelEl || streakCelClose || studioOpen() || document.body.classList.contains("pl-on") || $("#welcome")?.classList.contains("on") || $("#share-dlg")?.classList.contains("on")) return true;
    if (a && a.matches("input,textarea,select")) return true;
    return !!(sheet?.classList.contains("on") && sheetMode() === "train" && [...sheet.querySelectorAll(".set-done")].some(x => !x.classList.contains("on")));
  }
  function checkWins(){
    if (disposed || !isCurrentSession()) return;
    if (winsBusy() || winHeld) { maybeCelebrateStreak(700); return; }
    const c = currentWeek(), won = badgeData(c).flatMap(x => x.items.map((b, lvl) => ({...b, cat:x.id, lvl, key:x.id + "-" + lvl}))).filter(b => b.on).concat(communityWins);
    const st = c.before ? 0 : streakDays(c), day = today(); let seen = null;
    try { seen = JSON.parse(localStorage.getItem(winKey()) || "null"); } catch {}
    const first = !seen || !Array.isArray(seen.badges), fresh = first ? won : won.filter(b => !seen.badges.includes(b.key));
    const up = !first && st > seen.streak && !(seen.celDay === day && st <= seen.celStreak);
    // Cada cofre se ofrece una vez. Si no lo abre, queda esperando en Mi racha.
    const listos = cofres().filter(x => x.estado === "listo").map(x => x.dias), vistos = Array.isArray(seen?.cofres) ? seen.cofres : [], nuevos = listos.filter(x => !vistos.includes(x));
    // El regalo se abre solo cuando la semana se completa con la app en uso. Los de antes esperan en Hoy, el mapa y Mi racha.
    const regListos = regalos().filter(x => x.estado === "listo").map(x => x.n), regNuevo = Array.isArray(seen?.regalos) ? regListos.filter(x => !seen.regalos.includes(x)).at(-1) : undefined;
    const chico = !first && seen.badgeDay === day;
    const cierre = c.before || ENDED ? {mostrar:0, vista:seen?.cierre ?? 0} : cierrePendiente(c.n, seen?.cierre), pasada = cierre.mostrar;
    const gradua = !seen?.graduado && graduado();
    // Racha cortada o cuidada por el Escudo: una sola vez, y nunca en la primera visita.
    const va = c.before || ENDED ? {estado:""} : comoVaLaRacha();
    const momento = first || seen.escudo === undefined || gradua || up ? null : va.estado === "escudo" && seen.escudo !== va.dia ? {momento:"escudo", dia:va.dia} : !st && seen.streak >= 3 && !c.before && !ENDED ? {momento:"cortada", dias:seen.streak} : null;
    const next = {escudo:va.dia ?? seen?.escudo ?? null, graduado:!!seen?.graduado || gradua, cierre:cierre.vista, streak:st, badgeDay:fresh.length ? day : seen?.badgeDay ?? null, cofres:[...vistos, ...nuevos], regalos:[...new Set([...(seen?.regalos || []), ...regListos])], celDay:up ? day : seen?.celDay ?? null, celStreak:up ? st : seen?.celStreak ?? 0, badges:[...new Set([...(first ? [] : seen.badges), ...won.map(b => b.key)])]};
    try { localStorage.setItem(winKey(), JSON.stringify(next)); } catch { return; }
    winQueue = [...(gradua ? [{graduacion:true}, ...nuevos.filter(x => x === 90).map(cofre => ({cofre}))] : []), ...(pasada && semanaCerrada(pasada) ? [{semana:pasada}] : []), ...(pasada && faseDe(pasada) ? [{fase:pasada}] : []), ...(momento ? [momento] : []), ...(regNuevo ? [{regalo:regNuevo}] : []), ...(podioNuevo ? [podioNuevo] : []), ...nuevos.filter(x => !gradua || x !== 90).map(cofre => ({cofre})), ...(fresh.length ? [{list:fresh, first, chico}] : [])];
    avisos.sumar([
      ...regListos.filter(x => !(seen?.regalos || []).includes(x)).map(x => ({id:`regalo-${x}`, tipo:"regalo", titulo:"Tenés un regalo para abrir", texto:`Por completar la semana ${x}.`})),
      ...nuevos.map(x => ({id:`cofre-${x}`, tipo:"cofre", titulo:`Tenés un cofre para abrir`, texto:`Por llegar a ${x} días de racha.`})),
      ...(first ? [] : fresh.map(b => ({id:`insignia-${b.key}`, tipo:b.community ? "comunidad" : "insignia", titulo:`Ganaste la insignia ${b.name}`, texto:b.how}))),
      ...(podioNuevo ? [{id:`podio-${podioNuevo.podio}`, tipo:"podio", titulo:podioNuevo.podio === "laurel" ? "Entraste al podio" : `Llevás ${podioNuevo.dias} días en el podio`, texto:`Puesto ${podioNuevo.puesto} de la tabla de hoy.`}] : []),
      ...(pasada ? [{id:`semana-${pasada}`, tipo:"semana", titulo:`Cerró la semana ${pasada}`, texto:"Mirá cómo te fue en el mapa."}] : []),
      ...(momento?.momento === "escudo" ? [{id:`escudo-${momento.dia}`, tipo:"racha", titulo:"Tu Escudo cuidó la racha", texto:"Tu racha sigue."}] : []),
    ]);
    podioNuevo = null;
    if (up) {
      const pos = dayPos(c), base = Math.floor(pos / 7) * 7;
      showStreakCelebration(st, Math.max(0, seen.streak), ["L","M","M","J","V","S","D"].map((label, i) => ({label, done:base + i <= pos && dayHit(base + i), today:base + i === pos})), isTodayComplete());
    } else if (winQueue.length) showWin(winQueue.shift());
    inicioPasos?.onBackupStateChange();
    paintTopStreak();
  }
  // La insignia ocupa la pantalla. Si ganó varias, las chiquitas de abajo cambian la grande.
  function showBadgeCelebration({list, first}){
    closeStreakCelebration(); sonar("insignia");
    const el = document.createElement("div"), few = list.slice(-6); let cur = few.at(-1);
    el.className = "streak-cel badge-cel"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Insignia ganada");
    el.innerHTML = `<div class="sc-card"><span class="sc-kicker">${list.length === 1 ? "Insignia ganada" : first ? `Ya ganaste ${list.length} insignias` : `Ganaste ${list.length} insignias`}</span>
      <div class="bc-stage" aria-hidden="true"><i class="bc-luz"></i><div class="bc-img"></div><span class="fs-rafi">${caraRafi("risa", leerRegalos(S).puesto)}</span></div>
      <div class="bc-txt" aria-live="polite"><h2 class="bc-t"></h2><p class="bc-x"></p></div>
      ${few.length > 1 ? `<div class="bc-imgs">${few.map((b, i) => `<button type="button" data-bc="${i}" aria-label="${esc(b.name)}">${winImg(b)}</button>`).join("")}</div>` : ""}
      <button type="button" class="sc-go" id="sc-share">Compartir</button><button type="button" class="sc-go bc-next" id="sc-continue">Seguir</button><button type="button" class="bc-all" id="sc-badges">Ver mis insignias</button></div>`;
    const show = b => {
      cur = b; const caja = el.querySelector(".bc-img"); caja.innerHTML = `<span class="fs-premio">${winImg(b)}<i class="fs-brillo"></i></span>`; caja.querySelector(".fs-brillo").style.setProperty("--arte", `url("${caja.querySelector("img").src}")`); titular(el.querySelector(".bc-t"), b.name); el.querySelector(".bc-x").textContent = b.how;
      el.querySelectorAll("[data-bc]").forEach(x => x.setAttribute("aria-pressed", String(few[+x.dataset.bc] === b)));
    };
    show(cur); openCelebration(el); const estallar = encenderPanel(el, {escena:".bc-stage", inclina:".fs-premio"});
    el.addEventListener("click", e => { const t = e.target.closest("[data-bc]"); if (t && few[+t.dataset.bc] !== cur) { show(few[+t.dataset.bc]); estallar(undefined, undefined, 20); vib(); } });
    el.querySelector("#sc-badges").addEventListener("click", () => { closeStreakCelebration(); closeSheet(); if (cur.community) { community.showBadges(); go("comunidad"); } else go("insignias"); });
    el.querySelector("#sc-share").addEventListener("click", () => shareBadge(cur));
    vib(); setTimeout(() => { if (el.isConnected) estallar(undefined, undefined, 90); }, 520);
  }

  /* ---------- Insignias: 6 categorías × 4 niveles, con texto y fecha ---------- */
  const BADGE_CAT = {ent:"entrenos", rac:"rachas", pas:"pasos", hab:"habitos", ctl:"controles", fas:"fases"};
  function badgeData(c){
    const pos = dayPos(c), at = {ses:{}, st:{}, pas:{}, hab:{}};
    const TH = {ses:[1,10,20,36], st:[7,14,30,60], pas:[50000,250000,500000,1000000], hab:[7,30,60,90]};
    let ses = 0, steps = 0, hab = 0, cur = 0, best = 0;
    for (let j = 0; j <= pos; j++) {
      const k = Math.floor(j/7)+1, i = j%7, wk = S.w[k] || {};
      if (dayTrained(j)) ses++;
      steps += +(wk.p && wk.p[i]) || 0; if (wk.h && wk.h[i]) hab++;
      if (dayHit(j)) cur++; else if (planDay(j) && j !== pos) cur = 0; best = Math.max(best, cur);
      const v = {ses, st:best, pas:steps, hab};
      for (const id in TH) TH[id].forEach(t => { if (v[id] >= t && at[id][t] === undefined) at[id][t] = j; });
    }
    const when = j => j === undefined ? null : new Date(startDate().getTime() + j*864e5).toLocaleDateString("es-AR",{day:"numeric",month:"short",year:"numeric"}).replace(".","");
    const counted = (id, v, name, how) => TH[id].map(t => ({name:name(t), how:how(t), on:v >= t, date:when(at[id][t]), prog:v >= t ? "" : `${id==="pas"?nf(v):v} / ${id==="pas"?nf(t):t}`, avance:v >= t ? 1 : v / t}));
    const M = medals(), MH = {S1:"Hacé las 3 sesiones de la semana 1.", F1:"Terminá la fase 1 con un promedio de 80% o más.", F2:"Terminá la fase 2 con un promedio de 80% o más.", "90":"Terminá la fase 3 con un promedio de 80% o más, las pruebas finales y el control del día 90."};
    return [
      {id:"ent", t:"Entrenamientos", items:counted("ses", ses, t => t===1 ? "Primer entrenamiento" : t + " entrenamientos", t => t===1 ? "Completá tu primera sesión del plan." : `Completá ${t} sesiones del plan.`)},
      {id:"rac", t:"Rachas", items:counted("st", best, t => t + " días de racha", t => `Sumá ${t} días seguidos: entrená los días de entreno y llegá a tus pasos los de descanso.`)},
      {id:"pas", t:"Pasos", items:counted("pas", steps, t => t >= 1e6 ? "1 millón de pasos" : nf(t) + " pasos", t => `Acumulá ${nf(t)} pasos durante el reto.`)},
      {id:"hab", t:"Hábitos", items:counted("hab", hab, t => t + " días de hábito", t => `Cumplí el hábito de comida ${t} días.`)},
      {id:"ctl", t:"Controles", items:[1,5,9,13].map(k => ({name:"Control " + CONTROL[k].toLowerCase(), how:"Cargá peso, medidas, pruebas de fuerza y las 3 fotos.", on:ctDone(k), date:null, prog:ctDone(k) ? "" : ctOpen(k) ? "Te falta: " + ctMissing(k).length : "Se habilita el " + fmt(ctFrom(k)), avance:ctOpen(k) ? 1 - ctMissing(k).length / (needT().length + POSES.length) : undefined}))},
      {id:"fas", t:"Fases", items:M.map(m => ({name:m.k === "90" ? "Día 90" : m.t, how:MH[m.k], on:m.on, date:null, prog:""}))}
    ];
  }
  const winImg = b => b.src ? `<img class="bd-img" src="${esc(b.src)}" alt="" decoding="async">` : badgeImg(b.cat, b.lvl, true);
  const badgeImg = (cat, lvl, on) => `<img class="bd-img ${on?"":"off"}" src="../assets/v/insignias/${cat ? `insignia-${BADGE_CAT[cat]}-${Math.min(3, lvl) + 1}` : "insignia-total"}.webp" alt="" decoding="async">`;
  let filtroLogros = "";
  /** Un trofeo por jefe. No suma a la cuenta de insignias: sale de las mismas fases ganadas. */
  function estanteJefes(tocable = true){
    const c = currentWeek(), l = FASES.map(f => ({n:f.semanas.at(-1), on:faseSuperada(f, c)})), van = l.filter(x => x.on).length;
    return `<section class="lg-jefes" aria-label="Jefes vencidos"><h3>Jefes vencidos <small>${van} de ${l.length}</small></h3><div>${l.map(({n, on}) => { const est = on ? "vencido" : "sin vencer", dentro = `<img src="assets/logros/trofeo-${JEFES[n].nivel}.webp" alt="" width="256" height="256" decoding="async"><b>${JEFES[n].nombre}</b>`;
      return tocable ? `<button type="button" class="tf${on ? " on" : ""}" data-trofeo="${n}" aria-label="${JEFES[n].nombre}: ${est}. Ver ficha">${dentro}</button>` : `<span class="tf${on ? " on" : ""}">${dentro}<span class="rk-oculto">: ${est}</span></span>`; }).join("")}</div></section>`;
  }
  function renderBadges(){
    const box = $("#bd-box"); if (!box) return;
    const cats = badgeData(currentWeek()), all = cats.flatMap(c => c.items), won = all.filter(x => x.on).length, pct = Math.round(won/all.length*100);
    box.innerHTML = `<div class="bd-sum"><span class="dh-anillo" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="v" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="${pct} 100"${won ? "" : " hidden"}/></svg><b>${pct}<i>%</i></b></span><div><h2>${won} de ${all.length} insignias</h2><p>${won ? "Seguí sumando: cada una dice cómo se gana." : "Tu primer entrenamiento ya suma una."}</p></div><img class="lg-copa" src="assets/medallas/copa.webp" alt="" width="84" height="84"></div>
      ${filtroLogros ? "" : estanteJefes()}
      ${chipsLogros(cats, filtroLogros)}
      <ul class="lg-g">${listaLogros(cats, filtroLogros).map(x => tarjetaLogro(x, badgeImg(x.cat, x.nivel, x.on), esc)).join("")}</ul>`;
  }
  /* ---------- Pantalla de racha: número, premios y calendario del mes ---------- */
  let streakMonth = null, diaVisto = null, vistaElegida = null;
  /** La vista de Rafi de hoy. `antes`: la mejor racha anterior a la que va corriendo. */
  function vistaHoy(va, st, best, pos){
    return vistaRacha({estado:va.estado, racha:st, mejor:best, antes:st && pos >= st ? bestStreak(pos - st) : 0, hoy:dayHit(pos), plan:planDay(pos), entrenado:dayTrained(pos), hora:horaArg(), terminado:ENDED, faltaCofre:proximoCofre(st, best)?.faltan ?? 0});
  }
  function renderStreak(){
    const box = $("#rk-box"); if (!box) return;
    const c = currentWeek(), pos = dayPos(c), {racha:st, mejor:best, cumplidos, reservas:propias, extra, extras} = recorrido(semanaDe, pos), reservas = [...propias, ...extras], usada = reservas[tramoDe(Math.max(0, pos))], nx = [7,30,60,90].find(t => t > best);
    const s0 = startDate(), dOf = j => new Date(s0.getTime() + j*864e5), months = [];
    for (let j = 0; j <= 90; j += 1) { const d = dOf(j), key = d.getFullYear()*12 + d.getMonth(); if (!months.includes(key)) months.push(key); }
    const curKey = (() => { const d = dOf(Math.max(0, pos)); return d.getFullYear()*12 + d.getMonth(); })();
    if (streakMonth === null || !months.includes(streakMonth)) streakMonth = curKey;
    const y = Math.floor(streakMonth/12), m = streakMonth%12, first = new Date(y, m, 1), lead = (first.getDay()+6)%7, dim = new Date(y, m+1, 0).getDate();
    const s0d = new Date(s0.getFullYear(), s0.getMonth(), s0.getDate());
    let cells = ""; const dias = [];
    for (let x = 0; x < lead; x++) cells += "<i></i>";
    for (let d = 1; d <= dim; d++) { const j = Math.round((new Date(y, m, d) - s0d)/864e5);
      let cl = "out"; if (j >= 0 && j <= 90) cl = j > pos ? "fut" : dayHit(j) ? "hit" : j === pos ? "now" : reservas.includes(j) ? "res" : planDay(j) ? "miss" : "rest"; if (j === pos) cl += " today";
      dias.push({d, j, cl}); }
    const enMes = dias.filter(x => x.j >= 0 && x.j <= Math.min(90, pos));
    if (!enMes.some(x => x.j === diaVisto)) diaVisto = enMes.length ? enMes.at(-1).j : null;
    const banda = bandas(dias.map(x => x.cl.split(" ")[0]), lead);
    cells += dias.map(({d, j, cl}, i) => { const ver = j >= 0 && j <= Math.min(90, pos), dentro = cl.startsWith("res") ? '<img src="assets/medallas/escudo.webp" alt="" width="30" height="30">' : `<b>${d}</b>`, que = {hit:"cumplido", res:"cuidado por tu Escudo", miss:"sin cumplir", rest:"descanso", now:"hoy"}[cl.split(" ")[0]];
      return ver ? `<button type="button" class="rk-d ${cl}${banda[i]}" data-rk-dia="${j}" aria-pressed="${j === diaVisto}" aria-label="${d}, ${que}">${dentro}</button>` : `<span class="rk-d ${cl}">${dentro}</span>`; }).join("");
    let detalle = "";
    if (diaVisto !== null) { const j = diaVisto, n = Math.floor(j/7)+1, i = j%7, w = S.w[n] || {}, t = j === pos ? "Hoy" : dOf(j).toLocaleDateString("es-AR",{weekday:"long", day:"numeric", month:"long"}).replace(",", "");
      detalle = `<div class="rk-card dd">${detalleDia({titulo:t[0].toUpperCase()+t.slice(1), plan:planDay(j), entrenado:dayTrained(j), dificil:dificil(semanaDe, j), escudo:reservas.includes(j), hoy:j===pos, pasos:+(w.p?.[i]||0), meta:PASOS[phaseOf(n)-1], comida:!!w.h?.[i], hit:dayHit(j)})}<button type="button" class="btn-text" data-rk-abrir="${j}">${ENDED ? "Ver el día" : "Abrir el día"}</button></div>`; }
    const label = first.toLocaleDateString("es-AR",{month:"long", year:"numeric"}), mi = months.indexOf(streakMonth);
    const va = comoVaLaRacha(), d = diaDificil(), aviso = va.estado === "peligro" ? (usada === null || extra ? "Hoy te falta entrenar. Si no llegás, tu Escudo cuida la racha." : "Hoy te falta entrenar para que la racha siga.")
      : va.estado === "escudo" ? `Tu Escudo cuidó la racha el ${fmt(dOf(va.dia))}. Seguimos desde hoy.` : "";
    const vista = c.before ? "dormida" : vistaElegida || vistaHoy(va, st, best, pos), como = !!box.querySelector(".rk-como")?.open; // cambiar de mes no cierra la explicación
    box.innerHTML = `<div class="rk-hero" data-racha="${va.estado}" data-color="${colorDe(st)}"${VISTAS[vista].fondo ? ` data-vista="${VISTAS[vista].fondo}"` : ""} data-vista-id="${vista}">${efectoVista(vista)}<div><b>${st}</b><span>${st===1?"día de racha":"días de racha"}</span><em class="vr-frase" aria-live="polite" data-i="${Math.max(0, pos)}">${fraseVista(vista, Math.max(0, pos))}</em><small>Mejor racha: ${best} ${best===1?"día":"días"}</small></div>${VISTAS[vista].cara ? rafiVista(vista, {puesto:leerRegalos(S).puesto, nivel:st}) : `<div class="rk-raf${st ? " lit" : ""}"></div>`}</div>
      ${aviso ? `<div class="rk-aviso" data-racha="${va.estado}"><p>${aviso}</p>${va.estado === "peligro" ? `<button type="button" class="btn" data-racha-ir="entrenar">Entrenar hoy</button>${d && !d.hecho ? '<button type="button" class="btn-text" data-racha-ir="dificil">Hacer solo 15 minutos</button>' : ""}` : ""}</div>` : ""}
      <details class="rk-como"${como ? " open" : ""}><summary>¿Cómo funciona? <span aria-hidden="true">ⓘ</span></summary><p class="rk-rule">Los días de entreno suman si <b>entrenás</b>. Los de descanso suman si llegás a tu <b>meta de pasos</b>; si no llegás, no la cortan. Si faltás a un entreno, tu <b>Escudo</b> la cuida una vez cada 30 días. Los desafíos de fin de semana te dan uno extra.</p></details>
      <div class="rk-duo"><div class="rk-esc${usada === null ? "" : " usado"}"><img src="assets/medallas/escudo.webp" alt="" width="52" height="52"><b>${usada === null ? "Disponible" : "Usado"}</b><small>${usada === null ? "Tu Escudo de estos 30 días" : `Escudo usado el ${fmt(dOf(usada))}`}${extra ? ". Tenés un Escudo extra" : ""}</small></div><div><b>${cumplidos} de ${Math.max(0, pos + 1)}</b><small>${cumplidos === 1 ? "Día cumplido" : "Días cumplidos"}</small></div></div>
      <div class="rk-card"><div class="rk-h"><b>Rafi crece con tu racha</b><small>Nivel ${nivelDe(st)} de 10</small></div>${nivelesRafi(st, best)}<button type="button" class="rk-ropero" data-ropero><img src="${cajaSrc()}" alt="" width="40" height="42"><span><b>Regalos de Rafi</b><small>${(g => `${g.abiertos.length + g.podio.length} de ${REGALOS.length + PODIO.length}${regalos().some(x => x.estado === "listo") ? " · hay uno para abrir" : ""}`)(leerRegalos(S))}</small></span><i aria-hidden="true">›</i></button></div>
      <div class="rk-card"><div class="rk-h"><b>Cofres de racha</b><small>${nx ? "Al próximo le faltan " + (nx - st) + (nx-st===1?" día":" días") : "Los ganaste todos"}</small></div><div class="rk-track"><i style="width:${avanceCofres(best) * .75}%"></i>${pista(S, best)}</div></div>
      <div class="rk-card"><div class="rk-h"><button type="button" class="rk-nav" data-rk="-1" ${mi<=0?"disabled":""} aria-label="Mes anterior">‹</button><b class="rk-m">${label[0].toUpperCase()+label.slice(1)}</b><button type="button" class="rk-nav" data-rk="1" ${mi>=months.length-1?"disabled":""} aria-label="Mes siguiente">›</button></div>
      <div class="rk-cal"><em>L</em><em>M</em><em>M</em><em>J</em><em>V</em><em>S</em><em>D</em>${cells}</div>
      <div class="rk-leg"><span><i class="hit"></i>Cumplido</span><span><i class="miss"></i>Sin cumplir</span><span><i class="rest"></i>Descanso</span><span><img src="assets/medallas/escudo.webp" alt="" width="18" height="18">Escudo</span></div></div>${detalle}`;
    montarRafaga(box.querySelector(".rk-raf"), st);
    const rafi = box.querySelector("[data-vista-rafi]"); if (rafi) rafi.onclick = () => { tocarVista(rafi, box.querySelector(".vr-frase"), vista); vibrar(25); void sonarToque(vista === "cortada" ? "rafi-triste" : ["peligro", "ultima", "tarde", "manana"].includes(vista) ? "rafi-animo" : "rafi-contento"); };
    for (const b of box.querySelectorAll("[data-racha-ir]")) b.onclick = () => b.dataset.rachaIr === "dificil" ? abrirDificil() : $("#go-week").click();
  }
  /* ---------- Perfil: estadísticas arriba ---------- */
  function renderPfStats(){
    const box = $("#pf-stats"); if (!box) return;
    const c = currentWeek(), pos = dayPos(c), st = streakAt(pos), best = bestStreak(pos);
    const sessions = Object.values(S.w).reduce((a,w)=>a+(w.s||[]).filter(Boolean).length,0), steps = Object.values(S.w).reduce((a,w)=>a+(w.p||[]).reduce((x,y)=>x+(+y||0),0),0);
    const won = badgeData(c).flatMap(x => x.items).filter(x => x.on).length, day = c.before ? 0 : Math.min(90, c.day), tp = totalPct();
    const img = $("#me-img"), src = img && !img.hidden && img.src ? img.src : "", ini = profileInitial();
    const big = v => v >= 1e6 ? (v/1e6).toFixed(1).replace(".",",") + "<i>M</i>" : v >= 1000 ? (v/1000).toFixed(v >= 1e5 ? 0 : 1).replace(".",",") + "<i>k</i>" : v;
    const R0 = 26, L = 2*Math.PI*R0;
    box.innerHTML = `<div class="pf-hero"><button type="button" class="pf-invite" id="pf-invite"><svg viewBox="0 0 24 24"><path d="M3 11 21 3l-8 18-2-8z"/></svg>Invitar a un amigo</button>
      <div class="pf-av">${src ? `<img src="${src}" alt="">` : `<span>${ini ? esc(ini) : PERSON_ICO}</span>`}</div><h2>${esc(S.name || "Tu perfil")}</h2><small>${c.before ? "Arrancás en " + c.before + (c.before===1?" día":" días") : "Día " + day + " de 90 · Fase " + phaseOf(c.n)}</small></div>
      <button type="button" class="pf-statcard" data-go="progreso"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${R0}" stroke="rgba(140,140,140,.22)"/><circle cx="32" cy="32" r="${R0}" stroke="#E6454D" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-tp/100)}"/><text x="32" y="37">${tp}%</text></svg><span><b>Estadísticas</b><small>Tu progreso, constancia y marcas</small></span><i class="pf-chev"></i></button>
      <div class="pf-h"><b>Mi recorrido</b></div>
      <div class="pf-tiles"><div><b>${sessions}</b><small>Entrenos</small></div><div><b>${big(steps)}</b><small>Pasos</small></div><div><b>${best}</b><small>Mejor racha</small></div></div>
      <button type="button" class="pf-row" data-go="racha"><span class="pf-ic">${flame(st)}</span><span><b>Racha actual: ${st} ${st===1?"día":"días"}</b><small>Calendario y premios de racha</small></span><i class="pf-chev"></i></button>
      <button type="button" class="pf-row" data-go="insignias"><span class="pf-ic"><img class="ef-badge" src="../assets/v/insignias/insignia-total.webp" alt=""></span><span><b>Insignias: ${won} de 24</b><small>Mirá cómo ganar cada una</small></span><i class="pf-chev"></i></button>
      <button type="button" class="pf-row" data-go="comunidad"><span class="pf-ic pf-cm"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/></svg></span><span><b>Comunidad</b><small>Compartí tus logros y alentá a tu edición</small></span><i class="pf-chev"></i></button>
      <button type="button" class="pf-row" data-go="mapa"><span class="pf-ic pf-90">90</span><span><b>Día ${day}/90</b><span class="pf-bar"><i style="width:${Math.round(day/90*100)}%"></i></span></span><i class="pf-chev"></i></button>`;
  }
  /** Arriba de «Mi cuenta»: así queda el perfil con lo ganado. Sin cofres ganados no ocupa lugar. */
  // Un solo perfil: la misma foto, nombre, marco, fondo y título que se ven en la comunidad.
  let enComunidad = null;
  function renderPremios(){
    const box = $("#pf-premios"), px = leerCofres(S), esperan = cofres().filter(x => x.estado === "listo").length;
    const c = currentWeek(), pos = dayPos(c), st = streakAt(pos), won = badgeData(c).flatMap(x => x.items).filter(x => x.on).length;
    const entrenos = Object.values(S.w).reduce((a,w) => a + (w.s || []).filter(Boolean).length, 0); let cumplidos = 0; for (let j = 0; j <= pos; j++) if (dayHit(j)) cumplidos++;
    const cifra = (n, t, ir) => `<button type="button" data-go="${ir}"><b>${n}</b><small>${t}</small></button>`;
    box.innerHTML = `<div class="pf-hero${px.fondo ? " con-fondo" : ""}">${fondo(px.fondo)}<div class="cf-quien${px.marco ? "" : " sin-marco"}">${retrato(caraPremio(), px.marco)}${READ_ONLY ? "" : '<button type="button" class="camb" id="me-pick" aria-label="Cambiar tu foto o personaje"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.500"/></svg></button>'}</div><h2>${esc(S.name || "Tu perfil")}</h2>${titulo(px.titulo)}
      <p class="pf-va">${c.before ? `Arrancás en ${c.before} ${c.before === 1 ? "día" : "días"}` : c.day > 91 ? "Reto terminado" : `Día ${Math.min(90, c.day)} de 90 · Racha de ${st} ${st === 1 ? "día" : "días"}`}</p>
      <div class="pf-cifras">${cifra(entrenos, entrenos === 1 ? "Entreno" : "Entrenos", "progreso")}${cifra(cumplidos, cumplidos === 1 ? "Día cumplido" : "Días cumplidos", "racha")}${cifra(`${won}<i>/24</i>`, "Insignias", "insignias")}</div>
      <div class="pf-dos">${enComunidad ? '<button type="button" class="btn ghost" data-ir="perfil">Ver mi perfil</button><button type="button" class="btn ghost" data-ir="editar">Editar perfil</button>' : '<button type="button" class="btn ghost" data-ir="perfil">Sumarme a la comunidad</button>'}</div>
      ${esperan || px.abiertos.length ? `<button type="button" class="btn" ${esperan ? 'data-go="racha"' : "data-premios"}>${esperan === 1 ? "Tenés un cofre para abrir" : esperan ? `Tenés ${esperan} cofres para abrir` : "Marco, fondo y título"}</button>` : ""}</div>`;
    if ($("#me-pick")) $("#me-pick").onclick = () => community.elegirCara();
  }
  /* ---------- Compartir: imagen generada en el celular, sin enviar nada solo ---------- */
  // Los 90 días con las mismas reglas que Progreso.
  function shareDays(pos){ return Array.from({length:90}, (_, j) => { if (j > pos) return "fut"; if (j === pos) return "hoy"; if (dayDone(j)) return "ok"; const w = S.w[Math.floor(j/7)+1]; return dayTrained(j) || (w && ((w.p && w.p[j%7] > 0) || (w.h && w.h[j%7]))) ? "part" : "miss"; }); }
  const arteFase = n => `assets/banners/fase-${n === 13 ? 4 : phaseOf(n)}.webp`;
  // Datos comunes a todas las imágenes. Nunca van nombre, peso corporal, medidas ni fotos de controles.
  function shareBase(){
    const c = currentWeek(), pos = c.before ? -1 : Math.min(89, dayPos(c)), day = pos + 1, st = c.before ? 0 : streakAt(pos);
    const sessions = Object.values(S.w).reduce((a,w) => a + (w.s||[]).filter(Boolean).length, 0), steps = Object.values(S.w).reduce((a,w) => a + (w.p||[]).reduce((x,y) => x + (+y||0), 0), 0);
    const days = shareDays(pos), full = days.filter((v, j) => v === "ok" || (v === "hoy" && dayDone(j))).length;
    return {c, pos, st, fecha:new Date(serverNow()).toLocaleDateString("es-AR", {day:"numeric", month:"long"}), sessions, steps, days, full, flame:rafagaCard(st), dia:day, llenos:`${full} ${full === 1 ? "día completo" : "días completos"}`, fase:arteFase(c.n), day:day ? [`Día ${day}`, "de 90"] : ["90 días", "por delante"], kicker:day ? `Día ${day} de 90` : "Reto ELESFIT 90"};
  }
  const plural = (n, a, b) => n === 1 ? a : b;
  const studio = (type, make) => openStudio({type, make, share:shareFile, toast, plantillas:community.plantillas, publicar:community.puedePublicar() ? (blob, d) => community.publicarImagen(blob, d) : null});
  function shareBadge(b){
    const o = shareBase();
    return studio("insignia", () => ({...o, fase:arteFase(13), badge:b.src || `../assets/v/insignias/insignia-${BADGE_CAT[b.cat]}-${Math.min(3, b.lvl) + 1}.webp`, title:b.name, sub:"Insignia ganada", poster:["INSIGNIA", b.name.toUpperCase()],
      stats:[[o.sessions, plural(o.sessions,"entreno","entrenos")],[o.st, plural(o.st,"día de racha","días de racha")]], text:`Gané la insignia «${b.name}» en el Reto ELESFIT 90.`}));
  }
  function shareCofre(dias){
    const o = shareBase();
    return studio("insignia", () => ({...o, fase:arteFase(13), badge:cofreSrc(dias, true), title:`Cofre de ${dias} días`, sub:"Ganado con mi racha", poster:["COFRE", `${dias} DÍAS`],
      stats:[[bestStreak(Math.max(0, o.pos)), "mejor racha"],[o.sessions, plural(o.sessions,"entreno","entrenos")]], text:`Abrí el cofre de ${dias} días de racha en el Reto ELESFIT 90.`}));
  }
  function shareSemana(r){ return studio("semana", datosSemana(r)); }
  function datosSemana(r){
    const o = shareBase();
    return ({ piloto = false } = {}) => ({...o,
      ...(piloto && { semana:r.n,
        descansos:Array.from({length:7}, (_,i) => !planDay(dayAbs(r.n,i))),
        sesiones:routineSlots(r.n)
        .filter(({i}) => S.w[r.n]?.s?.[i])
        .map(({i}) => ({ dia:S.w[r.n].sd?.[i], min:minutosDe(S,r.n,i) || null })) }),
       fase:arteFase(r.n), title:r.completa ? r.titulo : `Semana ${r.n}`, sub:`${r.filas[0].join(" ")} y ${r.filas[1].join(" ")}`, filas:r.filas, mejor:r.mejor, text:`Cerré la semana ${r.n} del Reto ELESFIT 90.`});
  }
  function shareFase(f){
    const o = shareBase();
    return studio("fase", () => ({...o, fase:f.arte, badge:f.retrato, title:`Fase ${f.n} superada`, sub:`Le gané a ${f.jefe.nombre}`, stats:[[`${promedioFase(f)} %`, "de promedio"],[o.sessions, plural(o.sessions,"entreno","entrenos")],[o.st, plural(o.st,"día de racha","días de racha")]], text:`Superé la fase ${f.n} del Reto ELESFIT 90.`}));
  }
  const shareProgress = () => studio("progreso", datosProgreso());
  function datosProgreso(){
    const o = shareBase(), full = o.full;
    return () => ({...o, big:String(o.pos + 1), unit:"días en el reto", title:o.kicker, sub:"Entrenamiento, pasos y hábitos", poster:o.pos < 0 ? ["90 DÍAS","ARRANCO"] : [`DÍA ${o.pos + 1}`,"DE 90"],
      stats:[[o.sessions, plural(o.sessions,"entreno","entrenos")],[full, plural(full,"día completo","días completos")],[o.st, plural(o.st,"día de racha","días de racha")]], text:o.pos < 0 ? "Arranco el Reto ELESFIT 90." : `Día ${o.pos + 1} de 90 en el Reto ELESFIT 90.`});
  }
  const nativeShare = () => { const cap = window.Capacitor; return cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.Share ? cap.Plugins : null; };
  async function shareFile(blob, name, text){
    try {
      const P = nativeShare();
      if (P && P.Filesystem) { const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(blob); });
        const f = await P.Filesystem.writeFile({path:name, data:b64, directory:"CACHE"}); await P.Share.share({title:"Reto ELESFIT 90", text, files:[f.uri], dialogTitle:"Compartir"}); return; }
      const file = new File([blob], name, {type:"image/png"});
      if (navigator.canShare && navigator.canShare({files:[file]})) { await navigator.share({files:[file], text}); return; }
    } catch (e) { if (e && (e.name === "AbortError" || /cancel/i.test(e.message || ""))) return; }
    sharePreview(URL.createObjectURL(blob), name);
  }
  function sharePreview(url, name){
    let d = $("#share-dlg"); if (!d) { d = document.createElement("div"); d.id = "share-dlg"; d.className = "share-dlg"; document.body.append(d); }
    d.innerHTML = `<div class="share-box"><img src="${url}" alt="Imagen para compartir"><p>Mantené apretada la imagen para guardarla o compartirla. Mencioná a <b>${HANDLE}</b> así la vemos.</p><div class="stack"><a class="btn" href="${url}" download="${name}">Descargar imagen</a><button type="button" class="btn ghost" data-share-copy>Copiar ${HANDLE}</button><button type="button" class="btn ghost" data-share-close>Cerrar</button></div></div>`;
    d.classList.add("on"); d.onclick = async e => {
      if (e.target.closest("[data-share-copy]")) {
        try { await navigator.clipboard.writeText(HANDLE); toast(`Copiado: ${HANDLE}`); } catch { toast(`Escribí ${HANDLE} en tu historia.`); }
        return;
      }
      if (e.target === d || e.target.closest("[data-share-close]")) { d.classList.remove("on"); URL.revokeObjectURL(url); }
    };
  }
  async function shareInvite(){
    const url = "https://elesfit.com.ar/Reto90/", text = "Estoy haciendo el Reto ELESFIT 90: 90 días de entrenamiento, pasos y hábitos. ¿Te sumás?";
    try {
      const P = nativeShare(); if (P) { await P.Share.share({title:"Reto ELESFIT 90", text, url, dialogTitle:"Invitar a un amigo"}); return; }
      if (navigator.share) { await navigator.share({title:"Reto ELESFIT 90", text, url}); return; }
    } catch (e) { if (e && (e.name === "AbortError" || /cancel/i.test(e.message || ""))) return; }
    try { await navigator.clipboard.writeText(text + " " + url); toast("Link copiado. Pegalo donde quieras."); } catch { toast(url); }
  }
  function shareWorkout(n, i){ const make = datosEntreno(n, i); if (make) studio("entreno", make); else if (slots(n)[i]?.r) toast("Marcá al menos una serie hecha para compartir"); }
  function datosEntreno(n, i){
    const s = slots(n)[i]; if (!s || !s.r) return null;
    const rs = routineSlots(n), pos = rs.findIndex(x => x.i === i) + 1, casa = sessionMode(n,i).mode === "casa";
    let series = 0, vol = 0; const lines = [];
    R[s.r].forEach((e,j) => { const arr = (S.sets[trainingKey(s.r,j,n,i)] || []).filter(z => z && z.done); if (!arr.length) return;
      const lm = exerciseLogMode(e[casa ? 1 : 0], e[2]); series += arr.length; let top = 0; if (lm.kind === "load") arr.forEach(z => { const k = parseFloat(String(z.kg).replace(",", ".")) || 0; top = Math.max(top, k); }); vol += kilosMovidos(arr, lm);
      lines.push([e[casa ? 1 : 0], arr.length + " × " + (arr[0].reps || "–") + (lm.kind === "time" ? " s" : "") + (lm.perSide ? " por " + lm.perSide : "") + (top ? " · " + String(Math.round(top*10)/10).replace(".", ",") + " kg" : "")]); });
    if (!series) return null; const min = minutosDe(S,n,i);
    const o = shareBase(), kg = Math.round(vol), noKg = lines.map(([a,b]) => [a, b.replace(/ · [\d,]+ kg$/, "")]);
    const hechos = R[s.r].map((_, j) => j).filter(j => (S.sets[trainingKey(s.r,j,n,i)] || []).some(z => z && z.done)), partes = RUTINA_MUSCULOS[s.r]?.[casa ? "casa" : "gym"] || [];
    const musculos = juntar(hechos.map(j => partes[j]).filter(Boolean).map(([, a, b]) => ({a, b})));
    return ({kilos}) => { const k = kilos && kg > 0;
      return {...o, musculos, flame:{...rafagaCard(1), src:rafagaSrc(1, false, "risa")}, fase:arteFase(5), kilos:kg > 0, big:k ? nf(kg) : String(series), unit:k ? "kg levantados" : plural(series,"serie","series"), title:"Entrenamiento hecho", poster:["ENTRENO","HECHO"],
        kicker:"Semana " + n + " · " + (s.opt ? "Extra" : "Sesión " + pos), sub:s.t.replace(" · mitad de las series","") + " · " + (casa ? "Casa" : "Gimnasio"), lines:k ? lines : noKg,
        stats:[...(min ? [[min, plural(min,"minuto","minutos")]] : []), k ? [series, plural(series,"serie","series")] : [lines.length, plural(lines.length,"ejercicio","ejercicios")],[o.st, plural(o.st,"día de racha","días de racha")],[o.sessions, plural(o.sessions,"entreno","entrenos")]], text:"Terminé mi entrenamiento del Reto ELESFIT 90."}; };
  }
  /** La foto de una chispa o del muro pasa por las mismas plantillas, con los datos reales de lo que se elija. */
  function disenarFoto({foto, opcion, inicial, listo, plantillas}){
    const b = opcion?.body, ruta = b?.kind === "entreno" && routineSlots(b.week)[b.session - 1];
    const entreno = ruta && datosEntreno(b.week, ruta.i), racha = b?.kind === "racha", make = entreno || (racha ? datosRacha() : datosProgreso());
    const semana = pilotoLocal() && b?.kind === "semana" && semanaCerrada(b.week);
    const nombre = b && !racha && !entreno && opcion.label;
    return openStudio({plantillas, type:semana ? "semana" : entreno ? "entreno" : racha ? "racha" : "progreso", make:semana ? datosSemana(semana) : x => { const d = make(x); return nombre ? {...d, big:"", title:nombre, sub:d.kicker} : d; }, inicial:{...inicial, foto:inicial?.foto || foto}, listo, share:shareFile, toast});
  }
  /* ---------- Los 90 días: totales y diploma. Sin puesto ni resultado final. ---------- */
  function totalesReto(){
    const o = shareBase(), dias = Array.from({length:90}, (_, j) => j).filter(j => dayHit(j)).length;
    return {dias, racha:bestStreak(Math.min(90, Math.max(0, o.pos))), kg:Object.entries(S.sets || {}).reduce((a, [clave, series]) => {
      const [r, j, n, i] = clave.split("|"), e = R[r]?.[j]; if (!e) return a;
      const casa = (i === undefined ? S.lugar : sessionMode(+n, +i).mode) === "casa";
      return a + kilosMovidos(series, exerciseLogMode(e[casa ? 1 : 0], e[2]));
    }, 0), pasos:o.steps, entrenos:o.sessions};
  }
  const graduado = () => { const c = currentWeek(); return !c.before && seGradua({dia:today(), sumoHoy:isTodayComplete(), ...totalesReto()}); };
  function showGraduacion(){
    closeStreakCelebration();
    const t = totalesReto(), cofre = cofres().some(x => x.dias === 90 && x.estado === "listo");
    streakCelClose = abrirGraduacion({nombre:(S.name || "").trim(), filas:resumenGraduacion(t), rafi:rafiVestido(t.racha), cofre, alCompartir:shareDiploma,
      alCerrar:() => { streakCelClose = null; if (winQueue.length) nextWin(winQueue.shift()); else if (cofre && !studioOpen()) showCofre(90); }});
    if (streakCelClose) { sonar("insignia"); vib(); confetti(); }
  }
  function shareDiploma(){
    const o = shareBase(), t = totalesReto();
    return studio("graduacion", ({kilos}) => ({...o, flame:rafagaCard(t.racha), fase:arteFase(13), kilos:t.kg > 0, nombre:(S.name || "").trim() || "Atleta ELESFIT", filas:resumenGraduacion({...t, kg:kilos ? t.kg : 0}), title:"90 días completos", sub:"Reto ELESFIT 90", poster:["90 DÍAS","HECHOS"],
      stats:[[t.dias, plural(t.dias,"día cumplido","días cumplidos")],[t.racha,"mejor racha"],[t.entrenos, plural(t.entrenos,"entreno","entrenos")]], text:"Terminé los 90 días del Reto ELESFIT 90."}));
  }
  const shareStreak = () => studio("racha", datosRacha());
  function datosRacha(){
    const o = shareBase(), best = bestStreak(Math.max(0, o.pos));
    return () => ({...o, big:String(o.st), unit:plural(o.st,"día de racha","días de racha"), title:`${o.st} ${plural(o.st,"día","días")} de racha`, sub:`${o.kicker}. ${o.sessions} ${plural(o.sessions,"entreno","entrenos")} y ${nf(o.steps)} pasos.`, poster:[`${o.st} ${plural(o.st,"DÍA","DÍAS")}`,"DE RACHA"],
      stats:[[best,"mejor racha"],[o.sessions, plural(o.sessions,"entreno","entrenos")],[nf(o.steps),"pasos"]], text:`Llevo ${o.st} ${plural(o.st,"día","días")} de racha en el Reto ELESFIT 90.`});
  }
  function renderV2(c){
    const box = $("#v2-home"); if (!box) return;
    const n = c.before ? 1 : Math.min(13, c.n), idx = c.before ? -1 : Math.min(6, (c.day-1)%7), w0 = S.w[n] || {}, w = {s:w0.s||[0,0,0,0], h:w0.h||[0,0,0,0,0,0,0], p:w0.p||[0,0,0,0,0,0,0]};
    const D = ["L","M","M","J","V","S","D"], ws = weekStart(n);
    const days = D.map((d,i) => { const dt = new Date(ws.getTime() + i*864e5), ok = dayOk(w,i,n), part = !ok && (w.p[i] > 0 || w.h[i]);
      return `<button type="button" class="v2-day ${i===idx?"today":""} ${ok?"ok":part?"part":""}" data-home-day="${i}" aria-label="Día ${dt.getDate()}">${d}<b>${dt.getDate()}</b><i></i></button>`; }).join("") + (c.before || ENDED || !REGALOS[n-1] ? "" : (q => celdaRegalo(n, {hechos:q.filter(x => x.hecho).length, total:q.length, estado:regalos()[n-1].estado}))(requisitosSemana(n)));
    const rs = routineSlots(n), dn = rs.filter(x => w.s[x.i]).length, nx = rs.find(x => !x.opt && !w.s[x.i]) || rs.find(x => !w.s[x.i]);
    const lugar = S.lugar === "casa" ? "Casa" : "Gimnasio", tags = [], hero = $("#go-week"); hero.dataset.dia = ""; hero.dataset.ver = "";
    if (nx) { const pos = rs.indexOf(nx) + 1, hoy = dayPos(c), hizo = !c.before && dayTrained(hoy), descanso = !c.before && !hizo && !planDay(hoy);
      hero.dataset.dia = hizo ? "hecho" : descanso ? "descanso" : "";
      $("#h-tr-chip").textContent = c.before ? "Próximamente" : hizo ? "Hecho" : descanso ? "Descanso" : "Hoy";
      $("#h-tr-title").textContent = (nx.opt ? "Extra" : "Sesión " + pos) + " · " + nx.t.replace(" · mitad de las series", "");
      if (hizo || descanso) {
        const sigue = planDeSemana(n).find(d => d > idx && planDay(hoy - idx + d)), cuando = sigue !== undefined ? DIAS[sigue].toLowerCase() : n < 13 ? DIAS[planDeSemana(n + 1)[0]].toLowerCase() : "";
        $("#h-tr-title").textContent = hizo ? "Ya entrenaste hoy" : "Hoy toca descansar";
        if (cuando) tags.push("Próximo entreno: " + cuando);
        if (hizo) hero.dataset.ver = "dia"; else $("#go-week .week-action").textContent = "Quiero entrenar igual";
      } else tags.push((R[nx.r] || []).length + " ejercicios", lugar); }
    else { $("#h-tr-chip").textContent = "Semana lista"; $("#h-tr-title").textContent = "¡" + dn + " de " + rs.filter(x=>!x.opt).length + " sesiones hechas!"; }
    const must = rs.filter(x => !x.opt), hechas = must.filter(x => w.s[x.i]).length;
    $("#h-tr-tags").innerHTML = tags.map(t => `<em>${esc(t)}</em>`).join("");
    if ($("#h-week-n")) $("#h-week-n").textContent = `${hechas} de ${must.length}`;
    setRing($("#h-week-ring"), $("#h-week-arc"), must.length ? hechas / must.length * 100 : 0);
    const minutos = [0,1,2,3].reduce((a, i) => a + minutosDe(S, n, i), 0);
    $("#h-min-n").textContent = minutos ? `${minutos} min` : "– min"; $("#h-min").setAttribute("aria-label", minutos ? `${minutos} minutos entrenados esta semana` : "Todavía no hay minutos medidos esta semana");
    if (!nx && !c.before) hero.dataset.ver = "dia";
    accionDia();
    box.innerHTML = `<div class="v2-days" role="group" aria-label="Semana ${n}">${days}</div>`;
  }
  /* ---------- Mi día: con el entreno hecho, el botón rojo muestra qué falta hoy o que no queda nada ---------- */
  function cosasDeHoy(){
    const t = todaySlot(); if (!t) return null;
    const w = S.w[t.n] || {}, pos = dayPos(currentWeek()), pasos = +(w.p?.[t.i] || 0), meta = PASOS[phaseOf(t.n)-1], nk = [1,5,9,13].find(k => !ctDone(k) && ctOpen(k)), L = [];
    if (dayTrained(pos) || planDay(pos)) L.push({id:"entreno", texto:"Entreno", hecho:dayTrained(pos), nota:dayTrained(pos) ? "Hecho" : "Todavía no lo hiciste"});
    L.push({id:"comida", texto:"Comida", hecho:!!w.h?.[t.i], nota:w.h?.[t.i] ? "Cumplida" : "Tocá para marcarla"});
    L.push({id:"pasos", texto:"Pasos", hecho:pasos >= meta, nota:pasos >= meta ? `${nf(pasos)}. Meta cumplida` : `Te faltan ${nf(meta - pasos)} de ${nf(meta)}`});
    if (nk) L.push({id:"control", texto:"Control del " + CONTROL[nk].toLowerCase(), hecho:false, nota:ctFalta(nk), nk});
    if (t.i === 6) L.push({id:"checkin", texto:"Check-in del domingo", hecho:!!w.ci, nota:w.ci ? "Hecho" : "Mandale tu semana a Leandro"});
    return L;
  }
  function accionDia(){
    const hero = $("#go-week"); if (hero?.dataset.ver !== "dia") return;
    const L = cosasDeHoy(), faltan = L?.filter(x => !x.hecho).length;
    hero.dataset.listo = L && !faltan ? "1" : "";
    $("#go-week .week-action").textContent = !L ? "Ver mi semana" : faltan ? "Ver qué me falta hoy" : "Día completo ✓";
  }
  function proximoEntreno(){
    const c = currentWeek(), pos = dayPos(c); if (c.before) return "";
    for (let j = pos + 1; j <= 90; j++) if (planDay(j)) { const d = new Date(startDate().getTime() + j*864e5); return j === pos + 1 ? "mañana" : "el " + d.toLocaleDateString("es-AR", {weekday:"long", day:"numeric", month:"long"}).replace(",", ""); }
    return "";
  }
  function abrirMiDia(){
    const L = cosasDeHoy(); if (!L) { go("semana"); return; }
    const t = todaySlot(), faltan = L.filter(x => !x.hecho).length, prox = proximoEntreno();
    openW = t.n;
    const fila = x => `<li class="${x.hecho ? "hecho" : "falta"}"><${x.hecho ? "div" : `button type="button" data-hoy="${x.id}"${x.nk ? ` data-nk="${x.nk}"` : ""}`} class="md-fila"><span class="md-ck" aria-hidden="true">${x.hecho ? ICK : ""}</span><span><b>${x.texto}</b><small>${x.nota}</small></span>${x.hecho ? "" : '<i aria-hidden="true">›</i>'}</${x.hecho ? "div" : "button"}></li>`;
    showSheet("midia", faltan ? "Lo que te falta hoy" : "Día completo", new Date(serverNow()).toLocaleDateString("es-AR", {weekday:"long", day:"numeric", month:"long"}).replace(",", ""),
      `${faltan ? "" : `<div class="md-listo"><span class="md-rafi">${caraRafi("risa", leerRegalos(S).puesto)}</span><p>No te queda nada por hacer hoy.<br>Disfrutá el descanso.</p></div>`}
      <ul class="md-lista">${[...L].sort((a, b) => a.hecho - b.hecho).map(fila).join("")}</ul>
      ${prox ? `<p class="md-prox">Próximo entreno: <b>${prox}</b></p>` : ""}
      <button type="button" class="btn" data-act="close-day">Listo</button><button type="button" class="btn-text" data-act="week">Ver toda la semana</button>`);
  }
  $("#s-body").addEventListener("click", e => {
    const b = e.target.closest("[data-hoy]"), t = todaySlot(); if (!b || !t) return;
    if (b.dataset.hoy === "comida") { $("#h-food-btn").click(); abrirMiDia(); }
    else if (b.dataset.hoy === "pasos") openDay(t.n, t.i);
    else if (b.dataset.hoy === "control") openControl(+b.dataset.nk);
    else if (b.dataset.hoy === "checkin") { openWeek(t.n); $("#wk-ci")?.scrollIntoView({block:"start"}); }
    else { closeSheet(); go("semana"); }
  });
  $("#v2-home")?.addEventListener("click", e => { const b = e.target.closest("[data-home-day]"); if (!b) return; const c = currentWeek(), n = c.before ? 1 : Math.min(13, c.n), i = +b.dataset.homeDay; openDay(n, i); });
  $("#h-food-btn")?.addEventListener("click", () => {
    const t = todaySlot();
    if (!t) { if (LAST_CALL) openDay(13, 5); else if (currentWeek().before) toast("Arranca el día 1 del reto"); return; }
    if (READ_ONLY || !isCurrentSession() || dayState(t.n, t.i) !== "open") return;
    const w = W(t.n);
    if (SESSION_RECORDS) { w.habitRecorded ??= w.h.map(Boolean); w.habitRecorded[t.i] = true; }
    w.h[t.i] = w.h[t.i] ? 0 : 1;
    if (w.h[t.i]) { vib(); sonar("bien"); toast("¡Bien! Comidas del día marcadas", "logro"); }
    save(); renderHome(); if (w.h[t.i]) festejarAro("#h-food-btn");
    if (w.h[t.i]) maybeCelebrateStreak();
  });
  $("#ctl-card").addEventListener("click", e => { const b = e.target.closest("[data-ctl]"); if (b) openControl(+b.dataset.ctl); });
  // Preferencia de visualización local, separada del avance y del respaldo.
  const visitaMapa = `${KEY}:mapa-visto:${authorization.groupId}`;
  let ultimaVisita;
  const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  const camino = montarCamino($("#path"), {
    registrarVisita: semana => {
      let previa = ultimaVisita;
      try {
        previa = Number(localStorage.getItem(visitaMapa)) || previa;
        localStorage.setItem(visitaMapa, String(semana));
      } catch {}
      ultimaVisita = semana;
      return previa;
    },
    leerQuien: () => { try { return localStorage.getItem("e90-hero"); } catch { return null; } },
    guardarQuien: v => { try { localStorage.setItem("e90-hero", v); } catch {} },
    alTocar: (voz, patron) => { vibrar(patron); void sonarEfecto(voz); }
  });
  function renderPath(c, centrar = false){
    const semanas = Array.from({length:13}, (_,i) => {
      const n = i+1;
      return { n, pct:weekPct(n), fecha:fmt(weekStart(n)), cerrada:weekState(n) === "closed", faltan:requisitosSemana(n).filter(r=>!r.hecho).length };
    });
    const vencidos = FASES.filter(f => faseSuperada(f,c)).map(f => f.semanas.at(-1));
    camino.pintar({ semanas, vencidos, actual:c.n, antes:!!c.before, terminado:READ_ONLY, entrenoHoy:!c.before && dayTrained(dayPos(c)),
      regalos:regalos(), entrenos:semanas.map(x => (S.w[x.n]?.s || []).slice(0,3).filter(Boolean).length), puesto:leerRegalos(S).puesto }, centrar);
    const hechas = Array.from({length:13}, (_, i) => weekPct(i+1) === 100).filter(Boolean).length;
    $("#map-count").textContent = `${hechas} de 13 semanas · ${totalPct()} %`;
  }
  $("#map-quien").addEventListener("click", () => camino.cambiarQuien());
  /* ---------- fotos (quedan en este celular) ---------- */
  let dbp; const DB = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(`elesfit-fotos:${firebaseProjectId}:${uid}:${editionId}`, 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  async function fput(k, b){ if (READ_ONLY) return; const d = await DB(); return new Promise((res, rej) => { const t = d.transaction("f", "readwrite"); t.objectStore("f").put(b, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  async function fget(k){ try { const d = await DB(); return await new Promise(res => { const q = d.transaction("f").objectStore("f").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch(e) { return null; } }
  const MAX_PHOTO_INPUT_BYTES = 20 * 1024 * 1024;
  const MAX_PHOTO_OUTPUT_BYTES = 8 * 1024 * 1024;
  const MAX_PHOTO_PIXELS = 40_000_000;
  async function shrink(file, max = 1200){
    if (!(file instanceof Blob) || !file.size || file.size > MAX_PHOTO_INPUT_BYTES ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("Formato o tamaño de fotografía no admitido");
    }
    const bmp = await createImageBitmap(file, {imageOrientation:"from-image"});
    try {
      if (!bmp.width || !bmp.height || bmp.width * bmp.height > MAX_PHOTO_PIXELS) {
        throw new Error("La fotografía supera el límite de resolución");
      }
      const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No se pudo procesar la fotografía");
      context.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      return await new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
          if (!blob) return reject(new Error("No se pudo comprimir la fotografía"));
          if (blob.size > MAX_PHOTO_OUTPUT_BYTES) return reject(new Error("La fotografía comprimida supera el límite"));
          resolve(blob);
        }, "image/jpeg", .82);
      });
    } finally {
      bmp.close?.();
    }
  }
  const urls = {}; async function furl(k){ if (urls[k]) return urls[k]; const b = await fget(k); return b ? (urls[k] = URL.createObjectURL(b)) : ""; }
  /* Las fotos quedan locales y aisladas por UID/edición. La subida remota se habilitará con un endpoint privado autenticado. */
  function queueUpload() {}
  
  function paintStepScreenshotStatus(key, has){
    for (const badge of document.querySelectorAll(`[data-sc-status="${key}"]`)) {
      badge.textContent = has ? STEPS_SCREENSHOT_LOADED : STEPS_SCREENSHOT_MISSING;
      badge.classList.toggle("ok", !!has);
    }
    for (const label of document.querySelectorAll(`.ip-sc-pick[data-pk="${key}"] span`)) {
      label.textContent = has ? "Cambiar la captura semanal de pasos" : "Subir captura semanal de pasos (queda en este celular)";
    }
  }
  async function paintPics(root){ for (const el of root.querySelectorAll("[data-pk]")) { const k = el.dataset.pk, u = await furl(k); if (u) { el.style.backgroundImage = `url(${u})`; el.classList.add("has"); if (S.up[k]) el.dataset.up = "1"; if (k.startsWith("sc-")) { S.sc = Object.assign(S.sc || {}, {[k]:1}); paintStepScreenshotStatus(k, true); } } else if (k.startsWith("sc-")) { el.style.backgroundImage = ""; el.classList.remove("has"); if (S.sc && S.sc[k]) delete S.sc[k]; paintStepScreenshotStatus(k, false); } } }
  
  /* ---------- hoja de la semana ---------- */
  let openW = 0;
  function prevLoad(r,i,n,slot,mode){for(let k=n;k>=1;k--){if(SESSION_RECORDS){for(let s=k===n?slot-1:3;s>=0;s--){const v=S.L[trainingKey(r,i,k,s)];if(v&&S.w[k]?.sessionModalities?.[s]===mode)return v;}}else if(k<n){const v=S.L[`${r}|${i}|${k}`];if(v)return v;}}return "";}
  var popping = false, viewNow = "inicio";
  const sheetMode = () => $("#sheet").dataset.mode || "";
  function showSheet(mode, title, sub, html){
    const sheet = $("#sheet"), wasOpen = sheet.classList.contains("on");
    sheet.dataset.mode = mode;
    $("#s-title").textContent = title; $("#s-sub").textContent = sub;
    $("#s-body").innerHTML = html;
    paintPics($("#s-body"));
    updSheet();
    sheet.classList.add("on"); $("#sbg").classList.add("on");
    sheet.scrollTop = 0;
    if (!wasOpen && !popping) history.pushState({sheet:1}, "");
  }
  function weekRange(n){ const p = phaseOf(n), ws = weekStart(n), we = new Date(ws.getTime()+6*864e5); return (p===4 ? "Cierre" : "Fase " + p) + " · " + fmt(ws) + " al " + fmt(we); }
  function weekLock(n, compact){
    const st = weekState(n);
    if (st === "fut") return `<div class="lockmsg${compact?" slim":""}">${LOCK_SVG}<span>${compact?"Arranca el " + fmt(weekStart(n)) + ". Podés mirarla; se marca cuando empiece.":"Esta semana arranca el " + fmt(weekStart(n)) + ". Podés mirar las rutinas, pero se marca recién cuando empiece."}</span></div>`;
    if (st === "closed") return `<div class="lockmsg${compact?" slim":""}">${LOCK_SVG}<span>${compact?"Semana cerrada. Lo registrado queda guardado.":"Esta semana ya cerró. Lo que marcaste queda guardado."}</span></div>`;
    return "";
  }
  const routineSlots = n => slots(n).map((s,i) => ({...s, i})).filter(s => s.r);
  function sessionMode(n,i){
    const w = W(n), saved = SESSION_RECORDS && ["casa","gym"].includes(w.sessionModalities?.[i]) ? w.sessionModalities[i] : null;
    return {saved, mode: saved || (S.lugar === "casa" ? "casa" : "gym")};
  }
  // Session in progress (loads but not marked) → first one not marked → next week's first routine.
  function pickTraining(n){
    const w = W(n), rs = routineSlots(n), req = rs.filter(s => !s.opt);
    const started = rs.find(s => !w.s[s.i] && loadsOf(s.r,n,s.i) > 0);
    if (started) return {n, i:started.i};
    const next = req.find(s => !w.s[s.i]) || rs.find(s => !w.s[s.i]);
    if (next) return {n, i:next.i};
    if (n < 13 && weekState(n) !== "fut") return pickTraining(n+1);
    return {n, i:rs[rs.length-1].i};
  }
  const sessionNoteKey = (n,i) => n + "|" + i;
  // Resalta la primera serie sin completar (solo visual).
  function markCurSet(f){ let hit = false; f.querySelectorAll(".set-row").forEach(r => { const c = !hit && !r.querySelector(".set-done.on"); if (c) hit = true; r.classList.toggle("cur", c); }); }
  // Un récord es más peso que nunca, o más repeticiones con un peso que ya usaste. La primera vez queda anotada como primera marca.
  const conComa = v => String(Math.round(v * 100) / 100).replace(".", ",");
  const recordDe = r => { const x = n => r.querySelector(`[data-field="${n}"]`)?.value; return r.querySelector(".set-done.on") ? esRecord(JSON.parse(r.closest(".exr-fold").dataset.marcas || "{}"), x("kg"), x("reps")) : null; };
  const unidadDe = f => f.querySelector('.set-done[data-kind="time"]') ? "seg" : "reps";
  function marcarRecord(f){
    let top = null, hechas = 0;
    f.querySelectorAll(".set-row").forEach(r => { const x = recordDe(r); r.classList.toggle("re", !!x); if (r.querySelector(".set-done.on")) hechas++;
      if (x && (!top || (x.tipo === top.tipo ? x[x.tipo] > top[top.tipo] : x.tipo === "kg"))) top = x; });
    const texto = top ? (top.tipo === "kg" ? `Récord ${conComa(top.kg)} kg` : `Récord ${top.reps} ${unidadDe(f)}`) : hechas && f.dataset.marcas === "{}" ? "Primera marca" : "";
    let tag = f.querySelector(".exf-re"); if (!texto) { if (tag) tag.remove(); return; }
    if (!tag) { tag = document.createElement("em"); f.querySelector(".exf-t").append(tag); }
    tag.className = top ? "exf-re" : "exf-re uno"; tag.textContent = texto;
  }
  // Avisa una vez por marca: repetir el mismo récord en la serie siguiente no vuelve a festejar.
  const avisados = new WeakMap();
  function festejarRecord(r, callado){
    const f = r?.closest(".exr-fold"), x = f && recordDe(r); if (!x) return;
    const ya = avisados.get(f) || {kg:0, reps:{}}; avisados.set(f, ya);
    if (x.tipo === "kg" ? x.kg <= ya.kg : x.reps <= (ya.reps[x.kg] || 0)) return;
    if (x.tipo === "kg") ya.kg = x.kg; else ya.reps[x.kg] = x.reps;
    if (callado) return;
    const u = unidadDe(f), nombre = f.querySelector(".exf-t b").textContent;
    avisarRecord({ ejercicio: x.tipo === "reps" && x.kg ? `${nombre}, con ${conComa(x.kg)} kg` : nombre, valor: x.tipo === "kg" ? conComa(x.kg) : x.reps, unidad: x.tipo === "kg" ? "kg" : u, antes: x.tipo === "kg" ? `${conComa(x.antes)} kg` : `${x.antes} ${u}`, dias: streakDays(currentWeek()) });
  }
  function foldHead(f, animate){ if (!f) return; markCurSet(f); marcarRecord(f); const n = +f.dataset.count, d = f.querySelectorAll(".set-done.on").length, ck = f.querySelector(".exf-ck"); if (!ck) return;
    const prev = f.dataset.prevDone !== undefined ? +f.dataset.prevDone : (animate ? Math.max(0, d - 1) : d); f.dataset.prevDone = String(d);
    ck.classList.toggle("on", d >= n); ck.innerHTML = d >= n ? ICK : `<em>${d}/${n}</em>`; ck.setAttribute("aria-label", `${d} de ${n} series hechas`);
    if (animate && d > prev) { ck.classList.remove("bump"); void ck.offsetWidth; ck.classList.add("bump"); ck.addEventListener("animationend", () => ck.classList.remove("bump"), { once: true }); }
    if (d >= n && f.open) { f.open = false; const nx = f.nextElementSibling; if (nx && nx.matches(".exr-fold") && !nx.querySelector(".exf-ck.on")) { nx.open = true; setTimeout(() => nx.scrollIntoView({behavior:"smooth", block:"start"}), 80); } } }
  /** Reloj del entreno: corre desde la primera serie tildada y se apaga al completar la sesión. */
  var relojTr = null;
  function pintarReloj(){
    const el = $("#sheet.on .tr-reloj"); if (!el || disposed) { clearInterval(relojTr); relojTr = null; return; }
    const i = +el.closest(".tr-ses").dataset.i, s = W(openW).s[i] ? null : enCurso(S, openW, i), dd = v => String(v).padStart(2, "0");
    el.hidden = s === null; if (s !== null) el.textContent = `${s >= 3600 ? Math.floor(s / 3600) + ":" : ""}${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}`;
  }
  const correrReloj = () => { pintarReloj(); relojTr ??= setInterval(pintarReloj, 1000); };
  function sessionDoneSets(n, i){
    const s = slots(n)[i]; if (!s || !s.r) return 0;
    return R[s.r].reduce((acc, _, j) => acc + (S.sets[trainingKey(s.r,j,n,i)] || []).filter(z => z && z.done).length, 0);
  }
  /** Las notas aparecen al empezar o al cargar la primera serie. */
  const mostrarNotas = () => { const b = $("#s-body .tr-notes"); if (b) b.hidden = false; };
  document.addEventListener("click", e => { if (e.target.closest?.("#s-body .tr-start, #s-body .tr-ses[data-editable='1'] .exr-fold > summary")) mostrarNotas(); }, true);
  function syncAutoSession(n, i){
    const s = slots(n)[i]; if (!s || !s.r) return;
    const w = W(n), loads = loadsOf(s.r, n, i), need = needLoads(s.r), doneSets = sessionDoneSets(n, i);
    if (loads || doneSets) mostrarNotas();
    const shareBtn = $("#s-body .tr-share");
    if (shareBtn) shareBtn.hidden = doneSets === 0;
    if (sessionEditable(n, i) && weekState(n) === "open") {
      const was = !!w.s[i], nowDone = loads >= need;
      if (nowDone !== was) {
        if (nowDone) anotarDia(n, i);
        const before = medals().filter(m => m.on).length, wpBefore = weekPct(n);
        w.s[i] = nowDone ? 1 : 0;
        save();
        updSheet();
        const tab = $(`#s-body .tr-switch [data-i="${i}"]`);
        if (tab) { tab.classList.toggle("done", nowDone); tab.firstChild.textContent = (nowDone ? "✓ " : "") + tab.firstChild.textContent.replace(/^✓ /, ""); }
        if (nowDone) {
          // La meta de cargas puede alcanzarse a mitad de la rutina.
          vib();
          const after = medals().filter(m => m.on).length;
          if (after === before && weekPct(n) === 100 && wpBefore < 100) { confetti(); toast("¡Semana " + n + " completa!"); }
          else toast("¡Sesión completada!");
          maybeCelebrateStreak();
        }
      }
    }
    const stEl = $("#tr-auto-status");
    if (stEl) {
      stEl.classList.toggle("ok", !!w.s[i]);
      stEl.textContent = w.s[i] ? "Sesión completada automáticamente ✓" : `Se marca hecha al cargar ${need} ejercicios (${loads}/${need})`;
    }
  }
  // Entrenar a pantalla completa: solo en la semana abierta y con la sesión habilitada para cargar.
  const canTrain = (n,i) => sessionEditable(n,i) && weekState(n) === "open";
  function exerciseRows(n,i){
    const s = slots(n)[i], {saved, mode} = sessionMode(n,i), casa = mode === "casa";
    const historicalUnknown = SESSION_RECORDS && !saved && hasSessionRecord(S,n,i);
    let opened = false;
    return R[s.r].map((e,j) => {
      let pres = e[2]; if (s.half) pres = pres.replace(/^4 ×/,"2 ×").replace(/^3 ×/,"2 ×").replace(/^2 ×/,"1–2 ×");
      const key = trainingKey(s.r,j,n,i), v = S.L[key] || "", hist = historicalUnknown?{ultima:[],marcas:null}:historial(S,{rutina:s.r,ejercicio:j,semana:n,sesion:i,modo:mode,porSesion:SESSION_RECORDS}), pv = historicalUnknown?"":prevLoad(s.r,j,n,i,mode), count = Math.max(1, +(pres.match(/^(\d+)/)||[0,3])[1]);
      const label = casa ? e[1] : e[0], grupo = grupoPrincipal(s.r, casa ? "casa" : "gym", j), lm = exerciseLogMode(label, pres);
      const savedSets = S.sets[key] || (v ? [/kg/.test(v)?{kg:(v.match(/([\d.,]+)/)||[])[1]||"",reps:(v.match(/×\s*(\d+)/)||[])[1]||"",done:0}:{kg:"",reps:(v.match(/^(\d+)/)||[])[1]||"",done:0}] : []);
      const repsHead = lm.kind === "time" ? "SEGUNDOS" : "REPS", sideHead = lm.perSide ? ` POR ${lm.perSide.toUpperCase()}` : "", noKg = lm.kind !== "load";
      const doneN = Array.from({length:count},(_,si)=>!!(savedSets[si]&&savedSets[si].done)).filter(Boolean).length, all = doneN === count;
      const open = !opened && !all && !canTrain(n,i); if (open) opened = true;
      return `<details class="exr exr-sets exr-fold"${grupo ? ` data-grupo="${grupo}"` : ""} data-count="${count}" data-marcas="${esc(JSON.stringify(hist.marcas))}" ${open?"open":""}><summary><span class="exf-n" data-n="${String(j+1).padStart(2,"0")}">${String(j+1).padStart(2,"0")}</span><span class="exf-t"><b>${esc(label)}</b><small>${esc(pres)}${s.half?" · mitad":""}</small>${grupo ? `<em class="exf-m"><img src="assets/musculos/${grupo}.webp" alt="" width="28" height="28">${GRUPOS[grupo]}</em>` : ""}</span><button type="button" class="exf-play" data-act="play" aria-label="Ver técnica y músculos: ${esc(label)}"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></button><span class="exf-ck ${all?"on":""}" role="img" aria-label="${doneN} de ${count} series hechas">${all?ICK:`<em>${doneN}/${count}</em>`}</span><i class="exf-chev" aria-hidden="true"></i></summary><div class="ex-title"><b>${String(j+1).padStart(2,"0")} · ${esc(label)}</b><span>${esc(pres)}</span>${pv?`<small>Última vez: ${esc(pv)}</small>`:""}</div><div class="set-head${noKg?" set-nokg":""}"><span>SERIE</span>${noKg?"":"<span>PESO (KG)</span><span></span>"}<span>${repsHead}${sideHead}</span><span>HECHA</span></div>${Array.from({length:count},(_,si)=>{const z=savedSets[si]||{},cur=!z.done&&!Array.from({length:si},(_,k)=>!(savedSets[k]&&savedSets[k].done)).some(Boolean);const unit=lm.kind==="time"?"seg":"reps",u=hist.ultima[si];return `<div class="set-row${cur?" cur":""}${noKg?" set-nokg":""}"${u?` data-ukg="${noKg?"":esc(u.kg)}" data-ureps="${esc(u.reps)}"`:""}><b>${String(si+1).padStart(2,"0")}</b>${noKg?"":`<input inputmode="decimal" type="number" min="0" step="0.5" data-set="${key}" data-si="${si}" data-field="kg" data-kind="${lm.kind}" data-side="${lm.perSide}" value="${esc(z.kg||"")}" placeholder="${u&&u.kg?esc(u.kg):"kg"}" aria-label="${esc(label)}, serie ${si+1}, peso (opcional)"><i class="set-x" aria-hidden="true">×</i>`}<input inputmode="numeric" type="number" min="0" step="1" data-set="${key}" data-si="${si}" data-field="reps" data-kind="${lm.kind}" data-side="${lm.perSide}" value="${esc(z.reps||"")}" placeholder="${u&&u.reps?esc(u.reps):unit}" aria-label="${esc(label)}, serie ${si+1}, ${lm.kind==="time"?"segundos":"repeticiones"}${lm.perSide?" por "+lm.perSide:""}"><button class="set-done ${z.done?"on":""}" data-act="setdone" data-set-done="${key}" data-si="${si}" data-kind="${lm.kind}" data-side="${lm.perSide}" aria-pressed="${!!z.done}" aria-label="Serie ${si+1} hecha">${ICK}</button></div>`}).join("")}<details class="tech" data-tech="${s.r}|${j}|${casa?"home":"gym"}"><summary class="tech-sum-hidden">Ver técnica</summary><div class="tech-body"><div class="tech-media"><p class="small">Buscando la demostración…</p></div><div class="tech-text"><b>${esc(label)}</b><p class="small">${esc(pres)}${s.half?" · mitad de las series":""}</p></div><button type="button" class="tech-muscles-btn" data-act="atlas" data-r="${esc(s.r)}" data-slot="${j+1}" data-ctx="${casa?"home":"gym"}" data-label="${esc(label)}">Músculos trabajados · Ver en el atlas ›</button></div></details></details>`;
    }).join("");
  }
  /** Filtro por músculo: solo los grupos de esta sesión. Esconde filas, no toca lo cargado. */
  function filtroMusculos(r, mode){
    const hay = new Set(R[r].map((_, j) => grupoPrincipal(r, mode === "casa" ? "casa" : "gym", j)).filter(Boolean)); if (hay.size < 2) return "";
    return `<div class="tr-mus" role="group" aria-label="Ver ejercicios por músculo"><button type="button" data-grupo="" aria-pressed="true"><i aria-hidden="true">${R[r].length}</i>Todos</button>${Object.keys(GRUPOS).filter(g => hay.has(g)).map(g => `<button type="button" data-grupo="${g}" aria-pressed="false"><img src="assets/musculos/${g}.webp" alt="" width="60" height="60">${GRUPOS[g]}</button>`).join("")}</div>`;
  }
  $("#s-body").addEventListener("click", e => {
    const b = e.target.closest(".tr-mus button"); if (!b) return;
    b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    $$("#s-body .exr-fold").forEach(f => { f.hidden = !!b.dataset.grupo && f.dataset.grupo !== b.dataset.grupo; });
  });
  /* ---------- Entrenar: solo la rutina ---------- */
  function openTraining(n, i){
    if (i === undefined) ({n, i} = pickTraining(n));
    openW = n; const w = W(n), s = slots(n)[i], rs = routineSlots(n);
    const {saved, mode} = sessionMode(n,i);
    const modeLabel = saved ? (saved === "casa" ? "Casa" : "Gimnasio") : (mode === "casa" ? "Casa" : "Gimnasio");
    const pos = rs.findIndex(x => x.i === i) + 1;
    const loads = loadsOf(s.r, n, i), need = needLoads(s.r), doneSets = sessionDoneSets(n, i);
    let h = `<div class="tr-switch" role="tablist" aria-label="Cambiar de rutina">${rs.map((x,k) => `<button role="tab" data-act="pick" data-i="${x.i}" aria-selected="${x.i===i}" class="${x.i===i?"on":""} ${w.s[x.i]?"done":""}">${w.s[x.i]?"✓ ":""}${x.opt?"Extra":"Sesión " + (k+1)}<small>${esc(x.t.replace(" · mitad de las series",""))}</small></button>`).join("")}</div>`;
    h += weekLock(n, true);
    h += `<div class="ses tr-ses open" data-i="${i}" data-mode="${mode}" data-editable="${canTrain(n,i)?1:0}"><div class="tr-meta"><span>${esc(s.d)} · ${modeLabel}${s.half?" · mitad de las series":""}<b class="tr-reloj" role="timer" aria-label="Tiempo de entreno" hidden></b></span>${selectorDia(n,i)}</div>${filtroMusculos(s.r, mode)}<div class="exl">${exerciseRows(n,i)}</div></div>`;
    h += `<p class="tr-auto-status${w.s[i]?" ok":""}" id="tr-auto-status">${w.s[i] ? "Sesión completada automáticamente ✓" : `Se marca hecha al cargar ${need} ejercicios (${loads}/${need})`}</p>`;
    h += `<div class="blk tr-notes"${doneSets || loads || w.s[i] || S.sn[sessionNoteKey(n,i)] ? "" : " hidden"}><h4>Notas de la sesión</h4><textarea data-sn="${sessionNoteKey(n,i)}" placeholder="Cómo te sentiste, molestias, ajustes de técnica...">${esc(S.sn[sessionNoteKey(n,i)]||"")}</textarea><p class="small tr-note-hint">Se guardan solo en este celular.</p></div>`;
    h += `<div class="tr-done"><button type="button" class="btn ghost tr-share" data-act="share" data-i="${i}"${doneSets > 0 ? "" : " hidden"}><svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Compartir mi entrenamiento</button></div>`;
    if (canTrain(n,i)) h += `<button type="button" class="btn tr-start">Empezar</button>`;
    showSheet("train", (s.opt ? "Extra" : "Sesión " + pos) + " · " + s.t.replace(" · mitad de las series",""), "Semana " + n + " · " + weekRange(n), h);
    paintThumbs($("#s-body")); correrReloj();
    // Lo que ya estaba cargado se marca, pero no se vuelve a festejar.
    $$("#s-body .exr-fold").forEach(f => { marcarRecord(f); f.querySelectorAll(".set-row.re").forEach(x => festejarRecord(x, true)); });
    $$(".nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "semana"));
  }
  /* ---------- Un día: pasos y comida, nada más ---------- */
  function openDay(n, i){
    openW = n;
    const dd = new Date(weekStart(n).getTime() + i*864e5), t = todaySlot(), isToday = !!t && t.n === n && t.i === i;
    const date = dd.toLocaleDateString("es-AR", {weekday:"long", day:"numeric", month:"long"}).replace(",", "");
    showSheet("day", isToday ? "Tu día" : date.charAt(0).toUpperCase() + date.slice(1), isToday ? date : "Semana " + n,
      `<div class="dayed" id="dayed"></div><button type="button" class="day-week" data-act="week">Ver toda la semana ›</button><div class="dy-fijo"><button type="button" class="btn day-ok" data-act="close-day">Listo</button></div>`);
    dayEditor(i, false);
  }
  /* ---------- Reto: ficha semanal ---------- */
  // Solo la última semana informada por el ranking. No estimar puntos con el porcentaje local.
  let puntosSemana = null;
  function resumenSemana(n) {
    const w = S.w[n], dias = n === 13 ? 6 : 7;
    const entrenados = routineSlots(n).filter(slot => w?.s?.[slot.i]).length;
    const pasos = (w?.p || []).slice(0,dias).reduce((s,v) => s + Number(v || 0),0);
    const puntos = S.rankingConsent && puntosSemana?.n === n ? puntosSemana.total : null;
    return `<div><dt>Días entrenados</dt><dd>${entrenados}</dd></div>
      <div><dt>Pasos</dt><dd>${nf(pasos)}</dd></div>
      ${Number.isInteger(puntos) ? `<div><dt>Puntos</dt><dd>${nf(puntos)}</dd></div>` : ""}`;
  }
  function listaRequisitos(n) {
    // Una semana cerrada ya no admite entrenos ni hábitos. El check-in y el control sí se pueden completar.
    const cerrada = weekState(n) === "closed";
    return requisitosSemana(n).map(({texto,hecho,accion,vence}) =>
      `<li><span>${texto}</span>${hecho ? '<b>Hecho</b>' : READ_ONLY || (cerrada && vence) ? `<span>${cerrada || ENDED ? "No completado" : "Pendiente"}</span>` :
        `<button type="button" ${accion} aria-label="Pendiente. Ver ${texto}">Pendiente <span aria-hidden="true">›</span></button>`}</li>`
    ).join("");
  }
  function verJefe(n){
    openW = n;
    const fase = FASES.find(f=>f.semanas.at(-1)===n);
    const c = currentWeek(), vencido = faseSuperada(fase,c), media = promedioFase(fase), abierta = !vencido && !READ_ONLY && c.n <= n, ultima = weekPct(n), yaEmpezo = !c.before && c.n >= fase.semanas[0];
    const reto = vencido ? "Vencido · Alcanzaste el 80 % de promedio de fase."
      : abierta ? "Promediá un 80 % o más en la fase." : "La meta era promediar al menos un 80 % en la fase.";
    const req = (hecho, texto, va) => `<li class="${hecho ? "ok" : ""}"><span>${texto}</span><b>${va}</b></li>`;
    const k = abierta && yaEmpezo ? pickTraining(c.n) : null;
    showSheet("jefe", "Semana " + n, "Promedio de fase",
      `<div class="cam-ficha cam-desafio">${detalleJefe(n,reto).replace(/^<img[^>]*>/, poseJefe(n, vencido, quienVa())).replace("<p>", '<p class="cam-voz" aria-live="polite">')}</div>
      ${vencido || abierta ? barraVida(vidaJefe(media, vencido), JEFES[n].nombre) : ""}
      ${abierta ? `<h4 class="cam-h">Para derrotarlo</h4><ul class="cam-req">${req(media >= 80, "Promedio de la fase: 80 % o más", `${media} %`)}${fase.semanas.length > 1 ? req(ultima >= 80, `Semana ${n}: 80 % o más. Si no, se define cuando termina`, `${ultima} %`) : ""}</ul>
      <p class="cam-nota">Cada entreno, los hábitos y los controles le sacan vida.${yaEmpezo ? "" : " Se activa cuando empiece la fase."}</p>` : ""}
      <h4 class="cam-h">${vencido ? "Lo que ganaste" : "Si le ganás"}</h4><div class="cam-gana"><img src="assets/logros/trofeo-${JEFES[n].nivel}.webp" alt=""><p><b>Trofeo ${JEFES[n].nombre}</b>${n < 12 ? `También la insignia Fase ${fase.n}. Quedan en tus logros.` : "Queda en tus logros."}</p></div>
      ${k ? `<button type="button" class="btn" data-act="entrenar-hoy" data-i="${k.i}" data-n="${k.n}">Ir a entrenar</button>` : ""}
      <button type="button" class="btn${k ? " ghost" : ""}" data-act="week">Ver semana ${n}</button>`);
    const jefe = $("#s-body .cam-pose"); jefe.onclick = () => { const voz = JEFES[n].voz; tocarJefe(jefe); $("#s-body .cam-voz").textContent = `«${fraseDe(voz, vencido)}»`; vibrar(PERSONAJES[voz].vibra); void sonarEfecto(voz); }; tocarJefe(jefe);
  }
  /** Los entrenos de la semana con su día, y cuánto le sacó esta semana al jefe de la fase. */
  function semanaDias(n){
    const w = W(n), hoy = todaySlot(), fase = FASES.find(f => f.semanas.includes(n)), jefe = JEFES[fase.semanas.at(-1)], quita = Math.round(weekPct(n) / fase.semanas.length / 80 * 100);
    const main = routineSlots(n).filter(s => !s.opt), hechos = main.filter(s => w.s[s.i]).length, plan = planDeSemana(n);
    return `<section class="cam-dias" aria-label="Entrenos de la semana"><h4 class="cam-h">Entrenos <small>${hechos} de ${main.length}</small></h4><div>${main.map((s, k) => {
      const ok = !!w.s[s.i], es = !ok && hoy?.n === n && hoy.i === plan[k];
      return `<button type="button" data-act="train" data-i="${s.i}" class="${ok ? "ok" : es ? "hoy" : ""}">${esc(s.d.slice(0, 3))}<small>${ok ? "Hecho" : es ? "Hoy" : "Pendiente"}</small></button>`; }).join("")}</div>
      ${quita > 0 && !faseSuperada(fase, currentWeek()) ? `<p class="cam-golpe">Esta semana le sacaste <b>${quita} %</b> de vida a ${jefe.nombre}.</p>` : ""}</section>`;
  }
  function openWeek(n){
    const resumen = weekState(n) === "fut" ? "" : `<dl class="cam-resumen"></dl>
      <section class="cam-requisitos"><h4>Qué suma al avance</h4><ul></ul></section>`;
    if (READ_ONLY) {
      openW = n;
      showSheet("week", "Semana " + n, weekRange(n), resumen);
      return;
    }
    openW = n; const w = W(n), p = phaseOf(n), pick = pickTraining(n), pk = pick.n === n ? pick.i : routineSlots(n)[0].i;
    let h = `<button class="btn tr-go" data-act="train" data-i="${pk}"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Ir a la rutina</button>${weekState(n) === "fut" ? "" : semanaDias(n)}`;
    h += `<div class="wk-links"><button data-act="jump" data-to="wk-habits">Hábitos</button><button data-act="jump" data-to="wk-steps">Pasos</button><button data-act="jump" data-to="wk-ci">Check-in</button>${CONTROL[n]?`<button data-act="control" class="${ctDone(n)?"ok":""}">Control ${CONTROL[n].toLowerCase()}</button>`:""}</div>`;
    h += weekLock(n, false);
    h += '<div class="blk"><h4>Rutinas de la semana</h4><div class="wk-routines">';
    routineSlots(n).forEach((s,k) => {
      const loads = loadsOf(s.r,n,s.i), st = w.s[s.i] ? "Hecha ✓" : loads ? "En curso · " + loads + (loads === 1 ? " carga" : " cargas") : s.opt ? "Opcional" : "Pendiente";
      h += `<button class="wk-r ${w.s[s.i]?"done":loads?"part":""}" data-act="train" data-i="${s.i}"><span><b>${s.opt?"Extra":"Sesión " + (k+1)} · ${esc(s.t)}</b><small>${esc(s.d)}</small></span><em>${st}</em></button>`;
    });
    h += '</div></div>';
    const hp = Math.min(3, p), meta = PASOS[p-1], ws8 = weekState(n);
    h += `<div class="blk" id="wk-habits"><h4>Hábito de la fase</h4><p class="habit"><b>${HABITS.slice(0,hp).join(" ")}</b><br>Meta: ${nf(meta)} pasos por día (cuenta con pasos + comida, 5 de 7 días).</p>
    <div class="days" id="wk-steps">${["L","M","M","J","V","S","D"].map((d,i)=>{ const st = dayState(n,i), ok = dayOk(w,i,n), has = w.p[i] > 0 || w.h[i];
      return `<button class="day ${ok?"on":has?"part":""} ${st==="open"?"open":""} ${st!=="open"&&!has?"lock":""}" data-act="day" data-i="${i}" aria-label="Día ${i+1}">${d}<small>${w.p[i]>0?(w.p[i]>=1000?(w.p[i]/1000).toFixed(1).replace(".0","").replace(".",",")+"k":w.p[i]):"–"}</small></button>`; }).join("")}</div>
    <div class="dayed" id="dayed" hidden></div>
    <p class="rule"><svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg><span>Solo se puede cargar hoy y ayer.</span></p>
    ${manualStepScreenshotMarkup({ weekNumber: n, weekStateValue: ws8, hasNativeSensor: !!nativeStepCounter(), hasScreenshot: !!(S.sc && S.sc[`sc-${n}`]), weekSteps: w.p, readOnly: READ_ONLY })}</div>`;
    h += '<div class="blk" id="wk-ci"><h4>Seguimiento</h4>';
    h += `<div class="line"><button class="chk ${w.ci?"on":""}" data-act="ci" aria-label="Marcar check-in hecho">${ICK}</button><div class="lbl"><b>Check-in del domingo</b><span>Se marca al mandarle tu semana a Leandro.</span></div></div>`;
    h += `<button class="btn ghost" data-act="send" style="width:100%;margin-top:4px"><svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Mandar mi semana a Leandro</button><p class="small">Peso, medidas y fotos: Progreso → Resumen.</p></div>`;
    h += `<details class="blk wk-notas"><summary><span>Notas de la semana</span><small class="no">Agregar</small><small class="si">Tenés una nota</small></summary><textarea data-act="nt" aria-label="Notas de la semana" placeholder="Cómo te sentiste, qué te costó, qué querés preguntar...">${esc(w.nt||"")}</textarea></details>`;
    showSheet("week", "Semana " + n, weekRange(n), resumen + h);
  }
  /* ---------- Evolución → Controles: ficha del día 1, 30, 60 o 90 ---------- */
  // Todo el control a la vista: lo que falta se marca en rojo y lo cargado queda tildado.
  const CTL_CORTO = {flex:"Flexiones", sent:"Sentadillas 60 s", pla:"Plancha", gob:"Goblet", gkg:"Peso del goblet"};
  function controlForm(n){
    if (!ctOpen(n)) return `<div class="blk" id="ctl-blk"><div class="lockmsg">${LOCK_SVG}<span>Se habilita el ${fmt(ctFrom(n))}. Acá vas a cargar tu peso, cintura, cadera, pruebas de fuerza y 3 fotos (frente, perfil y espalda).</span></div></div>`;
    const c = C(n), prev = [1,5,9].filter(k => k < n && S.c[k]).pop();
    const fld = t => { const pv = prev && S.c[prev][t[0]]; return `<div class="fld"><label for="ct-${t[0]}">${CTL_CORTO[t[0]] || t[1]}</label><span class="ct-in"><input id="ct-${t[0]}" inputmode="decimal" autocomplete="off" data-c="${t[0]}" value="${esc(c[t[0]]||"")}" aria-label="${t[1]} en ${t[2]}"><i>${t[2]}</i></span>${pv ? `<small class="ct-antes">Antes: ${esc(pv)}</small>` : ""}</div>`; };
    const part = (k, title, body, ayuda) => `<section class="ct-part" data-part="${k}"><header><b>${title}</b><span></span></header>${body}<p class="small">${ayuda}</p></section>`;
    const partes = [
      part(0, "Cuerpo", `<div class="cgrid">${needT().slice(0,3).map(fld).join("")}</div>`, "Cintura a la altura del ombligo, sin apretar la cinta."),
      part(1, "Pruebas de fuerza", `<div class="cgrid">${needT().slice(3).map(fld).join("")}</div>`, "Siempre con el mismo peso y la misma técnica."),
      part(2, "Fotos", `<div class="pics">${POSES.map(q => `<label class="pic" data-pk="c${n}-${q[0]}"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>${q[1]}</span><input type="file" accept="image/jpeg,image/png,image/webp" data-ph="c${n}-${q[0]}"></label>`).join("")}</div>`, "Misma luz y misma ropa. Quedan solo en este celular.")];
    // Al abrir, lo que falta va primero.
    const hechas = ctParts(n).map(q => q.done === q.total), orden = [0,1,2].sort((a, b) => hechas[a] - hechas[b]);
    return `<div class="blk" id="ctl-blk">
        <p class="cst" id="cst" role="status"></p><div class="ct-bar" aria-hidden="true"><i id="ct-fill"></i></div>
        ${orden.map(k => partes[k]).join("")}
        <p class="small ct-guarda">Se guarda solo a medida que escribís. Para que Leandro vea tus fotos, usá «Mandar mi semana a Leandro» y adjuntalas.</p></div>`;
  }
  function ctParts(n){
    const c = S.c[n] || {}, f = S.f[n] || {}, need = needT(), has = list => list.filter(t => +c[t[0]] > 0).length;
    return [{done:has(need.slice(0,3)), total:3}, {done:has(need.slice(3)), total:need.length - 3}, {done:POSES.filter(q => f[q[0]]).length, total:POSES.length}];
  }
  function paintControl(){
    const el = $("#cst"); if (!el) return;
    const parts = ctParts(openW), done = parts.reduce((a,q) => a + q.done, 0), total = parts.reduce((a,q) => a + q.total, 0);
    el.classList.toggle("ok", done === total); el.textContent = done === total ? "Control completo ✓" : `${ctFalta(openW)} · ${done} de ${total} datos cargados`;
    $("#ct-fill").style.transform = `scaleX(${done / total})`;
    $$("#s-body .ct-part").forEach(d => { const q = parts[+d.dataset.part], ok = q.done === q.total; d.classList.toggle("ok", ok); d.querySelector("header span").textContent = ok ? "Listo ✓" : `Falta ${q.total - q.done}`; });
    $$("#s-body .ct-part .fld").forEach(f => f.classList.toggle("falta", !(parseFloat(String(f.querySelector("input").value).replace(",", ".")) > 0)));
    $$("#s-body .ct-part .pic").forEach(p => p.classList.toggle("falta", !S.f[openW]?.[p.dataset.pk.split("-")[1]]));
  }
  function openControl(k){
    openW = k; const w = W(k);
    let h = controlForm(k);
    if (k === 13) h += `<div class="blk"><h4>Cierre del reto</h4><button class="tg" data-act="ses" data-i="2"><span class="chk ${w.s[2]?"on":""}">${ICK}</span><span>Control final hecho · pruebas, fotos y medidas</span></button><p class="small">Se marca cuando el control del día 90 está completo.</p></div>`;
    showSheet("control", "Control " + CONTROL[k].toLowerCase(), "Progreso · Semana " + k, h);
    paintControl();
    if(STAGING&&!accountBackup?.view().on&&ctOpen(k)&&typeof rankingClient?.getAssessment==="function")mountAssessmentSync(k);
  }
  let techniqueP = null, framesP = null, techRaf = 0;
  const techAnims = new Set();
  /* Fotogramas ELESFIT (piloto). Cada clip muestra un ejercicio exacto del inventario.
     Tiempos por cuadro: 4 cuadros = 01→02→03→04→03→02 a 320/180/180/340/180/180 ms (1,38 s);
     2 cuadros = 320/340 ms; un clip puede traer su propia secuencia (dead bug: 7 cuadros, 2,76 s). */
  const TECH_SEQ = {1: [[1,1000]], 2: [[1,320],[2,340]], 4: [[1,320],[2,180],[3,180],[4,340],[3,180],[2,180]]};
  function clipSeq(c){
    const n = c.frames.length;
    const raw = Array.isArray(c.seq) ? c.seq : (TECH_SEQ[n] || []).map(([k, ms]) => [c.frames[k - 1], ms]);
    if (!raw.length || !raw.every(x => Array.isArray(x) && c.frames.includes(x[0]) && Number.isInteger(x[1]) && x[1] >= 40 && x[1] <= 3000)) return null;
    return raw.map(([f, ms]) => [c.frames.indexOf(f), ms]);
  }
  async function techFrames(context, label, demos){
    if (!demos || !demos.length) return "";
    try {
      framesP = framesP || fetch("data/exercise-frames-pilot.json", {credentials:"same-origin"}).then(x => { if (!x.ok) throw new Error("frames"); return x.json(); });
      const d = await framesP, ids = d && d.version === 2 && d.exercises && d.exercises[context + "|" + label];
      if (!Array.isArray(ids)) return "";
      const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      // Solo clips del ejercicio exacto que la rutina asigna a esta posición.
      const named = new Map(demos.map(x => [x.id, x.name]));
      const clips = ids.map(id => d.clips && d.clips[id]).filter(c => c && named.has(c.exerciseId) && SLUG.test(c.slug) && Array.isArray(c.frames) && c.frames.length && c.frames.length <= 7 && new Set(c.frames).size === c.frames.length && c.frames.every(f => Number.isInteger(f) && f >= 1 && f <= 7) && clipSeq(c));
      return clips.map(c => {
        const title = demos.length > 1 ? named.get(c.exerciseId) : "";
        return `<figure class="tech-fig tech-anim${c.frames.length === 1 ? " still" : ""}" data-ex="${esc(c.exerciseId)}" data-seq="${clipSeq(c).map(x => x.join(":")).join(",")}"><button type="button" class="ta-stage" ${c.frames.length === 1 ? "disabled " : ""}aria-label="${c.frames.length === 1 ? "Posición para sostener" : "Pausar o seguir la animación"}${title ? ": " + esc(title) : ""}">${c.frames.map(f => `<img src="../assets/v/ejercicios/${c.slug}/f${f}.webp" alt="" loading="lazy" decoding="async">`).join("")}<i class="ta-st" aria-hidden="true"></i></button>${title ? `<figcaption class="small"><b>${esc(title)}</b></figcaption>` : ""}</figure>`;
      }).join("");
    } catch (e) { framesP = null; return ""; }
  }
  // Miniatura de cada ejercicio: primer fotograma aprobado del clip exacto (solo visual).
  async function paintThumbs(root){
    if (!root) return;
    const dets = [...root.querySelectorAll(".exr-fold details.tech[data-tech]")]; if (!dets.length) return;
    try {
      techniqueP = techniqueP || import("./data/exercise-technique.js").then(async m => ({m, index: await m.loadTechnique(undefined, undefined, {pilot: TECHNIQUE_PILOT})}));
      framesP = framesP || fetch("data/exercise-frames-pilot.json", {credentials:"same-origin"}).then(x => { if (!x.ok) throw new Error("frames"); return x.json(); });
      const [{index: tech}, d] = await Promise.all([techniqueP, framesP]);
      if (!d || d.version !== 2 || !d.exercises) return;
      const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
      dets.forEach(det => {
        if (!det.isConnected) return;
        const [r, j, context] = det.dataset.tech.split("|"), label = R[r][+j][context === "home" ? 1 : 0];
        const t = tech.techniqueFor({routine:r, slot:+j, context, label}), ids = d.exercises[context + "|" + label];
        if (!t || !Array.isArray(ids)) return;
        const named = new Set(t.demos.map(x => x.id));
        const c = ids.map(id => d.clips && d.clips[id]).find(c => c && named.has(c.exerciseId) && SLUG.test(c.slug) && Array.isArray(c.frames) && Number.isInteger(c.frames[0]) && c.frames[0] >= 1 && c.frames[0] <= 7);
        const n = c && det.closest(".exr-fold").querySelector(".exf-n");
        if (!n || n.querySelector(".exf-th")) return;
        n.classList.add("has-th");
        n.insertAdjacentHTML("afterbegin", `<img class="exf-th" src="../assets/v/ejercicios/${c.slug}/f${c.frames[0]}.webp" alt="" loading="lazy" decoding="async">`);
      });
    } catch (e) { /* sin miniatura: queda el número */ }
  }
  function showTechFrame(f, k){
    f._k = k; const i = f._seq[k][0];
    f.querySelectorAll("img").forEach((im, j) => im.classList.toggle("on", j === i));
  }
  // Precarga y decodifica todos los cuadros antes de mostrar y arrancar: sin parpadeos.
  function prepTechAnims(root){
    root.querySelectorAll(".tech-anim:not([data-prep])").forEach(f => {
      f.dataset.prep = "1";
      f._seq = f.dataset.seq.split(",").map(x => x.split(":").map(Number));
      Promise.all([...f.querySelectorAll("img")].map(im => im.decode().catch(() => {}))).then(() => {
        if (!f.isConnected) return;
        showTechFrame(f, 0); f._next = null; f.dataset.ready = "1"; techAnims.add(f); runTechAnims();
      });
    });
  }
  function techLoop(now){
    techRaf = 0;
    for (const f of techAnims) {
      if (!f.isConnected || disposed) { techAnims.delete(f); continue; }
      const det = f.closest("details.tech");
      if (f.classList.contains("paused") || !det || !det.open || !f.offsetParent || document.visibilityState !== "visible") { f._next = null; continue; }
      if (f._next == null) { f._next = now + f._seq[f._k][1]; continue; }
      if (now < f._next) continue;
      const k = (f._k + 1) % f._seq.length; showTechFrame(f, k);
      f._next += f._seq[k][1];
      if (now - f._next > 500) f._next = now + f._seq[k][1]; // tras un corte largo no recupera cuadros de golpe
    }
    if (techAnims.size) techRaf = requestAnimationFrame(techLoop);
  }
  function runTechAnims(){ if (!techRaf && techAnims.size) techRaf = requestAnimationFrame(techLoop); }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest(".ta-stage"); if (!b) return;
    const f = b.closest(".tech-anim"); if (!f || !f.dataset.ready) return;
    // Abrir «Ver técnica» es un pedido explícito: se reproduce sola, y un toque pausa o sigue.
    f.classList.toggle("paused"); f._next = null; runTechAnims();
  });
  document.addEventListener("toggle", e => { if (e.target.matches && e.target.matches("details.tech") && e.target.open) runTechAnims(); }, true);
  document.addEventListener("visibilitychange", runTechAnims);
  async function paintTechnique(det){
    if (det.dataset.done) return; det.dataset.done = "1";
    const box = det.querySelector(".tech-media"), text = det.querySelector(".tech-text");
    const [r, j, context] = det.dataset.tech.split("|"), label = R[r][+j][context === "home" ? 1 : 0];
    const none = '<p class="small">Todavía no hay video ni animación aprobada por ELESFIT para esta variante exacta. La rutina funciona igual.</p>';
    let mod, tech;
    try {
      techniqueP = techniqueP || import("./data/exercise-technique.js").then(async m => ({m, index: await m.loadTechnique(undefined, undefined, {pilot: TECHNIQUE_PILOT})}));
      ({m: mod, index: tech} = await techniqueP);
    } catch (e) { techniqueP = null; if (det.isConnected) box.innerHTML = '<p class="small">No pudimos cargar la demostración. La indicación escrita y tus registros siguen disponibles.</p>'; return; }
    if (!det.isConnected) return;
    const t = tech.techniqueFor({routine:r, slot:+j, context, label});
    if (!t) { box.innerHTML = none; return; }
    const anim = await techFrames(context, label, t.demos); if (!det.isConnected) return;
    const written = t.demos.filter(d => d.text);
    text.insertAdjacentHTML("beforeend", `<ul class="tech-demos">${t.demos.map(d => `<li><b>${esc(d.name)}</b> · ${esc(d.equipment)}</li>`).join("")}</ul>` + (written.length ? written.map(d => `<div class="tech-steps"><small>Pasos · ${esc(d.name)}</small><ol>${d.text.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>`).join("") : ""));
    const withMedia = t.demos.filter(d => d.media);
    if (!withMedia.length) { box.innerHTML = anim || none; prepTechAnims(box); return; }
    box.innerHTML = anim + withMedia.map(d => `<figure class="tech-fig"><video class="tech-video" aria-label="Demostración: ${esc(d.name)}"></video><figcaption class="small">${d.media.pilot ? "Demostración piloto · " : ""}${esc(d.name)} · ${esc(d.equipment)}</figcaption></figure>`).join("") + (withMedia.length < t.demos.length ? `<p class="small">Sin video aprobado: ${t.demos.filter(d => !d.media).map(d => esc(d.name)).join(", ")}.</p>` : "");
    box.querySelectorAll("video").forEach((v, k) => {
      v.addEventListener("error", () => { const f = v.closest("figure"); if (f) f.innerHTML = `<p class="small">El video de ${esc(withMedia[k].name)} no se pudo reproducir. Seguí con la indicación escrita.</p>`; }, {once:true});
      try { mod.mountTechniqueVideo(v, withMedia[k].media); } catch (e) { v.dispatchEvent(new Event("error")); }
    });
    prepTechAnims(box);
  }

  function mountAssessmentSync(week){
    const day={1:1,5:30,9:60,13:90}[week];
    $("#ctl-blk").insertAdjacentHTML("beforeend",'<div class="cform" id="assessment-account"><h5>Respaldo privado del control</h5><p class="small">Guardá tus medidas y pruebas en tu cuenta sin subir fotos.</p><label><input type="checkbox" id="assessment-consent"> Autorizo guardar este control en mi cuenta.</label><button type="button" class="btn" id="assessment-save">Guardar control en mi cuenta</button><button type="button" class="btn ghost" id="assessment-load">Recuperar control</button><p role="status" class="small" id="assessment-status"></p></div>');
    const panel=$("#assessment-account"),load=$("#assessment-load"),persist=$("#assessment-save"),status=$("#assessment-status"),consent=$("#assessment-consent");
    consent.disabled=READ_ONLY;persist.disabled=READ_ONLY;let revision,working=false;
    const current=()=>!disposed&&isCurrentSession()&&openW===week&&panel.isConnected&&$("#sheet").classList.contains("on");
    const snapshot=()=>({modality:S.lugar,metrics:Object.fromEntries(needT().filter(t=>Object.hasOwn(C(week),t[0])&&C(week)[t[0]]!=="").map(t=>[t[0],String(C(week)[t[0]])]))});
    const run=async action=>{
      if(!current()||working)return;if(action==="save"&&(READ_ONLY||!consent.checked)){status.textContent="Autorizá primero el guardado privado.";return;}
      const data=snapshot(),unchanged=()=>JSON.stringify(snapshot())===JSON.stringify(data);working=true;load.disabled=true;persist.disabled=true;
      try{
        if(action==="load"||revision===undefined){const remote=await rankingClient.getAssessment(day,uid);if(!current())return;
          if(!unchanged()){status.textContent="El control local cambió. Volvé a consultar.";return;}
          if(action==="load"){
            if(remote.data===null){revision=null;status.textContent="No hay un control guardado en tu cuenta.";return;}
            if(remote.data.modality!==data.modality){status.textContent="El control remoto corresponde a otra modalidad. Conservamos ambas copias; consultá al entrenador.";return;}
            if(!remote.data.metrics||Object.keys(remote.data.metrics).some(k=>!needT().some(t=>t[0]===k)))throw Error("Invalid assessment");
            if(!confirm("Recuperar este control? Las fotos y los demás controles se conservan."))return;
            const c=C(week);for(const t of needT()){const k=t[0];if(Object.hasOwn(remote.data.metrics,k))c[k]=remote.data.metrics[k];else delete c[k];const field=panel.parentElement.querySelector(`[data-c="${k}"]`);if(field)field.value=c[k]??"";}
            if(!READ_ONLY)save();revision=remote.revision;ctStatus();status.textContent="Control recuperado de tu cuenta.";return;
          }
          if(remote.data!==null){status.textContent="Ya hay un control guardado. Recuperalo antes de actualizarlo.";return;}revision=null;
        }
        if(!current()||!consent.checked||!unchanged())return;
        const saved=await rankingClient.saveAssessment(day,uid,{data,revision,shareConsent:true});if(!current())return;
        if(!saved.data||saved.data.modality!==data.modality||!saved.data.metrics||Object.keys(saved.data.metrics).length!==Object.keys(data.metrics).length||Object.entries(data.metrics).some(([k,v])=>saved.data.metrics[k]!==String(Number(v))))throw Error("Assessment not confirmed");revision=saved.revision;status.textContent=unchanged()?"Control privado guardado en tu cuenta.":"Control guardado; hay cambios locales nuevos.";
      }catch(error){if(current()){if(error?.status===409)revision=undefined;status.textContent=error?.status===409?"La versión remota cambió. Recuperá el control antes de guardar.":"No pudimos confirmar el respaldo. Tus datos locales se conservan.";}}
      finally{working=false;if(current()){load.disabled=false;persist.disabled=READ_ONLY;}}
    };
    load.onclick=()=>void run("load");persist.onclick=()=>void run("save");
  }
  function updSheet(){
    const fase = $("#sheet").dataset.mode === "jefe" && FASES.find(f=>f.semanas.at(-1)===openW);
    const v = fase ? Math.floor(fase.semanas.reduce((total,n)=>total+weekPct(n),0)/fase.semanas.length) : weekPct(openW);
    const e = $("#s-pct");
    e.textContent = v + "%"; e.style.setProperty("--p", v);
    const resumen = $("#s-body .cam-resumen");
    if (resumen) {
      resumen.innerHTML = resumenSemana(openW);
      $("#s-body .cam-requisitos ul").innerHTML = listaRequisitos(openW);
    }
  }
  function closeSheet(fromPop){ if (!$("#sheet").classList.contains("on")) return; stopPedometer(false); $("#sheet").classList.remove("on"); $("#sbg").classList.remove("on"); renderHome(); if (viewNow === "reto" && retoTab === "mapa") renderPath(currentWeek()); if (!fromPop && history.state && history.state.sheet) { popping = true; history.back(); } }
  $("#s-body").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    if (b.dataset.act === "week") { openWeek(openW); return; }
    const w = W(openW), a = b.dataset.act, before = medals().filter(m=>m.on).length, wpBefore = weekPct(openW);
    if (a === "pick" || a === "train") { openTraining(openW, +b.dataset.i); return; }
    if (a === "control") { openControl(openW); return; }
    if (a === "entrenar-hoy") { openTraining(+b.dataset.n, +b.dataset.i); return; }
    if (a === "close-day") { closeSheet(); return; }
    if (a === "dificil") {
      const d = diaDificil(); if (!d || d.n !== openW) return;
      w.dificil = [0,0,0,0,0,0,0]; if (!d.hecho) w.dificil[d.i] = 1;
      closeSheet(); save(); renderHome(); if (!d.hecho) { vib(); sonar("rafi-animo"); toast("Buenísimo. Hoy también cuenta"); }
      return;
    }
    if (a === "add-steps") { const inp = b.closest(".dayed").querySelector("[data-steps]"); inp.value = String(Math.min(99999, (Number(inp.value) || 0) + Number(b.dataset.n))); inp.dispatchEvent(new Event("input", {bubbles:true})); vib(); return; }
    if (a === "jump") { const el = document.getElementById(b.dataset.to); if (el) el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth", block:"start"}); return; }
    if (a === "send") { sendWeek(openW); return; }
    if (a === "play") { e.preventDefault(); e.stopPropagation(); const f = b.closest(".exr-fold"), t = f && f.querySelector("details.tech"); if (!f || !t) return; const willOpen = !(f.open && t.open); if (willOpen) { f.open = true; t.open = true; b.classList.add("on"); setTimeout(() => t.scrollIntoView({behavior:"smooth", block:"start"}), 60); } else { t.open = false; b.classList.remove("on"); } return; }
        if (a === "atlas") { atlasFrom = { routine: b.dataset.r, slot: Number(b.dataset.slot), context: b.dataset.ctx, label: b.dataset.label }; go("anatomia"); return; }
    if (a === "share") { shareWorkout(openW, +b.dataset.i); return; }
    if (a === "ses") {
      const i = +b.dataset.i, sl = slots(openW)[i], st = weekState(openW);
      if (!w.s[i]) {
        if (st === "fut") { toast("Esta semana todavía no empezó"); return; }
        if (st === "closed") { toast("Esta semana ya cerró"); return; }
        if (!sl.r && !ctDone(openW)) { toast("Completá primero el control del día 90"); return; }
        if (SESSION_RECORDS&&!sessionEditable(openW,i)) { toast("Esta sesión todavía no está disponible."); return; }
        if (sl.r && loadsOf(sl.r,openW,i) < needLoads(sl.r)) { const ses = $("#s-body .ses"); toast("Anotá al menos " + needLoads(sl.r) + " cargas para marcarlo"); const f = ses && [...ses.querySelectorAll("input")].find(x => !x.value); if (f) f.focus(); return; }
      }
      if (!w.s[i]) anotarDia(openW, i);
      w.s[i] = w.s[i]?0:1; (b.querySelector(".chk") || b).classList.toggle("on", !!w.s[i]); if (w.s[i]) { vib(); sonar("entreno"); }
      if (sheetMode() === "train") { const tab = $(`#s-body .tr-switch [data-i="${i}"]`); if (tab) { tab.classList.toggle("done", !!w.s[i]); tab.firstChild.textContent = (w.s[i] ? "✓ " : "") + tab.firstChild.textContent.replace(/^✓ /, ""); } }
    }
    if (a === "day") { dayEditor(+b.dataset.i); return; }
    if (a === "setdone" && b.dataset.setDone) { const slotIdx=Number(b.closest(".ses").dataset.i); if(!sessionEditable(openW,slotIdx)){toast(weekState(openW)==="closed"?"Esta semana ya cerró":"Esta sesión todavía no está disponible.");return;}const k=b.dataset.setDone,i=+b.dataset.si,row=b.closest(".set-row"); if(!S.sets[k]?.[i]){if(!row?.dataset.ureps&&!(i>0&&S.sets[k]?.[i-1]?.done)){sonar("error");toast(b.dataset.kind==="time"?"Completá los segundos":"Completá las repeticiones");return;}anotarDia(openW,slotIdx);if(SESSION_RECORDS)captureSessionModality(S,openW,slotIdx,b.closest(".ses").dataset.mode);} S.sets[k]=S.sets[k]||[]; S.sets[k][i]=S.sets[k][i]||{kg:"",reps:"",done:0}; const z=S.sets[k][i], lm={kind:b.dataset.kind||"load",perSide:b.dataset.side||""};
      // Serie vacía: el tick carga lo que se ve en gris (la última vez). Si hoy cambiaste la anterior, repite esa.
      const vieja=r=>r&&r.dataset.ureps?{kg:r.dataset.ukg||"",reps:r.dataset.ureps}:null, igual=(q,u)=>!!q&&!!u&&kilos(q.kg)===kilos(u.kg)&&+q.reps===+u.reps;
      if(!z.done&&!setIsComplete(lm,z)){const p=i>0?S.sets[k][i-1]:null,pr=row&&row.previousElementSibling,hoy=p&&p.done&&setIsComplete(lm,p)?p:null,u=vieja(row),usar=hoy&&!(u&&igual(hoy,vieja(pr)))?hoy:u;
        if(usar){if(!String(z.kg??"").trim())z.kg=String(usar.kg??"");z.reps=String(usar.reps??"");}}
      if(!z.done&&!setIsComplete(lm,z)){sonar("error");toast(lm.kind==="time"?"Completá los segundos":"Completá las repeticiones");return;}
      z.done=z.done?0:1; if(z.done){marcarHora(S,openW,slotIdx);correrReloj();sonar("serie");} b.classList.toggle("on",!!z.done); b.setAttribute("aria-pressed",String(!!z.done));
      if(z.done){b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop");b.addEventListener("animationend",()=>b.classList.remove("pop"),{once:true});vibrar(10);}
      if(row){const kgIn=row.querySelector('[data-field="kg"]'),repIn=row.querySelector('[data-field="reps"]');if(kgIn)kgIn.value=z.kg||"";if(repIn)repIn.value=z.reps||"";}
      if(z.done){const nr0=row&&row.nextElementSibling,nx=nr0&&vieja(nr0)&&igual(z,vieja(row))?null:prefillNextSet(S.sets[k],i);if(nx){S.sets[k][i+1]=nx;const nr=row&&row.nextElementSibling;if(nr&&nr.matches(".set-row")){const a2=nr.querySelector('[data-field="kg"]'),b2=nr.querySelector('[data-field="reps"]');if(a2)a2.value=nx.kg;if(b2)b2.value=nx.reps;row.classList.remove("cur");nr.classList.add("cur");}}}
      const first=S.sets[k].find(q=>q&&setIsComplete(lm,q));if(first)S.L[k]=setSummary(lm,first);
      const exFold=b.closest(".exr-fold"),allDone=[...document.querySelectorAll(".exr-fold .set-done")].every(x=>x.classList.contains("on"));
      // Cada serie hecha reinicia el descanso; se cierra al desmarcar o al terminar todas las series de la sesión.
      save(); foldHead(exFold, !!z.done); if(z.done)festejarRecord(row); syncAutoSession(openW, slotIdx); if(window.ElesfitRest){if(z.done&&!allDone)window.ElesfitRest.start();else window.ElesfitRest.stop();} return; }
    if (a === "step-start") { startPedometer(+b.dataset.i); return; }
    if (a === "step-stop") { stopPedometer(); if (S.stepAuto) { S.stepAuto = 0; save(); } paintHomeSteps(); return; }
    if (a === "food") { const i = +b.dataset.i;if(READ_ONLY||!isCurrentSession()||dayState(openW,i)!=="open")return;if(SESSION_RECORDS){w.habitRecorded??=w.h.map(Boolean);w.habitRecorded[i]=true;}w.h[i] = w.h[i]?0:1; b.querySelector(".chk").classList.toggle("on", !!w.h[i]); b.setAttribute("aria-pressed", String(!!w.h[i])); if (w.h[i]) { vib(); sonar("bien"); toast("¡Bien! Comidas del día marcadas", "logro"); } paintDays(); }
    if (a === "ci") { if (!w.ci) { toast("Se marca al tocar «Mandar mi semana a Leandro»"); return; } w.ci = 0; b.classList.remove("on"); }
    save(); updSheet();
    if (a === "ses" || a === "food") maybeCelebrateStreak();
    const after = medals().filter(m=>m.on).length;
    if (after === before && weekPct(openW) === 100 && wpBefore < 100) { confetti(); toast("¡Semana " + openW + " completa!"); }
  });
  $("#s-body").addEventListener("input", e => {
    const t = e.target;
    if(t.dataset.set&&!sessionEditable(openW,Number(t.closest(".ses").dataset.i))){t.value=S.sets[t.dataset.set]?.[Number(t.dataset.si)]?.[t.dataset.field]??"";return;}
    if (t.dataset.l !== undefined) { const v = t.value.trim(); if (v) S.L[t.dataset.l] = v; else delete S.L[t.dataset.l]; save(); }
    if (t.dataset.set) { const session=t.closest(".ses"), slotIdx=Number(session.dataset.i), k=t.dataset.set, i=+t.dataset.si, f=t.dataset.field;if(SESSION_RECORDS&&t.value===""&&!S.sets[k]?.[i])return;if(t.value!=="")anotarDia(openW,slotIdx);if(SESSION_RECORDS&&t.value!==""){captureSessionModality(S,openW,slotIdx,session.dataset.mode);} S.sets[k]=S.sets[k]||[]; S.sets[k][i]=S.sets[k][i]||{kg:"",reps:"",done:0}; S.sets[k][i][f]=t.value; const lm={kind:t.dataset.kind||"load",perSide:t.dataset.side||""}; const first=S.sets[k].find(z=>z&&setIsComplete(lm,z)); if(first)S.L[k]=setSummary(lm,first);else delete S.L[k]; save(); syncAutoSession(openW, slotIdx); }
    if (t.dataset.act === "nt") { W(openW).nt = t.value; save(); }
    if (t.dataset.sn) { if (READ_ONLY) return; const v = t.value; if (v.trim()) S.sn[t.dataset.sn] = v.slice(0, 2000); else delete S.sn[t.dataset.sn]; save(); }
    if (t.dataset.pw) { W(openW).pw = t.value.replace(",", ".").trim(); save(); }
    if (t.dataset.c) { const v = t.value.replace(",", ".").trim(); const c = C(openW); if (v) c[t.dataset.c] = v; else delete c[t.dataset.c]; save(); ctStatus(); savedMark(t.closest(".fld")); }
    if (t.dataset.steps !== undefined) { const i = +t.dataset.steps;if(READ_ONLY||!isCurrentSession()||dayState(openW,i)!=="open")return;const raw=t.value.trim();if(raw!==""&&!/^\d{1,5}$/.test(raw)){t.value=W(openW).p[i]||"";return;}const count=raw===""?0:Number(raw);metaPasos(openW,i,W(openW).p[i],count);if(SESSION_RECORDS){recordDailySteps(W(openW),i,count,raw===""?null:"manual");void stopPedometer(false);}else W(openW).p[i]=count;save();paintDays();updSheet();maybeCelebrateStreak(); }
  });
  $("#s-body").addEventListener("change", e => {
    const t = e.target, x = Number(t.dataset.dia); if (t.dataset.dia === undefined || !sessionEditable(openW, x)) return;
    const w = W(openW); w.sd ??= [null,null,null,null]; w.sd[x] = +t.value; save(); updSheet(); savedMark(t.closest(".tr-dia"));
  });
  // Corregir una serie ya hecha también puede ser un récord.
  $("#s-body").addEventListener("change", e => { const r = e.target.dataset.field && e.target.closest(".exr-fold .set-row"); if (r) { marcarRecord(r.closest(".exr-fold")); festejarRecord(r); } });
  $("#s-body").addEventListener("change", async e => {
    const t = e.target; if (!t.dataset.ph || !t.files || !t.files[0]) return;
    const k = t.dataset.ph, lab = t.closest("label");
    try {
      const b = await shrink(t.files[0]); await fput(k, b);
      if (urls[k]) URL.revokeObjectURL(urls[k]); urls[k] = URL.createObjectURL(b);
      lab.style.backgroundImage = `url(${urls[k]})`; lab.classList.add("has");
      const m = k.match(/^c(\d+)-(\w+)$/); if (m) { (S.f[m[1]] = S.f[m[1]] || {})[m[2]] = 1; } else { S.sc = Object.assign(S.sc || {}, {[k]:1}); paintStepScreenshotStatus(k, true); }
      save(); ctStatus(); updSheet(); toast(k.startsWith("sc-") ? "Captura guardada en este celular" : "Foto guardada");
      // No se envían fotos a endpoints heredados sin autorización por UID.
    } catch(err) { sonar("error"); toast("No se pudo guardar la foto"); }
  });
  $("#s-body").addEventListener("toggle", e => { if (e.target.matches?.("details.tech") && e.target.open) void paintTechnique(e.target); }, true);
  function ctStatus(){
    const el = $("#cst"); if (!el) return; const m = ctMissing(openW), before = medals().filter(x=>x.on).length;
    paintControl();
    updSheet(); if (!m.length && el.dataset.done !== "1") { el.dataset.done = "1"; confetti(); toast("¡Control completo!"); }
  }
  function paintDayBar(){
    const inp = $("#dayed [data-steps]"), bar = $("#dy-fill"); if (!inp || !bar) return;
    const v = +(W(openW).p[+inp.dataset.steps] || 0), meta = PASOS[phaseOf(openW)-1];
    bar.style.transform = `scaleX(${Math.min(1, v / meta)})`; bar.parentElement.classList.toggle("ok", v >= meta);
  }
  function paintDays(){
    const w = W(openW); paintDayBar();
    $$("#s-body .day").forEach((d,i) => { const ok = dayOk(w,i,openW), has = w.p[i] > 0 || w.h[i];
      d.classList.toggle("on", ok); d.classList.toggle("part", !ok && !!has);
      d.querySelector("small").textContent = w.p[i] > 0 ? (w.p[i] >= 1000 ? (w.p[i]/1000).toFixed(1).replace(".0","").replace(".",",") + "k" : w.p[i]) : "–"; });
    updSheet();
  }
  function dayEditor(i, focus = true){
    const n = openW, w = W(n), st = dayState(n,i), ed = $("#dayed"), dd = new Date(weekStart(n).getTime() + i*864e5);
    const name = dd.toLocaleDateString("es-AR", {weekday:"long", day:"numeric", month:"short"}).replace(".", "");
    $$("#s-body .day").forEach((d,k) => d.classList.toggle("sel", k === i));
    if (st !== "open") {
      ed.hidden = false;
      ed.innerHTML = `<b class="os">${name}</b><p class="small" style="margin:0">${st === "fut" ? "Este día todavía no llegó. Lo vas a poder cargar ese mismo día o al día siguiente." : (w.p[i] > 0 ? "Pasos: " + nf(w.p[i]) + " · Comida: " + (w.h[i] ? "cumplido" : "no") + ". " : "") + "Ya pasó el plazo para cargar este día (hoy y ayer)."}</p>`;
      return;
    }
    ed.hidden = false;
    const meta = PASOS[phaseOf(n)-1];
    const hasNative = !!nativeStepCounter();
    const scBlock = sheetMode() === "day"
      ? manualStepScreenshotMarkup({ weekNumber: n, weekStateValue: weekState(n), hasNativeSensor: hasNative, hasScreenshot: !!(S.sc && S.sc[`sc-${n}`]), weekSteps: w.p, readOnly: READ_ONLY })
      : "";
    ed.innerHTML = `<b class="os">${name}</b>
      <div class="dy-steps"><label for="dy-in">Pasos</label><input id="dy-in" inputmode="numeric" maxlength="5" autocomplete="off" data-steps="${i}" value="${w.stepSources?.[i]!=null?w.p[i]:w.p[i]||""}" placeholder="0"><small>de ${nf(meta)}</small></div>
      <div class="dy-bar" aria-hidden="true"><i id="dy-fill"></i></div>
      <div class="dy-add" role="group" aria-label="Sumar pasos">${[500,1000,2000].map(q => `<button type="button" data-act="add-steps" data-n="${q}">+${nf(q)}</button>`).join("")}</div>
      <button class="tg dy-food" data-act="food" data-i="${i}" aria-pressed="${!!w.h[i]}"><span class="chk ${w.h[i]?"on":""}" style="pointer-events:none">${ICK}</span><span><b>Comida cumplida</b><small>${HABITS.slice(0,Math.min(3,phaseOf(n))).join(" ")}</small></span></button>
      ${scBlock}
      <details class="dy-more"><summary>Contar con este celular</summary><div class="pedometer-box"><div><b id="step-live">${nf(w.p[i]||0)}</b><small>pasos registrados</small></div><button class="btn ghost" data-act="step-start" data-i="${i}">Iniciar contador</button><button class="btn-text" data-act="step-stop">Detener</button></div><p class="small">No se suman fuentes distintas. En web el contador funciona solo con la app abierta.</p></details>`;
    paintDayBar();
    if (scBlock) void paintPics(ed);
    if (focus) ed.querySelector("input").focus({preventScroll:true});
    void attachNativeReader(i).catch(()=>{});
  }
  $("#s-close").onclick = () => closeSheet(); $("#sbg").onclick = () => closeSheet();
  /* Botón Atrás: cierra la hoja abierta; desde otra pestaña vuelve a Hoy; recién en Hoy sale.
     `popping` marca los retrocesos que hace la propia app, para no tomarlos como un Atrás de la persona. */
  // Cada pantalla abre desde arriba: sin esto, al cerrar una hoja el navegador repone tarde la posición anterior.
  history.scrollRestoration = "manual";
  if (history.state && (history.state.sheet || history.state.tab || history.state.guiaRafi)) history.replaceState(null, "");
  function syncTab(){
    if (popping) return;
    const st = history.state || {};
    if ($("#sheet").classList.contains("on")) { if (!st.sheet) history.pushState({sheet:1}, ""); return; }
    if (viewNow !== "inicio") { if (!st.tab) history.pushState({tab:1}, ""); }
    else if (st.tab) { popping = true; history.back(); }
  }
  addEventListener("popstate", () => {
    if (disposed) return;
    if (guiaRafi?.abierta()) {
      const r = guiaRafi.atras();
      if (r === "paso") history.pushState({ guiaRafi: 1 }, "");
      return;
    }
    if (closeStudio() || community.closeSheet()) return;
    if (popping) { popping = false; syncTab(); return; }
    if ($("#sheet").classList.contains("on")) closeSheet(true);
    else if (viewNow === "receta") go("nutricion");
    else if (viewNow === "anatomia" && anatomyBack.rutina) { go(anatomyBack.v); go("semana"); }
    else if (viewNow !== "inicio" && !history.state?.tab) go("inicio");
  });
  $("#bd-box").addEventListener("click", e => { const t = e.target.closest("[data-trofeo]"); if (t) verJefe(+t.dataset.trofeo); });
  $("#path").addEventListener("click", e => {
    const jefe = e.target.closest("[data-jefe]"), nodo = e.target.closest("[data-w],[data-parada]");
    if (jefe) verJefe(+jefe.dataset.jefe);
    else if (nodo) openWeek(+(nodo.dataset.w || nodo.dataset.parada));
  });
  // Empezar va directo al ejercicio a pantalla completa; si la sesión no se puede cargar, queda la lista.
  $("#last-call-go").onclick = () => openDay(13, 5);
  // En táctil, :active puede llegar recién al soltar, cuando ya cambia la vista.
  for (const objeto of $$("button .obj-arte, a .obj-arte")) {
    objeto.closest("button, a").onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      objeto.animate?.([
        { transform: "none" },
        { transform: "translate(-3px, 2px)", offset: .3 },
        { transform: "none" }
      ], { duration: 240, easing: "ease-out" });
    };
  }
  $("#go-week").onclick = () => { if ($("#go-week").dataset.ver === "dia") { abrirMiDia(); return; } go("semana"); if (window.ElesfitPlayer && !currentWeek().before) window.ElesfitPlayer.start(undefined, $("#go-week")); };
  
  let pedometer=null, stepLast=0, stepCount=0, stepIndex=0, stepAbove=false, stepWakeLock=null, nativePoll=null;
  const nativeStepCounter = () => createDevicePlatform(window).steps.nativeCounter;
  function todayIndexForWeek(n){return challengeDayIndex(serverNow(),startDate().getTime(),n);}
  const stepDate=()=>new Date(serverNow()-3*3600000).toISOString().slice(0,10);
  async function attachNativeReader(i,required=false){
    const plugin=nativeStepCounter(),week=openW,actual=todayIndexForWeek(week);
    if(nativePoll){clearInterval(nativePoll);nativePoll=null;}
    if(!plugin||READ_ONLY||!isCurrentSession()||actual<0||i!==actual){if(required)throw Error("La sesión o el día cambió.");return;}
    const currentDay=()=>!disposed&&isCurrentSession()&&openW===week&&todayIndexForWeek(week)===actual&&$("#sheet").classList.contains("on");
    const paint=async(value)=>{
      const current=value||await plugin.getToday({uid,editionId});
      if(!currentDay()||current.day!==stepDate()||!Number.isInteger(current.steps)||current.steps<0||current.steps>99999)return;
      const count=current.steps,w=W(week),previous=w.p[actual],previousSource=w.stepSources?.[actual];
      if(SESSION_RECORDS){if(!recordDailySteps(w,actual,count,"android-sensor"))return;if(count!==previous||previousSource!=="android-sensor")save();}
      else if(count!==previous){w.p[actual]=count;save();}
      const live=$("#step-live"),input=$('[data-steps="'+actual+'"]');
      if(live)live.textContent=nf(count);if(input)input.value=count;
    };
    // startForegroundService() returns before Android finishes registering
    // the hardware sensor. Confirm the service reports running before telling
    // the participant that background counting is active.
    let ready=false;
    for(let attempt=0;attempt<(required?16:1)&&currentDay();attempt++){
      try{
        const value=await plugin.getToday({uid,editionId});
        if(value.running===true){await paint(value);ready=true;break;}
      }catch{}
      if(attempt<15)await new Promise(resolve=>setTimeout(resolve,150));
    }
    if(!ready||!currentDay()){if(required)throw new Error("Android no pudo confirmar que el sensor de pasos quedó activo. Revisá los permisos y volvé a intentarlo.");return;}
    nativePoll=setInterval(()=>paint().catch(()=>{}),15000);
  }
  async function keepStepScreenOn(){
    if(!("wakeLock" in navigator))return;
    try{if(stepWakeLock)await stepWakeLock.release();stepWakeLock=await navigator.wakeLock.request("screen");stepWakeLock.addEventListener("release",()=>{stepWakeLock=null;});}catch(e){stepWakeLock=null;}
  }
  async function startPedometer(i){
    if(READ_ONLY){toast("Esta edición está en modo de solo lectura");return;}
    const plugin=nativeStepCounter(),week=openW,actual=todayIndexForWeek(week);
    if(!isCurrentSession()||actual!==i){toast("El contador registra únicamente los pasos de hoy.");return;}
    const previousSource=W(week).stepSources?.[i]??(W(week).p[i]>0?"legacy":null),nextSource=plugin?"android-sensor":"web-motion";
    if(SESSION_RECORDS&&previousSource!==null&&previousSource!==nextSource){toast("Ya hay pasos de otra fuente. Conservamos ese registro; podés corregirlo manualmente.");return;}
    if(plugin){
      if(actual<0||actual>6||(openW===13&&actual>5)||i!==actual){toast("El contador nativo registra únicamente los pasos de hoy. Para otro día, cargalos manualmente.");return;}
      stopPedometer(false);
      try{
        await plugin.start({uid,editionId});
        await attachNativeReader(i,true);
        toast("Contador nativo activo. Sigue contando con la pantalla apagada y la app minimizada."); if (!S.stepAuto) { S.stepAuto = 1; save(); } homeStepLoop();
      }catch(error){toast(error?.message||"No se pudo iniciar el contador nativo.");}
      return;
    }
    const permission=await createDevicePlatform(window).steps.requestMotion();
    if(permission==="unavailable"||permission==="denied"){toast("Sensor no disponible o permiso no concedido. Podés cargar pasos manualmente.");return;}
    if(disposed||!isCurrentSession()||openW!==week||todayIndexForWeek(week)!==i)return;
    stopPedometer();stepIndex=i;stepCount=+(W(week).p[i]||0);stepLast=0;stepAbove=false;
    await keepStepScreenOn();if(disposed||!isCurrentSession()||openW!==week||todayIndexForWeek(week)!==i){void stopPedometer(false);return;}
    pedometer=e=>{if(disposed||!isCurrentSession()||openW!==week||todayIndexForWeek(week)!==i){void stopPedometer(false);return;}const a=e.accelerationIncludingGravity;if(!a)return;const mag=Math.sqrt((a.x||0)**2+(a.y||0)**2+(a.z||0)**2);const now=performance.now();if(mag>12.1&&!stepAbove&&now-stepLast>280&&stepCount<99999){stepCount++;stepLast=now;if(SESSION_RECORDS){if(!recordDailySteps(W(week),i,stepCount,"web-motion")){void stopPedometer(false);return;}}else W(week).p[i]=stepCount;save();const live=$("#step-live"),inp=$('[data-steps="'+i+'"]');if(live)live.textContent=nf(stepCount);if(inp)inp.value=stepCount;stepAbove=true;}if(mag<10.5)stepAbove=false;};
    window.addEventListener("devicemotion",pedometer,{passive:true});
    toast(stepWakeLock?"Contador activo. Mantengo la pantalla encendida.":"Contador activo. Dejá la app abierta y la pantalla encendida.");
  }
  async function stopPedometer(stopNative=true){
    if(nativePoll){clearInterval(nativePoll);nativePoll=null;}
    if(pedometer)window.removeEventListener("devicemotion",pedometer);pedometer=null;
    if(stepWakeLock){stepWakeLock.release().catch(()=>{});stepWakeLock=null;}
    if(stopNative){
      const plugin=nativeStepCounter();
      if(plugin){try{await plugin.stop({uid,editionId});}catch{}}
    }
  }
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&pedometer)keepStepScreenOn();});
  /* ---------- Pasos de hoy en Inicio ----------
     El contador nativo (Android) se activa una vez desde Inicio y después arranca
     solo cada vez que se abre la app. El servicio sigue contando en segundo plano. */
  // var (no let): renderHome puede llamar a bootHomeSteps antes de que se ejecute esta línea.
  var homeStepPoll=null, homeStepBusy=false, homeStepBooted=false;
  function bootHomeSteps(){if(homeStepBooted||!S.stepAuto||!nativeStepCounter()||READ_ONLY||!isCurrentSession()||!todaySlot())return;homeStepBooted=true;syncHomeSteps(true).then(homeStepLoop);}
  function todaySlot(){const c=currentWeek();if(c.before||!(c.day>=1&&c.day<=90))return null;const n=c.n,i=todayIndexForWeek(n);if(i<0||i>6||(n===13&&i>5))return null;return{n,i};}
  function paintHomeSteps(state){
    const box=$("#h-steps"),row=$("#h-steps-row");if(!box)return;const t=todaySlot();
    if(!t){if(row)row.hidden=true;box.hidden=true;return;}
    if(row)row.hidden=false;box.hidden=false;
    const v=+((S.w[t.n]&&S.w[t.n].p&&S.w[t.n].p[t.i])||0),meta=PASOS[phaseOf(t.n)-1],done=v>=meta;
    rollNumber($("#h-steps-n"),nf(v),"hoy-pasos");
    setRing(box,$("#h-steps-fill"),v/meta*100);
    box.classList.toggle("ok",done);
    const plugin=nativeStepCounter(),st=$("#h-steps-st");
    box.dataset.state=state||(plugin?(S.stepAuto?"on":"off"):"web");
    $("#h-steps-meta").textContent=`de ${nf(meta)} pasos`;$("#h-steps-bar").style.width=`${Math.min(100,v/meta*100)}%`;$("#h-steps-falta").textContent=done?"Cumplida ✓":`Faltan ${nf(meta-v)}`;
    pintarDia();accionDia();
    st.textContent={on:"Contando ●",off:"Activar",web:done?"":"Cargar ›",busy:"Activando…",conflict:"Manual ›"}[box.dataset.state]||"";
  }
  // Suena una vez por día, cuando los pasos cruzan la meta.
  const metasOidas = new Set();
  function metaPasos(n,i,antes,ahora){
    const meta=PASOS[phaseOf(n)-1],k=`${n}|${i}`;
    if((+antes||0)>=meta||ahora<meta||metasOidas.has(k))return;
    metasOidas.add(k);sonar("meta");vib();toast(`¡Llegaste a tus ${nf(meta)} pasos!`,"racha");festejarAro("#h-steps");void rafiSalta();
  }
  /** El aro de Hoy da un salto cuando se completa. */
  function festejarAro(cual){ requestAnimationFrame(() => { const b = $(cual); if (!b) return; b.classList.remove("festeja"); void b.offsetWidth; b.classList.add("festeja"); setTimeout(() => b.classList.remove("festeja"), 1000); }); }
  function storeTodaySteps(count){
    const t=todaySlot();if(!t||READ_ONLY||!isCurrentSession())return false;
    if(!Number.isInteger(count)||count<0||count>99999)return false;
    const w=W(t.n),prev=w.p[t.i],prevSrc=w.stepSources?.[t.i];
    metaPasos(t.n,t.i,prev,count);
    if(SESSION_RECORDS){if(!recordDailySteps(w,t.i,count,"android-sensor"))return null;if(count!==prev||prevSrc!=="android-sensor"){save();maybeCelebrateStreak();}return true;}
    if(prevSrc&&prevSrc!=="android-sensor")return null;
    // Sin registro por fuente: nunca bajar lo que ya estaba cargado (el sensor arranca de cero al activarse).
    if(count>(+prev||0)){w.p[t.i]=count;save();maybeCelebrateStreak();}return true;
  }
  async function syncHomeSteps(start){
    const plugin=nativeStepCounter();
    if(!plugin||homeStepBusy||READ_ONLY||!isCurrentSession()||!todaySlot()){paintHomeSteps();return;}
    homeStepBusy=true;
    // getToday rechaza si el contador de esta sesión nunca se activó: eso equivale a «apagado».
    const read=async()=>{try{return await plugin.getToday({uid,editionId});}catch{return{running:false};}};
    try{
      let v=await read();
      if(v.running!==true&&start){
        paintHomeSteps("busy");await plugin.start({uid,editionId});
        for(let k=0;k<16;k++){v=await read();if(v.running===true)break;await new Promise(r=>setTimeout(r,150));}
        if(v.running!==true)throw new Error("Android no confirmó que el contador quedó activo. Revisá los permisos de actividad física.");
      }
      if(v.running===true&&!S.stepAuto){S.stepAuto=1;save();}
      const stored=v.running===true&&v.day===stepDate()?storeTodaySteps(v.steps):false;
      paintHomeSteps(stored===null?"conflict":undefined);
    }catch(e){if(start){S.stepAuto=0;save();toast(e?.message||"No se pudo activar el contador de pasos.");}paintHomeSteps();}
    finally{homeStepBusy=false;}
  }
  function homeStepLoop(){
    if(homeStepPoll){clearInterval(homeStepPoll);homeStepPoll=null;}
    if(document.visibilityState!=="visible"||!nativeStepCounter()||!S.stepAuto)return;
    homeStepPoll=setInterval(()=>{if(!disposed)syncHomeSteps(false);},15000);
  }
  $("#h-steps")?.addEventListener("click",async()=>{
    const plugin=nativeStepCounter(),t=todaySlot();if(!t)return;
    if(!plugin){openDay(t.n,t.i);return;}
    if(S.stepAuto){toast("El contador está activo: cuenta aunque cierres la app. Se detiene desde el día de hoy en tu semana.");await syncHomeSteps(false);return;}
    // Primero Rafi explica para qué es; el permiso de Android aparece solo si la persona dice que sí.
    guiaRafi.abrir({pasos:[{titulo:"¿Cuento tus pasos?",texto:"Android te va a pedir un permiso. Sigo contando con la app cerrada, y lo podés apagar cuando quieras.",boton:"Activar",otro:"Ahora no",foco:"#h-steps"}],
      alFin:async motivo=>{if(motivo!=="terminar"||disposed)return;await syncHomeSteps(true);if(S.stepAuto){toast("Contador activado. Sigue contando con la app cerrada.");homeStepLoop();}}});
  });
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){if(S.stepAuto)syncHomeSteps(true);else paintHomeSteps();}homeStepLoop();});
  bootHomeSteps();paintHomeSteps();
  let cargaRanking = 0;
  async function renderRanking(){
    const root=$("#v-ranking");if(!root)return;
    const status=$("#rank-consent-status"),name=$("#rank-display-name"),list=$("#rank-list");
    const consentCard=root.querySelector(".rank-consent-card");
    const turno=++cargaRanking, conTabla=today()>=0 && typeof rankingClient?.getEpsRanking==="function";
    // Disparar las lecturas antes de armar el DOM para no demorar la salida del pedido.
    const pedidoParticipacion=rankingClient?.getRankingConsent?.();
    const pedidoTabla=conTabla ? rankingClient.getEpsRanking(uid) : null;

    if($("#rank-updated"))$("#rank-updated").textContent=conTabla?"":"PRÓXIMAMENTE";
    if(!root.dataset.rankingBound){
      root.dataset.rankingBound="1";
      list?.addEventListener("error", e => {
        if(e.target.matches?.(".rt-ilustracion"))e.target.remove();
      },true);
      list?.addEventListener("click", tocarTabla);
      list?.addEventListener("click", e => {
        const b=e.target.closest(".rt-provisional");if(b)notaProvisional(b.getAttribute("aria-expanded")!=="true");
      });
      document.addEventListener("click",e=>{if(!e.target.closest?.(".rt-provisional, #rt-revision"))notaProvisional(false);});
      document.addEventListener("keydown",e=>{if(e.key==="Escape")notaProvisional(false);});
      $("#rank-consent-on")?.addEventListener("click",async()=>{
        if(ENDED){if(status)status.textContent="Esta edición está cerrada y no admite cambios.";return;}
        const displayName=name?.value.trim()||"";
        if(displayName.length<2){if(status)status.textContent="Escribí el nombre que querés mostrar en el ranking.";return;}
        const button=$("#rank-consent-on");button.disabled=true;
        try{
          await rankingClient.setRankingConsent({consent:true,displayName});
          S.rankingConsent=true;S.rankingDisplayName=displayName;save();
          if(accountBackup?.view().enabled&&!accountBackup.view().on)void accountBackup.turnOn();
          if(status)status.textContent="Listo. Aceptaste participar del ranking de tu grupo.";
          await renderRanking();
        }catch{if(status)status.textContent="El servicio de ranking todavía no está disponible. Intentá más tarde.";}
        finally{button.disabled=false;}
      });
      $("#rank-consent-off")?.addEventListener("click",async()=>{
        if(!rankingClient){if(status)status.textContent="El servicio de ranking todavía no está disponible.";return;}
        const button=$("#rank-consent-off");button.disabled=true;
        try{
          await rankingClient.setRankingConsent({consent:false});
          list?.replaceChildren();S.rankingConsent=false;delete S.rankingDisplayName;save();
          if(status)status.textContent="Retiraste tu consentimiento. Tu registro fue quitado de la clasificación.";
          await renderRanking();
        }catch{if(status)status.textContent="No se pudo actualizar tu consentimiento. Intentá más tarde.";}
        finally{button.disabled=false;}
      });
      $("#rank-refresh")?.addEventListener("click",()=>void renderRanking());
    }
    if(list&&conTabla)iniciarCarga(list,()=>panelProvisional(rankingGris(true,"")));
    if(list&&!conTabla){
      quitarAviso(list);
      list.innerHTML=panelProvisional('<p>El ranking arranca el primer día del reto.</p>')+puntosCard();
      list.setAttribute("aria-busy","false");
    }
    consentCard?.setAttribute("aria-busy","true");
    // La participación y la clasificación publicada son lecturas independientes.
    const [participacion, resultado]=await Promise.allSettled([pedidoParticipacion, pedidoTabla]);
    if(disposed||!isCurrentSession()||turno!==cargaRanking)return;
    consentCard?.setAttribute("aria-busy","false");
    if(participacion.value){
      S.rankingConsent=participacion.value.consent===true;
      S.rankingDisplayName=participacion.value.displayName||"";
    }
    if(name)name.value=S.rankingDisplayName||name.value||S.name||"";
    if(status)status.textContent=S.rankingConsent?"Tu participación está activada. Podés retirarla cuando quieras.":"La participación es voluntaria. Tu nombre público y puntaje solo se muestran si aceptás.";
    const consentOn=$("#rank-consent-on"),consentOff=$("#rank-consent-off");
    if(consentOn)consentOn.textContent=S.rankingConsent?"Actualizar nombre público":"Quiero participar";
    if(consentOff)consentOff.hidden=!S.rankingConsent;
    // Never consume the old leaderboard, including when an older Worker is live.
    if(!list)return;
    if(conTabla){
      const table=resultado.value;
      mirarPodio(table);
      puntosSemana = participacion.value?.consent && table?.provisional === true &&
        Number.isInteger(table.throughDay) && table.throughDay > 0 && table.throughDay <= 90 &&
        Number.isInteger(table.mine?.week?.total)
        ? {n:Math.ceil(table.throughDay/7), total:table.mine.week.total} : null;
      if ($("#sheet.on .cam-resumen")) updSheet();
      // Las posiciones son exclusivamente las enviadas por el servidor.
      list.innerHTML=(hayTabla(table)
        ? tablaDiaria(table)
        : panelProvisional('<p>Todavía no hay una tabla disponible.</p>'))+puntosCard();
      community.caras(list);
    }
    const fallo=resultado.status==="rejected" || participacion.status==="rejected";
    terminarCarga(list,fallo ? "No se pudo actualizar el ranking." : "",renderRanking);
  }
  // La tabla diaria llega como `provisional`; la que se publica desde el panel, como `published` + etapa provisional.
  const hayTabla=t=>(t?.provisional===true||(t?.published===true&&t.stage==="provisional"))&&Array.isArray(t.rows);
  // La foto propia se ve siempre en este celular; los demás la ven cuando está aprobada.
  const miCaraTabla=clase=>meUrl?`<span class="cm-av mi-foto${clase?` ${clase}`:""}" aria-hidden="true"><img class="cara" src="${meUrl}" alt=""></span>`:S.yo?avatar(miLook(),S.id,clase):"";
  let tablaVista={filtro:"todos",todo:false},tablaActual=null;
  function tablaDiaria({rows,mine}){
    tablaActual=rows;
    return (mine===undefined?"":misPuntos(mine))+tiraPodio(leerRegalos(S))+panelProvisional(`<div class="rk-cuerpo">${tablaRanking(rows,tablaVista,S.name,{cara:miCaraTabla})}</div>`);
  }
  let pedidoPuestos=null;
  /** El puesto de alguien de mi edición, con la misma tabla del ranking. Se pide una sola vez por visita. */
  async function puestoDe(who){
    if(!tablaActual&&!currentWeek().before)await (pedidoPuestos??=rankingClient.getEpsRanking(uid).then(t=>{if(hayTabla(t))tablaActual??=t.rows;}).catch(()=>{pedidoPuestos=null;}));
    const f=tablaActual?.find(r=>r.who===who&&r.rank);return f?{puesto:f.rank,total:Number.isInteger(f.total)?f.total:null,de:tablaActual.filter(r=>r.rank).length}:null;
  }
  function tocarTabla(e){
    const persona=e.target.closest("[data-persona]"),opcion=e.target.closest("[data-rk]")?.dataset.rk;
    if(persona)return void community.verPersona(persona.dataset.persona);
    if(!opcion||!tablaActual)return;
    if(opcion==="todo")tablaVista.todo=true;else tablaVista={filtro:opcion,todo:false};
    const cuerpo=$("#rank-list .rk-cuerpo");cuerpo.innerHTML=tablaRanking(tablaActual,tablaVista,S.name,{cara:miCaraTabla});
    cuerpo.querySelector(opcion==="todo"?"tbody tr:nth-child(11) button":`[data-rk="${opcion}"]`)?.focus({preventScroll:true});
    community.caras(cuerpo);
  }
  /** El aviso de "Provisional" se abre al tocar el botón y se cierra tocando afuera. */
  function notaProvisional(abrir){
    const b=$(".rt-provisional"),nota=$("#rt-revision");if(!b||!nota)return;
    nota.hidden=!abrir;b.setAttribute("aria-expanded",String(abrir));
  }
  function panelProvisional(contenido){
    return `<section class="diaria">
      <div class="rt-cabecera"><b>Posiciones</b><button type="button" class="rt-provisional" aria-describedby="rt-revision" aria-expanded="false" aria-controls="rt-revision">Provisional <span aria-hidden="true">ⓘ</span></button></div>
      <p id="rt-revision" role="note" hidden>Posición provisional. Puede cambiar después de la revisión final del reto.</p>
      ${contenido}</section>`;
  }
  function misPuntos(mine){
    if(!mine?.today||!mine.week)return '<p class="rt-nota">Mis puntos · Sin datos verificados para mostrar.</p>';
    const categories={training:"Entrenamiento",discipline:"Disciplina",sport:"Progresión",functional:"Función",activity:"Actividad",recovery:"Recuperación",evaluation:"Evaluaciones"};
    const value=n=>Number.isInteger(n)?nf(n):"—";
    return `<details class="mis-puntos"><summary><b>Mis puntos</b><span>Hoy <strong>${value(mine.today.total)}</strong></span><span>Semana <strong>${value(mine.week.total)}</strong></span></summary>
      <table><thead><tr><th>Actividad</th><th>Hoy</th><th>Semana</th></tr></thead><tbody>
      ${Object.entries(categories).map(([k,label])=>`<tr><th scope="row">${label}</th><td>${value(mine.today.points?.[k])}</td><td>${value(mine.week.points?.[k])}</td></tr>`).join("")}
      </tbody></table></details>`;
  }
  const puntosCard = () => {
    const fichas = [
      ["f-hueso", "Entrenar", "Cada rutina que completás", "mancuerna"],
      ["f-rosa", "Moverte", "Los pasos y los hábitos del día", "zapatilla"],
      ["f-palo", "Mejorar", "Tu progreso contra vos mismo", "subida"],
      ["f-hueso", "Controlar", "Los controles y check-ins a tiempo", "cinta"],
    ];
    return `<h2 class="rt-h">Qué suma puntos</h2><div class="rt-puntos">${fichas.map(([clase, titulo, texto, objeto]) =>
      `<div class="${clase}"><b>${titulo}</b>${texto}
        <img class="rt-ilustracion" src="assets/cards/${titulo.toLowerCase()}.webp" alt="" decoding="async">
        <svg class="obj-arte" aria-hidden="true" focusable="false"><use href="#lin-${objeto}"/></svg>
      </div>`).join("")}</div><p class="rt-nota">El peso, las fotos y el aspecto no suman puntos. El puntaje máximo es de 10.000 puntos.</p>`;
  };
  async function sendWeek(n){
    const w = W(n), sl = slots(n), done = sl.filter((s,i)=>!s.opt && w.s[i]).length, base = sl.filter(s=>!s.opt).length;
    const DL = ["L","M","X","J","V","S","D"];
    let t = `✅ Check-in Reto ELESFIT 90 · Semana ${n}\nNombre: ${S.name||"-"}\nEntreno en: ${S.lugar==="casa"?"casa":"gimnasio"}\nEntrenamientos: ${done}/${base}`;
    if (sl[3] && w.s[3]) t += " + día C";
    const cargas = Object.keys(S.L).filter(k => k.split("|")[2]===String(n)).length; if (cargas) t += ` (${cargas} cargas anotadas)`;
    t += `\nPasos (meta ${nf(PASOS[phaseOf(n)-1])}): ` + DL.map((d,i) => d + " " + (w.p[i] ? nf(w.p[i]) : "–")).join(" · ");
    t += `\nHábito de comida: ${w.h.filter(Boolean).length}/7 días · Días cumplidos: ${habitDays(n)}/7`;
    if (w.pw) t += `\nPeso de la semana: ${w.pw} kg`;
    if (CONTROL[n]) {
      const c = S.c[n] || {}, b = n > 1 ? S.c[1] || {} : {};
      t += `\n\n📏 Control ${CONTROL[n].toLowerCase()}:` + needT().map(x => c[x[0]] ? `\n${x[1]}: ${c[x[0]]} ${x[2]}` + (b[x[0]] ? ` (día 1: ${b[x[0]]})` : "") : "").join("");
      const m = ctMissing(n); if (m.length) t += `\nFalta: ${m.join(", ")}`;
    }
    t += `\n\nProgreso total del reto: ${totalPct()}%`;
    if (w.nt) t += `\nNotas: ${w.nt}`;
    const keys = (CONTROL[n] ? POSES.map(p => `c${n}-${p[0]}`) : []).concat([`sc-${n}`]);
    const files = [];
    for (const k of keys) { const b = await fget(k); if (b) files.push(new File([b], `semana${n}-${k}.jpg`, {type:"image/jpeg"})); }
    const mark = () => { if (!w.ci) { w.ci = 1; save(); const c = $('[data-act="ci"]'); if (c) c.classList.add("on"); updSheet(); } };
    if (files.length && navigator.canShare && navigator.canShare({files})) {
      try { await navigator.clipboard.writeText(t); } catch(e){}
      try { await navigator.share({files, text:t}); mark(); toast("Elegí el chat de Leandro. Si no aparece el texto, pegalo: ya está copiado."); }
      catch(e) { if (e.name !== "AbortError") { open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t)}`, "_blank"); mark(); } }
      return;
    }
    mark();
    open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(t + (files.length ? "\n\n(Te mando las fotos aparte)" : ""))}`, "_blank");
  }
  
  /* ---------- progreso ---------- */
  /* ---------- Progreso · Resumen (una tarjeta por dato, sin repetir) ---------- */
  async function progSummary(){
    const c = currentWeek(), pos = dayPos(c), ks = [1,5,9,13], lab = {1:"Día 1",5:"Día 30",9:"Día 60",13:"Día 90"};
    const cw = c.n, n = c.before ? 1 : Math.min(13, c.n), idx = c.before ? -1 : Math.min(6, (c.day-1)%7);
    const w0 = S.w[n] || {}, w = {s:w0.s||[0,0,0,0], h:w0.h||[0,0,0,0,0,0,0], p:w0.p||[0,0,0,0,0,0,0]}, meta = PASOS[phaseOf(n)-1];
    const kg = v => String(Math.round(v*10)/10).replace(".", ",");
    // 1. Controles (siempre accesibles en 1 toque desde Progreso → Resumen)
    const has = ks.filter(k => S.c[k] && Object.keys(S.c[k]).length);
    let ctlExtra = "";
    const pares = progPares = comparables(ks, POSES, (k, p) => !!S.f[k]?.[p]);
    if (has.length) {
      let tbl = `<div style="overflow-x:auto"><table class="ptab"><tr><th></th>${ks.map(k=>`<th>${lab[k].replace("Día ","D")}</th>`).join("")}<th>Cambio</th></tr>`;
      needT().forEach(t => {
        const vals = ks.map(k => S.c[k] && S.c[k][t[0]] ? parseFloat(S.c[k][t[0]]) : null), fv = vals.filter(v => v != null);
        const dlt = fv.length >= 2 ? fv[fv.length-1] - fv[0] : null;
        tbl += `<tr><td>${t[1]} <small style="color:var(--g)">${t[2]}</small></td>${vals.map(v => `<td>${v==null?"–":String(v).replace(".",",")}</td>`).join("")}<td class="dl">${dlt==null?"–":(dlt>0?"+":"")+(Math.round(dlt*10)/10).toString().replace(".",",")}</td></tr>`;
      });
      tbl += `</table></div>`;
      const fk = ks.filter(k => S.f[k] && Object.keys(S.f[k]).length);
      let photosHtml = "";
      if (fk.length) {
        const a = fk[0], b = fk[fk.length-1];
        photosHtml += `<div class="sh" style="margin:14px 0 8px"><h2 style="font-size:15px">Fotos</h2><span>${lab[a]}${a!==b?" vs "+lab[b]:""}</span></div>`;
        for (const p of POSES.filter(p => !pares.some(x => x.id === p[0]))) {
          const u1 = await furl(`c${a}-${p[0]}`), u2 = a !== b ? await furl(`c${b}-${p[0]}`) : "";
          photosHtml += `<div class="cmp"><figure>${u1?`<img src="${u1}" alt="">`:`<div class="ph0">Sin foto</div>`}<figcaption>${p[1]} · ${lab[a]}</figcaption></figure><figure>${a!==b?(u2?`<img src="${u2}" alt="">`:`<div class="ph0">Sin foto</div>`):`<div class="ph0">${lab[[5,9,13].find(k=>k>a)||13]}</div>`}<figcaption>${a!==b?p[1]+" · "+lab[b]:"Próximo control"}</figcaption></figure></div>`;
        }
        photosHtml += `<p class="small" style="margin:4px 0 0">Las fotos quedan guardadas en este dispositivo.</p>`;
      }
      ctlExtra = `<details class="ev-fold"><summary>Ver tabla de medidas y fotos</summary><div class="ev-fold-body">${tbl}${photosHtml}</div></details>`;
    }
    const antesDespues = tarjetaAntesDespues(pares, k => lab[k]);
    const controles = `<div class="ev-card ev-ctls-card"><div class="ctls">${ks.map(k => `<button type="button" data-ctl="${k}" class="${ctDone(k)?"ok":ctOpen(k)?"abierto":""}"><b>${lab[k]}</b><span>${ctDone(k) ? "Completo ✓" : ctOpen(k) ? "Cargar ›" : fmt(ctFrom(k))}</span></button>`).join("")}</div>${ctlExtra}</div>`;
    // 2. Una sola curva: peso, pasos de la semana y fuerza (goblet de cada control)
    const val = v => parseFloat(String(v || "").replace(",", "."));
    const pts = []; for (let k=1;k<=13;k++){ const v = val((S.c[k]&&S.c[k].peso) || (S.w[k]&&S.w[k].pw)); if (v > 0) pts.push([k, v]); }
    const D = ["L","M","M","J","V","S","D"], dayName = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"], wkg = lastWeight();
    const diff = d => Math.abs(d) < .05 ? "igual que al inicio" : `${d < 0 ? "−" : "+"}${kg(Math.abs(d))} kg desde el inicio`;
    const gob = [1,5,9,13].map((k,i) => [i, val(S.c[k] && S.c[k].gob), lab[k]]).filter(x => x[1] > 0);
    const nextCtl = ks.find(k => ctOpen(k) && !ctDone(k)) || 1;
    const cargas = cargasPorEjercicio(S, {modo:S.lugar === "casa" ? "casa" : "gym", porSesion:SESSION_RECORDS}), carga = cargas.find(x => x.nombre === progEjercicio) || cargas[0];
    const suba = v => { const d = v - carga.puntos[0].kg, p = Math.round(d / carga.puntos[0].kg * 1000) / 10; return !d ? "igual que al inicio" : `${d > 0 ? "+" : "−"}${kg(Math.abs(d))} kg (${d > 0 ? "+" : "−"}${String(Math.abs(p)).replace(".", ",")} %)`; };
    progSeries = [
      { id:"peso", ahora:cw-1, label:"Peso", unit:"kg", span:13, minSpan:5, ticks:[[0,"S1"],[3,"S4"],[6,"S7"],[9,"S10"],[12,"S13"]], empty:"Anotá tu peso y acá vas a ver la curva.",
        points: pts.map(([k,v]) => ({x:k-1, y:v, text:kg(v), note:`Semana ${k}` + (pts.length > 1 && k !== pts[0][0] ? " · " + diff(v - pts[0][1]) : "")})),
        foot:`<div class="pw-row-inline"><div class="fld" style="margin:0"><label for="pw-week">Peso semana ${cw}<small>Opcional · se guarda solo</small></label><input id="pw-week" inputmode="decimal" data-pw-week="${cw}" value="${esc(W(cw).pw||"")}" placeholder="kg"></div></div>` },
      { id:"pasos", ahora:0, label:"Pasos", unit:"pasos", span:7, goal:meta, goalLabel:nf(meta), ticks:D.map((d,i) => [i,d]), empty:"Los pasos aparecen cuando arranca el reto.",
        points: idx < 0 ? [] : D.slice(0, idx+1).map((_,i) => { const v = +w.p[i] || 0, km = (v*0.00075).toFixed(1).replace(".", ","); return {x:i, y:v, text:nf(v), note:`${i === idx ? "Hoy" : dayName[i]} · ≈ ${km} km · ≈ ${nf(Math.round(v*(wkg||70)*0.0005))} kcal`}; }),
        foot:`<p class="pg-sum">Semana ${n}: ${nf(w.p.reduce((a,v) => a+(+v||0), 0))} pasos</p>` },
      { id:"fuerza", ahora:0, label:"Fuerza", unit:"reps", span:4, ticks:[[0,"Día 1"],[1,"Día 30"],[2,"Día 60"],[3,"Día 90"]], empty:"La sentadilla goblet se mide en cada control.",
        points: gob.map(([i,v,t]) => ({x:i, y:v, text:kg(v), note:`Sentadilla goblet · ${t}` + (gob.length > 1 && i !== gob[0][0] ? ` · ${v >= gob[0][1] ? "+" : "−"}${kg(Math.abs(v-gob[0][1]))} reps` : "")})),
        foot: ctOpen(nextCtl) && !ctDone(nextCtl) ? `<button type="button" class="pg-link" data-ctl="${nextCtl}">Cargar el control del ${lab[nextCtl].toLowerCase()} ›</button>` : "" },
      { id:"cargas", ahora:cw-1, label:"Kilos", unit:"kg", span:13, minSpan:5, ticks:[[0,"S1"],[3,"S4"],[6,"S7"],[9,"S10"],[12,"S13"]], empty:"Anotá los kilos al entrenar y acá vas a ver cómo suben.",
        points: carga ? carga.puntos.map((p,i) => ({x:p.sem-1, y:p.kg, text:kg(p.kg), note:`Semana ${p.sem}${i ? " · " + suba(p.kg) : ""}`})) : [],
        foot: carga ? `<div class="pg-ej"><label for="pg-ej">Ejercicio</label><select class="inp" id="pg-ej">${cargas.map(x => `<option${x === carga ? " selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></div>` : "" }];
    // 3. Los 90 días: cada cuadrado se toca y cuenta qué pasó
    const cell = j => { const k = Math.floor(j/7)+1, i = j%7, wk = S.w[k], some = (wk && ((wk.p&&wk.p[i]>0)||(wk.h&&wk.h[i]))) || dayTrained(j);
      const cl = j > pos ? "fut" : dayDone(j) ? "ok" : some ? "part" : "miss"; return `<button type="button" class="${cl}${j===pos?" now":""}" data-dia="${j}" style="--c:${k}" aria-label="Día ${j+1}"></button>`; };
    let okDays = 0; for (let j = 0; j <= Math.min(89, pos); j++) { const t = cell(j); if (t.includes('"ok')) okDays++; }
    const cons = `<section class="pg-sec pg-caja"><div class="pg-h"><h2>Tus 90 días</h2><div class="ev-key" aria-hidden="true"><span><i class="ok"></i>Completo</span><span><i class="part"></i>Parcial</span><span><i class="now"></i>Hoy</span></div></div><div class="pg-mapa"><div class="pg-dow" aria-hidden="true">${D.map(d => `<i>${d}</i>`).join("")}</div><div class="pg-90">${Array.from({length:90},(_,j) => cell(j)).join("")}</div></div><div class="pg-dia" id="pg-dia" role="status">${progDay(Math.min(89, Math.max(0, pos)))}</div></section>`;
    // 6. Adherencia a los entrenamientos
    const upTo = c.before ? 0 : Math.min(13, c.n);
    let due = 0, done = 0; for (let k=1;k<=upTo;k++){ const req = routineSlots(k).filter(x=>!x.opt); due += req.length; done += req.filter(x => S.w[k] && S.w[k].s && S.w[k].s[x.i]).length; }
    const adh = due ? Math.round(done/due*100) : 0;
    const stat = (big, of, txt) => `<div><b><span data-roll="${txt.replace(/^días? /, "")}">${big}</span>${of ? `<small>/${of}</small>` : ""}</b><span>${txt}</span></div>`;
    const adher = `<section class="pg-top${due ? " con-rafi" : ""}">${due ? `<div class="pg-rafi"><img src="assets/rafi/${adh >= 80 ? "celebra" : "enfocado"}.webp" alt="" width="72" height="87" decoding="async"><em>${adh} % cumplido</em></div>` : ""}<p>${!due ? "Tu avance aparece acá cuando arranque el reto." : `<b>${adh>=80?"Muy bien.":adh>=50?"Vas bien.":"Seguimos desde hoy."}</b> Hiciste el ${adh} % de tus entrenamientos hasta hoy.`}</p><div class="pg-stats">${stat(done, due, "entrenamientos")}${stat(okDays, 0, okDays===1?"día completo":"días completos")}</div></section>`;
    // 7. Marcas
    const best = {};
    for (const [key, arr] of Object.entries(S.sets || {})) { const [r, j] = key.split("|"); if (!R[r] || !R[r][+j] || !Array.isArray(arr)) continue;
      for (const z of arr) { const kgv = parseFloat(String(z && z.kg || "").replace(",", ".")); if (!(kgv > 0)) continue; const name = R[r][+j][S.lugar === "casa" ? 1 : 0];
        if (!best[name] || kgv > best[name].kg) best[name] = {kg: kgv, reps: z.reps || ""}; } }
    const top = Object.entries(best).sort((a,b) => b[1].kg - a[1].kg).slice(0, 4);
    // La mejora compara con los primeros kilos anotados y necesita registros en al menos dos semanas. Si no subió, no se muestra.
    const marcas = `<div class="pg-h"><h2>Tus marcas</h2><small>Tocá una para ver su curva</small></div><div class="pg-marcas">${top.map(([nm,v]) => {
      const curva = cargas.find(x => x.nombre === nm), mas = curva?.puntos.length > 1 ? Math.max(...curva.puntos.map(p => p.kg)) - curva.puntos[0].kg : 0;
      return `<${curva ? `button type="button" data-marca="${esc(nm)}"` : "div"}><span>${esc(nm)}</span>${mas > .05 ? `<em>+${kg(mas)} kg<i class="sr-solo"> desde el inicio</i></em>` : ""}<b>${kg(v.kg)}<small> kg${v.reps?" × "+esc(v.reps):""}</small></b></${curva ? "button" : "div"}>`; }).join("")}</div>`;
    return `${graduado() ? `<button type="button" class="gr-tar" data-graduacion>${rafagaImg(bestStreak(90), false)}<span><b>Terminaste los 90 días</b><small>Mirá tu recorrido y tu diploma</small></span></button>` : ""}${adher}<section class="pg-sec"><div class="pg-h"><h2>Controles</h2></div>${controles}</section>${antesDespues ? `<section class="pg-sec">${antesDespues}</section>` : ""}<section class="pg-sec pg-evo pg-caja"><div class="pg-h"><h2>Tu evolución</h2></div><div class="pg-hero" id="pg-hero"></div></section>${cons}${top.length ? `<section class="pg-sec">${marcas}</section>` : ""}`;
  }
  // Qué pasó un día del reto, en una frase.
  function progDay(j){
    const k = Math.floor(j/7)+1, i = j%7, wk = S.w[k] || {}, pos = dayPos(currentWeek()), d = new Date(weekStart(k).getTime() + i*864e5);
    const ficha = txt => `<b>Día ${j+1} <small>${d.toLocaleDateString("es-AR",{weekday:"long",day:"numeric",month:"short",timeZone:"America/Argentina/Buenos_Aires"})}</small></b><p>${txt}</p>`;
    if (j > pos) return ficha(`${planDay(j) ? "Toca entrenar." : "Día de descanso."} Semana ${k}, fase ${phaseOf(k)}.`);
    const steps = +((wk.p||[])[i]) || 0, out = [];
    out.push(dayTrained(j) ? "Entrenaste" : planDay(j) ? "Sin entreno cargado" : "Día de descanso");
    out.push(steps ? `${nf(steps)} pasos` : "sin pasos"); out.push((wk.h||[])[i] ? "comida cumplida" : "comida sin marcar");
    const req = routineSlots(k).filter(x => !x.opt), hechos = req.filter(x => (wk.s||[])[x.i]).length;
    return ficha(`${out.join(", ")}. <span>Semana ${k}: ${hechos} de ${req.length} entrenos.</span>`);
  }
  let progEjercicio = "", progSerie = "peso", progSeries = [], progPares = [];
  /* ---------- Reto: ranking, mapa y logros ---------- */
  let retoTab = "ranking";
  $("#v-reto").addEventListener("click", e => { const t = e.target.closest("[data-reto]"); if (!t) return;
    // Con el selector fijo se puede cambiar desde cualquier altura: la pestaña nueva arranca desde su principio.
    const barra = t.closest(".cm-sol"); retoTab = t.dataset.reto; renderReto();
    if (retoTab !== "mapa") { const panel = $(`#v-reto [data-reto-panel="${retoTab}"]`), y = panel.getBoundingClientRect().top + scrollY - barra.getBoundingClientRect().bottom; if (y < scrollY) scrollTo({top:Math.max(0, y - 10), behavior:"instant"}); }
  });
  function renderReto(){
    const entra = !$("#v-mapa").classList.contains("on");
    const en = viewNow === "reto";
    $$("#v-reto [data-reto]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.reto === retoTab)));
    $$("#v-reto [data-reto-panel]").forEach(p => { const on = p.dataset.retoPanel === retoTab; p.hidden = !on; p.classList.toggle("on", en && on); });

    if (!en) return;
    if (retoTab === "ranking") void renderRanking();
    else if (retoTab === "mapa") renderPath(currentWeek(), entra);
    else renderBadges();
  }
  async function renderProg(){
    const el = $("#prog");
    if (!el) return;
    el.onclick = e => {
      const b = e.target.closest("[data-ctl]"); if (b) { openControl(+b.dataset.ctl); return; }
      if (e.target.closest("[data-graduacion]")) { showGraduacion(); return; }
      const m = e.target.closest("[data-marca]");
      if (m) { progEjercicio = m.dataset.marca; progSerie = "cargas"; void progSummary().then(() => { pintarCurva(); el.querySelector(".pg-evo")?.scrollIntoView({block:"center", behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"}); }); return; }
      const d = e.target.closest("[data-dia]"); if (!d) return;
      el.querySelectorAll(".pg-90 .sel").forEach(x => x.classList.remove("sel")); d.classList.add("sel"); $("#pg-dia").innerHTML = progDay(+d.dataset.dia);
    };
    el.oninput = e => {
      const t = e.target; if (!t.dataset.pwWeek || READ_ONLY) return;
      W(+t.dataset.pwWeek).pw = t.value.replace(",", ".").trim(); save();
      savedMark(t.closest(".fld") && t.closest(".fld").querySelector("label"));
    };
    el.onchange = async e => { if (e.target.id !== "pg-ej") return; progEjercicio = e.target.value; await progSummary(); pintarCurva(); $("#pg-ej")?.focus({preventScroll:true}); };
    el.innerHTML = await progSummary();
    montarAntesDespues(el, progPares, (k, p) => furl(`c${k}-${p}`), k => CONTROL[k]);
    el.querySelectorAll("[data-roll]").forEach(x => rollNumber(x, x.textContent, "prog-" + x.dataset.roll));
    pintarCurva();
  }
  /** Se arma en una caja nueva: así no quedan toques repetidos de la curva anterior. */
  function pintarCurva(){
    const vieja = $("#pg-hero"); if (!vieja) return;
    const hero = vieja.cloneNode(false); vieja.replaceWith(hero);
    mountProgressChart(hero, {series:progSeries, selected:progSerie, onSelect:id => { progSerie = id; }});
  }
  
  /* ---------- perfil ---------- */
  function fillGrupos(el){
    if (!el) return;
    if (el.tagName === "SELECT") {
      el.innerHTML = CONFIG.grupos.map(g => `<option value="${g.id}">${g.label}</option>`).join("");
      el.value = authorization.groupId; el.disabled = true;
    } else {
      el.textContent = grupo().label;
    }
    el.setAttribute("aria-label", "Grupo asignado por ELESFIT");
  }
  /* ---------- foto o personaje: uno solo para la app y la comunidad ----------
     S.yo = { avatar, color, foto, v }. `v` es la versión que tiene la comunidad; `foto` es «si» cuando la elegida puede verse en la comunidad y
     «no» cuando el control automático no la aprobó. Las fotos de antes no se comparten solas. */
  const miLook = () => S.yo ? { avatar: S.yo.avatar, color: S.yo.color, ...(S.yo.foto === "si" ? { foto: "si", v: S.yo.v || "" } : {}) } : null;
  const caraApp = {
    look: miLook, url: () => meUrl, estado: () => S.yo?.foto || "", foto: () => fget("perfil-foto"), elegir: () => { if (!READ_ONLY) $("#me-file").click(); },
    compartir(){ S.yo = { ...aspecto(miLook(), S.id), foto: "si", v: "" }; save(); },
    nombre(n){ if (!n || n === S.name) return; S.name = n; save(); paintMeInitial(); renderHome(); },
    guardar(look){ S.yo = { avatar: look.avatar, color: look.color }; save(); void sacarFoto(); pintarSelector(); },
    async adoptar(look, blob){ const teniaSubida = !!S.yo?.v; S.yo = { avatar: look.avatar, color: look.color, ...(blob ? { foto: "si", v: look.v } : {}) }; if (blob) await fput("perfil-foto", blob); save(); if (!blob && teniaSubida) await sacarFoto(); else await paintMe(); pintarSelector(); },
    subida(v){ if (S.yo) { S.yo.v = v; save(); } },
    rechazada(){ if (S.yo) { S.yo.foto = "no"; save(); } }
  };
  async function sacarFoto(){ try { const d = await DB(); await new Promise(r => { const t = d.transaction("f","readwrite"); t.objectStore("f").delete("perfil-foto"); t.oncomplete = r; t.onerror = r; }); } catch(e){} await paintMe(); }
  function pintarSelector(){ const a = aspecto(miLook(), S.id); $$("[data-selector]").forEach(x => { x.innerHTML = selector({ ...a, foto: meUrl }); }); $$("[data-mi-cara]").forEach(x => { x.innerHTML = avatar({ ...a, url: meUrl }, ""); }); }
  function elegirPersonaje(cambio){
    if (READ_ONLY) return; const a = { ...aspecto(miLook(), S.id), ...cambio };
    caraApp.guardar(a); void community.aspecto(a);
  }
  $$("[data-selector]").forEach(x => x.addEventListener("click", e => { const b = e.target.closest("[data-pj],[data-fondo]"); if (b) elegirPersonaje(b.dataset.pj ? { avatar: b.dataset.pj } : { color: b.dataset.fondo }); }));
  let meUrl = null;
  // Recorte circular: arrastrar para mover, deslizar o pellizcar para acercar.
  function cropMe(file){
    const url = URL.createObjectURL(file), V = 260, OUT = 480;
    const dlg = document.createElement("div"); dlg.className = "crop-dlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-label", "Recortar foto de perfil");
    dlg.innerHTML = `<div class="crop-card"><b>Ajustá tu foto</b><p>Mové la imagen y acercala para que quede dentro del círculo.</p><div class="crop-view" style="width:${V}px;height:${V}px"><img alt="" draggable="false"><i class="crop-mask"></i></div><input type="range" class="crop-zoom" min="1" max="4" step="0.01" value="1" aria-label="Acercar"><div class="crop-acts"><button type="button" class="btn ghost" data-c="no">Cancelar</button><button type="button" class="btn" data-c="ok">Usar foto</button></div></div>`;
    document.body.appendChild(dlg);
    const img = dlg.querySelector("img"), view = dlg.querySelector(".crop-view"), zoom = dlg.querySelector(".crop-zoom");
    let base = 1, z = 1, x = 0, y = 0, nw = 0, nh = 0; const pts = new Map(); let pinch = 0, pinchZ = 1;
    const size = () => [nw*base*z, nh*base*z];
    const clamp = () => { const [w,h] = size(); x = Math.max(-(w-V)/2, Math.min((w-V)/2, x)); y = Math.max(-(h-V)/2, Math.min((h-V)/2, y)); };
    const draw = () => { clamp(); const [w,h] = size(); img.style.width = w + "px"; img.style.height = h + "px"; img.style.transform = `translate(${(V-w)/2 + x}px,${(V-h)/2 + y}px)`; };
    const close = () => { URL.revokeObjectURL(url); dlg.remove(); };
    img.onload = () => { nw = img.naturalWidth; nh = img.naturalHeight; base = Math.max(V/nw, V/nh); draw(); dlg.classList.add("on"); };
    img.onerror = () => { close(); toast("No pudimos abrir esa foto. Probá con otra (JPG, PNG o WebP)."); };
    img.src = url;
    zoom.oninput = () => { z = +zoom.value; draw(); };
    view.addEventListener("pointerdown", e => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a,b] = [...pts.values()]; pinch = Math.hypot(a[0]-b[0], a[1]-b[1]); pinchZ = z; } });
    view.addEventListener("pointermove", e => { const prev = pts.get(e.pointerId); if (!prev) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a,b] = [...pts.values()]; const d = Math.hypot(a[0]-b[0], a[1]-b[1]); z = Math.max(1, Math.min(4, pinchZ * d / (pinch || d))); zoom.value = z; }
      else { x += e.clientX - prev[0]; y += e.clientY - prev[1]; }
      draw(); });
    const up = e => { pts.delete(e.pointerId); }; view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    view.addEventListener("wheel", e => { e.preventDefault(); z = Math.max(1, Math.min(4, z * (e.deltaY < 0 ? 1.08 : 0.93))); zoom.value = z; draw(); }, { passive: false });
    dlg.addEventListener("click", async e => { const b = e.target.closest("[data-c]"); if (!b) { if (e.target === dlg) close(); return; }
      if (b.dataset.c === "no") { close(); return; }
      const c = document.createElement("canvas"); c.width = c.height = OUT; const k = OUT / V, [w,h] = size(), ctx = c.getContext("2d");
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, OUT, OUT); ctx.drawImage(img, ((V-w)/2 + x) * k, ((V-h)/2 + y) * k, w * k, h * k);
      c.toBlob(async blob => { try { if (!blob) throw new Error("vacía"); await fput("perfil-foto", blob); S.yo = { ...aspecto(miLook(), S.id), foto: "si", v: "" }; save(); await paintMe(); pintarSelector(); close(); community.caraElegida(); toast("Listo, ya es tu foto de perfil."); const dice = await community.foto(); if (dice) toast(dice); caraApp.alCambiar?.(); } catch(err) { close(); toast("No se pudo guardar la foto."); } }, "image/jpeg", .88);
    });
  }
  function paintMeInitial(){
    const ini = profileInitial();
    [["#me-img","#me-ini"]].forEach(([i,t]) => { const img = $(i), tx = $(t); if (!img || !tx) return; img.hidden = !meUrl; if (meUrl) img.src = meUrl; tx.hidden = !!meUrl; if (S.yo && !meUrl) tx.innerHTML = avatar(miLook(), "", "sm"); else if (ini) tx.textContent = ini; else tx.innerHTML = PERSON_ICO; });
    if (viewNow === "perfil") renderPremios();
  }
  async function paintMe(){
    const blob = await fget("perfil-foto"); if (meUrl) URL.revokeObjectURL(meUrl); meUrl = blob ? URL.createObjectURL(blob) : null;
    paintMeInitial(); caraApp.alCambiar?.();
  }
  if ($("#me-file")) {
    $("#me-file").onchange = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f || READ_ONLY) return;
      if (!["image/jpeg","image/png","image/webp"].includes(f.type) || f.size > MAX_PHOTO_INPUT_BYTES) { toast("No pudimos usar esa foto. Probá con otra (JPG, PNG o WebP)."); return; }
      cropMe(f); };
  }
  // Tocar la foto de arriba abre Mi perfil directamente.
  const meBtn = $("#me-btn");
  if (meBtn) meBtn.onclick = () => go("perfil");
  paintMe();
  function renderPerfil(){
    pintarMisDias();
    void final.refresh();
    void paintMe().then(pintarSelector);
    void community.quienSoy().then(x => { if (disposed || !isCurrentSession()) return; if (x) caraApp.nombre(x.nombre); if (!!x !== !!enComunidad) { enComunidad = x; renderPremios(); } $("#pf-nombre").hidden = !!x; });
    $("#pf-name").value = S.name; fillGrupos($("#pf-grupo"));
    $("#pf-goal").value = Object.hasOwn(PROFILE_GOALS,S.goal)?S.goal:"";
    $$('[data-seg="lugar"] button').forEach(b => b.classList.toggle("on", b.dataset.v === S.lugar));
    if ($("#bk-last")) $("#bk-last").textContent = S.bk ? "Último respaldo: " + new Date(S.bk).toLocaleDateString("es-AR",{day:"numeric",month:"long"}) + "." : "Todavía no guardaste ningún respaldo.";
    if ($("#fs-card")) $("#fs-card").hidden = true;
    if ($("#fs-st")) $("#fs-st").textContent = "No hay sincronización automática activa. Las fotos se adjuntan manualmente al compartir tu semana.";
    if ($("#wa-q")) $("#wa-q").href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent("Hola Leandro, tengo una duda del Reto ELESFIT 90")}`;
    const isInstalled = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if ($("#inst-fold")) $("#inst-fold").hidden = isInstalled;
    const syncCard=$("#weekly-sync-card"),select=$("#weekly-sync-week");
    if(syncCard&&firebaseProjectId!=="elesfit-90"&&typeof rankingClient?.getWeeklyProgress==="function"){
      syncCard.hidden=false;const max=Math.max(1,Math.min(13,Math.floor(today()/7)+1)),selected=Number(select.value)||max;
      select.replaceChildren(...Array.from({length:max},(_,i)=>new Option(`Semana ${i+1}`,String(i+1))));select.value=String(Math.min(selected,max));
    }
    if($("#photo-withdraw-card")&&firebaseProjectId!=="elesfit-90"&&typeof rankingClient?.removeInitialPhoto==="function")$("#photo-withdraw-card").hidden=false;
  }
  const syncButton=$("#weekly-sync-button");
  const photoWithdrawButton=$("#photo-withdraw-button");
  if(photoWithdrawButton)photoWithdrawButton.onclick=async()=>{
    if(disposed||!isCurrentSession()||photoWithdrawButton.disabled||firebaseProjectId==="elesfit-90")return;
    const pose=$("#photo-withdraw-pose").value,status=$("#photo-withdraw-status");
    if(!confirm("Retirar la copia privada compartida? La fotografía local se conserva."))return;
    photoWithdrawButton.disabled=true;
    try{await rankingClient.removeInitialPhoto(pose,uid);if(!disposed&&isCurrentSession())status.textContent="Copia remota retirada. Tu foto local se conserva.";}
    catch{if(!disposed&&isCurrentSession())status.textContent="No se pudo confirmar el retiro. Consultá al entrenador.";}
    finally{if(!disposed&&isCurrentSession())photoWithdrawButton.disabled=false;}
  };
  if(syncButton)syncButton.onclick=async()=>{
    if(disposed||!isCurrentSession()||syncButton.disabled||firebaseProjectId==="elesfit-90")return;
    const status=$("#weekly-sync-status"),week=Number($("#weekly-sync-week").value),baseKey=`${KEY}:weekly-sync:${authorization.groupId}:${week}`;
    const current=()=>!disposed&&isCurrentSession();
    syncButton.disabled=true;status.textContent="Comparando las copias…";
    try{
      const local=projectTrainingWeek(S,week);const stored=JSON.parse(localStorage.getItem(baseKey)||"null");
      const base=stored?.data?normalizeTrainingWeek(stored.data,week):null;
      const remote=await rankingClient.getWeeklyProgress(week,uid);if(!current())return;
      if(!remote.enabled){status.textContent="El respaldo remoto todavía no está habilitado.";return;}
      const data=remote.data===null?null:normalizeTrainingWeek(remote.data,week);
      const unchanged=()=>JSON.stringify(projectTrainingWeek(S,week))===JSON.stringify(local);
      if(!unchanged()){status.textContent="El progreso cambió; volvé a comparar.";return;}
      const plan=planWeeklyReconciliation({local,remote:data,base});
      if(plan.action==="conflict"){status.textContent="Hay diferencias entre las copias. Conservamos ambas; consultá al entrenador.";return;}
      if(plan.action==="propose-upload"){
        if(READ_ONLY){status.textContent="La edición está en modo solo lectura.";return;}
        const saved=await rankingClient.saveWeeklyProgress(week,uid,{data:plan.value,revision:remote.revision});if(!current())return;
        if(!saved.enabled||JSON.stringify(normalizeTrainingWeek(saved.data,week))!==JSON.stringify(normalizeTrainingWeek(plan.value,week)))throw Error("No se confirmó el respaldo");
        localStorage.setItem(baseKey,JSON.stringify({data:saved.data,revision:saved.revision}));status.textContent=unchanged()?"Respaldo guardado en tu cuenta.":"Respaldo guardado; hay cambios locales nuevos. Volvé a comparar.";
      }else if(plan.action==="propose-restore"){
        if(!confirm(`Recuperar la semana ${week} desde tu cuenta? Se conservarán fotos, medidas y notas locales.`)||!current()||!unchanged()){status.textContent="No se modificó el progreso.";return;}
        const restored=restoreTrainingWeek(S,week,plan.value);localStorage.setItem(KEY,JSON.stringify(restored));S=restored;
        localStorage.setItem(baseKey,JSON.stringify({data,revision:remote.revision}));status.textContent="Semana recuperada. No modificamos tus datos privados.";
      }else{if(data)localStorage.setItem(baseKey,JSON.stringify({data,revision:remote.revision}));status.textContent="Las copias coinciden.";}
    }catch(error){if(current())status.textContent=error?.status===409?"La copia remota cambió. Volvé a comparar.":"No se pudo verificar el respaldo. Tu copia local se conserva.";}
    finally{if(current())syncButton.disabled=false;}
  };
  $("#pf-name").addEventListener("input", e => { S.name = e.target.value.trim(); save(); paintMeInitial(); });
  if(!$("#pf-goal"))$("#pf-name").insertAdjacentHTML("afterend",`<label class="f" for="pf-goal">Objetivo actual</label><select class="inp" id="pf-goal"></select>`);
  if(!$("#pf-goal").options.length)$("#pf-goal").innerHTML=Object.entries(PROFILE_GOALS).map(([value,label])=>`<option value="${value}">${label}</option>`).join("");
  $("#pf-goal").disabled=ENDED;
  $("#pf-goal").onchange=e=>{if(!ENDED&&isCurrentSession()&&Object.hasOwn(PROFILE_GOALS,e.target.value)){S.goal=e.target.value;save();}};
  if(STAGING&&typeof rankingClient?.getCurrentGoal==="function"){
    if(!$("#goal-account"))$("#pf-goal").insertAdjacentHTML("afterend",'<div id="goal-account"><p class="small">Guardá tu objetivo en tu cuenta sin cambiar tu control inicial.</p><label><input id="goal-consent" type="checkbox"><span>Autorizo guardar mi objetivo actual en mi cuenta.</span></label><div class="goal-acts"><button type="button" class="btn ghost" id="goal-save">Guardar objetivo en mi cuenta</button><button type="button" class="btn-text" id="goal-load">Recuperar objetivo</button></div><p class="small" role="status" id="goal-status"></p></div>');
    const load=$("#goal-load"),persist=$("#goal-save"),status=$("#goal-status"),consent=$("#goal-consent");
    consent.checked=false;consent.disabled=READ_ONLY;persist.disabled=READ_ONLY;load.disabled=false;status.textContent="";
    let revision,working=false;
    const current=()=>!disposed&&isCurrentSession();
    const run=async action=>{
      if(!current()||working||(action==="save"&&(READ_ONLY||!consent.checked))) {if(current()&&action==="save"&&!READ_ONLY&&!working)status.textContent="Autorizá primero el guardado privado.";return;}
      const selected=$("#pf-goal").value;working=true;load.disabled=true;persist.disabled=true;
      try{
        if(action==="load"||revision===undefined){const remote=await rankingClient.getCurrentGoal(uid);if(!current())return;
          if($("#pf-goal").value!==selected){status.textContent="El objetivo local cambió. Volvé a consultar.";return;}
          if(remote.goal!==null&&!Object.hasOwn(PROFILE_GOALS,remote.goal))throw Error("Invalid goal");
          if(action==="load"){
            if(remote.goal===null){revision=null;status.textContent="Todavía no hay un objetivo guardado en tu cuenta.";return;}
            if(!confirm("Recuperar el objetivo de tu cuenta? No cambia tu control inicial."))return;
            $("#pf-goal").value=remote.goal;S.goal=remote.goal;if(!READ_ONLY)save();revision=remote.revision;status.textContent="Objetivo recuperado de tu cuenta.";return;
          }
          if(remote.goal!==null){status.textContent="Ya hay un objetivo en tu cuenta. Recuperalo antes de actualizarlo.";return;}
          revision=null;
        }
        if(!current()||!consent.checked||$("#pf-goal").value!==selected){status.textContent="No se guardó el objetivo. Revisá los cambios y la autorización.";return;}
        const saved=await rankingClient.saveCurrentGoal(uid,{goal:selected,revision,shareConsent:true});if(!current())return;
        if(saved.goal!==selected)throw Error("Goal not confirmed");revision=saved.revision;status.textContent=$("#pf-goal").value===selected?"Objetivo privado guardado en tu cuenta.":"Objetivo guardado; hay un cambio local nuevo.";
      }catch(error){if(current()){if(error?.status===409)revision=undefined;status.textContent=error?.status===409?"Cambió la versión de tu cuenta. Recuperá el objetivo antes de guardar.":"No pudimos confirmar la sincronización. Tu objetivo local se conserva.";}}
      finally{working=false;if(current()){load.disabled=false;persist.disabled=READ_ONLY;}}
    };
    load.onclick=()=>void run("load");persist.onclick=()=>void run("save");
  }

  $$('[data-seg="lugar"]').forEach(sg => sg.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; S.lugar = b.dataset.v; save(); $$('[data-seg="lugar"] button').forEach(x => x.classList.toggle("on", x.dataset.v === S.lugar)); }));
  
  /* ---------- respaldo ---------- */
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const unb64u = s => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));
  async function pack(){
    const data = new TextEncoder().encode(JSON.stringify(S));
    if ("CompressionStream" in window) { const s = new Blob([data]).stream().pipeThrough(new CompressionStream("deflate-raw")); return "z" + b64u(await new Response(s).arrayBuffer()); }
    return "j" + b64u(data);
  }
  async function unpack(code){
    const raw = unb64u(code.slice(1));
    if (code[0] === "z") { const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")); return JSON.parse(await new Response(s).text()); }
    return JSON.parse(new TextDecoder().decode(raw));
  }
  async function backupLink(){ return location.origin + location.pathname + "#r=" + await pack(); }
  async function doBackup(kind){
    try {
      const link = await backupLink();
      S.bk = Date.now(); save(); renderPerfil(); $("#bk-alert").hidden = true;
      if (kind === "copy") { await navigator.clipboard.writeText(link); toast("Link copiado. Guardalo en un lugar seguro."); }
      else open("https://wa.me/?text=" + encodeURIComponent("Mi respaldo del Reto ELESFIT 90 (" + new Date().toLocaleDateString("es-AR") + "). Abrilo para recuperar mi progreso:\n" + link), "_blank");
    } catch(e) { toast("No se pudo crear el respaldo"); }
  }
  $("#bk-wa").onclick = () => doBackup("wa"); $("#bk-copy").onclick = () => doBackup("copy");
  $("#bk-now").onclick = () => { if (!accountBackup?.view().enabled) { doBackup("wa"); return; } verRespaldo(); };
  // Las secciones de Mi cuenta vienen cerradas: quien llega por un aviso la encuentra abierta.
  function verRespaldo(){ go("perfil"); const cuenta=$("#backup-card"),x=cuenta&&!cuenta.hidden?cuenta:$("#bk-card"); $("#pf-sec-respaldo").open=true; requestAnimationFrame(()=>x.scrollIntoView({block:"center"})); }
  /* ---------- respaldo en la cuenta ---------- */
  function paintBackupAlert(hasProgress){
    const box=$("#bk-alert");if(!box)return;
    const v=accountBackup?.view(),label=$("#bk-alert-text"),button=$("#bk-now");
    if(!v?.enabled){box.hidden=!(hasProgress&&Date.now()-(S.bk||0)>7*864e5);return;}
    const msg=v.restore?["Tu cuenta tiene avance guardado que este celular no tiene.","Recuperar"]:v.conflicts?["Hay diferencias entre este celular y tu cuenta.","Revisar"]:!v.on&&hasProgress?["Tu avance está solo en este celular.","Respaldar"]:null;
    box.hidden=!msg;if(msg){label.textContent=msg[0];button.textContent=msg[1];}
  }
  let rankingSyncAt;
  function paintBackup(){
    const v=accountBackup.view(),card=$("#backup-card"),text=$("#backup-text"),acts=$("#backup-acts");if(!card)return;
    card.hidden=!v.enabled;$("#bk-card").hidden=v.enabled;if($("#rank-backup-note"))$("#rank-backup-note").hidden=!v.enabled||v.on;
    if($("#weekly-sync-card")&&v.on)$("#weekly-sync-card").hidden=true;if($("#goal-account"))$("#goal-account").hidden=v.on;
    paintBackupAlert(totalPct()>0);
    $("#pf-resp-st").textContent=!v.enabled?"":v.on?"Tu avance se guarda en tu cuenta":"Tu avance está solo en este celular";
    inicioPasos?.onBackupStateChange();
    if(!v.enabled)return;
    if(v.savedAt && v.savedAt!==rankingSyncAt){
      rankingSyncAt=v.savedAt;
      void community.premiosGuardados(); // con las semanas guardadas ya se puede comprobar la racha
      if($("#v-reto").classList.contains("on")&&retoTab==="ranking")void renderRanking();
    }
    const when=v.savedAt?new Date(v.savedAt).toLocaleString("es-AR",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit",hour12:false}):"";
    const change=async(b,job,done)=>{acts.querySelectorAll("button").forEach(x=>x.disabled=true);const r=await job();if(disposed||!isCurrentSession())return;if(done){toast(done);setTimeout(()=>location.reload(),900);}else paintBackup(r);};
    const say=(message,buttons)=>{text.textContent=message;acts.replaceChildren(...buttons.map(([label,cls,job,done])=>{const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=label;b.onclick=()=>void change(b,job,done);return b;}));};
    const off=["Dejar de respaldar","btn-text",async()=>accountBackup.turnOff()];
    if(v.restore)say(`Encontramos tu avance de esta etapa en tu cuenta. ${BACKUP_LOCAL_ONLY_NOTE}`,[["Recuperar mi avance","btn",()=>accountBackup.recover(),"Avance recuperado"],["Empezar vacío","btn-text",async()=>accountBackup.dismissRestore()]]);
    else if(!v.on)say(`Hoy tu avance está solo en este celular: si lo perdés, se pierde. Si activás el respaldo se guardan en tu cuenta tus entrenamientos, pasos, hábitos, objetivo, peso, medidas y pruebas. ${BACKUP_LOCAL_ONLY_NOTE}`,[["Activar respaldo","btn",()=>accountBackup.turnOn()]]);
    else if(v.conflicts)say("Este celular y tu cuenta tienen datos distintos. ¿Con cuál te quedás?",[["Lo de este celular","btn",()=>accountBackup.resolve("phone")],["Lo de mi cuenta","btn ghost",()=>accountBackup.resolve("account"),"Avance actualizado"]]);
    else if(v.rejected)say("Hay un dato que no pudimos guardar en tu cuenta. Revisá los números de tus controles. En este celular sigue todo.",[["Reintentar","btn ghost",()=>accountBackup.sync()],off]);
    else if(v.status==="closed")say("Esta edición ya cerró y no recibe cambios. Lo que estaba en tu cuenta sigue guardado; lo último que cambió puede haber quedado solo en este celular.",[]);
    else if(v.status==="error")say("Tu cuenta no confirmó el último guardado. Tu avance sigue en este celular y volvemos a intentar solos en un minuto.",[["Reintentar","btn ghost",()=>accountBackup.sync()],off]);
    else if(v.status==="offline")say("No pudimos llegar a tu cuenta. Tu avance sigue en este celular y se guarda solo cuando vuelva la conexión.",[["Reintentar","btn ghost",()=>accountBackup.sync()],off]);
    else if(v.status==="saving")say("Guardando…",[]);
    else say(`Tu avance se guarda solo.${when?" Última vez: "+when+".":""}`,[off]);
  }
  const backupFlush=()=>{if(document.visibilityState==="hidden")accountBackup?.flush();},backupOnline=()=>{if(accountBackup?.view().on)void accountBackup.sync();};
  // A las 23:59 del último día la app abierta pasa sola a solo lectura.
  let lastCallTimer=null;
  function lastCallEnd(){if(!disposed&&today()!==90){clearInterval(lastCallTimer);location.reload();}}
  function startAccountBackup(){
    if(!SESSION_RECORDS||!["getWeeklyProgress","saveWeeklyProgress","getAssessment","saveAssessment","getCurrentGoal","saveCurrentGoal"].every(k=>typeof rankingClient?.[k]==="function"))return;
    const backupStorageKey = stageTag === "beta" ? `${KEY}:account-backup:${authorization.groupId}:beta` : `${KEY}:account-backup:${authorization.groupId}`;
    accountBackup=createAccountBackup({client:rankingClient,uid,storage:localStorage,storageKey:backupStorageKey,
      scope:{editionId,groupId:authorization.groupId,stage:stageTag},
      getState:()=>S,setState:next=>{S=next;recuperarCofres(S,bestStreak(dayPos(currentWeek())));recuperarRegalos(S,weekPct);localStorage.setItem(KEY,JSON.stringify(S));/* avance recuperado: se muestra el resumen de insignias, no logros «nuevos» */localStorage.removeItem(winKey());},
      getWeek:()=>{const d=today();return d<0?0:Math.min(13,Math.floor(d/7)+1);},isCurrent:()=>!disposed&&isCurrentSession(),onChange:paintBackup});
    document.addEventListener("visibilitychange",backupFlush);window.addEventListener("online",backupOnline);
    void accountBackup.start();
  }
  async function checkRestore(){
    if (location.hash.includes("r=")) {
      toast("Encontramos un respaldo anterior. La importación segura estará disponible cuando terminemos la migración; tus datos originales no se modificaron.");
    }
  }
  
  /* ---------- Comunidad: muro, comentarios, fuerza y a quién seguís ---------- */
  // Lo que se puede compartir sale del progreso real; el servidor solo acepta estos datos acotados.
  function resumenDe(n,i){
    const s=slots(n)[i],{mode}=sessionMode(n,i);if(!s||!s.r)return null;
    const lista=resumenSesion(S,{rutina:s.r,semana:n,sesion:i,modo:mode,porSesion:SESSION_RECORDS,clave:j=>trainingKey(s.r,j,n,i)});
    if(!lista.length)return null;
    const kg=lista.reduce((a,x)=>{const e=R[s.r][x.ejercicio];return a+kilosMovidos(S.sets[trainingKey(s.r,x.ejercicio,n,i)],exerciseLogMode(mode==="casa"?e[1]:e[0],e[2]));},0);
    return {rutina:s.r,modo:mode,lista,minutos:minutosDe(S,n,i),kilos:Math.min(200000,Math.round(kg))};
  }
  // Lo que necesita la pantalla completa al terminar (reproductor.js no es un módulo).
  window.ElesfitEntreno={
    alTerminar: () => sonar("entreno"),
    numeros(){const s=$("#s-body .tr-ses"),r=s&&resumenDe(openW,+s.dataset.i);return {minutos:r?.minutos||0,kilos:r?.kilos||0,rafi:rafagaImg(Math.max(1,streakDays(currentWeek())),false)};},
    resumen(){const s=$("#s-body .tr-ses");return s?resumenDe(openW,+s.dataset.i)?.lista||null:null;},
    recordAbierto,cerrarRecord,cuerpo,encender,juntar,nombres,
    // Comunidad ofrece el último entreno completo: solo se muestra el botón si es este.
    puedePublicar(){const s=$("#s-body .tr-ses");if(!s||!W(openW).s[+s.dataset.i])return false;const k=routineSlots(openW).findIndex(x=>x.i===+s.dataset.i)+1;return community.puedePublicar(`S${openW}-E${k}`)&&communityShareables().some(x=>x.body.kind==="entreno"&&x.body.week===openW&&x.body.session===k);},
    publicar(cerrar){const s=$("#s-body .tr-ses"),k=routineSlots(openW).findIndex(x=>x.i===+s.dataset.i)+1,ref=`S${openW}-E${k}`;cerrar();
      // Cada pantalla que se cierra vuelve atrás en el historial; la hoja de publicar se abre cuando terminaron, si no la cierran a ella.
      const cuando=(listo,hacer,resto=30)=>{if(listo()||!resto)hacer();else setTimeout(()=>cuando(listo,hacer,resto-1),30);};
      cuando(()=>!history.state?.player,()=>{go("comunidad");cuando(()=>!popping&&!history.state?.sheet,()=>{
        // Si hay un festejo esperando (racha o insignia), se ve primero.
        const abrir=()=>{if(disposed||viewNow!=="comunidad")return;if(streakCelEl||streakCelClose||winQueue.length)setTimeout(abrir,250);else community.publicar(ref);};clearTimeout(winTimer);checkWins();abrir();});});},
  };
  function communityShareables(){
    const out=[],c=currentWeek();
    for(let n=13;n>=1&&!out.length;n--){const w=S.w[n];if(!w||!w.s)continue;const slots=routineSlots(n);
      for(let k=slots.length-1;k>=0;k--){if(w.s[slots[k].i]){if(k<7){const x={label:`Entreno ${k+1} · semana ${n}`,body:{kind:"entreno",week:n,session:k+1}},r=resumenDe(n,slots[k].i);if(r)Object.assign(x,{detalle:escribirDetalle(r.rutina,r.modo,r.lista,false),conPesos:escribirDetalle(r.rutina,r.modo,r.lista,true),minutos:r.minutos,kilos:r.kilos});out.push(x);
      // Un récord suelto se ofrece solo para una chispa: lo que se cuenta es ese peso.
      if(r)for(const z of r.lista.filter(z=>z.record).slice(0,2)){const d=escribirDetalle(r.rutina,r.modo,[z],true);out.push({id:`record|${z.ejercicio}`,soloChispa:true,label:`Récord en ${z.nombre.charAt(0).toLowerCase()+z.nombre.slice(1)}`,body:x.body,detalle:d,conPesos:d});}}break;}}}
    for(let n=13;n>=1;n--){if(S.w[n]&&weekPct(n)===100){out.push({label:`Semana ${n} completa`,body:{kind:"semana",week:n}});break;}}
    const st=c.before?0:streakDays(c);if(st>0)out.push({label:`Racha de ${Math.min(st,91)} ${st===1?"día":"días"}`,body:{kind:"racha",days:Math.min(st,91)}});
    return out;
  }
  const community=mountCommunity({root:$("#v-comunidad"),disenar:disenarFoto,puesto:puestoDe,jefes:estanteJefes,premios:{leer:()=>leerCofres(S),respaldo:()=>!accountBackup?.view().enabled?"":accountBackup.view().on?"activo":"apagado",emparejar:cuentaTiene=>{const antes=JSON.stringify(S.cofres),mandar=emparejarPremios(S,cuentaTiene);if(JSON.stringify(S.cofres)!==antes)guardarCofres();return mandar;},guardados:()=>{premiosEnCuenta(S);guardarCofres();},activarRespaldo:()=>verRespaldo()},cara:caraApp,ownName:()=>S.name,client:rankingClient,shareables:communityShareables,readOnly:ENDED,suggestedName:S.rankingDisplayName||S.name||"",vistas:{leer(que="chispas"){try{return JSON.parse(localStorage.getItem(`${KEY}:${que}-vistas`)||"[]");}catch{return[];}},guardar(l,que="chispas"){try{localStorage.setItem(`${KEY}:${que}-vistas`,JSON.stringify(l));}catch{/* sin lugar: vuelven a aparecer como nuevas */}}},isCurrent:()=>!disposed&&isCurrentSession(),onBadges:list=>{communityWins=list;maybeCelebrateStreak();}});

  /* ---------- navegación ---------- */
  // Las pantallas quedan armadas: al volver con la barra de abajo, cada una sigue donde estaba.
  const alturas={};
  function go(v,volver=false){
   if(!$("#sheet").classList.contains("on"))alturas[viewNow]=scrollY;
   if(v==="reto"&&volver&&viewNow!=="reto"&&alturas.reto!==undefined){/* sigue en la pestaña que miraba */}
   else if(v==="reto"||v==="ranking"){retoTab="ranking";v="reto";}
   if(v==="mapa"){retoTab="mapa";v="reto";}
   if(v==="insignias"){retoTab="logros";v="reto";}
   if(v==="anatomia"&&viewNow!=="anatomia")anatomyBack={v:viewNow,rutina:$("#sheet").classList.contains("on")};
   if(v==="semana"){if(meBtn)meBtn.classList.remove("on");openTraining(currentWeek().n);if(!guiando)explicar("semana");return}
   const altura=volver&&viewNow!==v?alturas[v]||0:0;closeSheet();viewNow=v;
   $$(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));
   if(v==="cambios") changes.load();
   const navKey=v==="cambios"||v==="avisos"||v==="nutricion"||v==="receta"||v==="todo"?"inicio":v==="racha"?"inicio":v==="perfil"||v==="anatomia"?"":v;
   if(meBtn)meBtn.classList.toggle("on",v==="perfil"||v==="anatomia");$("#top-av")?.classList.toggle("on",v==="avisos");
   paintTopStreak();if(v==="todo")pintarTodo();if(v==="inicio"){renderHome();betaUi?.refresh();}if(v==="progreso")renderProg();if(v==="avisos")void avisos.abrir();if(v==="nutricion")pintarNutricion($("#nu-box"));if(v==="perfil"){renderPerfil();betaUi?.refresh();}renderReto();if(v==="anatomia")openAnatomy();if(v==="racha")renderStreak();if(v==="comunidad")community.entrar();
   scrollTo({top:altura,behavior:"instant"});
   $$(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===navKey));
   syncTab();if(!guiando)explicar(v);
  }
  // Atlas muscular: el cuerpo por capas. Desde un ejercicio de la rutina abre con sus músculos encendidos.
  let atlasFrom=null,anatomyBack={v:"perfil"};
  document.addEventListener("click",e=>{if(!e.target.closest("#an-back"))return;const {v,rutina}=anatomyBack;go(v);if(rutina)go("semana");});
  function openAnatomy(){const f=atlasFrom;atlasFrom=null;const pos=dayPos(currentWeek()),sesiones=[];for(let j=Math.max(0,pos-7);j<=pos;j++)if(dayTrained(j)){const n=Math.floor(j/7)+1,i=sesionDe(semanaDe,j),s=slots(n)[i];if(s?.r)sesiones.push({dias:pos-j,rutina:s.r,lugar:sessionMode(n,i).mode==="casa"?"casa":"gym"});}
    montarAtlas($("#at-box"),{alElegir:()=>{vibrar(25);void sonarToque();},lugar:S.lugar==="casa"?"casa":"gym",sesiones:pos<0?null:sesiones,desde:f&&{routine:f.routine,slot:f.slot-1,context:f.context==="home"?"casa":"gym",label:f.label}});}
  $$(".nav button").forEach(b=>b.onclick=()=>{void sonarToque();go(b.dataset.v,true);});
  $("#go-map").onclick=()=>go("mapa");document.addEventListener("click",e=>{const b=e.target.closest("[data-receta]");if(b&&pintarReceta($("#nu-receta"),b.dataset.receta))go("receta");});
  document.addEventListener("click",e=>{
    const rk=e.target.closest("[data-rk]");if(rk){streakMonth+=+rk.dataset.rk;diaVisto=null;renderStreak();return;}
    const dv=e.target.closest("[data-rk-dia]");if(dv){diaVisto=+dv.dataset.rkDia;renderStreak();$(`[data-rk-dia="${diaVisto}"]`)?.focus({preventScroll:true});return;}
    const ab=e.target.closest("[data-rk-abrir]");if(ab){const j=+ab.dataset.rkAbrir;openDay(Math.floor(j/7)+1,j%7);return;}
    const lg=e.target.closest("[data-logros]");if(lg){filtroLogros=lg.dataset.logros;const x=lg.parentElement.scrollLeft;renderBadges();const n=$(`[data-logros="${filtroLogros}"]`),fila=n.parentElement;fila.scrollLeft=x;const f=fila.getBoundingClientRect(),b=n.getBoundingClientRect();fila.scrollLeft+=b.left+b.width/2-f.left-f.width/2;n.focus({preventScroll:true});return;}
    if(e.target.closest("[data-share='racha']")){shareStreak();return;}if(e.target.closest("[data-share='progreso']")){shareProgress();return;}
    if(e.target.closest("#pf-invite,[data-invite]")){shareInvite();return;}
  });
  document.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b){const v=b.dataset.go;if(v==="semana")go("semana");else go(v);}});
  // Accesos con nombre: el canal, el perfil de la comunidad y el respaldo se abren directo.
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-ir]");if(!b)return;const a=b.dataset.ir;
    if(a==="canal"){community.canal();go("comunidad");}
    else if(a==="perfil"||a==="editar")void community.miPerfil(a==="editar").then(ok=>{if(!ok&&!disposed){community.perfil();go("comunidad");}});
    else if(a==="respaldo")verRespaldo();
  });
  /* ---------- guía de inicio de Rafi ---------- */
  // La guía muestra las pantallas de verdad, sin sumar pasos al botón Atrás.
  let guiando = false;
  const irSinHistorial = v => {
    const hoja = $("#sheet").classList.contains("on"), tab = {ranking:"reto",reto:"ranking",mapa:"mapa",insignias:"logros"};
    if (v === "semana" ? hoja && $("#sheet").dataset.mode === "train" : !hoja && (v === "reto" || v === "mapa" || v === "insignias" ? viewNow === "reto" && retoTab === tab[v] : viewNow === v)) { if (v === "inicio") scrollTo(0,0); return; }
    popping = guiando = true; if (hoja) closeSheet(true); go(v); popping = guiando = false;
  };
  let guiaDesde = "inicio";
  var guiaRafi = crearControladorGuia({
    nombre: () => S.name,
    alPaso: p => { if (p.vista) irSinHistorial(p.vista); },
    alAbrir({ sobre }) {
      $("#toast")?.classList.remove("on");
      if (!sobre) closeSheet();
      closeStreakCelebration();
      cerrarRecord();
      guiaDesde = viewNow;
      if (!history.state?.guiaRafi) history.pushState({ guiaRafi: 1 }, "");
    },
    alCerrar(motivo, suelto) {
      if (!suelto && (motivo === "terminar" || motivo === "saltar")) { marcarGuiaVista(); entradaRecien = true; }
      if (!suelto && !disposed) irSinHistorial(motivo === "terminar" ? "inicio" : guiaDesde);
      if (history.state?.guiaRafi && motivo !== "reemplazo" && motivo !== "destruir") {
        popping = true;
        history.back();
      }
      if (!disposed) maybeCelebrateStreak(500);
    },
  });
  const btnGuiaRafi = $("#pf-guia-rafi");
  if (btnGuiaRafi) btnGuiaRafi.onclick = () => { guiaRafi.abrir(); };
  if ($("#pf-guia-tabs")) $("#pf-guia-tabs").onclick = () => { S.guiaRafi = 1; S.guiaTabs = { perfil: 1 }; persistLocal(); toast("Listo. Abrí cualquier pestaña y te la explico."); };
  /* Recorrido corto dentro de cada pantalla, la primera vez que se abre. `S.guiaRafi` en 2: no mostrar ninguno. */
  let entradaRecien = false, esperaRecorrido = 0;
  const pantallaAbierta = () => $("#sheet").classList.contains("on") ? ($("#sheet").dataset.mode === "train" ? "semana" : "") : viewNow;
  const seVe = q => [...document.querySelectorAll(q)].some(x => x.getClientRects().length);
  function explicar(v, vueltas = 0){
    clearTimeout(esperaRecorrido);
    const clave = v === "comunidad" && seVe("#cm-join") ? "sumarse" : v, plan = RECORRIDOS[clave];
    if (!plan || disposed || S.guiaRafi !== 1 || S.guiaTabs?.[clave] || READ_ONLY || ENDED || vueltas > 25 || (v === "inicio" && entradaRecien) || pantallaAbierta() !== v) return;
    const ocupada = guiaRafi.abierta() || streakCelEl || streakCelClose || studioOpen() || document.body.classList.contains("pl-on") || $("#welcome").classList.contains("on") || accountBackup?.view().restore > 0 || document.querySelector('.ef-boot, [aria-modal="true"]:not(#sheet), dialog[open]');
    // La primera vuelta siempre espera: así se ve la pantalla antes de explicarla y termina el movimiento del historial.
    if (!vueltas || popping || ocupada || !seVe(plan.espera)) { esperaRecorrido = setTimeout(explicar, 400, v, vueltas + 1); return; }
    guiaRafi.abrir({ sobre: true, pasos: plan.pasos.filter(p => !p.si || seVe(p.si)),
      alFin: motivo => { if (motivo === "destruir" || motivo === "reemplazo") return; S.guiaTabs = { ...S.guiaTabs, [clave]: 1 }; persistLocal(); if (v === "reto" && !disposed) irSinHistorial("reto"); } });
  }

  // Después de tres días o más sin entrar, Rafi recibe a la persona. Cuenta lo hecho, nunca lo que faltó.
  function saludarAlVolver() {
    const clave = `${KEY}:visita`, hoy = today(); let antes = null;
    try { antes = JSON.parse(localStorage.getItem(clave)); localStorage.setItem(clave, JSON.stringify(hoy)); } catch { return; }
    if (!Number.isInteger(antes) || hoy - antes < 3 || currentWeek().before || READ_ONLY || ENDED || !S.name || !S.guiaRafi || accountBackup?.view().restore > 0) return;
    const entrenos = Object.values(S.w).reduce((n, w) => n + (w.s || []).filter(Boolean).length, 0), mejor = bestStreak(dayPos(currentWeek()));
    const hecho = [entrenos && `${entrenos} ${entrenos === 1 ? "entreno" : "entrenos"}`, mejor && `una mejor racha de ${mejor} ${mejor === 1 ? "día" : "días"}`].filter(Boolean).join(" y ");
    const pos = dayPos(currentWeek()), toca = planDay(pos) && !dayTrained(pos);
    // Espera a que termine la animación de inicio y nunca se encima con otro aviso.
    const saludar = (vueltas = 0) => {
      if (disposed || vueltas > 40) return;
      if (document.querySelector(".ef-boot")) { setTimeout(saludar, 250, vueltas + 1); return; }
      if (viewNow !== "inicio" || guiaRafi.abierta() || document.querySelector('[aria-modal="true"]:not(#sheet), dialog[open], #sheet.on')) return;
      guiaRafi.abrir({ pasos: [{ titulo: "Qué bueno verte{nombre}", texto: `${hecho ? `Lo que hiciste sigue acá: ${hecho}. ` : ""}Seguimos desde hoy.`, boton: toca ? "Entrenar hoy" : "Ver mi día", otro: toca ? "Ahora no" : "", vista: "inicio", foco: "#go-week", cara: "risa" }],
        alFin: motivo => { if (toca && motivo === "terminar") setTimeout(() => { if (!disposed) $("#go-week").click(); }, 60); } });
    };
    setTimeout(saludar, 2000);
  }

  /* ---------- bienvenida ---------- */
  function welcome(){
    fillGrupos($("#w-grupo")); $$('[data-seg="lugar"] button').forEach(b => b.classList.toggle("on", b.dataset.v === S.lugar));
    $("#welcome").classList.add("on");
const card = $("#welcome"), name = $("#w-name");
    const step = n => {
      card.dataset.step = n;
      $("#toast").classList.remove("on");
      $$("#welcome .w-step").forEach(x => { x.hidden = +x.dataset.s !== n; });
      $("#w-count").textContent = `Paso ${n} de 5`; $("#w-back").hidden = n === 1;
      if (n === 5) $("#w-hi").textContent = `Listo, ${name.value.trim()}`;
      card.scrollTop = 0; const h = $(`#welcome .w-step[data-s="${n}"] h1`); if (n > 1) h.focus({preventScroll:true});
    };
    const named = () => { if (name.value.trim()) return true; step(1); name.focus(); toast("Escribí tu nombre"); return false; };
    const rafi = $("#w-rafi"), reaccionar = () => { const cara = name.value.trim() ? "risa" : "calma"; if (rafi.dataset.cara !== cara) { rafi.dataset.cara = cara; rafi.src = `ui/rafi/fijas/cara-${cara}.webp`; } };
    name.oninput = reaccionar; reaccionar();
    $("#w-n1").onclick = () => { if (named()) { name.blur(); step(2); } };
    name.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#w-n1").click(); } };
    $("#w-nc").onclick = () => { if (!S.yo) S.yo = aspecto(null, S.id); step(3); };
    $("#w-foto").onclick = () => caraApp.elegir();
    $("#w-n2").onclick = () => step(4);
    let dias = [...misDias()]; montarDias($("#w-dias"), {elegidos:dias, alCambiar:p => { dias = p; $("#w-n3").disabled = p.length !== 3; }});
    $("#w-n3").disabled = false; $("#w-n3").onclick = () => { if (dias.length !== 3) return; $("#w-plan-dias").textContent = nombrarDias(dias)[0].toUpperCase() + nombrarDias(dias).slice(1); step(5); };
    pintarSelector();
    const mapa = $("#w-mapa"), marcarQuien = () => mapa.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.quien === "f") === (quienVa() === "mujer"))));
    mapa.onclick = e => { const b = e.target.closest("[data-quien]"); if (!b) return; try { localStorage.setItem("e90-hero", b.dataset.quien); } catch {} marcarQuien(); vib(); void sonarToque(); };
    marcarQuien();
    $("#w-back").onclick = () => step(Math.max(1, +card.dataset.step - 1));
    $("#w-go").onclick = async () => {
      if (!named()) return;
      S.name = name.value.trim(); S.grupo = authorization.groupId; if (dias.length === 3 && dias.join() !== misDias().join()) elegirDias(dias); else save(); paintMeInitial(); card.classList.remove("on"); renderHome();
      if (!S.guiaRafi && guiaRemotaProm) {
        await Promise.race([guiaRemotaProm, new Promise((r) => setTimeout(r, 400))]);
      }
      if (!disposed) inicioPasos?.onWelcomeFinished();
      if (!disposed && !S.guiaRafi && !(accountBackup?.view().restore > 0)) guiaRafi.abrir();
    };
    step(1);
  }
  
  /* ---------- extras ---------- */
  function esc(s){ return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function toast(m, tono){ if (guiaRafi?.abierta()) return; avisoRafi($("#toast"), m, tono); }
  const vib = () => vibrar(15);
  function confetti(){
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = $("#conf"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
    const P = Array.from({length:90}, () => ({x:innerWidth/2, y:innerHeight*.55, vx:(Math.random()-.5)*14, vy:-Math.random()*15-6, s:Math.random()*7+4, r:Math.random()*6, c:["#E6454D","#ffffff","#8C8C8C","#ffffff","#A13036"][Math.floor(Math.random()*4)]}));
    let f = 0; (function loop(){ x.clearRect(0,0,c.width,c.height); P.forEach(p => { p.x+=p.vx; p.y+=p.vy; p.vy+=.45; p.r+=.1; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); }); if (++f < 110) requestAnimationFrame(loop); else x.clearRect(0,0,c.width,c.height); })();
  }
  const snd = $("#snd"); snd.setAttribute("aria-checked", String(sonidosActivos()));
  const tiposSonido = $("#snd-l"), pintarSonidos = () => {
    const si = sonidosActivos(); snd.setAttribute("aria-checked", String(si)); $("#map-son").setAttribute("aria-checked", String(si)); tiposSonido.hidden = !si;
    tiposSonido.querySelectorAll("[data-snd]").forEach(b => b.setAttribute("aria-checked", String(tipoActivo(b.dataset.snd))));
  };
  tiposSonido.innerHTML = TIPOS.map(([id, nombre, que]) => `<li><button type="button" class="cm-tog" data-snd="${id}" role="switch"><span>${nombre}<small>${que}</small></span><i></i></button><button type="button" class="snd-p" data-probar="${id}" aria-label="Probar el sonido de ${nombre.toLowerCase()}">Probar</button></li>`).join("");
  tiposSonido.onclick = e => {
    const t = e.target.closest("[data-snd]"), p = e.target.closest("[data-probar]");
    if (t) { ponerTipo(t.dataset.snd, !tipoActivo(t.dataset.snd)); pintarSonidos(); } else if (p) void probarTipo(p.dataset.probar);
  };
  pintarSonidos();
  $("#map-son").onclick = () => { const si = !sonidosActivos(); ponerSonidos(si); pintarSonidos(); if (si) void sonarToque(); toast(si ? "Sonidos prendidos" : "Sonidos apagados"); };
  snd.onclick = () => { const si = !sonidosActivos(); ponerSonidos(si); pintarSonidos(); if (si) sonar("serie"); };
  const vibBtn = $("#vib"); vibBtn.hidden = !hayVibracion(); vibBtn.setAttribute("aria-checked", String(vibracionActiva()));
  vibBtn.onclick = () => { const si = !vibracionActiva(); ponerVibracion(si); vibBtn.setAttribute("aria-checked", String(si)); vibrar(30); };
  document.addEventListener("pointerdown", prepararSonidos, { once: true });
  document.addEventListener("descanso-listo", () => sonar("descanso"));
  document.addEventListener("descanso-cuenta", () => sonar("cuenta"));
  $("#thm").onclick = () => { const r = document.documentElement, n = r.getAttribute("data-theme") === "light" ? "dark" : "light"; r.setAttribute("data-theme", n); try { localStorage.setItem("elesfit-theme", n); } catch(e){} renderHome(); };
  let dp; addEventListener("beforeinstallprompt", e => { e.preventDefault(); dp = e; $("#inst-btn").hidden = false; });
  $("#inst-btn").onclick = async () => { if (!dp) return; dp.prompt(); dp = null; $("#inst-btn").hidden = true; };
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(()=>{}));
  
  const changes = mountChanges({root:$("#v-cambios"),uid,client:rankingClient,shrink,read:fget,save:fput,readOnly:READ_ONLY});
  const removeDeletion = mountDeletion({client:rankingClient,uid,done:async pending=>{
    try { await nativeStepCounter()?.stop({uid,editionId,erase:true}); }
    finally { await onDeleted(pending); }
  }});
  let betaUi = null, inicioPasos = null;
  const stageTag = authorization.beta ? "beta" : "reto";
  /* ---------- inicio ---------- */
  (async () => {
    await checkRestore();
    if (teniaEstadoPrevio && !S.guiaRafi) marcarGuiaVista();
    else if (S.guiaRafiPend) void syncGuiaVistaRemota();
    else if (!S.guiaRafi && typeof rankingClient?.getGuideState === "function") {
      guiaRemotaProm = rankingClient.getGuideState(uid)
        .then((r) => { if (!disposed && r?.seen) { S.guiaRafi = 2; delete S.guiaRafiPend; persistLocal(); } })
        .catch(() => {});
    }
    renderHome();
    inicioPasos = mountInicioPasos({
      tests: TESTS,
      storage: localStorage,
      storagePrefix: `${KEY}:${authorization.groupId}:${stageTag}`,
      getState: () => S,
      onSaveStartMetrics: (filled) => {
        save();
        renderHome();
        renderPerfil();
        if (filled) toast("Punto de partida guardado");
      },
      getBackup: () => accountBackup,
      hasWorkout: () => Object.values(S.w).some(w => (w.s || []).some(Boolean)),
      getServerNow: serverNow,
      isReadOnly: () => READ_ONLY,
      isBusy: () => !!(guiaRafi?.abierta() || streakCelEl || streakCelClose || studioOpen() || document.body.classList.contains("pl-on") || $("#welcome")?.classList.contains("on") || $("#share-dlg")?.classList.contains("on") || $("#sheet")?.classList.contains("on")),
      isCurrent: () => !disposed && isCurrentSession(),
      onBackupChanged: () => { if (accountBackup) paintBackup(); },
      onRecovered: () => { toast("Avance recuperado"); setTimeout(() => location.reload(), 700); },
      toast,
    });
    startAccountBackup();
    saludarAlVolver(); setTimeout(explicar, 2600, "inicio");
    maybeCelebrateStreak(1200);
    void traerPremios().finally(() => { if (!disposed) void revisarPodio(); });
    setTimeout(() => { if (!disposed) { void community.check(); void mirarNovedades(); } }, 2500);
    // El muro se trae con la app quieta: al tocar «Comunidad» ya está. Con ahorro de datos se espera a que entre.
    setTimeout(() => { if (!disposed && viewNow !== "comunidad" && !navigator.connection?.saveData) community.precargar(); }, 4000);
    if (LAST_CALL) { document.addEventListener("visibilitychange", lastCallEnd); lastCallTimer = setInterval(lastCallEnd, 30000); }
    if (!S.name) welcome();
    betaUi = mountBetaExperience({
      beta: authorization.beta || null,
      initialConsent: authorization.betaSocialConsent || null,
      storage: localStorage,
      storagePrefix: `${KEY}:${authorization.groupId}`,
      getServerNow: serverNow,
      client: rankingClient,
      isBusy: () => !!(guiaRafi?.abierta() || streakCelEl || streakCelClose || studioOpen() || document.body.classList.contains("pl-on") || $("#welcome")?.classList.contains("on") || $("#share-dlg")?.classList.contains("on") || $("#sheet")?.classList.contains("on") || inicioPasos?.isModalOpen()),
      isCurrent: () => !disposed && isCurrentSession(),
      toast,
    });
    inicioPasos.evaluate();
    void final.refresh();
    // Solo la app maestra (maestra/) pasa esta función: abre cada festejo con una cuenta de ejemplo.
    maestra?.({ S, toast, go, confetti, showWin, showStreakCelebration, badgeData: () => badgeData(currentWeek()), dias: () => { const c = currentWeek(), pos = dayPos(c), base = Math.floor(pos / 7) * 7; return ["L","M","M","J","V","S","D"].map((label, i) => ({label, done:base + i <= pos && dayHit(base + i), today:base + i === pos})); },
      racha: () => streakDays(currentWeek()), verVista: id => { vistaElegida = id; go("racha"); renderStreak(); }, verRegalo, openWeek, openTraining, abrirRopero, abrirPremios, renderPath: () => renderPath(currentWeek(), true), mirarPodio, guia: () => guiaRafi.abrir(),
      recorrido: v => guiaRafi.abrir({ sobre: true, pasos: RECORRIDOS[v].pasos.filter(p => !p.si || seVe(p.si)), alFin() {} }), festejarAro,
      shareStreak, shareProgress, shareWorkout, shareDiploma, shareBadge, shareCofre, shareSemana: n => shareSemana(semanaCerrada(n)), shareFase: n => shareFase(faseDe(n)) });
  })();
  
  return async () => {
    disposed=true;if(syncButton)syncButton.onclick=null;if(photoWithdrawButton)photoWithdrawButton.onclick=null;if(btnGuiaRafi)btnGuiaRafi.onclick=null;
    guiaRafi.destruir();
    changes.dispose();
    removeDeletion();
    betaUi?.dispose();betaUi=null;inicioPasos?.dispose();inicioPasos=null;
    clearTimeout(winTimer);winQueue=[];document.removeEventListener("click",tocarCofre);document.removeEventListener("click",tocarRegalo);vestir(null);document.querySelectorAll("dialog:is(.cf-elegir,.rg-ap,.rg-aviso,.vr-momento)").forEach(x=>x.remove());clearInterval(lastCallTimer);document.removeEventListener("visibilitychange",lastCallEnd);
    community.dispose?.();
    accountBackup?.stop();document.removeEventListener("visibilitychange",backupFlush);window.removeEventListener("online",backupOnline);
    clearTimeout(premiosReloj);quitarAvisos();camino.quitar();
    if(homeStepPoll){clearInterval(homeStepPoll);homeStepPoll=null;}
    clearMonolito();document.removeEventListener("visibilitychange",monolitoVisibility);
    try { if (typeof stopPedometer === "function") await stopPedometer(); } catch {}
    for (const url of Object.values(urls)) {
      try { URL.revokeObjectURL(url); } catch {}
    }
    for (const key of Object.keys(urls)) delete urls[key];
    try { if (dbp) (await dbp).close(); } catch {}
    dbp = null;
    document.body.classList.remove("read-only");
    closeStreakCelebration();
    montarRafaga(null);
  };
}
