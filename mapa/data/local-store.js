/**
 * Per-identity, per-edition local persistence.
 *
 * This store never reads or migrates the legacy global keys. Callers must
 * obtain uid from Firebase Auth and editionId from a successful Worker
 * authorization before constructing it.
 */
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

function validateIdentity(uid, editionId) {
  if (typeof uid !== "string" || !SAFE_ID.test(uid) ||
      typeof editionId !== "string" || !SAFE_ID.test(editionId)) {
    throw new Error("Invalid authenticated storage namespace");
  }
}

export function storageNamespace(uid, editionId) {
  validateIdentity(uid, editionId);
  return `elesfit:v2:${encodeURIComponent(editionId)}:${encodeURIComponent(uid)}:`;
}

export function databaseName(uid, editionId) {
  validateIdentity(uid, editionId);
  return `elesfit-private-v2-${encodeURIComponent(editionId)}-${encodeURIComponent(uid)}`;
}

export function createLocalStore({
  uid,
  editionId,
  storage = globalThis.localStorage,
  indexedDB = globalThis.indexedDB,
} = {}) {
  const prefix = storageNamespace(uid, editionId);
  const dbName = databaseName(uid, editionId);

  if (!storage || typeof storage.getItem !== "function" ||
      typeof storage.setItem !== "function" || typeof storage.removeItem !== "function") {
    throw new Error("Private local storage is unavailable");
  }

  function openDb() {
    if (!indexedDB || typeof indexedDB.open !== "function") {
      return Promise.reject(new Error("Private photo storage is unavailable"));
    }
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("photos")) db.createObjectStore("photos");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("Could not open private photo storage"));
      request.onblocked = () => reject(new Error("Private photo storage upgrade is blocked"));
    });
  }

  return Object.freeze({
    namespace: prefix,
    databaseName: dbName,

    get(key) {
      if (typeof key !== "string" || !key || key.includes(":")) throw new Error("Invalid storage key");
      try {
        const raw = storage.getItem(prefix + key);
        return raw === null ? null : JSON.parse(raw);
      } catch {
        throw new Error("Could not read private local data");
      }
    },

    set(key, value) {
      if (typeof key !== "string" || !key || key.includes(":")) throw new Error("Invalid storage key");
      try {
        storage.setItem(prefix + key, JSON.stringify(value));
      } catch {
        throw new Error("Could not save private local data");
      }
    },

    remove(key) {
      if (typeof key !== "string" || !key || key.includes(":")) throw new Error("Invalid storage key");
      storage.removeItem(prefix + key);
    },

    async putPhoto(photoId, blob) {
      if (typeof photoId !== "string" || !SAFE_ID.test(photoId) ||
          !(blob instanceof Blob)) throw new Error("Invalid private photo");
      const db = await openDb();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").put(blob, photoId);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(new Error("Could not save private photo"));
          tx.onabort = () => reject(new Error("Could not save private photo"));
        });
      } finally { db.close(); }
    },

    async getPhoto(photoId) {
      if (typeof photoId !== "string" || !SAFE_ID.test(photoId)) throw new Error("Invalid private photo");
      const db = await openDb();
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction("photos", "readonly");
          const request = tx.objectStore("photos").get(photoId);
          request.onsuccess = () => resolve(request.result ?? null);
          request.onerror = () => reject(new Error("Could not read private photo"));
        });
      } finally { db.close(); }
    },

    async removePhoto(photoId) {
      if (typeof photoId !== "string" || !SAFE_ID.test(photoId)) throw new Error("Invalid private photo");
      const db = await openDb();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction("photos", "readwrite");
          tx.objectStore("photos").delete(photoId);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(new Error("Could not delete private photo"));
          tx.onabort = () => reject(new Error("Could not delete private photo"));
        });
      } finally { db.close(); }
    },
  });
}
