import sys,numpy as np,cv2
from PIL import Image
W,C,O=sys.argv[1:]
def pm(i): i=i.astype(np.float32);a=i[...,3:]/255;return np.dstack([i[...,:3]*a,i[...,3]])
def un(p): return np.dstack([p[...,:3]/np.maximum(p[...,3:]/255,1e-4),p[...,3]]).clip(0,255).round().astype(np.uint8)
T=1700;U=2.;P=150
def warp(p,s,f,t):
    sc=s*U*700/p.shape[0]; return cv2.warpAffine(p,np.float32([[sc,0,t[0]*U+P-s*U*f[0]],[0,sc,t[1]*U+P-s*U*f[1]]]),(T,T),flags=cv2.INTER_AREA)
q=(0,0);L={
"7":(W+"/cofre-cerrado_full.npy",W+"/cofre-abierto_full.npy",1.104,(427,582),(460,573)),
"30":(W+"/cofre-30-cerrado_full.npy",W+"/b/cofre-30-abierto_full.npy",1.,(462,580),(460,574)),
"60":(W+"/cofre-60-cerrado_full.npy",W+"/b/cofre-60-abierto_full.npy",1.088,(445,612),(465,607)),
"90":(W+"/cofre-90-cerrado_full.npy",W+"/b/cofre-90-abierto_full.npy",1.117,(445,593),(468,593))}
im={}
for k,(c,o,s,f,t) in L.items(): im[k+"-cerrado"]=warp(pm(np.load(c)),1,q,q); im[k+"-abierto"]=warp(pm(np.load(o)),s,f,t)
m=np.max([i[...,3] for i in im.values()],0)>10;y,x=np.where(m);print("caja",x.min(),x.max(),y.min(),y.max())
S=int(max(np.ptp(x),np.ptp(y))*1.05);cx,cy=(x.min()+x.max())//2,(y.min()+y.max())//2;x0,y0=cx-S//2,cy-S//2
assert x0>=0 and y0>=0 and x0+S<=T and y0+S<=T
fila={"cerrado":[],"abierto":[],"mezcla":[]};r={}
for n,i in im.items():
    e=un(cv2.resize(i[y0:y0+S,x0:x0+S],(640,640),interpolation=cv2.INTER_AREA)); Image.fromarray(cv2.cvtColor(e,cv2.COLOR_BGRA2RGBA)).save(f"{C}/cofre-{n}.webp",quality=88,alpha_quality=95,method=6)
    p=pm(e);r[n]=(p[...,:3]+np.array((18,18,18))*(1-p[...,3:]/255));fila[n.split("-")[1]].append(r[n])
for k in L: fila["mezcla"].append((r[k+"-cerrado"]+r[k+"-abierto"])/2)
cv2.imwrite(W+"/ver.png",cv2.resize(np.vstack([np.hstack(v) for v in fila.values()]),(1920,1440),interpolation=cv2.INTER_AREA).astype(np.uint8))
cv2.imwrite(O,np.vstack([np.hstack(fila["cerrado"]),np.hstack(fila["abierto"])]).astype(np.uint8))
