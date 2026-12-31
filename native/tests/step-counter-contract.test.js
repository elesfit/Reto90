import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const service = await readFile(new URL("../plugin/android/com/elesfit/reto90/steps/StepCounterService.java", import.meta.url), "utf8");
const plugin = await readFile(new URL("../plugin/android/com/elesfit/reto90/steps/StepCounterPlugin.java", import.meta.url), "utf8");

test("sticky restart requires the previous authenticated namespace and running marker", () => {
  assert.match(service, /if \(intent == null\)[\s\S]*?getString\(META_NAMESPACE, null\)/);
  assert.match(service, /if \(!previous\.getBoolean\("running", false\)\)[\s\S]*?return START_NOT_STICKY;/);
  assert.match(service, /return START_STICKY;/);
});

test("logout clears the restart marker synchronously before stopping the service", () => {
  assert.match(service, /if \(!meta\.edit\(\)\.remove\(META_NAMESPACE\)\.commit\(\)\) return false;/);
  assert.match(plugin, /stopped = StepCounterService\.clearActiveNamespace\(getContext\(\), requestedNamespace\);\s*if \(stopped\) getContext\(\)\.stopService/);
  assert.match(service, /if \(activeNamespace != null\) clearActiveNamespace\(this, activeNamespace\);/);
});

test("a participant can only read or stop the currently active namespace", () => {
  assert.match(plugin, /if \(!StepCounterService\.isActiveNamespace\(getContext\(\), name\)\)[\s\S]*?call\.reject/);
  assert.match(plugin, /boolean activeSession = StepCounterService\.isActiveNamespace\(getContext\(\), requestedNamespace\);[\s\S]*?if \(activeSession\)/);
});

test("sensor registration failures never leave the service marked as running", () => {
  assert.match(service, /registered = sensorManager\.registerListener\(this, sensor, SensorManager\.SENSOR_DELAY_NORMAL\);/);
  assert.match(service, /if \(!registered\)[\s\S]*?clearActiveNamespace\(this, namespace\)[\s\S]*?stopSelf\(startId\);[\s\S]*?return START_NOT_STICKY;/);
  assert.match(service, /sensorManager\.unregisterListener\(this\);\s*registered = sensorManager\.registerListener/);
});

test("step data is namespaced by both participant UID and edition", () => {
  assert.match(service, /PREFS_PREFIX \+ editionId \+ "_" \+ uid/);
  assert.match(service, /uid\.matches\("\[A-Za-z0-9_-\]\{1,128\}"\)/);
  assert.match(service, /editionId\.matches\("\[A-Za-z0-9_-\]\{1,64\}"\)/);
});

test("prelaunch permission preparation does not start or record the step service", () => {
  const prepare=plugin.slice(plugin.indexOf("@PluginMethod public void prepare("),plugin.indexOf("@PermissionCallback private void startAfterPermission"));
  assert.match(prepare,/requestPermissionForAlias\("activity"/);
  assert.match(prepare,/put\("prepared", true\)/);
  assert.doesNotMatch(prepare,/startService\(|startForegroundService\(|today_steps/);
});
test("native summary includes the persisted calendar day, not an inferred current day",()=>{
  assert.match(plugin,/\.put\("day", prefs\.getString\("day", ""\)\)/);
  assert.match(service,/TimeZone\.getTimeZone\("America\/Argentina\/Buenos_Aires"\)/);
});
test("staging Android app uses a separate installation identifier and its own generated activity",async()=>{
  const config=await readFile(new URL("../capacitor.config.ts",import.meta.url),"utf8"),prepare=await readFile(new URL("../scripts/prepare-android.sh",import.meta.url),"utf8");
  assert.match(config,/appId: staging \? 'com\.elesfit\.reto90\.staging' : 'com\.elesfit\.reto90'/);
  assert.match(config,/appName: staging \? 'ELESFIT Beta' : 'ELESFIT'/);
  assert.match(prepare,/Path\(\*app_id\.split\("\."\)\) \/ "MainActivity.java"/);
  assert.match(prepare,/cp -R plugin\/android\/com\/elesfit\/reto90\/steps/);
  assert.match(prepare,/El APK de staging debe tener un applicationId independiente/);
});

test("la baja limpia solo el contador detenido de la sesión y rechaza eventos tardíos",()=>{
  assert.match(plugin,/if \(stopped && Boolean.TRUE.equals\(call.getBoolean\("erase"\)\)\)[\s\S]*?getSharedPreferences\(requestedNamespace, Context.MODE_PRIVATE\).edit\(\).clear\(\).commit\(\)/);
  assert.match(service,/void onSensorChanged[\s\S]*?if \(!isActiveNamespace\(this, activeNamespace\)\) return;/);
});
