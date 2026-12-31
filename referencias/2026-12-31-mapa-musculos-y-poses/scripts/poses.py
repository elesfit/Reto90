"""Recorta las 6 hojas de poses (fondo negro) a webp con transparencia, misma escala y mismos pies que las tiras del mapa."""
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as N
U, O, H = sys.argv[1:4]
os.makedirs(O, exist_ok=True)
HOJAS = {
    '9fdce56c': ('hombre', ['quieto', 'celebra', 'fuerza', 'descansa']),
    'df09ea68': ('mujer', ['quieto', 'celebra', 'fuerza', 'descansa']),
    '75931657': ('jefe1', ['quieto', 'toque', 'ataque', 'derrotado']),
    'e11065a6': ('jefe2', ['quieto', 'toque', 'ataque', 'derrotado']),
    '860279e5': ('jefe3', ['quieto', 'toque', 'ataque', 'derrotado']),
    '12e66e68': ('jefe-final', ['quieto', 'toque', 'ataque', 'derrotado']),
    'cbf46612': ('jefe-final-f', ['quieto', 'toque', 'ataque', 'derrotado']),
    '03ce5f05': ('jefe-final', ['frente']),
    '11a600e4': ('jefe-final-f', ['frente']),
    '3fd9a86c': ('mujer', ['frente']),
}
FONDO = 15
filas = []
for f, (quien, poses) in HOJAS.items():
    a = cv2.imread(f'{U}/{f}-image.' + ('jpg' if os.path.exists(f'{U}/{f}-image.jpg') else 'png')).astype(np.float32)
    al, an = a.shape[:2]
    L = cv2.GaussianBlur(a, (0, 0), .7).max(2)
    m = L > FONDO + 9
    k = an / 1344 * (3 if len(poses) == 1 else 1)
    if f == '12e66e68': m[:, 663:667] = False
    if f in ('12e66e68', 'df09ea68', 'cbf46612', '03ce5f05', '11a600e4'): m &= ~((a[..., 2] > 1.8 * a[..., 1]) & (L < 62))
    q = max(3, int(7 * k)) | 1
    solido = N.binary_fill_holes(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(2, (q, q))))
    if f == '12e66e68': solido[:, 663:667] = False
    lb, c = N.label(solido)
    tam = N.sum(solido, lb, range(1, c + 1))
    cuerpos = sorted((int(i) + 1 for i in np.argsort(tam)[-len(poses):]), key=lambda i: N.center_of_mass(lb == i)[1])
    # cada chispa o reloj suelto va con el cuerpo más cercano
    dist = np.stack([N.distance_transform_edt(lb != i) for i in cuerpos])
    dueno = dist.argmin(0)
    cajas = []
    for i, n in enumerate(cuerpos):
        if quien == 'hombre' and poses[i] != 'celebra': dueno[(dueno == i) & (dist[i] > 6 * k)] = 9
        ys, xs = np.where(solido & (dueno == i) & (dist[i] < 60 * k))
        cajas.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    cuerpo0 = np.where(lb == cuerpos[0])
    alto0 = cuerpo0[0].max() - cuerpo0[0].min()
    # referencia: la pose quieta ocupa 0.76 del cuadro, con los pies en 0.90625
    lienzo = 320
    esc = lienzo * (.83 if quien in ('hombre', 'mujer') else .76) / alto0
    pies0 = cuerpo0[0].max()
    fila = []
    for i, pose in enumerate(poses):
        x0, y0, x1, y1 = cajas[i]
        mg = int(14 * k)
        x0, y0, x1, y1 = max(0, x0 - mg), max(0, y0 - mg), min(an, x1 + mg), min(al, y1 + mg)
        p = a[y0:y1, x0:x1]
        propio = (dueno[y0:y1, x0:x1] == i)
        s = cv2.GaussianBlur((solido[y0:y1, x0:x1] & propio).astype(np.float32), (0, 0), .8)
        # el borde de afuera se adelgaza un poco para no dejar halo negro
        s = np.clip((s - .35) / .6, 0, 1)
        luz = np.clip((p.max(2) - FONDO) / (255 - FONDO), 0, 1) * propio
        alfa = np.maximum(s, luz)
        rgb = np.where(alfa[..., None] > 1e-3, np.clip(p / np.maximum(alfa[..., None], 1e-3), 0, 255), 0)
        rgb = np.where(s[..., None] > .97, p, rgb)
        im = Image.fromarray(cv2.cvtColor(np.dstack([rgb, alfa * 255]).astype(np.uint8), cv2.COLOR_BGRA2RGBA))
        e = min(esc, (lienzo - 4) / im.width, (lienzo * .90625 + 24) / im.height)
        im = im.resize((round(im.width * e), round(im.height * e)), Image.LANCZOS)
        ys = np.where((lb[y0:y1, x0:x1] == cuerpos[i]).any(1))[0].max() * e
        salto = (pies0 - (y0 + np.where((lb[y0:y1, x0:x1] == cuerpos[i]).any(1))[0].max())) * e if pose == 'celebra' else 0
        cx = N.center_of_mass(lb[y0:y1, x0:x1] == cuerpos[i])[1] * e
        x = int(min(max(lienzo / 2 - cx, 0), lienzo - im.width))
        y = int(lienzo * .90625 - ys - max(0, salto))
        y = max(0, min(y, lienzo - im.height)) if y < 0 or y + im.height > lienzo else y
        W = Image.new('RGBA', (lienzo, lienzo))
        W.paste(im, (x, y))
        W.save(f'{O}/{quien}-{pose}.png')
        fila.append(W)
        print(quien, pose, im.size, round(e, 2), '')
    filas.append(fila)
hoja = Image.new('RGB', (8 * 240, 10 * 240), (24, 15, 16))
hoja.paste((245, 245, 245), (960, 0, 1920, 2400))
for r, fila in enumerate(filas):
    for c, W in enumerate(fila):
        t = W.resize((240, 240), Image.LANCZOS)
        hoja.paste(t, (c * 240, r * 240), t)
        hoja.paste(t, (960 + c * 240, r * 240), t)
hoja.save(H)
