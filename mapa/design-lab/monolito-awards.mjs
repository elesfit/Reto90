// Presentation only. Never infer entitlement or official status from a PNG,
// a score, the edition label, or a candidate badge.
const RECOGNITIONS = new Map([
  ['CHAMPION','champion'], ['ELITE','elite'], ['TOP_5','top-05'],
  ['TRANSFORMATION','transformation'], ['DISCIPLINE','discipline'],
  ['RESILIENCE','resilience'], ['FINISHER','finisher'],
]);
export function recognitionArtwork(recognition) {
  const id = RECOGNITIONS.get(recognition);
  if (!id) return null;
  return new URL(`../assets/awards/monolito/assets/64/${id}-earned.png`, import.meta.url).href;
}

// A separate demo may explicitly request locked or earned artwork; it is
// not a projection of a participant and never grants an award.
export function artworkForPreview(id, state, size = 256) {
  const ids = new Set(['week-01','phase-01','phase-02','day-01','day-30','day-60','day-90',
    'finisher','champion','elite','top-05','transformation','discipline','resilience','companion']);
  if (!ids.has(id) || !['earned','locked'].includes(state) || ![64,256,1024].includes(size)) return null;
  return new URL(`../assets/awards/monolito/assets/${size}/${id}-${state}.png`, import.meta.url).href;
}
