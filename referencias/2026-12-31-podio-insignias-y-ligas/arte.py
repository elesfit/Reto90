# python3 -I arte.py subida salida : recorta los dibujos (fondo negro -> transparente, el brillo queda suave)
import sys,os,numpy as np,cv2
from scipy import ndimage as N
U,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
H={'podio':('2a30b946',['1','2','3','0']),'marco':('b4daa8b9',['1','2','3','0']),'com':('fd336dc9',['publicar','conexion']),
'base':('8ba69e4f',['1','2','3','4']),'log':('f95c2a57',['mancuerna','brazo','rayo','corona']),'log2':('63d901f5',['sol','reloj','diana','diamante']),'jefe':('2cd4b2f4',['1','2','3','4']),'liga':('48b6a481',['1','2','3','4','5'])}
if len(sys.argv)>3: H={g:H[g] for g in sys.argv[3].split(',')}
POL={'podio':(290,[(84,605),(88,580),(118,520),(121,508),(150,488),(180,474),(205,477),(235,469),(290,466),(345,469),(375,477),(400,474),(430,488),(459,508),(462,520),(490,580),(494,605),(494,640),(482,680),(461,690),(458,700),(425,712),(408,711),(360,721),(290,726),(220,721),(172,711),(155,712),(120,700),(118,690),(98,680),(84,640)]),
'base':(308,[(143,585),(148,562),(170,543),(195,530),(215,524),(250,518),(308,515),(366,518),(400,524),(420,530),(446,543),(468,562),(474,585),(474,640),(491,665),(491,710),(481,737),(440,766),(400,776),(308,782),(216,776),(176,766),(135,737),(125,710),(125,665),(143,640)])}
for g,(f,ns) in H.items():
    im=cv2.imread(f'{U}/{f}-image.jpg').astype(np.float32);k=im.shape[1]/2000;C=[0,1000,2000] if len(ns)==2 else [0,380,725,1095,1510,2000] if g=='liga' else [0,525,995,1510,2000] if g=='jefe' else [0,528,1000,1470,2000]
    for i,n in enumerate(ns):
        k=im.shape[1]/2000
        a=im[:,int(C[i]*k):int(C[i+1]*k)];L=a.max(2)
        gr=cv2.GaussianBlur(a,(0,0),1.0);e=np.max([np.hypot(cv2.Sobel(gr[...,c],5,1,0),cv2.Sobel(gr[...,c],5,0,1)) for c in range(3)],0)
        m=e>15
        m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(17,17)))
        m=N.binary_fill_holes(m);m=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(2,(5,5)))
        lb,k1=N.label(m);sz=N.sum(m,lb,range(1,k1+1));m=(lb==1+int(np.argmax(sz))) if (g,n)!=('jefe','3') else np.isin(lb,1+np.argsort(sz)[-2:])
        if g in POL:
            c0,pts=POL[g];cx={'podio':[290,763,1237,1711],'base':[308,770,1230,1692]}[g][i]-C[i];up=6 if g=='base' and i>1 else 0
            pol=np.array([[(x-c0+cx)*k,(y-(up if y<560 else 0))*k] for x,y in pts]);pm=np.zeros(m.shape,np.uint8);cv2.fillPoly(pm,[pol.round().astype(np.int32)],1)
            pm=cv2.dilate(pm,cv2.getStructuringElement(2,(7,7)))>0;m=pm if n=='0' else m&pm
        fuera=~m;GB=cv2.GaussianBlur(a[...,:2].max(2),(0,0),.8);Lb=cv2.GaussianBlur(L,(0,0),.8)
        osc={'podio':Lb<26,'base':Lb<30,'marco':(GB<26)&(Lb<130) if n=='0' else Lb<(62 if n!='2' else 70),'liga':Lb<34 if n!='4' else (GB<26)&(Lb<130)}.get(g,(GB<27)&(Lb<130))
        if not(g=='podio' and n=='0'): fuera=N.binary_dilation(fuera,iterations=18,mask=fuera|osc)
        m=~fuera
        m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(5,5)));lb,k2=N.label(m);z2=N.sum(m,lb,range(1,k2+1));m=lb==1+int(np.argmax(z2)) if (g,n)!=('jefe','3') else np.isin(lb,1+np.argsort(z2)[-2:]);m=N.binary_fill_holes(m)
        if g=='marco':
            yy,xx=np.where(m);h,w=m.shape;cx={'1':300,'2':767-528,'3':1234-1000,'0':1700-1470}[n]*k;cy=563*k
            Y,X=np.ogrid[:h,:w];d=np.hypot(X-cx,Y-cy);cl=cv2.morphologyEx(((L>=64)&(d<135*k)).astype(np.uint8),cv2.MORPH_OPEN,cv2.getStructuringElement(2,(5,5)));cl=cv2.morphologyEx(cl,cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(25,25)));hueco=(d<118*k)&(cl==0);m&=~hueco;L=np.where(d<122*k,np.where(hueco,0,L),L);print('hueco',n,cx,cy,np.sqrt(hueco.sum()/np.pi))
        solid=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.2)
        glow=np.clip((L-9)/246,0,1)
        al=np.maximum(solid,glow)
        rgb=np.where(al[...,None]>1e-3,np.clip(a/np.maximum(al[...,None],1e-3),0,255),0);rgb=np.where(solid[...,None]>.98,a,rgb)
        ys,xs=np.where(al>.02);box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);ys,xs=np.where(m);print(g,n,box,(xs.min(),ys.min(),xs.max(),ys.max()))
        np.save(f'{O}/{g}-{n}-m.npy',m)
        cv2.imwrite(f'{O}/{g}-{n}.png',np.dstack([rgb,al*255]).astype(np.uint8))
