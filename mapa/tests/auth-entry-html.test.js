import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("map HTML has balanced script elements and loads the auth entry module", () => {
  const tags = [...html.matchAll(/<script\b[^>]*>|<\/script>/gi)].map(match => match[0]);
  let depth = 0;
  for (const tag of tags) {
    if (/^<\/script/i.test(tag)) depth--;
    else depth++;
    assert.ok(depth >= 0, "script closing tag must have a matching opening tag");
  }
  assert.equal(depth, 0, "all script elements must be closed");
  assert.equal(tags.filter(tag => /type="module"\s+src="auth-entry\.js"/i.test(tag)).length, 1);
});


const authEntry = await readFile(new URL("../auth-entry.js", import.meta.url), "utf8");
const legacyApp = await readFile(new URL("../legacy-app.js", import.meta.url), "utf8");

test("logout awaits native step service cleanup before signing out", () => {
  assert.match(legacyApp, /async function stopPedometer\(stopNative=true\)/);
  assert.match(legacyApp, /return async \(\) => \{\s*disposed=true;if\(syncButton\)syncButton.onclick=null;if\(photoWithdrawButton\)photoWithdrawButton.onclick=null;[\s\S]*?clearMonolito\(\);document.removeEventListener\("visibilitychange",monolitoVisibility\);\s*try \{ if \(typeof stopPedometer === "function"\) await stopPedometer\(\)/);
  assert.match(authEntry, /await cleanupMountedApp\(\); await signOut\(auth\)/);
});

test("account switch awaits previous user's native cleanup before reloading", () => {
  assert.match(authEntry, /if \(mountedUid && user\?\.uid !== mountedUid\)[\s\S]*?await cleanup\(\)[\s\S]*?location\.reload\(\)/);
  assert.match(authEntry, /legacyCleanup = null;\s*mountedUid = null;/);
});

test("dynamic authentication notices are rendered as text, never HTML", () => {
  assert.match(authEntry, /root\.querySelector\("#auth-message"\)\.textContent = message;/);
  assert.match(authEntry, /root\.querySelector\("#auth-gate-detail"\)\.textContent = detail/);
  assert.doesNotMatch(authEntry, /id="auth-message"[^>]*>\$\{message\}/);
  assert.doesNotMatch(authEntry, /<p id="auth-gate-detail">\$\{detail/);
});

test("registration renders unchecked mandatory legal checkbox with exact text and links", () => {
  assert.match(authEntry, /<input id="auth-legal-accept" name="legalAccepted" type="checkbox" required>/);
  assert.doesNotMatch(authEntry, /id="auth-legal-accept"[^>]*\bchecked\b/);
  assert.match(authEntry, /Leí y acepto los <a href="legal\.html#terminos"[^>]*>Términos y condiciones<\/a> y la <a href="legal\.html#privacidad"[^>]*>Política de Privacidad<\/a>\./);
});
