import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BOOT_DAY_KEY, BOOT_STREAK_KEY, RAFAGA_STAGES, RAFAGA_BODY_BOUNDS,
  localDayKey, resolveBootMode, stageForStreak, resolveBootStreakStage, rafagaStageSrc, computeRafagaLayout, bootLogoOnlyMarkup,
} from "../boot-intro.js";

const bootCss = readFileSync(new URL("../ui/boot-intro.css", import.meta.url), "utf8");
const indexHtml = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const swJs = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const authEntryJs = readFileSync(new URL("../auth-entry.js", import.meta.url), "utf8");

function makeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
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

test("usa el día de racha guardado y si no hay cae en dia-7", () => {
  assert.equal(resolveBootStreakStage({ storage: makeStorage() }), 7);
  assert.equal(rafagaStageSrc(7), "ui/rafaga/dia-7.svg");

  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "0" }) }), 0);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "3" }) }), 1);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "12" }) }), 7);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "18" }) }), 14);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "45" }) }), 30);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "70" }) }), 60);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "90" }) }), 90);

  // Respaldo desde avisos de racha existentes cuando todavía no existe elesfit-boot-streak
  const legacyStorage = makeStorage({
    "elesfit-streak-cel:elesfit-90:uid-ficticio:ELESFIT_90:avisos": JSON.stringify({ streak: 32 }),
  });
  assert.equal(resolveBootStreakStage({ storage: legacyStorage }), 30);
  assert.equal(stageForStreak(NaN), 7);
});

test("con prefers-reduced-motion o sin storage siempre muestra logo fijo", () => {
  const storage = makeStorage();
  assert.equal(resolveBootMode({ storage, reducedMotion: true, now: new Date(2026, 11, 28) }), "logo");
  assert.equal(storage.getItem(BOOT_DAY_KEY), null);
  const broken = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } };
  assert.equal(resolveBootMode({ storage: broken, reducedMotion: false }), "logo");
  assert.equal(resolveBootStreakStage({ storage: broken }), 7);
});

test("ui/boot-intro.css dura <= 2,8 s, anima solo transform/opacity/stroke-dashoffset, sin bucle y en paleta", () => {
  assert.doesNotMatch(bootCss, /\binfinite\b/);
  const durations = [...bootCss.matchAll(/animation:[^;]*?(\d+(?:\.\d+)?)s\b/g)].map((m) => Number(m[1]));
  assert.ok(durations.length >= 10);
  for (const d of durations) {
    assert.ok(d > 0 && d <= 2.8, `duración supera 2,8 s: ${d}s`);
  }
  const keyframes = [...bootCss.matchAll(/@keyframes\s+[^{]+\{([\s\S]*?)\n\}/g)];
  assert.ok(keyframes.length >= 10);
  for (const [, body] of keyframes) {
    const props = [...body.matchAll(/([a-z-]+)\s*:/gi)].map((m) => m[1].toLowerCase());
    for (const p of props) {
      assert.ok(["transform", "opacity", "stroke-dashoffset"].includes(p), `propiedad no permitida en keyframes: ${p}`);
    }
  }
  const hexes = [...bootCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toUpperCase());
  const allowed = new Set(["#000", "#000000", "#FFF", "#FFFFFF", "#E6454D", "#A13036"]);
  for (const hex of hexes) {
    assert.ok(allowed.has(hex), `color fuera de paleta en boot-intro.css: ${hex}`);
  }
});

test("ef-boot usa Ráfaga (mapa/ui/rafaga) sin camino ni video, funciona offline y mantiene Reintentar", () => {
  const start = indexHtml.indexOf('<div class="auth-status ef-boot"');
  const end = indexHtml.indexOf('<div class="orb a"');
  const bootHtml = indexHtml.slice(start, end);
  assert.doesNotMatch(bootHtml, /<video|assets\/camino/i);
  assert.match(bootHtml, /ef-boot-rafaga/);
  assert.match(bootHtml, /href="#m90"/);

  for (const day of RAFAGA_STAGES) {
    const svg = readFileSync(new URL(`../ui/rafaga/dia-${day}.svg`, import.meta.url), "utf8");
    assert.match(svg, /data-ojos=/, `falta data-ojos en dia-${day}.svg`);
    assert.ok(swJs.includes(`"${day}"`), `falta etapa ${day} en sw.js`);
  }
  assert.ok(swJs.includes("./ui/rafaga/dia-"));
  assert.ok(swJs.includes("./ui/boot-intro.css"));
  assert.ok(swJs.includes("./boot-intro.js"));

  const withoutSrOnly = bootHtml.replace(/<span class="sr-only">[^<]*<\/span>/g, "");
  const visibleText = withoutSrOnly.replace(/<[^>]+>/g, "").trim();
  assert.equal(visibleText, "");
  assert.match(authEntryJs, /id="auth-retry"[^>]*>Reintentar<\/button>/);
  assert.match(bootLogoOnlyMarkup(), /ef-boot-skipped/);
});

test("Ráfaga ocupa 130% del ancho, ojos al 68% y sonrisa completa en todas las etapas", () => {
  for (const day of RAFAGA_STAGES) {
    const body = RAFAGA_BODY_BOUNDS[day];
    for (const [width, height] of [[390, 844], [360, 640], [320, 568]]) {
      const layout = computeRafagaLayout(day, width, height);
      const scale = layout.svgSize / 520;
      const eyes = layout.topSvg + body.eyesCy * scale;
      assert.ok(Math.abs(body.w * scale - width * 1.30) < .01);
      assert.ok(Math.abs(eyes - height * .68) < .01);
      assert.ok(eyes + (body.bottom - body.eyesCy) * scale * .55 < height);
      assert.ok(layout.tipY + layout.offscreenY > height);
      assert.ok(Math.abs(eyes + layout.faceCenterDy - height / 2) < .01);
      assert.ok((body.bottom - body.eyesCy) * scale * layout.coverScale > height / 2);
    }
  }
});
