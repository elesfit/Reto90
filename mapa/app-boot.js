/**
 * Fail-closed application boot coordinator.
 *
 * This module deliberately does not import or execute the legacy map. The
 * integration layer supplies mountApp only after Firebase Auth + Worker
 * authorization succeed. UI state is advisory; Firestore Rules/Worker remain
 * the security boundary.
 */
export function createProtectedBoot({
  auth,
  onIdTokenChanged,
  authorizeEdition,
  mountApp,
  unmountApp = () => {},
  renderGate = () => {},
  signOut = async () => {},
  expectedEditionId = "ELESFIT_90",
} = {}) {
  if (!auth || typeof onIdTokenChanged !== "function" ||
      typeof authorizeEdition !== "function" || typeof mountApp !== "function" ||
      typeof expectedEditionId !== "string" || !expectedEditionId) {
    throw new Error("La inicialización protegida está incompleta.");
  }

  let unsubscribe = null;
  let mounted = false;
  let stopped = false;
  let generation = 0;
  let activeUid = null;
  let lastAuthorization = null;
  let serial = Promise.resolve();
  let pendingUnmount = Promise.resolve();

  function clearMounted() {
    if (mounted) {
      try { pendingUnmount = Promise.resolve(unmountApp()).catch(() => {}); }
      catch { pendingUnmount = Promise.resolve(); }
      finally { mounted = false; }
    }
    activeUid = null;
    lastAuthorization = null;
    return pendingUnmount;
  }

  function gate(state, detail) {
    renderGate({ state, detail });
  }

  async function processUser(user, ticket) {
    if (stopped || ticket !== generation) return;
    const sameUserMounted = !!(mounted && user?.uid && activeUid === user.uid);
    if (!sameUserMounted) await clearMounted();

    if (!user) {
      gate("signed-out");
      return;
    }
    if (!user.uid) {
      gate("blocked", "La sesión no tiene una identidad válida.");
      return;
    }

    gate("checking");
    try {
      const result = await authorizeEdition();
      if (stopped || ticket !== generation) return;
      if (!result || result.authorized !== true ||
          !["read-write", "read-only"].includes(result.access) ||
          result.editionId !== expectedEditionId ||
          !["ene27", "abr27"].includes(result.groupId)) {
        await clearMounted();
        gate("blocked", "No hay una autorización válida para esta edición.");
        return;
      }
      // Ensure the session did not change while the Worker request was running.
      if (auth.currentUser?.uid !== user.uid) return;
      if (!sameUserMounted) await mountApp({ uid: user.uid, authorization: Object.freeze({ ...result }) });
      if (stopped || ticket !== generation || auth.currentUser?.uid !== user.uid) {
        try { await unmountApp(); } finally { mounted = false; }
        return;
      }
      mounted = true;
      activeUid = user.uid;
      lastAuthorization = Object.freeze({ ...result });
      gate(result.access === "read-only" ? "read-only" : "ready");
    } catch {
      if (stopped || ticket !== generation) return;
      await clearMounted();
      gate("blocked", "No se pudo verificar el acceso. Volvé a intentarlo con conexión.");
    }
  }

  function enqueue(user) {
    const ticket = ++generation;
    // Lock the current UI synchronously when identity changes, before queued work.
    if (user?.uid !== activeUid) clearMounted();
    gate(user ? "checking" : "signed-out");
    serial = serial.then(() => processUser(user, ticket)).catch(() => {
      if (!stopped && ticket === generation) gate("blocked");
    });
    return serial;
  }

  return Object.freeze({
    start() {
      if (stopped) throw new Error("El arranque ya fue detenido.");
      if (unsubscribe) return;
      gate("checking");
      unsubscribe = onIdTokenChanged(auth, user => { void enqueue(user); }, () => {
        ++generation;
        clearMounted();
        gate("blocked", "No se pudo comprobar la sesión.");
      });
    },

    async revalidate() {
      if (stopped) return false;
      const user = auth.currentUser;
      await enqueue(user);
      return mounted && activeUid === user?.uid && !!lastAuthorization;
    },

    stop() {
      if (stopped) return;
      stopped = true;
      ++generation;
      if (unsubscribe) unsubscribe();
      unsubscribe = null;
      clearMounted();
      gate("signed-out");
    },

    getState() {
      return Object.freeze({
        mounted,
        uid: activeUid,
        access: lastAuthorization?.access ?? null,
        editionId: lastAuthorization?.editionId ?? null,
        groupId: lastAuthorization?.groupId ?? null,
      });
    },
  });
}
