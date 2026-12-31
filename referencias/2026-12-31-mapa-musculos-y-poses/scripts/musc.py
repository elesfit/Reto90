import sys,os,numpy as np,cv2
from PIL import Image
from scipy import ndimage as N
U,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
W=Image.new('RGB',(1560,520),(22,22,24));W.paste((245,245,245),(0,260,1560,520));x=0
for f,ns,C in [('fe150a5f',['brazos','piernas','core'],[215,563,912]),('a461d19c',['pecho','espalda','hombros'],[214,563,920])]:
    im=cv2.imread(f'{U}/{f}-image.jpg').astype(np.float32);k=im.shape[1]/1125
    for n,cx in zip(ns,C):
        r=172;a=im[int((1002-r)*k):int((1002+r)*k),int((cx-r)*k):int((cx+r)*k)];L=a.max(2)
        gr=cv2.GaussianBlur(a,(0,0),.8);e=np.max([np.hypot(cv2.Sobel(gr[...,c],5,1,0),cv2.Sobel(gr[...,c],5,0,1)) for c in range(3)],0)
        q=max(3,int(9*k))|1;m=cv2.morphologyEx((e>22).astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(q,q)));m=N.binary_fill_holes(m)
        lb,c1=N.label(m);m=lb==1+int(np.argmax(N.sum(m,lb,range(1,c1+1))))
        G=cv2.GaussianBlur(a[...,:2].max(2),(0,0),.7);Lb=cv2.GaussianBlur(L,(0,0),.7)
        f0=~m;m=~N.binary_dilation(f0,iterations=int(6*k),mask=f0|((G<30)&(Lb<150)))
        # el hueco del codo y de la rodilla es halo, no cuerpo
        hue=(a[...,2]>1.9*(a[...,:2].max(2)+6))&(G<34)&(Lb>38)&(e<14);lh,c2=N.label(cv2.morphologyEx(hue.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(7,7))))
        for i in range(1,c2+1):
            if (lh==i).sum()>500*k*k: m&=~cv2.dilate((lh==i).astype(np.uint8),cv2.getStructuringElement(2,(5,5))).astype(bool)
        m=cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(int(5*k)|1,)*2)),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(int(4*k)|1,)*2));lb,c1=N.label(m);m=lb==1+int(np.argmax(N.sum(m,lb,range(1,c1+1))))
        s=cv2.GaussianBlur(m.astype(np.float32),(0,0),.9);h,w=L.shape;Y,X=np.mgrid[:h,:w];d=np.minimum.reduce([X,w-1-X,Y,h-1-Y])/(22*k)
        al=np.maximum(s,np.clip((L-9)/246,0,1)*np.clip(d,0,1));rgb=np.where(al[...,None]>1e-3,np.clip(a/np.maximum(al[...,None],1e-3),0,255),0);rgb=np.where(s[...,None]>.98,a,rgb)
        o=Image.fromarray(cv2.cvtColor(np.dstack([rgb,al*255]).astype(np.uint8),cv2.COLOR_BGRA2RGBA)).resize((256,256),Image.LANCZOS);o.save(f'{O}/{n}.webp',quality=88,method=6);print(n,im.shape,os.path.getsize(f'{O}/{n}.webp'))
        W.paste(o,(x,0),o);W.paste(o,(x,262),o);x+=260
W.save(sys.argv[3])
