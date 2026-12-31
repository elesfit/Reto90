"""Pasa los dibujos de las placas (PNG con transparencia de Leandro) a WebP, y hace la versión para el tema claro.

Uso: python3 -I placas.py carpeta-salida nombre=dibujo.png ...
"""
import sys
import numpy as np
from PIL import Image

LADO = 420
salida = sys.argv[1]
for par in sys.argv[2:]:
    nombre, ruta = par.split("=", 1)
    im = Image.open(ruta).convert("RGBA"); a = np.array(im)
    ys, xs = np.nonzero(a[..., 3] > 12); im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    im.thumbnail((LADO, LADO), Image.LANCZOS); im.save(f"{salida}/{nombre}.webp", quality=88, alpha_quality=95, method=6)
    a = np.array(im).astype(np.float32); rgb = a[..., :3]; mx, mn = rgb.max(2), rgb.min(2)
    gris = np.clip(1 - (mx - mn) / np.maximum(mx, 1) / .38, 0, 1)[..., None]       # el rojo queda; el gris pasa a tinta
    a[..., :3] = rgb * (1 - gris) * .9 + 52 * gris; a[..., 3] = np.minimum(255, a[..., 3] * 1.15)
    Image.fromarray(a.astype(np.uint8), "RGBA").save(f"{salida}/{nombre}-claro.webp", quality=88, alpha_quality=95, method=6)
    print(nombre, im.size)
