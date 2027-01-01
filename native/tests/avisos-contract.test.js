import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const lee = (f) => readFile(new URL(`../${f}`, import.meta.url), "utf8"), J = "plugin/android/com/elesfit/reto90/avisos/";

test("los avisos guardan lo justo y se borran al cerrar sesión", async () => {
  const p = await lee(J + "AvisosPlugin.java"), cancelar = p.slice(p.indexOf("void cancelar("), p.indexOf("void widget("));
  assert.match(cancelar, /edit\(\)\.clear\(\)[\s\S]*apagarAlarmas[\s\S]*vigilarCanal\(c, false\)/); assert.doesNotMatch(p, /uid|email|token/i);
});
test("la consulta del canal va solo a ELESFIT y no lleva datos de la persona", async () => {
  const j = await lee(J + "CanalJob.java");
  assert.match(j, /https:\/\/api\(-staging\)\?\\\\\.elesfit\\\\\.com\\\\\.ar/); assert.match(j, /setInstanceFollowRedirects\(false\)/); assert.doesNotMatch(j, /Authorization|uid|email/i);
});
test("sin permiso no se muestra nada y las alarmas no piden hora exacta", async () => {
  const a = await lee(J + "Avisos.java"); assert.match(a, /if \(!permitido\(c\)/); assert.match(a, /setAndAllowWhileIdle/); assert.doesNotMatch(a, /setExact/);
  const s = await lee("scripts/android-avisos.py"); assert.doesNotMatch(s, /SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM/); assert.doesNotMatch(s, /android:exported="true"/);
  const w = await lee("scripts/prepare-android.sh"); assert.match(w, /registerPlugin\(AvisosPlugin\.class\)/); assert.match(w, /android-avisos\.py/);
});
test("la app pide los permisos que exige la consulta del canal y un error no la cierra", async () => {
  const s = await lee("scripts/android-avisos.py"); for (const p of ["RECEIVE_BOOT_COMPLETED", "ACCESS_NETWORK_STATE"]) assert.match(s, new RegExp(`"${p}"`));
  assert.match(await lee(J + "AvisosPlugin.java"), /try \{ Avisos\.canales[\s\S]*catch \(RuntimeException/);
});
