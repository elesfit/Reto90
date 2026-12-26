// Editorial production definitions. Keys are exact labels from the existing
// routine table. A specific demonstration is not a new workout prescription.
// ef-ex-* = pinned upstream catalog; ef-reto-* = local extension, not upstream.
const E = (id, name, equipment, difficulty, note = "") => ({ id, name, equipment, difficulty, note });
export const RETO_PRODUCTION = Object.freeze({
  "Sentadilla goblet": [E("ef-ex-1760","Sentadilla goblet con mancuerna","Mancuerna","Inicial")],
  "Sentadilla goblet con mochila o mancuerna": [E("ef-ex-1760","Sentadilla goblet con mancuerna","Mancuerna","Inicial"),E("ef-reto-goblet-mochila","Sentadilla goblet con mochila","Mochila lastrada","Inicial")],
  "Press de pecho en máquina": [E("ef-ex-0576","Press de pecho en máquina","Máquina de pecho","Inicial","Demostración de una máquina representativa; verificar modelo")],
  "Flexiones inclinadas en mesa o banco": [E("ef-ex-0493","Flexiones inclinadas","Banco o mesa firme","Inicial")],
  "Remo en polea sentado": [E("ef-ex-0861","Remo en polea sentado","Polea baja","Inicial")],
  "Remo con mancuerna o banda": [E("ef-ex-0292","Remo unilateral con mancuerna","Mancuerna","Inicial"),E("ef-ex-3144","Remo sentado con banda","Banda de resistencia","Inicial","Variante de demostración; revisar anclaje")],
  "Hip thrust en máquina o banco": [E("ef-reto-hip-thrust-maquina","Hip thrust en máquina","Máquina de hip thrust","Intermedio"),E("ef-reto-hip-thrust-banco","Hip thrust en banco","Banco estable; carga opcional","Intermedio")],
  "Puente de glúteos": [E("ef-ex-3013","Puente de glúteos en suelo","Suelo / colchoneta","Inicial")],
  "Plancha": [E("ef-reto-plancha-frontal","Plancha frontal isométrica","Suelo / colchoneta","Inicial")],
  "Prensa": [E("ef-ex-0739","Prensa de piernas a 45°","Prensa de piernas","Inicial","Representativa; el tipo de prensa no está especificado")],
  "Zancada estática": [E("ef-ex-2368","Zancada estática (split squat)","Peso corporal","Inicial")],
  "Jalón al pecho": [E("ef-ex-0198","Jalón al pecho en polea","Polea alta","Inicial")],
  "Remo con banda o remo invertido bajo una mesa firme": [E("ef-ex-3144","Remo sentado con banda","Banda de resistencia","Inicial","Variante de demostración; revisar anclaje"),E("ef-reto-remo-mesa","Remo invertido bajo mesa firme","Mesa estable apta para soportar carga","Intermedio","Revisar estabilidad antes de filmar")],
  "Peso muerto rumano con mancuernas": [E("ef-ex-1459","Peso muerto rumano con mancuernas","Mancuernas","Intermedio")],
  "Peso muerto rumano con mochila": [E("ef-reto-rumano-mochila","Peso muerto rumano con mochila","Mochila lastrada","Intermedio")],
  "Press de hombro con mancuernas, sentado": [E("ef-ex-0405","Press de hombro sentado con mancuernas","Mancuernas y banco","Inicial")],
  "Press de hombro con banda o mancuernas": [E("ef-ex-0997","Press de hombro con banda","Banda de resistencia","Inicial"),E("ef-ex-0405","Press de hombro sentado con mancuernas","Mancuernas y banco","Inicial","Demostración sentada, variante del mismo ejercicio")],
  "Dead bug": [E("ef-ex-0276","Dead bug","Suelo / colchoneta","Inicial")],
  "Sentadilla con barra o en Smith": [E("ef-ex-0043","Sentadilla con barra","Barra y rack","Intermedio"),E("ef-ex-0770","Sentadilla en Smith","Máquina Smith","Intermedio")],
  "Sentadilla búlgara": [E("ef-reto-bulgara-corporal","Sentadilla búlgara con pie posterior elevado","Banco estable","Intermedio")],
  "Press de banca con mancuernas": [E("ef-ex-0289","Press de banca con mancuernas","Mancuernas y banco plano","Intermedio")],
  "Flexiones (completas o de rodillas)": [E("ef-ex-0662","Flexiones completas","Peso corporal","Intermedio"),E("ef-ex-3211","Flexiones de rodillas","Suelo / colchoneta","Inicial","El nombre upstream dice male; producir ambas presentaciones")],
  "Remo con barra": [E("ef-ex-0027","Remo con barra","Barra","Intermedio")],
  "Remo unilateral con mancuerna o mochila": [E("ef-ex-0292","Remo unilateral con mancuerna","Mancuerna","Inicial"),E("ef-reto-remo-mochila","Remo unilateral con mochila","Mochila lastrada","Inicial")],
  "Curl femoral en máquina": [E("ef-ex-0599","Curl femoral sentado","Máquina femoral sentada","Inicial","La postura no está definida: mostrar las dos opciones"),E("ef-ex-0586","Curl femoral acostado","Máquina femoral acostada","Inicial")],
  "Curl femoral deslizante con toalla": [E("ef-reto-femoral-toalla","Curl femoral deslizante con toalla","Toalla y suelo deslizante","Intermedio")],
  "Elevaciones laterales": [E("ef-ex-0334","Elevaciones laterales con mancuernas","Mancuernas","Inicial")],
  "Elevaciones laterales con banda o botellas": [E("ef-reto-lateral-banda","Elevaciones laterales con banda","Banda de resistencia","Inicial"),E("ef-reto-lateral-botellas","Elevaciones laterales con botellas","Botellas con carga simétrica","Inicial")],
  "Curl de bíceps con mancuernas": [E("ef-ex-0294","Curl de bíceps con mancuernas","Mancuernas","Inicial")],
  "Curl de bíceps con banda o mochila": [E("ef-reto-biceps-banda","Curl de bíceps con banda","Banda de resistencia","Inicial"),E("ef-reto-biceps-mochila","Curl de bíceps con mochila","Mochila lastrada","Inicial")],
  "Peso muerto rumano con barra": [E("ef-ex-0085","Peso muerto rumano con barra","Barra","Intermedio")],
  "Peso muerto rumano a una pierna": [E("ef-reto-rumano-unilateral","Peso muerto rumano a una pierna sin carga","Peso corporal","Intermedio")],
  "Jalón al pecho o dominadas asistidas": [E("ef-ex-0198","Jalón al pecho en polea","Polea alta","Inicial"),E("ef-ex-0017","Dominadas asistidas en máquina","Máquina de asistencia","Intermedio")],
  "Dominadas asistidas con banda o remo invertido": [E("ef-ex-0970","Dominadas asistidas con banda","Barra de dominadas y banda","Intermedio"),E("ef-ex-0499","Remo invertido","Barra baja estable","Intermedio")],
  "Press inclinado con mancuernas": [E("ef-ex-0314","Press inclinado con mancuernas","Mancuernas y banco inclinado","Intermedio")],
  "Flexiones lentas (3 segundos al bajar)": [E("ef-reto-flexion-tempo3","Flexiones con descenso de 3 segundos","Peso corporal","Intermedio","Tempo específico: no sustituir con video normal")],
  "Zancadas caminando": [E("ef-ex-1460","Zancadas caminando","Mancuernas (opcionales)","Intermedio")],
  "Zancadas hacia atrás": [E("ef-reto-zancada-atras","Zancadas hacia atrás sin carga","Peso corporal","Inicial")],
  "Extensión de tríceps en polea": [E("ef-ex-0201","Extensión de tríceps en polea","Polea alta","Inicial")],
  "Fondos en silla": [E("ef-ex-0129","Fondos con rodillas flexionadas","Silla o banco estable","Intermedio","Revisar apoyo y rango de movimiento")],
  "Plancha lateral": [E("ef-reto-plancha-lateral","Plancha lateral isométrica","Suelo / colchoneta","Intermedio")],
  "Hip thrust": [E("ef-reto-hip-thrust-banco","Hip thrust en banco","Banco estable; carga opcional","Intermedio")],
  "Puente de glúteos a una pierna": [E("ef-ex-3645","Puente de glúteos a una pierna","Suelo / colchoneta","Intermedio")],
  "Elevaciones laterales con banda": [E("ef-reto-lateral-banda","Elevaciones laterales con banda","Banda de resistencia","Inicial")],
  "Curl de bíceps + extensión de tríceps (alternados)": [E("ef-ex-0294","Curl de bíceps con mancuernas","Mancuernas","Inicial"),E("ef-ex-0201","Extensión de tríceps en polea","Polea alta","Inicial")],
  "Igual, con banda": [E("ef-reto-biceps-banda","Curl de bíceps con banda","Banda de resistencia","Inicial"),E("ef-reto-triceps-banda","Extensión de tríceps con banda","Banda de resistencia","Inicial")],
  "Abdominal en polea o crunch": [E("ef-ex-0175","Crunch de rodillas en polea","Polea alta","Inicial"),E("ef-ex-0274","Crunch en suelo","Suelo / colchoneta","Inicial")],
  "Crunch inverso": [E("ef-ex-0872","Crunch inverso","Suelo / colchoneta","Inicial")]
});

