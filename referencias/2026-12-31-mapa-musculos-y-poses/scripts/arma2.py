import sys,os,numpy as np,cv2
from PIL import Image
A,R=sys.argv[1:3];k=2576/2000;L=Image.LANCZOS;M=R+'/mapa/assets/'
def ab(n):return Image.open(f'{A}/{n}.png').convert('RGBA')
def sal(im,p,q=88):os.makedirs(os.path.dirname(M+p),exist_ok=True);im.save(M+p,quality=q,method=6)
def solo(n,g=16):
    m=np.load(f'{A}/{n}-m.npy');im=ab(n);ys,xs=np.where(m);return im.crop((xs.min()-g,ys.min()-g,xs.max()+g,ys.max()+g))
def cuadro(im,lado,alto=None):
    alto=alto or lado;im=im.copy();im.thumbnail((lado,alto),L);W=Image.new('RGBA',(lado,alto));W.alpha_composite(im,((lado-im.width)//2,(alto-im.height)//2));return W
sal(cuadro(solo('pot-escudo',22),240),'medallas/escudo.webp')
for a,b in [('agua','agua'),('pasos','pasos'),('sueno','descanso'),('comida','comida')]: sal(cuadro(solo('hab-'+a,18),220),f'habitos/{b}.webp')
# Rafi: mismo marco para las tres caras, apoyado abajo
for n,f in [('celebra','celebra'),('enfoca','enfocado'),('alerta','alerta')]:
    m=np.load(f'{A}/rafi-{n}-m.npy');ys,xs=np.where(m);cx=(xs.min()+xs.max())/2;b=ys.max();s=300/(xs.max()-xs.min())
    im=ab('rafi-'+n);w=200/s;h=430/s;im=im.crop((int(cx-w),int(b-h),int(cx+w),int(b+50/s))).resize((400,480),L)
    a=np.array(im).astype(np.float32);yy,xx=np.mgrid[:480,:400];d=np.minimum.reduce([xx,399-xx,yy,479-yy])/26;a[...,3]*=np.clip(d,0,1);sal(Image.fromarray(a.astype(np.uint8)),f'rafi/{f}.webp')
# Plataformas: 408 de ancho en la lamina -> 236 de 256; centro del plato en y=107 (107+128 con haz)
C={'lista':(290,0),'actual':(763,527),'cerrada':(1237,1000)};s=236/(408*k)
def nodo(n,arr=None,alto=256):
    cx=(C[n][0]-C[n][1])*k;cy=553*k;im=ab('nodo-'+n) if arr is None else Image.fromarray(arr);w=128/s;top=(107+alto-256)/s
    return im.crop((int(cx-w),int(cy-top),int(cx+w),int(cy-top+alto/s))).resize((256,alto),L)
def elipse(n,rx,ry,cy=553):
    im=ab('nodo-'+n);h,w=im.height,im.width;Y,X=np.mgrid[:h,:w];return np.hypot((X-(C[n][0]-C[n][1])*k)/(rx*k),(Y-cy*k)/(ry*k))
def corta(im):  # desvanece los bordes de la lamina
    a=np.array(im).astype(np.float32);h,w=a.shape[:2];Y,X=np.mgrid[:h,:w];a[...,3]*=np.clip(np.minimum(np.minimum(X,w-1-X)/8,Y/40),0,1);return Image.fromarray(a.astype(np.uint8))
sal(corta(nodo('lista')),'camino/semana-superada.webp')
c=np.array(ab('nodo-cerrada'));sal(nodo('cerrada'),'camino/semana-pendiente.webp')
# sin candado: rellena el centro del plato
x0=int((1190-1000)*k);x1=int((1284-1000)*k);mk=np.zeros(c.shape[:2],np.uint8);mk[int(508*k):int(596*k),x0:x1]=255
r=cv2.inpaint(c[...,:3],mk,7,cv2.INPAINT_TELEA);r=np.where(mk[...,None]>0,cv2.GaussianBlur(r,(0,0),9),r);sc=c.copy();sc[...,:3]=np.where(mk[...,None]>0,r,c[...,:3]);sal(nodo('cerrada',sc),'camino/semana-incompleta.webp')
def aro(n,ri,re):
    d=elipse(n,1,1);a=np.array(ab('nodo-'+n)).astype(np.float32);f=np.clip((elipse(n,*ri)-1)*18,0,1)*np.clip((1-elipse(n,*re))*18,0,1);v=a[...,:3].max(2);a[...,3]=np.clip((v-70)/90,0,1)*255*f;return a.astype(np.uint8)
sal(nodo('lista',aro('lista',(84,42),(116,68))),'camino/semana-aro.webp')
o=aro('actual',(80,42),(118,70));sal(nodo('actual',o),'camino/semana-aro-oro.webp')
b=np.array(ab('nodo-actual')).astype(np.float32);z=(o[...,3:4]/255.)*.72;g=b[...,:3].mean(2,keepdims=True)*.35;b[...,:3]=b[...,:3]*(1-z)+g*z;sal(corta(nodo('actual',b.astype(np.uint8),384)),'camino/semana-actual.webp')
j=ab('nodo-jefe');cx=313;w=192*(556/372);cy=555*k;sal(corta(j.crop((int(cx-w),int(cy-153*(556/372)),int(cx+w),int(cy+231*(556/372)))).resize((384,384),L)),'camino/plataforma-jefe.webp')
