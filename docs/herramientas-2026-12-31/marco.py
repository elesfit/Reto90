# Recorta un anillo sobre negro y lo centra. La foto va detrás y la tapa el anillo.
import sys,cv2,numpy as np
from scipy import ndimage as nd
from PIL import Image
O=sys.argv[1]
def disco(n): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
for it in sys.argv[2:]:
    n,p=it.split("=",1); a=cv2.imread(p).astype(np.float32); H=a.shape[0]; m=cv2.GaussianBlur(a,(0,0),1.2).max(2)
    lab,k=nd.label(m>=20); sz=np.bincount(lab.ravel()); sz[0]=0
    ring=cv2.morphologyEx((lab==sz.argmax()).astype(np.uint8),cv2.MORPH_CLOSE,disco(31)).astype(bool)
    lab,k=nd.label(~ring); c=lab[H//2,H//2]; b=lab[0,0]; assert c>0 and b>0 and c!=b,(n,c,b)
    obj=~np.isin(lab,[c,b]); hole=lab==c
    pts=np.argwhere(hole^nd.binary_erosion(hole)).astype(float); cy,cx=pts.mean(0)
    for _ in range(30):
        d=pts-[cy,cx]; r=np.hypot(*d.T); Rm=np.percentile(r,70); u=d/r[:,None]; e=r-Rm; w=np.abs(e)<H*.012
        s=np.linalg.lstsq(u[w],e[w],rcond=None)[0]; cy+=s[0]; cx+=s[1]
    A=cv2.GaussianBlur(nd.binary_erosion(obj,iterations=2).astype(np.float32),(0,0),1.4)
    im=np.dstack([a*A[...,None],A*255]); sc={"30":126,"90":160}.get(n,146)/Rm
    o=cv2.warpAffine(cv2.GaussianBlur(im,(0,0),.45/sc),np.float32([[sc,0,256-sc*cx],[0,sc,256-sc*cy]]),(512,512),flags=cv2.INTER_LINEAR)
    y,x=np.where(o[...,3]>20); print(n,"radio",round(Rm),"caja",x.min(),x.max(),y.min(),y.max())
    q=np.dstack([o[...,2::-1]/np.maximum(o[...,3:]/255,1e-3),o[...,3]]).clip(0,255).round().astype(np.uint8)
    Image.fromarray(q).save(f"{O}/marco-{n}.webp",quality=88,alpha_quality=95,method=6)
