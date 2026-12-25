// Cómo se registra cada ejercicio, derivado del texto del plan y del nombre.
// No cambia el formato guardado: cada serie sigue siendo {kg, reps, done};
// en los ejercicios por tiempo, «reps» guarda los segundos.

// Ejercicios que se hacen con el peso del cuerpo: no se pide carga.
const BODYWEIGHT = /^(dead bug|plancha|crunch|flexiones|fondos|puente de glúteos|curl femoral deslizante|dominadas asistidas)/i;

export function exerciseLogMode(label = "", prescription = "") {
  const pres = String(prescription), name = String(label).trim();
  const time = /\d\s*s\b/.test(pres) || /\bseg(undos)?\b/i.test(pres.replace(/^.*?×/, ""));
  const side = /por (lado|pierna|brazo)/i.exec(pres);
  return Object.freeze({
    kind: time ? "time" : BODYWEIGHT.test(name) ? "bodyweight" : "load",
    perSide: side ? side[1].toLowerCase() : "",
  });
}

// Una serie se puede marcar hecha con lo mínimo de cada tipo.
// En «load» la carga es opcional: vacía equivale a peso corporal o banda.
export function setIsComplete(mode, set) {
  const reps = String(set?.reps ?? "").trim();
  return /^\d+$/.test(reps) && Number(reps) > 0;
}

// Texto corto para «Última vez» y para compartir.
export function setSummary(mode, set) {
  const kg = String(set?.kg ?? "").trim(), reps = String(set?.reps ?? "").trim();
  if (!reps) return "";
  const side = mode.perSide ? ` por ${mode.perSide}` : "";
  if (mode.kind === "time") return `${reps} s${side}`;
  if (mode.kind === "bodyweight" || !kg) return `${reps} reps${side}`;
  return `${kg} kg × ${reps}${side}`;
}

// Al completar una serie, la siguiente vacía arranca con los mismos valores.
// Nunca pisa lo que la persona ya escribió.
export function prefillNextSet(sets, index) {
  const current = sets?.[index], next = sets?.[index + 1];
  if (!current || !current.done) return null;
  if (next && (String(next.kg ?? "") !== "" || String(next.reps ?? "") !== "" || next.done)) return null;
  return { kg: String(current.kg ?? ""), reps: String(current.reps ?? ""), done: 0 };
}
