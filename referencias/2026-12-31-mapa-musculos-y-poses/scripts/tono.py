import sys,glob,os,numpy as np,cv2
from PIL import Image
def mide(p):
    a=np.array(Image.open(p).convert('RGBA'));o=a[...,3]>240;r=a[...,:3][o]
    h=cv2.cvtColor(r[None],cv2.COLOR_RGB2HSV)[0].astype(float);lab=cv2.cvtColor(r[None].astype(np.float32)/255,cv2.COLOR_RGB2LAB)[0]
    H,S,V=h[:,0]*2,h[:,1]/255,h[:,2]/255
    piel=(H>12)&(H<34)&(S>.3)&(S<.75)&(V>.7);rojo=((H<8)|(H>350))&(S>.68)&(V>.6);ropa=(V<.24)&(S<.35)&(V>.08)
    f=lambda m:' '.join('%5.0f'%x for x in np.median(lab[m],0)) if m.sum()>150 else '    -    -    -'
    return f(piel),f(rojo),f(ropa)
for p in sys.argv[1:]:
    print('%-34s piel %s | rojo %s | ropa %s'%((os.path.basename(p),)+mide(p)))
