"""Mismo metal y mismo rojo en todos los íconos de las tarjetas. El verde y el blanco no se tocan de color."""
import cv2,numpy as np,glob,os,sys
GRIS=[12,19,52,77];GAB=(2.,-1.);ROJO=[31,42,60,69];RAB=(56.,38.);P=[25,50,90,98]
ent,sal=sys.argv[1:3];os.makedirs(sal,exist_ok=True)
def curva(L,q,t):
    q=np.maximum.accumulate(np.array(q,float)+np.arange(4)*.01);return np.interp(L,[0,*q,100],[0,*t,100])
for f in sorted(glob.glob(ent+'/[a-z]*.png')):
    n=os.path.basename(f)[:-4];c=cv2.imread(f,-1).astype(np.float32);op=c[...,3]>235;b=c[...,:3]/255
    for _ in range(3):
        lab=cv2.cvtColor(b,cv2.COLOR_BGR2LAB);L,A,B=[lab[...,k] for k in range(3)];C=np.hypot(A,B)
        g=op&(C<14);r=op&(C>45)&(A>30);wg=np.clip((30-C)/16,0,1);wr=np.clip((C-24)/20,0,1)*np.clip((A-10)/18,0,1)
        wg,wr=[cv2.GaussianBlur(w.astype(np.float32),(0,0),.8) for w in(wg,wr)]
        nL=L+.8*wg*(curva(L,np.percentile(L[g],P),GRIS)-L)
        o=np.zeros_like(lab);A2,B2=A+wg*(GAB[0]-A[g].mean()),B+wg*(GAB[1]-B[g].mean())
        if r.sum()>200:
            nL=nL+.8*wr*np.minimum(0,curva(L,np.percentile(L[r],P),ROJO)-L)  # el rojo solo se profundiza, nunca se lava
            A2=A2+wr*A*(RAB[0]/A[r].mean()-1);B2=B2+wr*B*(RAB[1]/B[r].mean()-1)
        lab=np.dstack([np.clip(nL,0,100),A2,B2]).astype(np.float32);b=np.clip(cv2.cvtColor(lab,cv2.COLOR_LAB2BGR),0,1)
    # el halo se apaga con la distancia al objeto: sin bordes cuadrados
    s=c.shape[0];d=cv2.distanceTransform((~op).astype(np.uint8),cv2.DIST_L2,5)/s;c[...,3]*=np.where(op,1,np.clip(np.exp(-(d/.055)**2)*1.02,0,1))
    cv2.imwrite(f'{sal}/{n}.png',np.dstack([b*255+.5,c[...,3]]).clip(0,255).astype(np.uint8))
