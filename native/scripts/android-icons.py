"""Íconos de Android con el EF blanco de ELESFIT sobre rojo.

Reemplaza los íconos por defecto que genera `npx cap add android` usando
mapa/icon-512.png (el mismo de la web) y deja el fondo adaptativo en el mismo rojo.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
src = Image.open(root.parent / "mapa/icon-512.png").convert("RGBA")
res = root / "android/app/src/main/res"
if not res.is_dir():
    raise SystemExit("No existe el proyecto Android generado")

ROJO = "#E6454D"
SIZES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
count = 0
for dpi, px in SIZES.items():
    folder = res / f"mipmap-{dpi}"
    folder.mkdir(parents=True, exist_ok=True)
    icon = src.resize((px, px), Image.LANCZOS)
    icon.save(folder / "ic_launcher.png")
    # Redondo: mismo logo recortado en círculo
    mask = Image.new("L", (px * 4, px * 4), 0)
    from PIL import ImageDraw
    ImageDraw.Draw(mask).ellipse((0, 0, px * 4 - 1, px * 4 - 1), fill=255)
    mask = mask.resize((px, px), Image.LANCZOS)
    rnd = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    rnd.paste(icon, (0, 0), mask)
    rnd.save(folder / "ic_launcher_round.png")
    # Adaptativo: el primer plano mide 108 dp y solo se ven 72. Se achica al 72 % para que el EF entre en la zona segura.
    lado = round(px * 108 / 48)
    dentro = round(lado * 0.72)
    fg = Image.new("RGBA", (lado, lado), ROJO)
    fg.paste(src.resize((dentro, dentro), Image.LANCZOS), ((lado - dentro) // 2,) * 2)
    fg.save(folder / "ic_launcher_foreground.png")
    count += 3

values = res / "values/ic_launcher_background.xml"
values.parent.mkdir(parents=True, exist_ok=True)
values.write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#E6454D</color>\n</resources>\n')
print(f"Íconos de ELESFIT generados: {count} archivos")
