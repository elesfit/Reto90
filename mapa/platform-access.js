// Only the server can select a module and its permissions. A countdown
// reaching zero is a cue to revalidate, never permission to open the map.
export function validatePlatformAccess(result) {
  const reto = result?.modules?.reto90;
  const coaching = result?.modules?.coaching;
  const now = Date.parse(result?.serverNow);
  if (!result?.ok || !Number.isFinite(now) || reto?.editionId !== "ELESFIT_90" ||
      !["pending", "blocked", "prelaunch", "read-write", "read-only", "beta-ended"].includes(reto.state) ||
      coaching?.state !== "development" || coaching.allowed !== false) throw new Error("Acceso no válido");
  if (["prelaunch", "read-write", "read-only"].includes(reto.state)) {
    const start = Date.parse(reto.startAt), end = Date.parse(reto.endAt);
    if (!["ene27", "abr27"].includes(reto.groupId) || !Number.isFinite(start) || !Number.isFinite(end) || end <= start ||
        (reto.state === "prelaunch" && now >= start) || (reto.state === "read-write" && (now < start || now >= end)) ||
        (reto.state === "read-only" && now < start)) throw new Error("Acceso no válido");
  }
  if (reto.beta !== undefined) {
    const b = reto.beta, ends = Date.parse(b?.endsAt);
    if (!b || typeof b.active !== "boolean" || typeof b.ended !== "boolean" || b.active === b.ended ||
        !Number.isFinite(ends) || !Number.isInteger(b.daysLeft) || b.daysLeft < 0 ||
        (b.ended && now < ends) || (!b.ended && now >= ends)) throw new Error("Acceso no válido");
  }
  if (reto.state === "beta-ended" && reto.beta?.ended !== true) throw new Error("Acceso no válido");
  const editions=result.modules.reto90Editions;
  let secondEdition=null;
  if(Array.isArray(editions)&&editions.length===1){
    const e=editions[0];
    if(e?.editionId==="ELESFIT_90_2027_E02"&&e.groupId==="jun27"&&e.mapAvailable===false&&e.startAt==="2027-06-07T03:00:00.000Z"&&e.endAt==="2027-09-05T03:00:00.000Z"&&["blocked","pending","prelaunch","read-write","read-only"].includes(e.state)&&
      (e.state!=="prelaunch"||now<Date.parse(e.startAt))&&(e.state!=="read-write"||now>=Date.parse(e.startAt)&&now<Date.parse(e.endAt))&&(e.state!=="read-only"||now>=Date.parse(e.endAt))){
      secondEdition=Object.freeze({editionId:e.editionId,state:e.state,startAt:e.startAt,endAt:e.endAt,mapAvailable:false});
    }
  }
  return Object.freeze({ reto: Object.freeze({ ...reto }), secondEdition, serverNow: now, receivedAt: performance.now() });
}

export function secondEditionCardMarkup(edition){
  if(!edition)return "";
  const labels={blocked:"Acceso aún no habilitado",pending:"Inscripción pendiente",prelaunch:"Inscripción aprobada · Próximo inicio","read-write":"Edición en curso","read-only":"Edición finalizada"};
  const label=Object.hasOwn(labels,edition.state)?labels[edition.state]:null;
  if(!label||edition.editionId!=="ELESFIT_90_2027_E02"||edition.mapAvailable!==false)return "";
  return `<section class="platform-card" aria-label="Segunda edición"><h2>RETO ELESFIT 90 · E02</h2><p>7 de junio al 4 de septiembre de 2027</p><p>${label}</p><button class="auth-primary" id="open-e02" type="button">Ver edición</button></section>`;
}

export function countdownParts(startAt, serverNow, elapsedMs = 0) {
  const seconds = Math.max(0, Math.ceil((Date.parse(startAt) - serverNow - Math.max(0, elapsedMs)) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
