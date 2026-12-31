import { projectTrainingWeek, normalizeTrainingWeek, planWeeklyReconciliation, restoreTrainingWeek } from "./weekly-progress-sync.js";

// Respaldo automático en la cuenta. Nunca pisa datos: sube solo lo que cambió
// sobre la última versión conocida, y cualquier diferencia queda para que la
// persona elija. No toca fotos, notas ni nombre.
const DAYS = [[1, 1], [30, 5], [60, 9], [90, 13]]; // [día del control, semana de la app]
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const blankWeek = (data) => !data || (!data.sessions.some(Boolean) && !data.habits.daily.some(Boolean) && !data.habits.steps.some(Boolean) && !data.habits.checkIn &&
  !data.habits.stepSources?.some((s) => s !== null) && !data.habits.habitRecorded?.some(Boolean) && !data.habits.hard?.some(Boolean) && !Object.keys(data.loads).length);

export function assessmentSnapshot(control, place, previous = null) {
  const gym = ["gob", "gkg"], value = (k) => String(control?.[k] ?? "").trim().replace(",", ".");
  const metrics = {};
  for (const key of ["cad", "cin", "flex", "gkg", "gob", "pla", "peso", "sent"]) if (value(key) !== "" && Number.isFinite(Number(value(key)))) metrics[key] = String(Number(value(key)));
  const modality = gym.some((k) => Object.hasOwn(metrics, k)) ? "gym" : previous?.modality ?? (place === "casa" ? "casa" : "gym");
  return Object.keys(metrics).length ? { modality, metrics } : null;
}
const sortedAssessment = (data) => data && { modality: data.modality, metrics: Object.fromEntries(Object.keys(data.metrics).sort().map((k) => [k, data.metrics[k]])) };

function matchesScope(remote, scope) {
  if (!scope || !remote || typeof remote !== "object") return true;
  if (remote.editionId !== undefined && scope.editionId && remote.editionId !== scope.editionId) return false;
  if (remote.groupId !== undefined && scope.groupId && remote.groupId !== scope.groupId) return false;
  if (remote.stage !== undefined && scope.stage && remote.stage !== scope.stage) return false;
  return true;
}

/**
 * status: "off" sin activar · "saving" · "saved" · "offline" sin conexión · "error" la cuenta no confirmó · "closed" la edición ya no recibe cambios · "review" hay diferencias
 * restore: hay datos en la cuenta que este celular no tiene (se ofrecen, no se aplican solos)
 */
