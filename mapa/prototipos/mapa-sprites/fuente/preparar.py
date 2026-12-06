"""Prepara los sprites del Drive «RETO 90 - SPRITES» para el mapa.
Uso: python3 -I preparar.py <carpeta_extraida> <carpeta_salida> <medidas.json>
(medidas.json sale de medir_escala.py: escala de la cabeza de cada cuadro respecto de idle_01)
- Corrige el tinte violeta del pelo (hombre/walk, mujer/run, mujer/walk).
- Iguala el tamaño de cada cuadro (por la cabeza, no por la silueta) y el apoyo de pies.
- No exporta climb ni escalar (el mapa no tiene subidas).
- Reduce a celdas livianas y arma tiras horizontales webp.
"""
import sys,os,glob,json
import numpy as np
from PIL import Image
SRC,OUT=sys.argv[1],sys.argv[2]
MED=json.load(open(sys.argv[3]))
FUERA={"climb","escalar"}
PARADO={"achievement","champion","checkin","comida","level_up","saludo","senalar","victory","walk","warm_up","workout"}
os.makedirs(OUT,exist_ok=True)
TINTE={('hombre','walk'),('mujer','run'),('mujer','walk')}
PIE_Y=930  # línea de pies común en la celda de 1024

def sin_tinte(im):
    a=np.asarray(im.convert('RGBA')).astype(np.float32)/255
    rgb=a[...,:3];hsv=np.asarray(Image.fromarray((rgb*255).astype(np.uint8)).convert('HSV')).astype(np.float32)
    h=hsv[...,0]*360/255;s=hsv[...,1]
    m=(h>250)&(h<348)  # violeta/magenta; deja afuera el rojo de la ropa (~350-10)
    hsv[...,0]=np.where(m,22*255/360,hsv[...,0]);hsv[...,1]=np.where(m,s*.8,s)
    out=np.asarray(Image.fromarray(hsv.astype(np.uint8),'HSV').convert('RGB'))
    return Image.fromarray(np.dstack([out,(a[...,3]*255).astype(np.uint8)]),'RGBA')

def escalas(m):
    """m: [(escala_cabeza, correlación)] por cuadro. Devuelve el factor que la lleva a 1.
    Cuadros con poca coincidencia o lejos de la mediana usan la mediana de la animación."""
    cand=[s for s,c in m if c>=.7]
    if len(cand)<3:return [1.0]*len(m)  # pose sin cabeza reconocible (acostado): se deja como está
    med=float(np.median(cand))
    buenos=[s for s in cand if abs(s-med)<=.03*med]
    if len(buenos)<max(3,len(m)//3):return [1.0]*len(m)  # medición dispersa: no se toca
    med=float(np.median(buenos))
    out=[]
    for s,c in m:
        v=s if c>=.7 and abs(s-med)<=.04*med else med
        out.append(1/v)
    # suaviza saltos sueltos entre cuadros vecinos
    sm=[float(np.median([out[max(0,i-1)],out[i],out[min(len(out)-1,i+1)]])) for i in range(len(out))]
    return [k if abs(k-1)>.012 else 1.0 for k in sm]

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
        if a in FUERA:continue
        fs=sorted(glob.glob(f'{SRC}/{g}/{a}/*.png'));ims=[Image.open(f).convert('RGBA') for f in fs]
        if (g,a) in TINTE:ims=[sin_tinte(i) for i in ims]
        bbs=[i.getchannel('A').getbbox() for i in ims]
        pie=int(np.median([b[3] for b in bbs]))
        ks=escalas(MED[g][a])
        if a in PARADO:
            # mezcla: la cabeza manda el detalle cuadro a cuadro; el tamaño general se
            # promedia con la altura del cuerpo parado (algunas tandas tienen otras proporciones)
            kh=ref_h/(bbs[0][3]-bbs[0][1]);kc=float(np.median(ks));kg=(kc*kh)**.5
            ks=[k/kc*kg for k in ks]
        elif a=="ready":  # agachado: la cabeza exagera la corrección, se aplica a medias
            kc=float(np.median(ks));ks=[k/kc*kc**.5 for k in ks]
        out=[]
        for im,k in zip(ims,ks):
            c=Image.new('RGBA',(1024,1024))
            s=im.resize((round(1024*k),round(1024*k)),Image.LANCZOS) if k!=1 else im
            # escala alrededor de (512,pie) y lleva pie a PIE_Y
            ox=round(512-512*k);oy=round(PIE_Y-pie*k)
            c.alpha_composite(s,(0,0)) if (ox,oy)==(0,0) else c.paste(s,(ox,oy),s)
            out.append(c)
        n=tira(out,CEL,f'{OUT}/{g}-{a}.webp')
        meta['personajes'][g][a]={'n':n,'escala':[round(k,3) for k in ks]}
meta['cell']['personaje']=CEL

def anim_dir(d,name,cell):
    fs=sorted(glob.glob(f'{SRC}/{d}/*.png'));return tira([Image.open(f).convert('RGBA') for f in fs],cell,f'{OUT}/{name}.webp')
meta['jefes']={}
for j in ['fase1','fase2','fase3','final']:
    meta['jefes'][j]={}
    for e in ['quieto','golpe','derrotado']:
        ims=[Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'{SRC}/jefes/{j}/{e}/*.png'))]
        p=int(np.median([i.getchannel('A').getbbox()[3] for i in ims]))  # mismo piso en los tres estados
        al=[]
        for i in ims:c=Image.new('RGBA',(1024,1024));c.paste(i,(0,905-p),i);al.append(c)
        meta['jefes'][j][e]=tira(al,320,f'{OUT}/jefe-{j}-{e}.webp')
def portal_fijo(im,ancho=777,piso=880):
    """Lleva el arco de piedra al mismo ancho (medido en la base de los pilares) y al mismo piso:
    entre estados solo cambia el interior, no el tamaño de la puerta."""
    al=np.asarray(im.getchannel('A'))>128;ys=np.nonzero(al.any(1))[0];y=ys.max()-40
    xs=np.nonzero(al[y])[0];bw=xs.max()-xs.min()+1;k=ancho/bw;cx=(xs.max()+xs.min())/2
    # alto del arco: del piso al hombro (primera fila más ancha que 55 % de la base; ignora la bandera)
    anchos=al.sum(1);hombro=next(r for r in range(ys.min(),ys.max()) if anchos[r]>=.55*bw)
    ky=ALTO_ARCO/((ys.max()-hombro)*k)
    s=im.resize((round(1024*k),round(1024*k*ky)),Image.LANCZOS);c=Image.new('RGBA',(1024,1024))
    c.paste(s,(round(512-cx*k),round(piso-ys.max()*k*ky)),s);return c
ALTO_ARCO=690  # mismo alto de arco (piso a hombro) en todos los estados
meta['portal']={}
for e in ['bloqueado','activo','abrir','abierto']:
    fs=sorted(glob.glob(f'{SRC}/portal_semanal/{e}/*.png'))
    meta['portal'][e]=tira([portal_fijo(Image.open(f).convert('RGBA')) for f in fs],224,f'{OUT}/portal-{e}.webp')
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
