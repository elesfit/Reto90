import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOOT_DAY_KEY, localDayKey, resolveBootMode, bootLogoOnlyMarkup } from "../boot-intro.js";

const bootCss = readFileSync(new URL("../ui/boot-intro.css", import.meta.url), "utf8");
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const swJs = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const authEntryJs = readFileSync(new URL("../auth-entry.js", import.meta.url), "utf8");

function makeStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test("primera vez del día reproduce secuencia completa; luego solo logo; al día siguiente vuelve a completa", () => {
  const storage = makeStorage();
  const day1 = new Date(2026, 11, 28, 9, 0, 0);
  const day1Later = new Date(2026, 11, 28, 21, 30, 0);
  const day2 = new Date(2026, 11, 29, 8, 0, 0);

  assert.equal(localDayKey(day1), "2026-12-28");
  assert.equal(resolveBootMode({ storage, reducedMotion: false, now: day1 }), "full");
  assert.equal(storage.getItem(BOOT_DAY_KEY), "2026-12-28");
  assert.equal(resolveBootMode({ storage, reducedMotion: false, now: day1Later }), "logo");
  assert.equal(resolveBootMode({ storage, reducedMotion: false, now: day2 }), "full");
});

test("con prefers-reduced-motion o sin storage siempre muestra logo fijo", () => {
  const storage = makeStorage();
  assert.equal(resolveBootMode({ storage, reducedMotion: true, now: new Date(2026, 11, 28) }), "logo");
  assert.equal(storage.getItem(BOOT_DAY_KEY), null);
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(resolveBootMode({ storage: broken, reducedMotion: false }), "logo");
});

test("ui/boot-intro.css anima solo transform, opacity y stroke-dashoffset, sin bucle y solo paleta negro/gris/blanco/rojo", () => {
  assert.doesNotMatch(bootCss, /\binfinite\b/);
  const keyframes = [...bootCss.matchAll(/@keyframes\s+[^{]+\{([\s\S]*?)\n\}/g)];
  assert.ok(keyframes.length >= 6);
  for (const [, body] of keyframes) {
    const props = [...body.matchAll(/([a-z-]+)\s*:/gi)].map(m => m[1].toLowerCase());
    for (const p of props) {
      assert.ok(["transform", "opacity", "stroke-dashoffset"].includes(p), `propiedad no permitida en keyframes: ${p}`);
    }
  }
  const hexes = [...bootCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0].toUpperCase());
  const allowed = new Set(["#000", "#000000", "#FFF", "#FFFFFF", "#E6454D", "#A13036", "#2B2B2B", "#333333", "#8C8C8C"]);
  for (const hex of hexes) {
    assert.ok(allowed.has(hex), `color fuera de paleta en boot-intro.css: ${hex}`);
  }
});

test("ef-boot usa los dibujos existentes de mapa/assets/camino, sin texto visible, funciona offline y mantiene Reintentar", () => {
  const start = indexHtml.indexOf('<div class="auth-status ef-boot"');
  const end = indexHtml.indexOf('<div class="orb a"');
  const bootHtml = indexHtml.slice(start, end);
  assert.doesNotMatch(bootHtml, /<video/i);
  for (const asset of [
    "assets/camino/semana-pendiente.webp",
    "assets/camino/semana-actual.webp",
    "assets/camino/plataforma-jefe.webp",
    "assets/camino/hombre-camina.webp",
    "assets/camino/hombre-quieto.webp",
  ]) {
    assert.ok(bootHtml.includes(asset), `falta dibujo en ef-boot: ${asset}`);
    assert.ok(swJs.includes(asset.replace("assets/camino/", "").replace(".webp", "")), `falta en sw.js: ${asset}`);
  }
  assert.ok(swJs.includes("./ui/boot-intro.css"));
  assert.ok(swJs.includes("./boot-intro.js"));
  // Sin texto visible (solo sr-only para lectores de pantalla).
  const withoutSrOnly = bootHtml.replace(/<span class="sr-only">[^<]*<\/span>/g, "");
  const visibleText = withoutSrOnly.replace(/<[^>]+>/g, "").trim();
  assert.equal(visibleText, "");
  // Error con Reintentar intacto en auth-entry.js.
  assert.match(authEntryJs, /id="auth-retry"[^>]*>Reintentar<\/button>/);
  assert.match(bootLogoOnlyMarkup(), /ef-boot-skipped/);
});
