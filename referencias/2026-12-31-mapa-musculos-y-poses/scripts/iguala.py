"""Mismo tono de piel, rojo y ropa en todos los personajes. Referencia: las tiras que ya están en el mapa."""
import sys,glob,os,numpy as np,cv2
from PIL import Image
PIEL=np.array([71,25,36.]);ROJO=np.array([42,61,39.]);ROPA=14.
def rampa(x,a,b,c,d): return np.clip((x-a)/(b-a+1e-6),0,1)*np.clip((d-x)/(d-c+1e-6),0,1)
def pesos(rgb):
    h=cv2.cvtColor(rgb,cv2.COLOR_RGB2HSV);H,S,V=h[...,0],h[...,1],h[...,2];r=np.minimum(H,360-H)
    piel=rampa(H,9,13,34,42)*rampa(S,.22,.32,.74,.86)*rampa(V,.38,.6,2,3)
    rojo=rampa(r,-2,-1,9,20)*rampa(S,.55,.7,2,3)*rampa(V,.3,.5,2,3)*(1-piel)
    ropa=rampa(V,-2,-1,.22,.34)*rampa(S,-2,-1,.4,.6)
    return [cv2.GaussianBlur(w.astype(np.float32),(0,0),.9) for w in (piel,rojo,ropa)]
def med(lab,w,o):
    m=(w>.9)&o; return np.median(lab[m],0) if m.sum()>150 else None
def iguala(im,humano):
    a=np.array(im.convert('RGBA'));o=a[...,3]>240;rgb=a[...,:3].astype(np.float32)/255
    for _ in range(3):
        lab=cv2.cvtColor(rgb,cv2.COLOR_RGB2LAB);piel,rojo,ropa=pesos(rgb);n=lab.copy()
        mp,mr,mo=med(lab,piel,o),med(lab,rojo,o),med(lab,ropa,o)
        if humano and mp is not None:
            n[...,1:]*=1+piel[...,None]*(PIEL[1:]/mp[1:]-1);n[...,0]+=piel*(PIEL[0]-mp[0])*np.clip(lab[...,0]/mp[0],0,1)
        if mr is not None:
            n[...,1:]*=1+rojo[...,None]*(ROJO[1:]/mr[1:]-1);n[...,0]+=rojo*(ROJO[0]-mr[0])*np.clip(lab[...,0]/mr[0],0,1)
        if mo is not None: n[...,0]+=ropa*(ROPA-mo[0])*np.clip(lab[...,0]/max(mo[0],1),0,1.2)
        n[...,0]=np.clip(n[...,0],0,100);rgb=np.clip(cv2.cvtColor(n.astype(np.float32),cv2.COLOR_LAB2RGB),0,1)
    return Image.fromarray(np.dstack([(rgb*255+.5).astype(np.uint8),a[...,3]]))
if __name__=='__main__':
    ent,sal,U=sys.argv[1:4];os.makedirs(sal,exist_ok=True)
    for p in sorted(glob.glob(ent+'/*.png')):
        n=os.path.basename(p)[:-4];iguala(Image.open(p),not n.startswith(('jefe1','jefe2','jefe3'))).save(f'{sal}/{n}.webp',quality=88,method=6)
