import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BOOT_DURATION_MS, poseInicio, BOOT_DAY_KEY, BOOT_STREAK_KEY, RAFAGA_STAGES, RAFAGA_BODY_BOUNDS,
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
  assert.equal(rafagaStageSrc(7), "ui/rafaga/fijas/dia-7.webp");

  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "0" }) }), 0);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "3" }) }), 3);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "12" }) }), 7);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "18" }) }), 14);
  assert.equal(resolveBootStreakStage({ storage: makeStorage({ [BOOT_STREAK_KEY]: "80" }) }), 75);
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

test("inicio de 2,8 s con trazos continuos de la cara al EF, rebote corto y logo en reposo", () => {
  assert.doesNotMatch(bootCss, /infinite|opacity|stop-color|stop-opacity|filter:|@keyframes/);
  assert.equal(BOOT_DURATION_MS, 2800);
  assert.deepEqual([.5,.65,.8,.97,1.3,1.6,1.8].map(t => poseInicio(t).cara),
    ["cerrados","medio","calma","cerrados","guino","calma","risa"]);
  let y = 0, trazo = 0;
  for (let ms=0; ms<=BOOT_DURATION_MS; ms+=5) {
    const p = poseInicio(ms / 1000);
    assert.ok(p.subida >= y);
    y = p.subida;
    assert.ok(p.trazo >= trazo && p.trazo - trazo < .011);
    trazo = p.trazo;
    if (ms <= 1760) assert.equal(trazo, 0);
    if (ms >= 2300) assert.equal(trazo, 1);
    if (ms >= 2400) assert.equal(p.escalaEF, 1);
  }
  assert.ok(poseInicio(2.29).escalaEF > 1);
  const hexes = [...bootCss.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toUpperCase());
  const allowed = new Set(["#000", "#000000", "#FFF", "#FFFFFF", "#E6454D", "#A13036"]);
  for (const hex of hexes) {
    assert.ok(allowed.has(hex), `color fuera de paleta en boot-intro.css: ${hex}`);
  }
});

test("ef-boot usa Rafi (mapa/ui/rafaga) sin camino ni video, funciona offline y mantiene Reintentar", () => {
  const start = indexHtml.indexOf('<div class="auth-status ef-boot"');
  const end = indexHtml.indexOf('<div class="orb a"');
  const bootHtml = indexHtml.slice(start, end);
  assert.doesNotMatch(bootHtml, /<video|assets\/camino/i);
  assert.match(bootHtml, /ef-boot-rafaga/);
  assert.match(bootHtml, /src="..\/assets\/logo-elesfit\.png"/);
  assert.doesNotMatch(bootHtml, /href="#m90"/);

  for (const day of RAFAGA_STAGES) {
    const webp = readFileSync(new URL("../" + rafagaStageSrc(day), import.meta.url));
    assert.equal(webp.toString("ascii",8,12), "WEBP");
    assert.ok(swJs.includes(`"${day}"`), `falta etapa ${day} en sw.js`);
  }
  assert.ok(swJs.includes("./ui/rafaga/fijas/dia-"));
  assert.ok(swJs.includes("./ui/rafaga/rafi-fuego.json"));
  assert.doesNotMatch(swJs.split("const ON_DEMAND")[0], /rafaga\/tiras\//);
  assert.ok(indexHtml.indexOf('src="boot-intro.js"') < indexHtml.indexOf('src="auth-entry.js"'));
  assert.ok(swJs.includes("./ui/boot-intro.css"));
  assert.ok(swJs.includes("./boot-intro.js"));

  const withoutSrOnly = bootHtml.replace(/<span class="sr-only">[^<]*<\/span>/g, "");
  const visibleText = withoutSrOnly.replace(/<[^>]+>/g, "").trim();
  assert.equal(visibleText, "");
  assert.match(authEntryJs, /id="auth-retry"[^>]*>Reintentar<\/button>/);
  assert.match(bootLogoOnlyMarkup(), /ef-boot-skipped/);
});

test("el borde de abajo queda afuera incluso en el punto más alto de la subida", () => {
  for (const day of ["vivo", ...RAFAGA_STAGES]) {
    const body = RAFAGA_BODY_BOUNDS[day];
    assert.ok(body.top < body.eyesCy && body.eyesCy < body.bottom);
    for (const [width, height] of [[390, 844], [360, 640], [320, 568]]) {
      const { bodyWidth, tipY, offscreenY, eyesY, faceCenterDy, scale } = computeRafagaLayout(day, width, height);
      assert.ok(bodyWidth > width && tipY + offscreenY > height);
      assert.equal(eyesY + faceCenterDy, height / 2);
      for (let i=0; i<=168; i++) {
        const p = poseInicio(i/60);
        const y = eyesY + faceCenterDy * p.acercar + (1-p.subida) * offscreenY;
        assert.ok(y + (body.bottom - body.eyesCy) * scale * (1+3.8*p.acercar) > height);
      }
    }
  }
});
