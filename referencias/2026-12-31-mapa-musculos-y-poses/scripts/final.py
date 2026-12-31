"""Jefe final: retratos con el mismo tono y tira quieta (8 cuadros) de la versión femenina, con las llamas en movimiento."""
import sys,numpy as np,cv2
from PIL import Image
from scipy import ndimage as N
sys.path.insert(0,sys.argv[3]); import iguala as G
U,O=sys.argv[1:3]; R='/tmp/claude-0/-home-user/ffda5731-aa81-5e07-971e-764fab497f5e/scratchpad/reto90-icons/repo/mapa/assets/camino'
def retrato(f,n):
    a=np.array(Image.open(f'{U}/{f}-image.png').convert('RGB').resize((512,512),Image.LANCZOS)).astype(np.float32)/255
    # El rojo puro se baja en luz, no en color: así no se vuelve rosado.
    h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV);r=np.minimum(h[...,0],360-h[...,0])
    w=G.rampa(r,-2,-1,8,16)*G.rampa(h[...,1],.6,.8,2,3)*G.rampa(h[...,2],.3,.6,2,3)
    a=np.clip(a*(1-.13*cv2.GaussianBlur(w.astype(np.float32),(0,0),1.2))[...,None],0,1)
    Image.fromarray((a*255+.5).astype(np.uint8)).save(f'{O}/{n}.webp',quality=88,method=6)
retrato('eb7e10f6','jefe-final-retrato');retrato('8e405e21','jefe-final-f-retrato')
def cuerpo(a):
    h=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV);r=np.minimum(h[...,0].astype(int),180-h[...,0].astype(int))
    llama=(r<8)&(h[...,1]>150)&(h[...,2]>60)
    m=(a[...,3]>200)&~llama;m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))
    lb,c=N.label(m);t=N.sum(m,lb,range(1,c+1));m=lb==1+int(np.argmax(t))
    return N.binary_fill_holes(cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(2,(11,11))))
def tira(quien):
    p=G.iguala(Image.open(f'{O}/../poses/{quien}-frente.png'),True);a=np.array(p)
    c=cuerpo(a);a[...,3]=np.where(c,255,a[...,3])
    pre=a.astype(np.float32);pre[...,:3]*=pre[...,3:]/255
    libre=np.clip(N.distance_transform_edt(~N.binary_dilation(c,iterations=2))/14,0,1).astype(np.float32)
    Y,X=np.mgrid[0:320,0:320].astype(np.float32);T=np.zeros((320,2560,4),np.uint8)
    for k in range(8):
        f=2*np.pi*k/8;r=1-.007*(1-np.cos(f))
        dx=libre*3.6*np.sin(Y/19-f);dy=libre*3*np.sin(X/23+Y/31-f)
        q=np.clip(cv2.remap(pre,(X+dx).astype(np.float32),(290+(Y-290)/r+dy).astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT),0,255)
        q[...,:3]=np.where(q[...,3:]>0,q[...,:3]*255/np.maximum(q[...,3:],1),0)
        T[:,k*320:(k+1)*320]=np.clip(q,0,255)
    T=Image.fromarray(T);T.save(f'{O}/{quien}-quieto.webp',quality=86,method=6);return T
T,t=tira('jefe-final-f'),tira('jefe-final')
s=Image.new('RGB',(1920,820),(26,15,17))
for i,(im,x) in enumerate([(T,0),(t,960)]):
    for k in (0,2,4): q=im.crop((k*320,0,k*320+320,320));s.paste(q,(x+k*160,0),q)
for i,n in enumerate(['jefe-final-retrato','jefe-final-f-retrato']): s.paste(Image.open(f'{O}/{n}.webp').resize((480,480)),(i*480,330))
s.paste(Image.open('retrato-orig.webp').resize((480,480)),(960,330));s.save('p4.png')
