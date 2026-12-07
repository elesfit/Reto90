// Exporta las demostraciones 2D originales ELESFIT (personaje dibujado con código en render.html).
// Uso: node scripts/technique-demos/export.mjs [goblet|row|thrust ...]   (requiere ffmpeg con libx264 y libwebp)
// Salida: assets/exercises/<id>/male/v1/{video.mp4,poster.webp}. 960×540, 24 fps, H.264 Main, sin audio.
import { createRequire } from "node:module";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../..");
const { chromium } = createRequire(import.meta.url)("playwright");
const IDS = { goblet: "ef-ex-1760", row: "ef-ex-0861", thrust: "ef-reto-hip-thrust-banco" };
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(IDS);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.goto("file://" + path.join(here, "render.html"));
  for (const name of names) {
    const id = IDS[name]; if (!id) throw new Error("Demo desconocida: " + name);
    const tmp = await mkdtemp(path.join(tmpdir(), "elesfit-demo-")), fps = 24;
    const dur = await page.evaluate(n => DEMOS[n].dur, name), count = Math.round(dur * fps);
    for (let i = 0; i < count; i++) {
      const data = await page.evaluate(([n, t]) => { DEMOS[n].draw(t); return document.getElementById("c").toDataURL("image/png"); }, [name, i / fps]);
      await writeFile(path.join(tmp, `f${String(i).padStart(4, "0")}.png`), Buffer.from(data.split(",")[1], "base64"));
    }
    const out = path.join(root, "assets/exercises", id, "male/v1"); await mkdir(out, { recursive: true });
    execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(fps), "-i", path.join(tmp, "f%04d.png"), "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "slow", "-crf", "30", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", path.join(out, "video.mp4")]);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", path.join(tmp, "f0000.png"), "-c:v", "libwebp", "-quality", "72", path.join(out, "poster.webp")]);
    await rm(tmp, { recursive: true, force: true });
    console.log(`${name} → ${id}: ${count} cuadros, ${dur.toFixed(2)} s`);
  }
} finally { await browser.close(); }
