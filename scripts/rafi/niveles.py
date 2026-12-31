"""Arma las imágenes de los diez niveles con los cuadros de niveles.mjs.

Uso: python3 -I niveles.py cuadros/ mapa/ui/rafaga
Cada nivel sale quieto (480x600), chico y encuadrado (192x208) y en bucle de 72 cuadros.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

DIAS = (0, 1, 3, 7, 14, 21, 30, 60, 75, 90)
rampa = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))

def nivel(n):
    de, a = sys.argv[1:3]; dia = DIAS[n - 1]; abrir = lambda i: Image.open(f"{de}/{n}-{i:02}.png").convert("RGBA")
    foto = abrir(8); foto.save(f"{a}/fijas/dia-{dia}.webp", quality=90, alpha_quality=95, method=5)
    ys, xs = np.where(np.array(foto)[..., 3] > 235)                                                   # cuerpo, sin resplandor
    alto, ancho = ys.max() - ys.min(), xs.max() - xs.min(); k = max(ancho / 192, alto / 208) * 1.2; w, h = 192 * k, 208 * k
    x0, y0 = (xs.max() + xs.min() - w) / 2, (ys.max() + ys.min() - h) / 2
    chico = np.array(foto.transform((192, 208), Image.EXTENT, (x0, y0, x0 + w, y0 + h), Image.BICUBIC)).astype(np.float32)
    by, bx = np.mgrid[:208, :192]; chico[..., 3] *= rampa(0, 13, np.minimum(np.minimum(bx, 191 - bx), np.minimum(by, 207 - by)))      # sin borde recto
    Image.fromarray(chico.astype(np.uint8), "RGBA").save(f"{a}/fijas/chico-dia-{dia}.webp", quality=90, alpha_quality=95, method=5)
    if dia:
        tira = Image.new("RGBA", (2160, 2400))
        for i in range(72): tira.paste(abrir(i).resize((240, 300), Image.LANCZOS), (i % 9 * 240, i // 9 * 300))
        tira.save(f"{a}/tiras/dia-{dia}.webp", quality=58, alpha_quality=60, method=4)
    return n, dia, int(ancho), int(alto)

if __name__ == "__main__":
    with ProcessPoolExecutor(4) as e:
        for r in e.map(nivel, range(1, 11)): print(*r)
