import test from "node:test";
import assert from "node:assert/strict";
import { photoVerdict, reviewPhoto } from "../lib/photo-review.js";

const v = (adult, violence, racy) => ({ adult, violence, racy, spoof: "VERY_LIKELY", medical: "VERY_LIKELY" });
const ON = { PHOTO_AUTO_REVIEW_ENABLED: "true" }, bytes = Uint8Array.from([255, 216, 255, 217]);
const responde = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 403, json: async () => body });
const con = (fetchImpl) => ({ fetchImpl, accessToken: async () => "ficticio" });

test("veredicto: rechaza lo claro, tapa lo dudoso y deja pasar el entrenamiento", () => {
  for (const [args, esperado] of [
    [["VERY_UNLIKELY", "UNLIKELY", "UNLIKELY"], "aprobar"], [["UNLIKELY", "VERY_UNLIKELY", "LIKELY"], "aprobar"],
    [["UNLIKELY", "UNLIKELY", "VERY_LIKELY"], "tapar"], [["POSSIBLE", "UNLIKELY", "UNLIKELY"], "tapar"], [["UNLIKELY", "POSSIBLE", "UNLIKELY"], "tapar"],
    [["LIKELY", "UNLIKELY", "UNLIKELY"], "rechazar"], [["UNLIKELY", "VERY_LIKELY", "UNLIKELY"], "rechazar"], [["VERY_LIKELY", "UNKNOWN", "UNKNOWN"], "rechazar"],
    [["UNKNOWN", "UNLIKELY", "UNLIKELY"], null], [["UNLIKELY", "UNLIKELY", undefined], null], [["UNLIKELY", "UNLIKELY", "constructor"], null],
  ]) assert.equal(photoVerdict(v(...args)), esperado, args.join());
  assert.equal(photoVerdict(undefined), null);
});

test("apagada no llama a nadie; con fallas técnicas queda pendiente", async () => {
  let llamadas = 0; const cuenta = con(async () => { llamadas++; });
  for (const env of [{}, { PHOTO_AUTO_REVIEW_ENABLED: "false" }, { PHOTO_AUTO_REVIEW_ENABLED: true }]) assert.equal(await reviewPhoto(env, bytes, cuenta), null);
  assert.equal(llamadas, 0);
  assert.equal(await reviewPhoto(ON, bytes, con(responde({ responses: [{ safeSearchAnnotation: v("UNLIKELY", "UNLIKELY", "POSSIBLE") }] }))), "aprobar");
  for (const f of [responde({}, false), responde({}), responde({ responses: [{ error: { code: 3 }, safeSearchAnnotation: v("UNLIKELY", "UNLIKELY", "UNLIKELY") }] }), async () => { throw new Error("red"); }])
    assert.equal(await reviewPhoto(ON, bytes, con(f)), null);
});

test("a Google va solo la imagen: sin nombre, cuenta ni texto", async () => {
  let pedido; await reviewPhoto(ON, bytes, con(async (url, o) => { pedido = { url, o }; return { ok: true, json: async () => ({}) }; }));
  assert.equal(pedido.url, "https://vision.googleapis.com/v1/images:annotate");
  assert.deepEqual(JSON.parse(pedido.o.body), { requests: [{ image: { content: "/9j/2Q==" }, features: [{ type: "SAFE_SEARCH_DETECTION" }] }] });
});
