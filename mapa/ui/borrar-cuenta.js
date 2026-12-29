const pending = "elesfit-erase:";
const editions = ["ELESFIT_90","ELESFIT_90_2027_E02"];

function dropDatabase(name) {
  return new Promise((resolve,reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = resolve;
    req.onerror = req.onblocked = reject;
  });
}

// Borrar solo espacios de esta identidad. Si otra pestaña mantiene abierta una
// base, volver a intentar al abrir la app, aun si la persona ya cerró sesión.
export async function clearDevice(project, uid) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw Error("Identidad inválida");
  const key = pending+project+":"+uid;
  localStorage.setItem(key,"1");
  const prefixes = ["elesfit-mapa-v1:", "elesfit-streak-cel:"].map(p=>p+project+":"+uid+":");
  const dbs = [];
  for (const edition of editions) {
    prefixes.push("elesfit:v2:"+edition+":"+uid+":");
    dbs.push("elesfit-fotos:"+project+":"+uid+":"+edition,"elesfit-private-v2-"+edition+"-"+uid);
  }
  for (const item of Object.keys(localStorage)) {
    if (prefixes.some(prefix=>item.startsWith(prefix))) localStorage.removeItem(item);
  }
  localStorage.removeItem("elesfit-boot-streak");
  await Promise.all(dbs.map(dropDatabase));
  localStorage.removeItem(key);
}
export async function resumeDeviceCleanup(project) {
  const prefix = pending+project+":";
  for (const item of Object.keys(localStorage)) {
    if (item.startsWith(prefix)) await clearDevice(project,item.slice(prefix.length));
  }
}

export function mountDeletion({client,uid,done}) {
  const open = document.querySelector("#erase-open");
  const dialog = document.querySelector("#erase-dialog");
  const title = dialog.querySelector("h2"), message = dialog.querySelector("p");
  const next = dialog.querySelector("#erase-next"), cancel = dialog.querySelector("#erase-cancel");
  const status = dialog.querySelector('[role="status"]');
  let confirm = false, busy = false;
  open.onclick = () => {
    confirm = false;
    title.textContent = "¿Borrar tu cuenta?";
    message.textContent = "Vas a perder tu inscripción, avances, notas, respaldos, fotos y actividad en la comunidad. Solo se conservarán los comprobantes exigidos por ley.";
    status.textContent = "";
    next.textContent = "Continuar";
    dialog.showModal();
    cancel.focus();
  };
  dialog.oncancel = event => { if (busy) event.preventDefault(); };
  cancel.onclick = () => dialog.close();
  next.onclick = async () => {
    if (busy) return;
    if (!confirm) {
      confirm = true;
      title.textContent = "Confirmá el borrado";
      message.textContent = "Se va a cerrar tu sesión y se quitarán tus permisos para Instagram. Esta acción es definitiva.";
      next.textContent = "Borrar definitivamente";
      cancel.focus();
      return;
    }
    busy = cancel.disabled = next.disabled = true;
    status.textContent = "Borrando tu cuenta…";
    let result;
    try {
      result = await client.deleteAccount(uid);
    } catch {
      busy = cancel.disabled = next.disabled = false;
      status.textContent = "No pudimos confirmar el borrado. Revisá tu conexión y volvé a intentar.";
      return;
    }
    dialog.close();
    await done(result.pending);
  };
  return () => {
    open.onclick = next.onclick = cancel.onclick = dialog.oncancel = null;
    dialog.close();
  };
}
