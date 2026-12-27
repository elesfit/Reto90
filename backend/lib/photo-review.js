/**
 * Revisión automática de fotos de la comunidad con Google Cloud Vision (SafeSearch).
 * Apagada salvo PHOTO_AUTO_REVIEW_ENABLED === "true". Ante cualquier duda técnica
 * devuelve null: la foto queda pendiente de revisión manual, nunca se publica sola.
 */
import { getVisionAccessToken } from "./google-auth.js";
import { encodeBase64 } from "./community-policy.js";

const ENDPOINT = "https://vision.googleapis.com/v1/images:annotate";
const TIMEOUT_MS = 6000;
const LEVEL = { VERY_UNLIKELY: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, VERY_LIKELY: 5 };

/** "rechazar" | "tapar" | "aprobar", o null si la respuesta no alcanza para decidir. */
export function photoVerdict(annotation) {
  const [adult, violence, racy] = ["adult", "violence", "racy"].map((k) => (Object.hasOwn(LEVEL, annotation?.[k]) ? LEVEL[annotation[k]] : 0));
  if (adult >= 4 || violence >= 4) return "rechazar";
  if (!adult || !violence || !racy) return null;
  // «racy» solo tapa cuando es seguro: entrenar en top o sin remera es lo normal acá.
  return adult === 3 || violence === 3 || racy === 5 ? "tapar" : "aprobar";
}

export async function reviewPhoto(env, bytes, { fetchImpl = fetch, accessToken = getVisionAccessToken } = {}) {
  if (env?.PHOTO_AUTO_REVIEW_ENABLED !== "true") return null;
  try {
    const response = await fetchImpl(ENDPOINT, {
      method: "POST", signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${await accessToken(env)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ image: { content: encodeBase64(bytes) }, features: [{ type: "SAFE_SEARCH_DETECTION" }] }] }),
    });
    if (!response.ok) { console.warn("photo-review", response.status); return null; }
    const result = (await response.json())?.responses?.[0];
    return result?.error ? null : photoVerdict(result?.safeSearchAnnotation);
  } catch { console.warn("photo-review", "sin respuesta"); return null; }
}