export function createAccountBackup({ client, uid, storage, storageKey, scope = null, getState, setState, getWeek, isCurrent, onChange = () => {}, delay = 15000, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let bases; try { bases = JSON.parse(storage.getItem(storageKey) || "null") || {}; } catch { bases = {}; }
  bases.items ??= {};
  let enabled = false, status = bases.on ? "saving" : "off", restore = [], conflicts = [], rejected = 0, timer = null, running = null, again = false, stopped = false;
  const alive = () => !stopped && isCurrent();
  const persist = () => { try { storage.setItem(storageKey, JSON.stringify(bases)); } catch { /* la próxima vez vuelve a comparar */ } };
  const view = () => ({ enabled, on: bases.on === true, status, restore: restore.length, conflicts: conflicts.length, rejected, savedAt: bases.savedAt ?? null });
  const emit = () => { if (alive()) onChange(view()); };

  function items() {
    const now = Math.max(0, Math.min(13, getWeek())), list = [];
    for (let week = 1; week <= now; week++) list.push({
      id: `week-${week}`, local: () => { const data = projectTrainingWeek(getState(), week); return data === null || (blankWeek(data) && !bases.items[`week-${week}`]) ? null : normalizeTrainingWeek(data, week); },
      clean: (data) => normalizeTrainingWeek(data, week), plan: (local, remote, base) => planWeeklyReconciliation({ local, remote, base }).action,
      read: () => client.getWeeklyProgress(week, uid), save: (data, revision) => client.saveWeeklyProgress(week, uid, { data, revision }),
      apply: (state, data) => restoreTrainingWeek(state, week, data) });
    for (const [day, week] of DAYS) if (week <= now) list.push({
      id: `control-${day}`, local: () => sortedAssessment(assessmentSnapshot(getState().c?.[week], getState().lugar, bases.items[`control-${day}`]?.data)),
      clean: sortedAssessment, plan: planSimple,
      read: () => client.getAssessment(day, uid), save: (data, revision) => client.saveAssessment(day, uid, { data, revision, shareConsent: true }),
      apply: (state, data) => { const next = structuredClone(state), control = { ...(next.c?.[week] ?? {}) }; for (const k of ["cad", "cin", "flex", "gkg", "gob", "pla", "peso", "sent"]) delete control[k]; next.c = { ...next.c, [week]: { ...control, ...data.metrics } }; return next; } });
    if (now >= 1) list.push({ id: "goal", local: () => getState().goal || null, clean: (g) => g || null, plan: planSimple,
      read: async () => { const r = await client.getCurrentGoal(uid); return { ...r, data: r.goal, revision: r.revision }; },
      save: async (goal, revision) => { const r = await client.saveCurrentGoal(uid, { goal, revision, shareConsent: true }); return { ...r, data: r.goal, revision: r.revision }; },
      apply: (state, goal) => ({ ...structuredClone(state), goal }) });
    return list;
  }
  function planSimple(local, remote, base) {
    if (same(local, remote)) return "none";
    if (local === null) return "propose-restore";
    if (remote === null) return base === null ? "propose-upload" : "conflict";
    if (base !== null && same(remote, base)) return "propose-upload";
    return base !== null && same(local, base) ? "propose-restore" : "conflict";
  }
  // Un registro local que la app no sabe leer se informa; no se sube ni se pisa.
  function own(item) { try { return item.local() ?? null; } catch { throw Object.assign(Error("Unreadable local record"), { status: 400 }); } }
  const remember = (id, data, revision) => { bases.items[id] = { data, revision }; persist(); };
  async function upload(item, data, revision) {
    const saved = await item.save(data, revision); if (!alive()) return;
    if (saved.enabled === false || !same(item.clean(saved.data), data)) throw Object.assign(Error("Backup not confirmed"), { unconfirmed: true });
    remember(item.id, data, saved.revision);
  }
  async function syncItem(item) {
    const local = own(item), base = bases.items[item.id] ?? null;
    if (base && same(local, base.data)) return;
    // Lo habitual: cambió este celular y la cuenta sigue en la versión que conocemos.
    if (base && local !== null) {
      try { await upload(item, local, base.revision); return; }
      catch (error) { if (error?.status !== 409) throw error; }
      if (!alive()) return;
    }
    const remote = await item.read(); if (!alive()) return;
    if (remote.enabled === false) throw Error("Backup unavailable");
    if (!matchesScope(remote, scope)) return;
    const data = remote.data === null ? null : item.clean(remote.data), action = item.plan(local, data, base?.data ?? null);
    if (action === "none") { if (data !== null) remember(item.id, data, remote.revision); }
    else if (action === "propose-upload") await upload(item, local, remote.revision);
    else (action === "propose-restore" ? restore : conflicts).push({ item, data, revision: remote.revision, local });
  }
  async function run() {
    if (!alive() || !enabled || !bases.on) return;
    status = "saving"; restore = []; conflicts = []; rejected = 0; emit();
    let failed = false, closed = false;
    for (const item of items()) {
      try { await syncItem(item); }
      // Un dato que el servidor no admite no frena el resto; sin red, se corta y se reintenta.
      catch (error) { if (error?.status === 400) rejected++; else if (error?.status === 403 && item.id === "goal") continue; // el objetivo cierra un día antes y no suma puntos
        else if (error?.status === 403) { closed = true; break; } else { failed = Number.isInteger(error?.status) || error?.unconfirmed ? "error" : "offline"; break; } }
      if (!alive()) return;
    }
    if (!failed && !closed && !rejected) { bases.savedAt = Date.now(); persist(); }
    if (failed && alive()) { clearTimer(timer); timer = setTimer(() => void sync(), 60000); }
    status = failed ? failed : closed ? "closed" : restore.length || conflicts.length || rejected ? "review" : "saved"; emit();
  }
  function sync() {
    clearTimer(timer); timer = null;
    if (running) { again = true; return running; }
    running = run().finally(() => { running = null; if (again) { again = false; void sync(); } });
    return running;
  }
  const isEmpty = () => { try { return items().every((item) => item.id === "goal" || own(item) === null); } catch { return false; } };
  async function start() {
    const week = Math.max(1, Math.min(13, getWeek()));
    if (getWeek() < 1) return view();
    try { enabled = (await client.getWeeklyProgress(week, uid)).enabled === true; } catch { enabled = false; }
    if (!alive()) return view();
    if (enabled && bases.on) await sync();
    else if (enabled && isEmpty()) {
      // Celular nuevo: mirar si la cuenta tiene avance de la misma etapa para ofrecerlo.
      for (const item of items()) {
        try {
          const remote = await item.read();
          if (!alive()) return view();
          if (!matchesScope(remote, scope)) continue;
          if (remote.data != null) restore.push({ item, data: item.clean(remote.data), revision: remote.revision, local: own(item) });
        } catch { break; }
      }
    }
    emit(); return view();
  }
  // Aplica las copias de la cuenta. Si algo cambió mientras se decidía, no lo toca.
  function applyRemote(list) {
    let state = getState(), done = 0;
    for (const { item, data, revision, local } of list) {
      if (data === null || !same(own(item), local)) continue;
      state = item.apply(state, data); bases.items[item.id] = { data, revision }; done++;
    }
    if (done) setState(state);
    return done;
  }
  return Object.freeze({
    view, start, sync,
    touch() { if (!enabled || !bases.on || !alive()) return; clearTimer(timer); timer = setTimer(() => void sync(), delay); },
    flush() { if (timer !== null) void sync(); },
    async turnOn() { if (!enabled) return view(); bases.on = true; persist(); await sync(); return view(); },
    turnOff() { bases.on = false; persist(); clearTimer(timer); timer = null; status = "off"; restore = []; conflicts = []; emit(); },
    dismissRestore() { restore = []; emit(); return view(); },
    async recover() { const list = restore; restore = []; applyRemote(list); bases.on = true; persist(); await sync(); return view(); },
    async resolve(choice) {
      const list = conflicts; conflicts = [];
      if (choice === "account") applyRemote(list);
      // Elegir este celular: se guarda sobre la versión de la cuenta que se comparó.
      else for (const { item, data, revision } of list) if (data !== null) bases.items[item.id] = { data, revision }; else delete bases.items[item.id];
      persist(); await sync(); return view();
    },
    stop() { stopped = true; clearTimer(timer); },
  });
}
