import cv2, numpy as np, sys
P=[cv2.imread(f'mi/p{i}.png',cv2.IMREAD_UNCHANGED) for i in range(1,5)]
print([p.shape for p in P])
S=960
P=[cv2.resize(p[:,:,:3],(S,S),interpolation=cv2.INTER_AREA).astype(np.float32) for p in P]
g=[cv2.createCLAHE(6,(8,8)).apply(cv2.cvtColor(p.astype(np.uint8),cv2.COLOR_BGR2GRAY)) for p in P]
yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
def fl(a,b):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);d.setPatchSize(16);d.setPatchStride(4);d.setVariationalRefinementAlpha(40)
    return cv2.GaussianBlur(d.calc(a,b,None),(0,0),5)
def w(im,f,k):  # muestreo hacia atrás, con dos vueltas de punto fijo
    u=f*k
    for _ in range(4): u=k*cv2.remap(f,xx-u[...,0],yy-u[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return cv2.remap(im,xx-u[...,0],yy-u[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
N=6;out=[]
for i in range(3):
    ab,ba=fl(g[i],g[i+1]),fl(g[i+1],g[i])
    for j in range(N):
        t=j/N
        A=w(P[i],ab,t);B=w(P[i+1],ba,1-t)
        m=np.clip((t-.35)/.3,0,1);m=m*m*(3-2*m)
        out.append(P[i] if j==0 else A*(1-m)+B*m)
out.append(P[3])
for k,o in enumerate(out): cv2.imwrite(f'mi/s{k:02d}.png',np.clip(o,0,255).astype(np.uint8))
c=[cv2.resize(np.clip(o,0,255).astype(np.uint8)[:,200:760],(240,411)) for o in out]+[np.zeros((411,240,3),np.uint8)]
cv2.imwrite('mi.png',np.vstack([np.hstack(c[:10]),np.hstack(c[10:20])]))
c=[]
for i in range(3):
    ab,ba=fl(g[i],g[i+1]),fl(g[i+1],g[i])
    for lado in 'AB':
        for j in range(1,6):
            t=j/6; o=w(P[i],ab,t) if lado=='A' else w(P[i+1],ba,1-t)
            o=np.clip(o,0,255).astype(np.uint8); cv2.imwrite(f'mi/{lado}{i}{j}.png',o); c.append(cv2.resize(o[:,200:760],(240,411)))
cv2.imwrite('mi2.png',np.vstack([np.hstack(c[k:k+10]) for k in (0,10,20)]))
