"""Prepara los sprites del Drive «RETO 90 - SPRITES» para el mapa.
Uso: python3 -I preparar.py <carpeta_extraida> <carpeta_salida>
- Corrige el tinte violeta del pelo (hombre/walk, mujer/run, mujer/walk).
- Iguala tamaño y apoyo de pies entre animaciones del mismo personaje.
- Reduce a celdas livianas y arma tiras horizontales webp.
"""
import sys,os,glob,json
import numpy as np
from PIL import Image
SRC,OUT=sys.argv[1],sys.argv[2]
os.makedirs(OUT,exist_ok=True)
TINTE={('hombre','walk'),('mujer','run'),('mujer','walk')}
ESCALA_PARADO={'saludo','senalar','victory','level_up','checkin'}  # se comparan con idle (cuadro 1)
PIE_Y=930  # línea de pies común en la celda de 1024

def sin_tinte(im):
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255
    rgb=a[...,:3];hsv=np.asarray(Image.fromarray((rgb*255).astype(np.uint8)).convert('HSV')).astype(np.float32)
    h=hsv[...,0]*360/255;s=hsv[...,1]
    m=(h>250)&(h<348)  # violeta/magenta; deja afuera el rojo de la ropa (~350-10)
    hsv[...,0]=np.where(m,22*255/360,hsv[...,0]);hsv[...,1]=np.where(m,s*.8,s)
    out=np.asarray(Image.fromarray(hsv.astype(np.uint8),'HSV').convert('RGB'))
    return Image.fromarray(np.dstack([out,(a[...,3]*255).astype(np.uint8)]),'RGBA')

def tira(frames,cell,path,q=82):
    t=Image.new('RGBA',(cell*len(frames),cell))
    for i,f in enumerate(frames):t.alpha_composite(f.resize((cell,cell),Image.LANCZOS),(i*cell,0))
    t.save(path,'WEBP',quality=q,method=6);return len(frames)

meta={'personajes':{},'cell':{}}
CEL=256
for g in ['hombre','mujer']:
    ref=Image.open(f'{SRC}/{g}/idle/idle_01.png').getchannel('A').getbbox();ref_h=ref[3]-ref[1]
    meta['personajes'][g]={}
    for a in sorted(os.listdir(f'{SRC}/{g}')):
        fs=sorted(glob.glob(f'{SRC}/{g}/{a}/*.png'));ims=[Image.open(f).convert('RGBA') for f in fs]
        if (g,a) in TINTE:ims=[sin_tinte(i) for i in ims]
        bbs=[i.getchannel('A').getbbox() for i in ims]
        pie=int(np.median([b[3] for b in bbs]))
        k=1.0
        if a in ESCALA_PARADO:
            h1=bbs[0][3]-bbs[0][1];k=ref_h/h1
            if 0.95<k<1.05:k=1.0
        k=min(k,1.35)
        out=[]
        for im in ims:
            c=Image.new('RGBA',(1024,1024))
            s=im.resize((round(1024*k),round(1024*k)),Image.LANCZOS) if k!=1 else im
            # escala alrededor de (512,pie) y lleva pie a PIE_Y
            ox=round(512-512*k);oy=round(PIE_Y-pie*k)
            c.alpha_composite(s,(0,0)) if (ox,oy)==(0,0) else c.paste(s,(ox,oy),s)
            out.append(c)
        n=tira(out,CEL,f'{OUT}/{g}-{a}.webp')
        meta['personajes'][g][a]={'n':n,'escala':round(k,3)}
meta['cell']['personaje']=CEL

def anim_dir(d,name,cell):
    fs=sorted(glob.glob(f'{SRC}/{d}/*.png'));return tira([Image.open(f).convert('RGBA') for f in fs],cell,f'{OUT}/{name}.webp')
meta['jefes']={}
for j in ['fase1','fase2','fase3','final']:
    meta['jefes'][j]={e:anim_dir(f'jefes/{j}/{e}',f'jefe-{j}-{e}',320) for e in ['quieto','golpe','derrotado']}
meta['portal']={e:anim_dir(f'portal_semanal/{e}',f'portal-{e}',224) for e in ['bloqueado','activo','abrir','abierto']}
meta['efectos']={e:anim_dir(f'efectos/{e}',f'efecto-{e}',224) for e in ['confeti','golpe','polvo','subir-nivel']}
meta['objetos']={e:anim_dir(f'objetos/{e}',f'obj-{e}',128) for e in ['bandera-fase','cofre','dia-hoy']}
for e in ['dia-cumplido','dia-pendiente']:Image.open(f'{SRC}/objetos/{e}.png').resize((96,96),Image.LANCZOS).save(f'{OUT}/obj-{e}.webp','WEBP',quality=85)
for e in ['medalla','trofeo']:Image.open(f'{SRC}/objetos/{e}.png').resize((192,192),Image.LANCZOS).save(f'{OUT}/obj-{e}.webp','WEBP',quality=85)
for r in ['hombre','mujer']:Image.open(f'{SRC}/retratos/{r}.png').resize((256,256),Image.LANCZOS).save(f'{OUT}/retrato-{r}.webp','WEBP',quality=85)
for f in ['1a2','2a3','3afinal']:Image.open(f'{SRC}/fondos/transiciones/{f}.png').resize((384,384),Image.LANCZOS).save(f'{OUT}/trans-{f}.webp','WEBP',quality=82)
for ph in ['fase1','fase2','fase3','final']:
    for c in ['lejana','media','cercana']:
        Image.open(f'{SRC}/fondos/{ph}/{c}.png').resize((2048,512),Image.LANCZOS).save(f'{OUT}/fondo-{ph}-{c}.webp','WEBP',quality=78,method=6)
json.dump(meta,open(f'{OUT}/sprites.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(meta['personajes'],ensure_ascii=False)[:2000])
