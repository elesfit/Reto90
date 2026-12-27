/**
 * Read-only manifest builder for exported legacy photo entries.
 * The caller supplies entries already read from IndexedDB in readonly mode.
 * No upload, mutation, identity assignment, or storage-provider dependency.
 */
const KEY = /^(?:c[0-9]{1,3}-(?:fr|pe|es)|sc-[0-9]{1,2})$/;
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const MAX_TOTAL_BYTES = 96 * 1024 * 1024;
const MAX_ENTRIES = 64;

function detectImageMime(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes.slice(0, 8).every((value, i) => value === [137,80,78,71,13,10,26,10][i])) return "image/png";
  if (bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0,4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8,12)) === "WEBP") return "image/webp";
  return null;
}

export async function inspectLegacyPhotoEntries(entries, { cryptoImpl = globalThis.crypto } = {}) {
  if (!Array.isArray(entries) || entries.length > MAX_ENTRIES) throw new Error("La lista de fotografías no es válida.");
  if (!cryptoImpl?.subtle?.digest) throw new Error("No está disponible el cálculo seguro de huellas.");
  const seen = new Set();
  let totalBytes = 0;
  const manifest = [];
  const issues = [];

  for (const entry of entries) {
    if (!entry || typeof entry.key !== "string" || !KEY.test(entry.key) || seen.has(entry.key)) {
      issues.push({ code: "invalid_or_duplicate_key", key: typeof entry?.key === "string" ? entry.key : null });
      continue;
    }
    seen.add(entry.key);
    if (!(entry.blob instanceof Blob)) {
      issues.push({ code: "missing_or_invalid_blob", key: entry.key });
      continue;
    }
    const size = entry.blob.size;
    totalBytes += size;
    if (!size || size > MAX_PHOTO_BYTES) {
      issues.push({ code: "invalid_photo_size", key: entry.key, size });
      continue;
    }
    if (totalBytes > MAX_TOTAL_BYTES) throw new Error("El conjunto de fotografías supera el límite de inspección.");
    const buffer = await entry.blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detectedMime = detectImageMime(bytes);
    if (!detectedMime) {
      issues.push({ code: "unsupported_or_invalid_image", key: entry.key });
      continue;
    }
    const digest = await cryptoImpl.subtle.digest("SHA-256", buffer);
    const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    manifest.push(Object.freeze({
      key: entry.key,
      size,
      declaredMime: entry.blob.type || null,
      detectedMime,
      sha256,
      verified: true
    }));
  }

  return Object.freeze({
    schemaVersion: 1,
    source: "legacy-indexeddb-export",
    photoCount: manifest.length,
    totalBytes,
    manifest: Object.freeze(manifest),
    issues: Object.freeze(issues.map(issue => Object.freeze(issue))),
    identityTrusted: false,
    editionTrusted: false,
    writesPerformed: false,
    uploadsPerformed: false
  });
}