const PHASE = { f1a:1,f1b:1,f2a:5,f2b:5,f3a:9,f3b:9,fc:9 };
export function makeProductionInventory(routines, catalog) {
  const occurrences = [], byId = new Map(), used = new Set();
  for(const [routine, exercises] of Object.entries(routines)) {
    if(!PHASE[routine]) throw Error("Unknown routine");
    for(const [slot, exercise] of exercises.entries()) for(const [position, context] of ["gym","home"].entries()) {
      const label = exercise[position], variants = RETO_PRODUCTION[label];
      if(!variants?.length) throw Error(`Missing production definition: ${label}`);
      used.add(label);
      const choices = [];
      for(const v of variants) {
        const upstream = v.id.startsWith("ef-ex-") ? catalog.get(v.id) : null;
        if(!upstream && !/^ef-reto-[a-z0-9-]+$/.test(v.id)) throw Error(`Invalid exercise ID: ${v.id}`);
        const key = v.id;
        choices.push(key);
        let entry = byId.get(key);
        if(!entry) { entry = {...v, upstreamId:upstream?.id??null, upstreamName:upstream?.name??null, maleMediaId:`${key}:male`, femaleMediaId:`${key}:female`,contexts:new Set(), labels:new Set(), routines:new Set(),firstWeek:PHASE[routine],notes:new Set(), occurrenceCount:0 }; byId.set(key,entry); }
        if(entry.name!==v.name || entry.equipment!==v.equipment || entry.difficulty!==v.difficulty) throw Error(`Inconsistent production ID: ${key}`);
        entry.contexts.add(context);entry.labels.add(label);entry.routines.add(routine);entry.occurrenceCount++;entry.firstWeek=Math.min(entry.firstWeek,PHASE[routine]);if(v.note)entry.notes.add(v.note);
      }
      occurrences.push({routine,slot:slot+1,context,label, prescription:exercise[2], exerciseIds:choices});
    }
  }
  if(used.size!==Object.keys(RETO_PRODUCTION).length) throw Error("Obsolete production definitions");
  const assets=[...byId.values()].map(({note,...v})=>({...v,contexts:[...v.contexts],labels:[...v.labels],routines:[...v.routines],notes:[...v.notes],priority:v.firstWeek===1?"P1":v.firstWeek===5?"P2":"P3",status:"pending-review"})).sort((a,b)=>a.firstWeek-b.firstWeek||b.occurrenceCount-a.occurrenceCount||a.id.localeCompare(b.id));
  return {version:1,occurrences,assets};
}
