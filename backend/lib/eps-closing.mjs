// Cálculo del cierre del ranking a partir de lo que cada persona respaldó en
// su cuenta. Función pura: sin red, sin permisos y sin guardar nada. Usa el
// motor EPS existente; nunca el puntaje viejo de 0 a 100.
//
// CRITERIOS APROBADOS por Leandro el 26/12/2026 para la edición de febrero 2027.
// El reglamento fija los puntos por categoría, pero no con qué dato de la app
// se cumple cada una. Todo ese mapeo está acá:
//   Entrenamiento  sesión prevista marcada como hecha
//   Disciplina     día con algún registro (sesión, pasos o comida, sea sí o no)
//   Actividad      llegar a la meta de pasos de la fase; pasarse no suma más
//   Pasos a mano   no suman (ni Actividad ni Disciplina) hasta que el entrenador
//                  apruebe esa semana con la captura. Aprobado el 1/1/2027.
//   Recuperación   check-in semanal hecho
//   Evaluaciones   control con todas las pruebas de fuerza (peso, medidas y fotos no cuentan)
//   Deportiva y funcional: las decide el entrenador en los días 30, 60 y 90
import { buildPlan, scoreEPS } from "./eps-policy.mjs";
import { normalizeWeeklySource, normalizeAssessmentSource } from "./eps-work2-source.mjs";

export const CLOSING_VERSION = "eps-closing-v2";
export const STEP_GOALS = Object.freeze([7000, 8000, 9000]);
export const REVIEW_CATEGORIES = Object.freeze(["training", "discipline", "sport", "functional", "activity", "recovery", "evaluation"]);
const RUBRIC = Object.freeze({ sport: ["flex", "gob", "gkg"], functional: ["sent", "pla"] });
const TESTS = Object.freeze({ gym: ["flex", "sent", "pla", "gob", "gkg"], casa: ["flex", "sent", "pla"] });
const MILESTONES = Object.freeze([1, 30, 60, 90]);
// Solo estos pasos los contó el celular. Lo escrito a mano o sin origen espera revisión.
const COUNTED = new Set(["android-sensor", "web-motion"]);
const CREDIT = Object.freeze({ full: 1, partial: 0.5, none: 0 });
const check = (ok, message) => { if (!ok) throw new Error(message); };
const weekStart = (week) => (week - 1) * 7 + 1;
const WEEKS = Object.freeze(Array.from({ length: 13 }, (_, i) => i + 1));

export const CLOSING_PLAN = Object.freeze(buildPlan({
  trainingDays: WEEKS.flatMap((w) => (w === 13 ? [0, 2] : [0, 2, 4]).map((d) => weekStart(w) + d)),
  activityDays: Array.from({ length: 90 }, (_, i) => i + 1),
  recoveryDays: WEEKS.map((w) => weekStart(w) + 5),
}));
const SLOTS = new Set(CLOSING_PLAN.map((s) => `${s.category}:${s.day}`));
export const isClosingSlot = (category, day) => SLOTS.has(`${category}:${day}`);
// Los pasos a mano se aprueban por semana: la clave es su primer día.
const WEEK_STARTS = new Set(WEEKS.map(weekStart));
export const isReviewable = (category, day) => category === "steps" ? WEEK_STARTS.has(day) : isClosingSlot(category, day);

// Días enteros desde el arranque de la edición: 0 es el primer lunes.
export function elapsedDays(startAt, now) {
  const start = Date.parse(startAt);
  check(Number.isFinite(start) && Number.isFinite(now), "Invalid closing calendar");
  return Math.floor((now - start) / 86400000);
}
// Último día que ya nadie puede cambiar desde la app. Una semana queda firme
// el miércoles siguiente; la última, al terminar la carga del 2 de mayo.
export function lastClosedDay(elapsed) {
  if (elapsed >= 91) return 90;
  return Math.max(0, Math.min(12, Math.floor((elapsed - 2) / 7))) * 7;
}
// Revisión en los días 91 a 97; la tabla se puede publicar desde el 98 (10 de mayo).
export const PUBLISH_FROM_DAY = 98;

export function validateReviews(reviews) {
  check(reviews && Object.getPrototypeOf(reviews) === Object.prototype, "Invalid reviews");
  for (const [key, value] of Object.entries(reviews)) {
    const [category, day] = key.split(":");
    check((SLOTS.has(key) || (category === "steps" && key === `steps:${Number(day)}` && WEEK_STARTS.has(Number(day)))) && Object.hasOwn(CREDIT, value?.outcome) && (value.outcome !== "partial" || Object.hasOwn(RUBRIC, category)), "Invalid review");
  }
  return reviews;
}

