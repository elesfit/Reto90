import sys,numpy as np,cv2
from scipy import ndimage as nd
W=sys.argv[1]; items=[x.split("=",1) for x in sys.argv[2:]]
def cut(n,path):
    a=cv2.imread(path).astype(np.float32); s=a.shape[0]/2048
    g=cv2.GaussianBlur(a,(0,0),1.0); B,G,R=g[...,0],g[...,1],g[...,2]; m=g.max(2)
    lab,k=nd.label(m<13); sz=np.bincount(lab.ravel()); big=[i for i in np.where(sz>9000*s*s)[0] if i>0]
    if n=='controlar':
        for i in np.where(sz>2500*s*s)[0]:
            if i and i not in big:
                c=nd.center_of_mass(lab==i); print('zona',i,sz[i],[int(v) for v in c])
                if c[1]>1420*s: big.append(i)
    bg=np.isin(lab,big)
    # resplandor rojo pegado al fondo: rojo oscuro con casi nada de verde y azul
    halo=(np.maximum(G,B)<(np.where(np.arange(a.shape[0])[:,None]<1090*s,30,20) if n=='racha-emblema' else 20))&(R<(38 if n[:6]=='cofre-' and n[6].isdigit() else 150))
    reach=nd.binary_propagation(bg,mask=bg|(halo&(m-np.minimum(G,B)>6)))
    solid=~reach
    solid=nd.binary_opening(solid,iterations=6 if n=='racha-emblema' else 2)
    lab,k=nd.label(solid); sz=np.bincount(lab.ravel()); sz[0]=0
    keep=[int(sz.argmax())]
    ys={i:nd.center_of_mass(lab==i)[0]/a.shape[0] for i in range(1,k+1) if sz[i]>20000*s*s}
    print(n,{i:(int(sz[i]),round(y,2)) for i,y in ys.items()})
    obj=np.isin(lab,[keep[0]]+(list(ys) if n[6:7].isdigit() else []))
    lose=np.zeros_like(obj)
    for i,y in ys.items():
        if i!=keep[0] and y>.8 and not n[6:7].isdigit(): lose|=nd.binary_dilation(lab==i,iterations=14)   # placa suelta
    # huecos reales (manija, cinta) quedan abiertos; los demás se rellenan
    f=nd.binary_fill_holes(obj); hl,hk=nd.label(f&~obj); hs=np.bincount(hl.ravel())
    for i in range(1,hk+1):
        z=hl==i
        if not (bg&z).any() or hs[i]<(2500 if n=='controlar' else 9000)*s*s: obj|=z
    if n=="controlar":
        t=np.zeros(obj.shape,np.uint8); cv2.circle(t,(int(1024*s),int(1024*s)),int(378*s),1,-1); obj|=t.astype(bool)
    if n=="entrenar":   # la base de la bola se funde con el negro: cerrar la curva
        yy,xx=np.where(obj); low=(yy>1100*s)
        h=cv2.convexHull(np.stack([xx[low],yy[low]],1).astype(np.int32))
        t=np.zeros(obj.shape,np.uint8); cv2.fillConvexPoly(t,h,1); obj|=t.astype(bool)
    CAJA={"cofre-60-cerrado":[(112,330),(600,268),(591,468),(480,545),(430,538),(118,470)],
     "cofre-90-cerrado":[(112,310),(601,290),(591,490),(500,532),(430,532),(180,482),(115,470)],
     "cofre-60-abierto":[(120,342),(220,303),(540,342),(574,335),(566,488),(470,555),(130,480)],
     "cofre-90-abierto":[(122,350),(245,302),(540,335),(562,340),(556,486),(450,535),(400,543),(180,490),(130,475)]}
    if n in CAJA:
        t=np.zeros(obj.shape,np.uint8); cv2.fillPoly(t,[np.int32(np.array(CAJA[n])*obj.shape[0]/700)],1); obj|=t.astype(bool)
    if n=='cofre-90-abierto':
        t=np.zeros(obj.shape,np.uint8); cv2.fillPoly(t,[np.int32(np.array([(548,446),(560,443),(566,475),(573,500),(570,517),(527,513),(545,490)])*obj.shape[0]/700)],1); obj|=t.astype(bool)&(a.max(2)>14)
    if n!="racha-emblema":
        r_=int(15*s); K=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r_+1,2*r_+1))
        obj=cv2.morphologyEx(cv2.copyMakeBorder(obj.astype(np.uint8),40,40,40,40,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,K)[40:-40,40:-40].astype(bool)
    if n[6:7].isdigit(): obj=nd.binary_fill_holes(obj); obj=cv2.GaussianBlur(obj.astype(np.float32),(0,0),3*s)>.5
    e=nd.binary_erosion(obj,iterations=1)
    A=cv2.GaussianBlur(e.astype(np.float32),(0,0),1.1)
    # luz (resplandor y chispas): alfa = brillo, color sin negro
    L=np.clip((a.max(2)-16)/239,0,1)
    if (n in("entrenar","controlar") or n.endswith("cerrado")): L*=0
    L[lose]=0
    near=nd.binary_dilation(obj,iterations=6)
    grey=(a.max(2)-a.min(2))<18; L[near&grey]=0
    col=a/np.maximum(a.max(2,keepdims=True),1)*255
    out=np.maximum(A,L); w=(A/np.maximum(out,1e-4))[...,None]
    rgb=a*w+col*(1-w)
    im=np.dstack([rgb,out*255]).clip(0,255)
    np.save(f'{W}/{n}_full.npy',im.astype(np.uint8))
    ys_,xs_=np.where(out>.04); y0,y1,x0,x1=ys_.min(),ys_.max(),xs_.min(),xs_.max()
    c=im[y0:y1+1,x0:x1+1]; S=int(max(c.shape[:2])*1.06); q=np.zeros((S,S,4),np.float32)
    oy,ox=(S-c.shape[0])//2,(S-c.shape[1])//2; q[oy:oy+c.shape[0],ox:ox+c.shape[1]]=c
    al=q[...,3:]/255; p=np.dstack([q[...,:3]*al,al]); p=cv2.resize(p,(512,512),interpolation=cv2.INTER_AREA)
    r=np.dstack([p[...,:3]/np.maximum(p[...,3:],1e-4),p[...,3]*255]).clip(0,255).round().astype(np.uint8)
    cv2.imwrite(f"{W}/out/{n}.png",r); return r
def over(r,bgc): 
    al=r[...,3:]/255.; return (r[...,:3]*al+np.array(bgc)*(1-al)).astype(np.uint8)
R=[cut(n,p) for n,p in items]
cv2.imwrite(f"{W}/prueba.png",np.vstack([np.hstack([over(r,c) for r in R]) for c in ((18,18,18),(221,233,243))]))
