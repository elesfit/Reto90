/**
 * Read-only legacy map inspection. This is NOT an importer.
 * It produces counts and issues only; it never assigns identity/edition or writes data.
 */
const ROOT_KEYS = new Set(["v","name","lugar","grupo","w","L","shop","bk","c","f","q","up","id","share","sc"]);
const WEEK_KEYS = new Set(["s","h","ci","ct","nt","p","pw"]);
const CONTROL_KEYS = new Set(["peso","cin","cad","flex","sent","pla","gob","gkg"]);
const PHOTO_KEYS = new Set(["fr","pe","es"]);
const MAX_BYTES = 512 * 1024;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
function addUnknownKeys(source, allowed, path, issues) {
  for (const key of Object.keys(source)) {
    if (!allowed.has(key)) issues.push({ code: "unknown_key", path: path ? path + "." + key : key });
  }
}
export function inspectLegacyProgress(input) {
  if (!isRecord(input)) throw new Error("Legacy state must be an object");
  let serialized;
  try { serialized = JSON.stringify(input); } catch { throw new Error("Legacy state is not serializable"); }
  if (typeof serialized !== "string" || serialized.length > MAX_BYTES) throw new Error("Legacy state exceeds inspection limit");
  const issues = [];
  addUnknownKeys(input, ROOT_KEYS, "", issues);
  const weeks = isRecord(input.w) ? Object.entries(input.w) : [];
  const controls = isRecord(input.c) ? Object.entries(input.c) : [];
  const loads = isRecord(input.L) ? Object.entries(input.L) : [];
  const photoMarkers = [];
  if (input.w != null && !isRecord(input.w)) issues.push({code:"invalid_container",path:"w"});
  if (input.c != null && !isRecord(input.c)) issues.push({code:"invalid_container",path:"c"});
  if (input.L != null && !isRecord(input.L)) issues.push({code:"invalid_container",path:"L"});
  for (const [week, value] of weeks) {
    if (!/^\\d{1,2}$/.test(week) || !isRecord(value)) {
      issues.push({code:"invalid_week",path:"w."+week});
      continue;
    }
    addUnknownKeys(value, WEEK_KEYS, "w."+week, issues);
    for (const key of ["s","h","p"]) {
      if (value[key] != null && !Array.isArray(value[key])) issues.push({code:"invalid_array",path:"w."+week+"."+key});
    }
    if (value.nt != null && typeof value.nt !== "string") issues.push({code:"invalid_type",path:"w."+week+".nt"});
    if (input.sc && Object.prototype.hasOwnProperty.call(input.sc,"sc-"+week)) photoMarkers.push("sc-"+week);
  }
  for (const [control, value] of controls) {
    if (!/^\\d{1,3}$/.test(control) || !isRecord(value)) {
      issues.push({code:"invalid_control",path:"c."+control});
      continue;
    }
    addUnknownKeys(value, CONTROL_KEYS, "c."+control, issues);
    const photos = isRecord(input.f?.[control]) ? input.f[control] : null;
    if (photos) {
      addUnknownKeys(photos, PHOTO_KEYS, "f."+control, issues);
      for (const pose of PHOTO_KEYS) if (photos[pose]) photoMarkers.push("c"+control+"-"+pose);
    }
  }
  for (const [key] of loads) {
    const parts = key.split("|");
    if (parts.length !== 3 || !parts[0] || !/^\\d+$/.test(parts[1]) || !/^\\d+$/.test(parts[2])) {
      issues.push({code:"invalid_load_key",path:"L."+key});
    }
  }
  return Object.freeze({
    schemaVersion: 1,
    source: "legacy-local-state",
    bytes: new TextEncoder().encode(serialized).length,
    weekCount: weeks.length,
    controlCount: controls.length,
    loadCount: loads.length,
    photoMarkerCount: photoMarkers.length,
    photoMarkers: Object.freeze(photoMarkers),
    issues: Object.freeze(issues.map(issue => Object.freeze(issue))),
    identityTrusted: false,
    editionTrusted: false,
    writesPerformed: false
  });
}
