"""Mide la escala de la cabeza de cada cuadro respecto de idle_01 (coincidencia de plantilla en varias escalas).
Uso: python3 -I medir_escala.py <carpeta_extraida> <medidas.json>"""
import sys,os,glob,json
import numpy as np,cv2
SRC=sys.argv[1]
def load(f):
    im=cv2.imread(f,cv2.IMREAD_UNCHANGED);im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA);return im
def gray(im):
    a=im[...,3:4].astype(np.float32)/255;g=cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2GRAY).astype(np.float32)
    return (g*a[...,0]+60*(1-a[...,0])).astype(np.uint8)
res={}
for g in ['hombre','mujer']:
    ref=load(f'{SRC}/{g}/idle/idle_01.png');al=ref[...,3];ys,xs=np.nonzero(al>128);top=ys.min();H=ys.max()-top
    # cabeza: franja superior 0..26% de la figura, ancho por alfa
    band=al[top:top+int(H*.26)];cx=np.nonzero(band.max(0)>128)[0]
    T=gray(ref)[top:top+int(H*.26),cx.min():cx.max()+1]
    res[g]={}
    for a in sorted(os.listdir(f'{SRC}/{g}')):
        est=[]
        for f in sorted(glob.glob(f'{SRC}/{g}/{a}/*.png')):
            G=gray(load(f));best=(-1,1)
            for s in np.arange(.70,1.31,.01):
                t=cv2.resize(T,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
                r=cv2.matchTemplate(G,t,cv2.TM_CCOEFF_NORMED);v=r.max()
                if v>best[0]:best=(v,s)
            # también espejado (por si mira al otro lado)
            for s in np.arange(.70,1.31,.01):
                t=cv2.resize(cv2.flip(T,1),None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
                v=cv2.matchTemplate(G,t,cv2.TM_CCOEFF_NORMED).max()
                if v>best[0]:best=(v,s)
            est.append((round(float(best[1]),2),round(float(best[0]),2)))
        res[g][a]=est
        print(g[0],a.ljust(11),' '.join(f'{s:.2f}' for s,_ in est),' corr~',round(np.median([c for _,c in est]),2),flush=True)
json.dump(res,open(sys.argv[2],'w'))
