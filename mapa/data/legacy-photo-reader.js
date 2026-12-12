/**
 * Explicit, bounded, read-only reader for the legacy photo database.
 * Requires indexedDB.databases() so it can prove the database exists before
 * opening it; this avoids accidentally creating an empty database.
 */
const DATABASE = "elesfit-fotos";
const STORE = "f";
const MAX_ENTRIES = 64;

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Falló una lectura de IndexedDB."));
  });
}

export function createLegacyPhotoReader({ indexedDB: indexedDBImpl = globalThis.indexedDB } = {}) {
  return Object.freeze({
    async readEntries() {
      if (!indexedDBImpl?.databases || typeof indexedDBImpl.open !== "function") {
        throw new Error("El navegador no permite comprobar la existencia de la base sin riesgo de crearla.");
      }
      const databases = await indexedDBImpl.databases();
      if (!Array.isArray(databases) || !databases.some(item => item?.name === DATABASE)) {
        throw new Error("No se encontró la base local de fotografías legacy.");
      }

      const db = await new Promise((resolve, reject) => {
        const request = indexedDBImpl.open(DATABASE);
        request.onupgradeneeded = () => {
          try { request.transaction?.abort(); } catch {}
          reject(new Error("Se canceló la apertura para evitar crear o actualizar la base legacy."));
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("No se pudo abrir la base legacy."));
        request.onblocked = () => reject(new Error("La base legacy está bloqueada por otra pestaña."));
      });

      try {
        if (!db.objectStoreNames.contains(STORE)) {
          throw new Error("La base legacy no contiene el almacén esperado.");
        }
        const tx = db.transaction(STORE, "readonly");
        const transactionDone = new Promise((resolve, reject) => {
          tx.oncomplete = resolve;
          tx.onabort = () => reject(tx.error || new Error("La lectura de IndexedDB fue cancelada."));
          tx.onerror = () => reject(tx.error || new Error("Falló la transacción de lectura."));
        });
        const store = tx.objectStore(STORE);
        const keys = await requestResult(store.getAllKeys(undefined, MAX_ENTRIES + 1));
        if (!Array.isArray(keys) || keys.length > MAX_ENTRIES) {
          try { tx.abort(); } catch {}
          throw new Error("La base contiene más fotografías que el límite de inspección.");
        }
        const entries = await Promise.all(keys.map(async key => ({
          key: String(key),
          blob: await requestResult(store.get(key))
        })));
        await transactionDone;
        return Object.freeze(entries.map(entry => Object.freeze(entry)));
      } finally {
        db.close();
      }
    }
  });
}
