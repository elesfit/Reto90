// Only the server can select a module and its permissions. A countdown
// reaching zero is a cue to revalidate, never permission to open the map.
export function validatePlatformAccess(result) {
  const reto = result?.modules?.reto90;
  const coaching = result?.modules?.coaching;
  const now = Date.parse(result?.serverNow);
  if (!result?.ok || !Number.isFinite(now) || reto?.editionId !== "ELESFIT_90" ||
      !["pending", "blocked", "prelaunch", "read-write", "read-only"].includes(reto.state) ||
      coaching?.state !== "development" || coaching.allowed !== false) throw new Error("Acceso no válido");
  if (["prelaunch", "read-write", "read-only"].includes(reto.state)) {
    const start = Date.parse(reto.startAt), end = Date.parse(reto.endAt);
    if (!["ene27", "abr27"].includes(reto.groupId) || !Number.isFinite(start) || !Number.isFinite(end) || end <= start ||
        (reto.state === "prelaunch" && now >= start) || (reto.state === "read-write" && (now < start || now >= end)) ||
        (reto.state === "read-only" && now < start)) throw new Error("Acceso no válido");
  }
  return Object.freeze({ reto: Object.freeze({ ...reto }), serverNow: now, receivedAt: performance.now() });
}

export function countdownParts(startAt, serverNow, elapsedMs = 0) {
  const seconds = Math.max(0, Math.ceil((Date.parse(startAt) - serverNow - Math.max(0, elapsedMs)) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
}
