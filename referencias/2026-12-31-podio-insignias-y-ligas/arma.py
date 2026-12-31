import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as N
A,R=sys.argv[1:3];k=2576/2000;C=[0,528,1000,1470]
def ab(n):return Image.open(f'{A}/{n}.png').convert('RGBA')
def sal(im,p,q=86):os.makedirs(os.path.dirname(p),exist_ok=True);im.save(p,quality=q,method=6)
L=Image.LANCZOS;P=R+'/mapa/assets/podio/'
for i,(n,cx) in enumerate(zip('123',[290,763,1237])):
    x=(cx-C[i])*k;sal(ab('podio-'+n).crop((int(x-212*k),int(425*k),int(x+212*k),int(732*k))).resize((424,307),L),P+f'podio-{n}.webp')
for n,cx,c in zip('1230',[300,767,1234,1700],C):
    x=(cx-c)*k;y=563*k;h=225*k;sal(ab('marco-'+n).crop((int(x-h),int(y-h),int(x+h),int(y+h))).resize((360,360),L),P+f'marco-{n}.webp')
def solo(n,g=12):  # objeto con algo de su brillo
    m=np.load(f'{A}/{n}-m.npy');im=ab(n);ys,xs=np.where(m);return im.crop((xs.min()-g,ys.min()-g,xs.max()+g,ys.max()+g))
for n,f in [('log-mancuerna','mancuerna'),('log-brazo','brazo'),('log-rayo','rayo'),('log2-reloj','reloj')]:
    im=solo(n,20);im.thumbnail((144,144),L);sal(im,R+f'/mapa/assets/logros/{f}.webp')
bases=[]
for i,cx in enumerate([308,770,1230,1692]):
    x=(cx-C[i])*k;b=ab(f'base-{i+1}').crop((int(x-200*k),int(300*k),int(x+200*k),int(785*k)));s=186/(366*k);bases.append(b.resize((round(b.width*s),round(b.height*s)),L))
def compone(ic,t,alto=160,ancho=196):
    W=Image.new('RGBA',(256,256));b=bases[t];W.alpha_composite(b,((256-b.width)//2,256-b.height))
    r=min(alto/ic.height,ancho/ic.width);ic=ic.resize((round(ic.width*r),round(ic.height*r)),L);W.alpha_composite(ic,((256-ic.width)//2,max(0,170-ic.height)));return W
V=R+'/assets/v/insignias/'
def vieja(p):
    im=Image.open(sys.argv[3]+'/'+p).convert('RGBA');a=np.array(im);lb,q=N.label(a[...,3]>40)
    for z,o in enumerate(N.find_objects(lb),1):
        if o[0].start>140 and o[0].stop-o[0].start<20 and o[1].stop-o[1].start>50:a[max(0,o[0].start-3):]=0
    if p=='insignia-pasos-1.webp':a[152:]=0
    im=Image.fromarray(a);return im.crop(im.getbbox())
for t in range(4):
    sal(compone(solo(f'jefe-{t+1}'),3,166),R+f'/mapa/assets/logros/trofeo-{t+1}.webp')
    n=t+1
    for f,s in [('insignia-entrenos','log-mancuerna'),('comunidad/insignia-publicar','com-publicar'),('comunidad/insignia-conexion','com-conexion'),('insignia-fases',['log2-diana','log-corona','log-corona','log2-diamante'][t])]:
        sal(compone(solo(s),t),V+f'{f}-{n}.webp')
    for f in ['insignia-controles','insignia-habitos','insignia-pasos']+['comunidad/insignia-'+x for x in ['alentador','comentario','foto','semana','voz']]:
        sal(compone(vieja(f'{f}-{n}.webp'),t,150),V+f'{f}-{n}.webp')
