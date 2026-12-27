"""Corta el dibujo del cuerpo en una capa por músculo. Uso: python3 -I mapa/design-lab/musculos/capas.py
Las líneas oscuras separan las zonas; donde el dibujo no las cierra, un polígono termina el corte.
Los números son zonas detectadas; los polígonos van en coordenadas de cada vista a doble tamaño."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
AQUI = Path(__file__).resolve().parent; SALIDA = AQUI.parents[2] / "assets/v/musculos"
rgb = np.asarray(Image.open(AQUI / "cuerpo-original.png").convert("RGB")).astype(float); L = rgb.mean(2)
lab, _ = nd.label(L > 115); H, W = L.shape
EJE = {"front": (185, 974), "back": (860, 972)}  # inicio de la vista; ancho del espejo
caja = lambda y0, y1: [(-50, y0), (1100, y0), (1100, y1), (-50, y1)]
# grupo: [(zona izquierda, zona derecha, polígonos o None)]; la derecha usa el polígono espejado
biceps = [(228, 505), (208, 560), (198, 600), (202, 645), (222, 664), (250, 640), (285, 590), (304, 540), (306, 455), (262, 455)]
codo = [(242, 535), (212, 605), (184, 655), (188, 692), (212, 698), (232, 660)]  # tendón del tríceps, visto de atrás
FRENTE = {
  "chest": [(26, 27, None)], "shoulders": [(19, 20, None)], "traps": [(10, 12, None)],
  "neck": [(3, 3, [caja(200, 331)]), (16, 13, None), (17, 18, None)],
  "biceps": [(35, 36, [biceps])],
  "triceps": [(43, 45, None), (35, 36, [[(170, 470), (228, 470), (228, 505), (206, 560), (196, 600), (200, 650), (180, 650)]])],
  "forearms": [(64, 65, None), (74, 74, None), (35, 36, [[(200, 650), (222, 667), (252, 642), (290, 600), (300, 700), (150, 905), (80, 905), (170, 660)]])],
  "abdominals": [(z, z, None) for z in (42, 59, 61, 72, 73, 83)] + [(50, 51, None), (54, 54, [caja(632, 900)]), (67, 67, None)],
  "lats": [(54, 54, [caja(500, 630)]), (55, 55, None)],
  "abductors": [(85, 86, None)], "adductors": [(97, 98, None)],
  "quadriceps": [(103, 104, None), (119, 118, None), (93, 94, [caja(800, 1236)])],
  "calves": [(93, 94, [[(318, 1345), (322, 1400), (331, 1480), (337, 1740), (300, 1740), (260, 1480)], [(409, 1362), (384, 1400), (370, 1450), (365, 1720), (390, 1720), (440, 1480), (420, 1362)]])],
}
DORSO = {
  "traps": [(2, 2, [[(448, 196), (524, 196), (526, 240), (560, 275), (700, 330), (500, 640), (470, 640), (270, 330), (412, 275), (446, 240)]])],
  "neck": [(2, 2, [[(400, 200), (448, 200), (446, 238), (418, 268), (400, 268)]])],
  "shoulders": [(21, 22, None)], "middle back": [(29, 30, None), (32, 31, None)], "lats": [(39, 41, None)],
  "lower back": [(63, 63, None)], "abdominals": [(76, 77, None)],
  "triceps": [(33, 34, None), (48, 47, None), (56, 57, [codo])], "forearms": [(56, 57, [[(150, 600), (184, 655), (188, 692), (212, 698), (232, 660), (300, 640), (300, 889), (0, 889), (0, 700)]])],
  "glutes": [(91, 92, None)], "abductors": [(88, 89, None)], "quadriceps": [(101, 102, None)], "adductors": [(105, 106, None)],
  "hamstrings": [(113, 116, None), (111, 112, None)],
  "calves": [(124, 125, None), (122, 123, [[(240, 1290), (360, 1290), (360, 1520), (320, 1568), (292, 1560), (274, 1500), (240, 1480)]])],
}
def poligonos(vista, ps, espejo):
    x0, ancho = EJE[vista]; im = Image.new("L", (W * 4, H * 4)); d = ImageDraw.Draw(im)
    for p in ps: d.polygon([(((ancho - x if espejo else x) / 2 + x0) * 4, (y / 2 + 15) * 4) for x, y in p], fill=255)
    return np.asarray(im.resize((W, H), Image.BOX)) > 127
# Silueta: el fondo es lo negro conectado con el borde (y los huecos chicos entre dedos).
negro, n = nd.label(L < 14); tam = nd.sum(L < 14, negro, range(1, n + 1)); fondo = np.isin(negro, [i + 1 for i in range(n) if tam[i] > 25])
dentro = nd.binary_erosion(~fondo, iterations=2); alfa = np.where(dentro, 1, np.clip(L / 120, 0, 1))
cerca = nd.distance_transform_edt(~dentro, return_distances=False, return_indices=True); color = np.where(dentro[..., None], rgb, rgb[cerca[0], cerca[1]])
def guardar(vista, nombre, c, a):
    x0 = {"front": 185, "back": 859}[vista]
    px = np.dstack([np.clip(c, 0, 255), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)[18:968, x0:x0 + 488]
    Image.fromarray(px, "RGBA").save(SALIDA / f"{vista}-{nombre.replace(' ', '_')}.webp", quality=84, alpha_quality=90, method=6)
# El rojo conserva las luces y sombras del dibujo.
t = np.clip((nd.gaussian_filter(color.mean(2), .4) - 120) / 105, 0, 1)[..., None]; rojo = np.array([196, 28, 42]) * (1 - t) + np.array([255, 62, 72]) * t
for vista, grupos in (("front", FRENTE), ("back", DORSO)):
    guardar(vista, "base", color, alfa)
    for g, partes in grupos.items():
        m = np.zeros((H, W), bool)
        for izq, der, ps in partes:
            for z, esp in ((izq, False), (der, True)):
                zona = lab == z
                if ps: zona &= poligonos(vista, ps, esp)
                m |= zona
        assert m.sum() > 150, (vista, g)
        m = nd.binary_dilation(nd.binary_closing(m, iterations=1) | m)
        guardar(vista, g, rojo, np.minimum(np.clip(nd.gaussian_filter(m.astype(float), .7) * 1.5 - .25, 0, 1), alfa))