// Solo orienta al entrenador: compara cada prueba con el control anterior.
function hint(category, current, previous) {
  if (!current?.present || !previous?.present || current.modality !== previous.modality) return null;
  const value = (a, metric) => a.values.find((v) => v.metric === metric)?.value;
  const items = RUBRIC[category].flatMap((metric) => {
    const before = value(previous, metric), after = value(current, metric);
    return before === undefined || after === undefined ? [] : [{ metric, before, after }];
  });
  return items.length ? items : null;
}

export function computeClosing({ weeks, assessments, reviews = {}, throughDay }) {
  check(Number.isInteger(throughDay) && throughDay >= 0 && throughDay <= 90, "Invalid closing cutoff");
  check(Array.isArray(weeks) && Array.isArray(assessments), "Invalid closing sources");
  validateReviews(reviews);
  const observedThrough = 90, credited = new Map(), missingWeeks = [], awaiting = [];
  const credit = (category, day, ref) => { if (day <= throughDay && isClosingSlot(category, day)) credited.set(`${category}:${day}`, ref); };
  for (const week of WEEKS.filter((w) => weekStart(w) <= throughDay)) {
    const source = weeks.find((w) => w.week === week);
    check(source, "Incomplete closing sources");
    const data = normalizeWeeklySource({ week, response: source.response, observedThrough });
    if (!data.present) { missingWeeks.push(week); continue; }
    const ref = `week-${week}`, trained = data.training.filter((t) => t.declaredComplete && t.occurredDay <= throughDay);
    for (const t of trained) { credit("training", t.day, ref); credit("discipline", t.occurredDay, ref); }
    const goal = STEP_GOALS[week <= 4 ? 0 : week <= 8 ? 1 : 2], first = weekStart(week);
    const decided = Object.hasOwn(reviews, `steps:${first}`) ? reviews[`steps:${first}`].outcome : null, byHand = [];
    for (const day of data.activity) {
      if (day.habit !== null) credit("discipline", day.day, ref);
      if (day.steps === null) continue;
      if (COUNTED.has(day.source) || (day.steps > 0 && decided === "full")) {
        credit("discipline", day.day, ref);
        if (day.steps >= goal) credit("activity", day.day, ref);
      } else if (!decided && day.steps > 0 && day.day <= throughDay && (day.steps >= goal || !credited.has(`discipline:${day.day}`))) byHand.push({ day: day.day, steps: day.steps });
    }
    if (byHand.length) awaiting.push({ category: "steps", day: first, steps: byHand });
    if (data.checkIn) credit("recovery", data.checkIn.day, ref);
  }
  const controls = new Map(MILESTONES.filter((m) => m <= throughDay).map((milestone) => {
    const source = assessments.find((a) => a.milestone === milestone);
    check(source, "Incomplete closing sources");
    return [milestone, normalizeAssessmentSource({ milestone, response: source.response, observedThrough })];
  }));
  for (const [milestone, control] of controls) {
    if (!control.present) continue;
    const measured = new Set(control.values.map((v) => v.metric));
    if (TESTS[control.modality].every((t) => measured.has(t))) credit("evaluation", milestone, `assessment-${milestone}`);
    if (milestone === 1) continue;
    const previous = controls.get(MILESTONES[MILESTONES.indexOf(milestone) - 1]);
    for (const category of Object.keys(RUBRIC)) {
      if (!Object.hasOwn(reviews, `${category}:${milestone}`)) awaiting.push({ category, day: milestone, hint: hint(category, control, previous) });
    }
  }
  const decisions = [];
  for (const { category, day } of CLOSING_PLAN) {
    if (day > throughDay) continue;
    const key = `${category}:${day}`, review = Object.hasOwn(reviews, key) ? reviews[key] : null;
    if (review) decisions.push({ category, day, status: "verified", credit: CREDIT[review.outcome], revision: 1, evidenceRef: "trainer-review" });
    else if (credited.has(key)) decisions.push({ category, day, status: "verified", credit: 1, revision: 1, evidenceRef: credited.get(key) });
    else if (awaiting.some((a) => a.category === category && a.day === day)) decisions.push({ category, day, status: "pending", credit: 0, revision: 1, evidenceRef: `assessment-${day}` });
  }
  const { total, breakdown } = scoreEPS({ plan: [...CLOSING_PLAN], decisions, throughDay });
  return { version: CLOSING_VERSION, official: false, throughDay, total,
    points: Object.fromEntries(Object.entries(breakdown).map(([c, b]) => [c, b.points])), awaiting, missingWeeks };
}

// Empatan quienes igualan total, entrenamiento y disciplina, como dice el reglamento.
export function rankClosing(rows) {
  const compare = (a, b) => b.total - a.total || b.training - a.training || b.discipline - a.discipline;
  const sorted = [...rows].sort((a, b) => compare(a, b) || a.name.localeCompare(b.name, "es"));
  let rank = 0;
  return sorted.map((row, i) => { if (i === 0 || compare(sorted[i - 1], row) !== 0) rank = i + 1; return { ...row, rank }; });
}
