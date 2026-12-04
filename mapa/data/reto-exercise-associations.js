// Explicit label-to-catalog links for unambiguous existing routine variants.
// Labels with alternative movements/equipment remain pending coach review.
const LINKS = Object.freeze({
  "Sentadilla goblet": "ef-ex-1760",
  "Flexiones inclinadas en mesa o banco": "ef-ex-0493",
  "Peso muerto rumano con mancuernas": "ef-ex-1459",
  "Dead bug": "ef-ex-0276",
  "Press de banca con mancuernas": "ef-ex-0289",
  "Remo con barra": "ef-ex-0027",
  "Zancadas caminando": "ef-ex-1460",
  "Crunch inverso": "ef-ex-0872"
});

export function buildRetoAssociations(routines, catalog) {
  const rows = [];
  for (const [routineId, exercises] of Object.entries(routines)) {
    for (const [slot, exercise] of exercises.entries()) {
      for (const [position, context] of ["gym", "home"].entries()) {
        const label = exercise[position];
        const exerciseId = Object.hasOwn(LINKS, label) ? LINKS[label] : null;
        if (exerciseId && !catalog.get(exerciseId)) throw new Error(`Missing reference: ${exerciseId}`);
        rows.push(Object.freeze({ routineId, slot, context, label, exerciseId, status: exerciseId ? "linked" : "pending-review" }));
      }
    }
  }
  return rows;
}

// An edited/reordered routine or changed exercise label must not silently pick a different movement.
export function resolveRetoExercise(rows, { routineId, slot, context, label }) {
  return rows.find(row => row.routineId === routineId && row.slot === slot && row.context === context && row.label === label)?.exerciseId ?? null;
}
