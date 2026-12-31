import cv2,numpy as np,sys
from scipy import ndimage as N
im=cv2.imread(sys.argv[1]).astype(np.float32);L=cv2.GaussianBlur(im.max(2),(0,0),1.2)
def masa(u):
    b=cv2.morphologyEx((L>u).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(9,9)));b=N.binary_fill_holes(b)
    b=cv2.morphologyEx(b.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(9,9)));lb,q=N.label(b);return lb==1+int(np.argmax(N.sum(b,lb,range(1,q+1))))
m=masa(17);f=masa(11);yy=np.arange(im.shape[0])[:,None]
# el cuerpo es convexo: su borde oscuro de abajo se completa con la envolvente
p=np.argwhere((m|f)&(yy>450))[:,::-1].astype(np.int32);h=np.zeros(m.shape,np.uint8);cv2.fillConvexPoly(h,cv2.convexHull(p),1)
print(m.mean(),f.mean(),h.mean());m=m|(h>0);ys,xs=np.where(m);print(xs.min(),ys.min(),xs.max(),ys.max())
al=cv2.GaussianBlur(cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.2)
p=8;o=np.dstack([im,al*255])[ys.min()-p:ys.max()+p,xs.min()-p:xs.max()+p];hh,w=o.shape[:2];s=max(hh,w);c=np.zeros((s,s,4),np.float32);c[(s-hh)//2:(s-hh)//2+hh,(s-w)//2:(s-w)//2+w]=o
c[...,:3]*=c[...,3:]/255;c=cv2.resize(c,(360,360),interpolation=cv2.INTER_AREA);a=np.maximum(c[...,3:]/255,1e-3);c[...,:3]=np.clip(c[...,:3]/a,0,255);c=c.astype(np.uint8)
cv2.imwrite(sys.argv[2],c,[cv2.IMWRITE_WEBP_QUALITY,90]);A=c[...,3:]/255;cv2.imwrite(sys.argv[3],np.hstack([c[...,:3]*A+q*(1-A) for q in(0,25,255)]).astype(np.uint8))
