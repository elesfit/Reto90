import cv2,numpy as np,glob,os,sys
for f in sorted(glob.glob(sys.argv[1]+'/[a-z]*.png')):
    c=cv2.imread(f,-1).astype(np.float32);al=c[...,3]>235;b=c[...,:3]/255;lab=cv2.cvtColor(b,cv2.COLOR_BGR2LAB);C=np.hypot(lab[...,1],lab[...,2])
    g=al&(C<14);r=al&(C>45)&(lab[...,1]>30)
    q=lambda m,k:np.percentile(lab[...,k][m],[25,50,90,98]).round(0).tolist() if m.any() else None
    print(os.path.basename(f)[:-4].ljust(11),c.shape[0],'gris L',q(g,0),'a',lab[...,1][g].mean().round(1),'b',lab[...,2][g].mean().round(1),'| rojo L',q(r,0),'a',lab[...,1][r].mean().round(),'b',lab[...,2][r].mean().round(),'%',round(r.sum()/al.sum()*100))
