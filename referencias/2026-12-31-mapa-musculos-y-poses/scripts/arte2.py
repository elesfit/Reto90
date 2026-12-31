# recorta la tanda 2 (fondo negro -> transparente)
import sys,os,numpy as np,cv2
from scipy import ndimage as N
U,O=sys.argv[1:3]
H={'pot':('15bed0d5',['escudo','x2','pase'],[0,680,1300,2000]),'nodo':('1e9c05ad',['lista','actual','cerrada','jefe'],[0,527,1000,1468,2000]),
'hab':('4a802a41',['agua','pasos','sueno','comida'],[0,535,1010,1450,2000]),'rafi':('c880d772',['celebra','enfoca','alerta'],[0,690,1310,2000])}
for g,(f,ns,C) in H.items():
    im=cv2.imread(f'{U}/{f}-image.jpg').astype(np.float32);k=im.shape[1]/2000;print(g,im.shape)
    for i,n in enumerate(ns):
        a=im[:,int(C[i]*k):int(C[i+1]*k)];L=a.max(2)
        gr=cv2.GaussianBlur(a,(0,0),1.0);e=np.max([np.hypot(cv2.Sobel(gr[...,c],5,1,0),cv2.Sobel(gr[...,c],5,0,1)) for c in range(3)],0)
        m=(e>(15 if g!='rafi' else 30))
        if g=='rafi': m=L>150
        m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(17,17)))
        m=N.binary_fill_holes(m);m=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(2,(5,5)))
        lb,q=N.label(m);sz=N.sum(m,lb,range(1,q+1));top=int(np.argmax(sz));ks=[1+top]
        if g=='hab' and n in('sueno','comida'): ks=[1+j for j in np.argsort(sz)[::-1][:5] if sz[j]>300*k*k]
        m=np.isin(lb,ks)
        if g!='rafi':
            fuera=~m;GB=cv2.GaussianBlur(a[...,:2].max(2),(0,0),.8);Lb=cv2.GaussianBlur(L,(0,0),.8)
            B_,G_,R_=[cv2.GaussianBlur(a[...,c],(0,0),.8) for c in range(3)]
            osc={'escudo':(R_<62)&(Lb<130),'x2':(np.maximum(G_,B_)<34)&(Lb<150),'pase':(B_<20)&(Lb<120),'agua':(R_<34)&(Lb<150),'pasos':(np.maximum(G_,B_)<34)&(Lb<140),'sueno':(G_<46)&(Lb<150),'comida':(R_<34)&(Lb<100),'jefe':(np.maximum(G_,B_)<30)&(Lb<150)}.get(n,Lb<30)
            fuera=N.binary_dilation(fuera,iterations=26 if g!='nodo' else 14,mask=fuera|osc);m=~fuera
            m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(3,3)))
            if ks and len(ks)==1: lb,q=N.label(m);m=lb==1+int(np.argmax(N.sum(m,lb,range(1,q+1))))
            m=N.binary_fill_holes(m) if n!='agua' else m>0
        if g=='rafi':
            gris=(L>58)&(L<150)&(a.max(2)-a.min(2)<34)&(np.arange(a.shape[0])[:,None]<760);m=cv2.morphologyEx(((L>125)|(gris if n=='enfoca' else False)).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(9,9)))
            m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(13,13)));m=N.binary_fill_holes(m);lb,q=N.label(m);m=lb==1+int(np.argmax(N.sum(m,lb,range(1,q+1))));m=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(2,(9,9)))>0
        if g=='nodo': nod=globals().setdefault('nod',{});nod[n]=(m,int(C[i]*k))
        if n in('lista','actual'): guarda=globals().setdefault('guarda',[]);guarda.append((n,a,L,int(C[i]*k)));continue
        if n=='cerrada':
            for n2,a2,L2,c2 in guarda:
                dx=round(({'lista':290,'actual':763}[n2]-1237)*k)-(c2-int(C[i]*k));yy,xx=np.where(m);m2=np.zeros(L2.shape,bool);ok=(xx+dx>=0)&(xx+dx<L2.shape[1]);m2[yy[ok],xx[ok]+dx]=True
                s=cv2.GaussianBlur(m2.astype(np.float32),(0,0),1.2);al=np.maximum(s,np.clip((L2-9)/246,0,1));r=np.where(al[...,None]>1e-3,np.clip(a2/np.maximum(al[...,None],1e-3),0,255),0);r=np.where(s[...,None]>.98,a2,r)
                np.save(f'{O}/{g}-{n2}-m.npy',m2);cv2.imwrite(f'{O}/{g}-{n2}.png',np.dstack([r,al*255]).astype(np.uint8))
        solid=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2);glow=np.clip((L-9)/246,0,1);al=np.maximum(solid,glow)
        rgb=np.where(al[...,None]>1e-3,np.clip(a/np.maximum(al[...,None],1e-3),0,255),0);rgb=np.where(solid[...,None]>.98,a,rgb)
        ys,xs=np.where(m);print(g,n,xs.min(),ys.min(),xs.max(),ys.max(),a.shape)
        np.save(f'{O}/{g}-{n}-m.npy',m);cv2.imwrite(f'{O}/{g}-{n}.png',np.dstack([rgb,al*255]).astype(np.uint8))
