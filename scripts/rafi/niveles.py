"""Arma los diez niveles de Rafi con las dos láminas de Leandro (fondo negro).

Uso: python3 -I niveles.py lamina-10.jpg lamina-7.jpg salida/
Cada nivel sale quieto (480x600), chico (192x208) y en bucle de 72 cuadros.
"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd

DIAS = (0, 1, 3, 7, 14, 21, 30, 60, 75, 90)
ANCHO = (184, 190, 206, 218, 236, 248, 258, 276, 298, 326)
LINEA, PISO, CENTRO = 724, 507, 240
rampa = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))

def cuerpos(im, n):
    m = im.max(2) > 95; m[int(im.shape[0] * .61):] = 0
    m = nd.binary_closing(nd.binary_opening(m, iterations=5), iterations=6)
    l, k = nd.label(m); tam = nd.sum(m, l, range(1, k + 1))
    ids = [int(i) + 1 for i in np.argsort(tam)[::-1][:n]]; cajas = nd.find_objects(l)
    return sorted(((nd.binary_fill_holes(l == i), cajas[i - 1]) for i in ids), key=lambda z: z[1][1].start)

def silueta(im, m):
    """Contorno ajustado: sin el resplandor que rellena los huecos entre llamas."""
    zona = nd.binary_dilation(m, iterations=2); alto = im.max(2)
    for corte in range(205, 100, -5):      # el contorno más ajustado que todavía encierra la cara
        l, k = nd.label(nd.binary_fill_holes((alto > corte) & zona)); tam = nd.sum(l > 0, l, range(1, k + 1))
        f = nd.binary_opening(l == int(np.argmax(tam)) + 1, iterations=2)
        if f.sum() > .74 * m.sum(): return f
    return m

def capas(im, m, caja, ancho, lados):
    """Separa cuerpo, resplandor, chispas, ojos y boca, ya en la medida final."""
    sy, sx = caja; w = sx.stop - sx.start; k = ancho / w; cx = (sx.start + sx.stop) / 2
    im = im.copy(); m = silueta(im, m)
    banda = np.zeros(m.shape, bool); banda[LINEA - 9:LINEA + 10] = True              # línea de puntos de la lámina: es gris
    d = nd.distance_transform_edt(~m)
    puntos = nd.binary_dilation(banda & (im.min(2) > 26) & (d > 1.5), iterations=3) & ~m
    l, _ = nd.label(puntos)
    for i, s in enumerate(nd.find_objects(l)):                      # cada punto toma el resplandor que hay a esa distancia del cuerpo
        s = tuple(slice(max(0, q.start - 26), q.stop + 26) for q in s); p, dd = l[s] == i + 1, d[s]; libre = (l[s] == 0) & ~m[s]; v = im[s]
        for y, x in zip(*np.nonzero(p)):
            q = libre & (np.abs(dd - max(1, dd[y, x])) < 1.2)
            if q.any(): v[y, x] = v[q].mean(0)
    col, fil = np.arange(im.shape[1]), np.arange(im.shape[0])                          # vecinos y rótulo «NIVEL»
    im *= (rampa(lados[0], lados[0] + 26, col) * (1 - rampa(lados[1] - 26, lados[1], col)))[None, :, None] * (1 - rampa(862, 884, fil))[:, None, None]
    M = np.float32([[k, 0, CENTRO - cx * k], [0, k, PISO - sy.stop * k]])
    v = np.clip(cv2.warpAffine(im, M, (480, 600), flags=cv2.INTER_CUBIC), 0, 255)[..., ::-1]
    c = cv2.GaussianBlur(cv2.warpAffine(m.astype(np.float32), M, (480, 600)), (0, 0), 1.1)
    v = np.clip((v - 7) * 255 / 248, 0, 255)
    top = PISO - (sy.stop - sy.start) * k
    # cara: los dos blancos más grandes y la boca que queda entre ellos
    bl = v.min(2) * (c > .9); l, n = nd.label(bl > 150); o = nd.find_objects(l); t = nd.sum(l > 0, l, range(1, n + 1))
    par = []
    alto = PISO - top
    for i in np.argsort(t)[::-1]:
        y = (o[i][0].start + o[i][0].stop) / 2; xx = (o[i][1].start + o[i][1].stop) / 2
        if y > PISO - .62 * min(alto, ancho) and (not par or abs(y - par[0][1]) < 12 and (xx - 240) * (par[0][0] - 240) < 0): par.append((xx, y, int(i)))
        if len(par) == 2: break
    par.sort(); (x1, y1, i1), (x2, y2, i2) = par; oy = (y1 + y2) / 2; mx = (x1 + x2) / 2
    ojos = rampa(110, 175, bl) * nd.binary_dilation((l == i1 + 1) | (l == i2 + 1), iterations=3)
    yy, xx = np.mgrid[:600, :480]; zona = (np.abs(xx - mx) < (x2 - x1) * .33) & (yy > oy + 2) & (yy < oy + (x2 - x1) * .62)
    lb, nb = nd.label((bl > 85) & zona); mayor = int(np.argmax(nd.sum(zona, lb, range(1, nb + 1)))) + 1
    boca = rampa(85, 165, bl) * nd.binary_dilation(lb == mayor, iterations=2)
    tapa = nd.binary_dilation((ojos > .02) | (boca > .02), iterations=4).astype(np.uint8)
    base = cv2.inpaint(v.astype(np.uint8), tapa, 5, cv2.INPAINT_TELEA).astype(np.float32)
    base = np.where(tapa[..., None] > 0, cv2.GaussianBlur(base, (0, 0), 3), base)
    # chispas sueltas
    lum = base.max(2); lejos = c < .02; det = (lum - cv2.GaussianBlur(np.where(lejos, lum, 0), (0, 0), 9) / np.maximum(cv2.GaussianBlur(lejos.astype(np.float32), (0, 0), 9), .05) > 26) & lejos & (nd.distance_transform_edt(c < .5) > 5)
    det = nd.binary_dilation(det, iterations=3); lc, nc = nd.label(det); ch = [(i + 1, s) for i, s in enumerate(nd.find_objects(lc)) if (lc[s] == i + 1).sum() > 50 and max(q.stop - q.start for q in s) < 56]
    pie = np.where((c > .5).any(1))[0].max()
    ch = [(i, s) for i, s in ch if s[0].stop < pie - 14 * k or not (c[s] > .02).any()]      # una mancha pegada al pie no es una chispa
    det = np.isin(lc, [i for i, _ in ch])
    luz = cv2.inpaint(base.astype(np.uint8), det.astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32); luz = np.where(det[..., None], cv2.GaussianBlur(luz, (0, 0), 3), luz)
    sueltas = []
    for i, s in ch:
        s = tuple(slice(max(0, q.start - 6), min(L, q.stop + 6)) for q, L in zip(s, (600, 480)))
        sueltas.append((s, base[s] * cv2.GaussianBlur((lc[s] == i).astype(np.float32), (0, 0), 2)[..., None]))
    luz = luz * (1 - rampa(4, 36 * k, nd.distance_transform_edt(c < .5)))[..., None]      # el resplandor se apaga antes de llegar al vecino
    fijo = np.where(c[..., None] > .02, base, luz)
    return dict(base=fijo, c=c, ojos=ojos, boca=boca, chispas=sueltas, top=top, oy=oy, ojo=((x1, y1), (x2, y2)))

def cuadro(L, t, nivel, quieto=False):
    yy, xx = np.mgrid[:600, :480].astype(np.float32); top, oy = L["top"], L["oy"]
    if quieto: X, Y, latido, parpado = xx, yy, 1., 1.
    else:
        giro = 2 * np.pi * t; h = np.clip((oy - 26 - yy) / (oy - 26 - top), 0, 1.35); fase = (xx - 240) / 150
        f = (4 + .9 * nivel) if nivel else 1.6
        X = xx - f * h ** 1.4 * (np.sin(giro - 2.3 * h + fase) + .45 * np.sin(2 * giro - 4.6 * h - fase * 1.6 + 1))
        resp = 1 + (.012 if nivel else .02) * np.sin(giro * (2 if nivel else 1))
        Y = PISO - (PISO - yy) / resp + f * .55 * h * np.sin(2 * giro + fase * 2 - 1.2)
        latido = .93 + .07 * np.sin(giro * 2 + .5); g = t * 72
        parpado = 1 - .92 * max(0, 1 - abs(g - 52) / 2.6) if nivel else 1
    X, Y = X.astype(np.float32), Y.astype(np.float32)
    mover = lambda a: a if quieto else cv2.remap(a.astype(np.float32), X, Y, cv2.INTER_LINEAR)
    base, c = mover(L["base"]), mover(L["c"]); base = base * (latido + (1 - latido) * np.clip(c, 0, 1))[..., None]
    for i, (s, col) in enumerate(L["chispas"]):
        if quieto: base[s] += col; continue
        u = (t + i * .381) % 1
        if nivel == 9: base[s] += col * (.35 + .65 * np.sin(np.pi * u) ** 2)       # estrellas: titilan
        else:
            d = int(round(16 - 34 * u)); y0, y1 = s[0].start + d, s[0].stop + d
            if y0 >= 0: base[y0:y1, s[1]] += col * np.sin(np.pi * u) ** .7
    base = np.clip(base, 0, 255); a = np.maximum(base.max(2) / 255, np.clip(c * 1.6 - .3, 0, 1)); col = np.clip(base / np.maximum(a, 1e-3)[..., None], 0, 255)
    blanco = mover(L["boca"])
    ojos = L["ojos"]
    if parpado < 1:
        cy = np.where(xx < (L["ojo"][0][0] + L["ojo"][1][0]) / 2, L["ojo"][0][1], L["ojo"][1][1]); Yo = (cy + (yy - cy) / max(parpado, .16)).astype(np.float32); ojos = cv2.remap(ojos.astype(np.float32), xx, Yo, cv2.INTER_LINEAR)
    blanco = np.maximum(blanco, ojos if quieto else cv2.remap(ojos.astype(np.float32), xx, Y, cv2.INTER_LINEAR))[..., None]
    col = col * (1 - blanco) + 255 * blanco
    return Image.fromarray(np.dstack([col, np.maximum(a, blanco[..., 0]) * 255]).astype(np.uint8), "RGBA")

def nivel(args):
    n, im, m, caja, lados, salida = args; L = capas(im, m, caja, ANCHO[n], lados); dia = DIAS[n]
    foto = cuadro(L, 0, n, True); foto.save(f"{salida}/fijas/dia-{dia}.webp", quality=90, alpha_quality=95, method=5)
    alto = PISO - L["top"]; lado = max(ANCHO[n] / 192, alto / 208) * 1.16; w, h = 192 * lado, 208 * lado; x0, y0 = 240 - w / 2, PISO + (h - alto) / 2 - h
    chico = np.array(foto.crop([round(z) for z in (x0, y0, x0 + w, y0 + h)]).resize((192, 208), Image.LANCZOS)).astype(np.float32)
    by, bx = np.mgrid[:208, :192]; chico[..., 3] *= rampa(0, 13, np.minimum(np.minimum(bx, 191 - bx), np.minimum(by, 207 - by)))      # sin borde recto
    Image.fromarray(chico.astype(np.uint8), "RGBA").save(f"{salida}/fijas/chico-dia-{dia}.webp", quality=90, alpha_quality=95, method=5)
    if dia:
        tira = Image.new("RGBA", (2160, 2400))
        for i in range(72): tira.paste(cuadro(L, i / 72, n).resize((240, 300), Image.LANCZOS), (i % 9 * 240, i // 9 * 300))
        tira.save(f"{salida}/tiras/dia-{dia}.webp", quality=74, alpha_quality=75, method=4)
    return n + 1, dia, round(L["top"]), round(L["oy"]), len(L["chispas"])

if __name__ == "__main__":
    diez, siete, salida = sys.argv[1:4]
    for d in ("fijas", "tiras"): os.makedirs(f"{salida}/{d}", exist_ok=True)
    tareas = {}
    for ruta, cuales in ((diez, range(1, 11)), (siete, (1, 3, 5, 7, 8, 9, 10))):
        im = cv2.imread(ruta).astype(np.float32)
        lista = cuerpos(im, len(cuales)); xs = [c[1] for _, c in lista]
        corte = [0] + [(a.stop + b.start) / 2 for a, b in zip(xs, xs[1:])] + [im.shape[1]]
        for i, (n, (m, caja)) in enumerate(zip(cuales, lista)): tareas[n] = (n - 1, im, m, caja, corte[i:i + 2], salida)
    with ProcessPoolExecutor(4) as e:
        for r in e.map(nivel, [tareas[n] for n in sorted(tareas)]): print(*r)
