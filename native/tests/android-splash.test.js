import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const nativeDir = fileURLToPath(new URL("..", import.meta.url));
const splashScript = join(nativeDir, "scripts/android-splash.py");
const prepareScript = readFileSync(join(nativeDir, "scripts/prepare-android.sh"), "utf8");
const capacitorConfig = readFileSync(join(nativeDir, "capacitor.config.ts"), "utf8");
const nativeIndex = readFileSync(join(nativeDir, "www/index.html"), "utf8");

test("android-splash.py reemplaza todos los splash.png con fondo #000 y EF rojo centrado", () => {
  const work = mkdtempSync(join(tmpdir(), "elesfit-android-splash-"));
  try {
    const res = join(work, "res");
    mkdirSync(join(res, "drawable"), { recursive: true });
    mkdirSync(join(res, "drawable-custom"), { recursive: true });
    mkdirSync(join(res, "values"), { recursive: true });

    // Simular splash blanco por defecto de Capacitor y styles.xml inicial.
    execFileSync("python3", ["-c", `
from PIL import Image
Image.new("RGB", (480, 320), (255, 255, 255)).save(${JSON.stringify(join(res, "drawable/splash.png"))})
Image.new("RGB", (600, 900), (255, 255, 255)).save(${JSON.stringify(join(res, "drawable-custom/splash.png"))})
`]);
    writeFileSync(join(res, "values/styles.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
`);

    // Ejecutar dos veces para verificar idempotencia.
    execFileSync("python3", [splashScript, "--res", res], { encoding: "utf8" });
    execFileSync("python3", [splashScript, "--res", res], { encoding: "utf8" });

    // Verificar cada PNG generado (11 estándar + 1 extra custom).
    const report = JSON.parse(execFileSync("python3", ["-c", `
import json
from pathlib import Path
from PIL import Image

res = Path(${JSON.stringify(res)})
expected = {
    "drawable": (480, 320),
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
    "drawable-custom": (600, 900),
}
out = {}
for folder, size in expected.items():
    p = res / folder / "splash.png"
    assert p.is_file(), f"falta {p}"
    im = Image.open(p).convert("RGB")
    assert im.size == size, f"{folder}: {im.size} != {size}"
    w, h = im.size
    corners = [im.getpixel((0, 0)), im.getpixel((w - 1, 0)), im.getpixel((0, h - 1)), im.getpixel((w - 1, h - 1))]
    assert all(c == (0, 0, 0) for c in corners), f"{folder}: esquinas no negras {corners}"
    # El centro debe contener el EF rojo de la marca
    crop = im.crop((w // 4, h // 4, (w * 3) // 4, (h * 3) // 4))
    raw = crop.tobytes()
    has_red = any(tuple(raw[i:i + 3]) == (0xE6, 0x45, 0x4D) for i in range(0, len(raw), 3))
    assert has_red, f"{folder}: falta el EF"
    out[folder] = list(im.size)
print(json.dumps(out))
`], { encoding: "utf8" }));

    assert.equal(Object.keys(report).length, 12);

    const stylesBase = readFileSync(join(res, "values/styles.xml"), "utf8");
    assert.match(stylesBase, /<style name="AppTheme\.NoActionBar"[^>]*>[\s\S]*?<item name="android:windowBackground">#000000<\/item>/);
    assert.match(stylesBase, /<style name="AppTheme\.NoActionBar"[^>]*>[\s\S]*?<item name="android:colorBackground">#000000<\/item>/);
    assert.match(stylesBase, /<style name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<item name="android:background">@drawable\/splash<\/item>/);
    assert.match(stylesBase, /<style name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?<item name="android:windowBackground">#000000<\/item>/);
    assert.match(stylesBase, /<item name="postSplashScreenTheme">@style\/AppTheme\.NoActionBar<\/item>/);

    const stylesV31 = readFileSync(join(res, "values-v31/styles.xml"), "utf8");
    assert.match(stylesV31, /<item name="android:windowSplashScreenBackground">#000000<\/item>/);
    assert.match(stylesV31, /<item name="android:windowBackground">#000000<\/item>/);
    assert.doesNotMatch(stylesV31, /@drawable\/splash/);
    for (const estilo of [stylesBase, stylesV31]) assert.match(estilo, /<item name="android:windowActionBar">false<\/item>/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test("prepare-android.sh genera el splash, fija Color.BLACK en MainActivity y valida salidas", () => {
  assert.match(prepareScript, /python3 scripts\/android-splash\.py/);
  assert.match(prepareScript, /import android\.graphics\.Color;/);
  assert.match(prepareScript, /getWindow\(\)\.getDecorView\(\)\.setBackgroundColor\(Color\.BLACK\);/);
  assert.match(prepareScript, /getBridge\(\)\.getWebView\(\)\.setBackgroundColor\(Color\.BLACK\);/);
  assert.match(prepareScript, /android\/app\/src\/main\/res\/drawable\/splash\.png/);
  assert.match(prepareScript, /android\/app\/src\/main\/res\/values-v31\/styles\.xml/);

  // Ejecutar el bloque Python real de prepare-android.sh sobre un proyecto sintético (y dos veces para idempotencia).
  const pyBlock = prepareScript.match(/python3 - <<'PY'\n([\s\S]*?)\nPY/)?.[1];
  assert.ok(pyBlock, "bloque Python de prepare-android.sh no encontrado");

  const work = mkdtempSync(join(tmpdir(), "elesfit-prepare-android-"));
  try {
    const manifestDir = join(work, "android/app/src/main");
    const javaDir = join(manifestDir, "java/com/elesfit/reto90");
    mkdirSync(javaDir, { recursive: true });
    writeFileSync(join(manifestDir, "AndroidManifest.xml"), `<manifest><application></application></manifest>`);
    const mainActivityPath = join(javaDir, "MainActivity.java");
    writeFileSync(mainActivityPath, `package com.elesfit.reto90;\n\nimport com.getcapacitor.BridgeActivity;\n\npublic class MainActivity extends BridgeActivity {}\n`);

    execFileSync("python3", ["-c", pyBlock], { cwd: work, env: { ...process.env, ELESFIT_ANDROID_DEMO: "", ELESFIT_ANDROID_STAGING: "" } });
    const first = readFileSync(mainActivityPath, "utf8");
    execFileSync("python3", ["-c", pyBlock], { cwd: work, env: { ...process.env, ELESFIT_ANDROID_DEMO: "", ELESFIT_ANDROID_STAGING: "" } });
    const second = readFileSync(mainActivityPath, "utf8");

    assert.equal(first, second, "el parche de MainActivity debe ser idempotente");
    assert.match(first, /import android\.graphics\.Color;/);
    assert.match(first, /getWindow\(\)\.getDecorView\(\)\.setBackgroundColor\(Color\.BLACK\);/);
    assert.match(first, /registerPlugin\(StepCounterPlugin\.class\);/);
    // Tocar la ventana antes de super.onCreate deja a la vista la barra de título del sistema.
    assert.ok(first.indexOf("getDecorView()") > first.indexOf("super.onCreate"));
    assert.match(first, /registerPlugin\(GoogleAccesoPlugin\.class\);/);
    assert.match(first, /Bordes\.aplicar\(this, getBridge\(\)\.getWebView\(\)\);/);
    assert.match(first, /super\.onCreate\(savedInstanceState\);[\s\S]*getBridge\(\)\.getWebView\(\)\.setBackgroundColor\(Color\.BLACK\);/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test("capacitor.config.ts y native/www/index.html fijan fondo negro #000000", () => {
  assert.match(capacitorConfig, /backgroundColor:\s*'#000000'/);
  assert.match(capacitorConfig, /SplashScreen:\s*\{\s*launchShowDuration:\s*0,\s*backgroundColor:\s*'#000000'\s*\}/);
  assert.match(nativeIndex, /<html[^>]*background:#000/);
  assert.match(nativeIndex, /<body[^>]*background:#000/);
});
