import numpy as np,os,io,base64,json,sys
from PIL import Image,ImageFilter
N=640;out={}
def enc(img,q):
  b=io.BytesIO();(Image.fromarray(img) if isinstance(img,np.ndarray) else img).save(b,'WEBP',quality=q,method=3);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
for f in sorted(os.listdir('hi')):
  id=f.replace('-earned.png','')
  im=Image.open('hi/'+f).convert('RGBA');a=np.array(im)
  ys,xs=np.where(a[:,:,3]>40);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
  w,h=x1-x0+1,y1-y0+1;sc=min(N*230/256/h,N*206/256/w)
  cr=im.crop((x0,y0,x1+1,y1+1)).resize((round(w*sc),round(h*sc)),Image.LANCZOS)
  cr=cr.filter(ImageFilter.UnsharpMask(radius=1.4,percent=45,threshold=3))
  can=Image.new('RGBA',(N,N),(0,0,0,0));can.paste(cr,((N-cr.width)//2,(N-cr.height)//2))
  A=np.array(can).astype(np.float32)/255;al=A[:,:,3]
  L=(0.3*A[:,:,0]+0.59*A[:,:,1]+0.11*A[:,:,2])*al
  bl=lambda m,r:np.array(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
  H=bl(L,3.0)*0.7+bl(al,4)*1.2
  gy,gx=np.gradient(H)
  for nm,(lx,ly) in {'l':(-.75,-.65),'r':(.75,-.65)}.items():
    sh=-(gx*lx+gy*ly)*9
    hl=np.clip(sh,0,1)**1.1*al;dk=np.clip(-sh,0,1)**1.1*al
    A1=np.zeros((N,N,4),np.uint8);A1[:,:,:3]=255;A1[:,:,3]=(hl*255).astype(np.uint8)
    A2=np.zeros((N,N,4),np.uint8);A2[:,:,3]=(dk*255).astype(np.uint8)
    out.setdefault(id,{})['h'+nm]=A1;out[id]['d'+nm]=A2
  out[id]['f']=can
  if id=='champion':
    bg=Image.new('RGBA',(N,N),(20,20,20,255));p=Image.alpha_composite(bg,can)
    q=Image.alpha_composite(Image.alpha_composite(p,Image.fromarray(out[id]['dl']).point(lambda v:v) ),Image.fromarray(out[id]['hl']))
    o=Image.new('RGB',(1280,640));o.paste(p.convert('RGB'));o.paste(q.convert('RGB'),(640,0));o.save('hio/cmp2.png')
    if 'preview' in sys.argv: sys.exit()
res={k:{kk:enc(vv,90 if kk=='f' else 78) for kk,vv in v.items()} for k,v in out.items()}
s=json.dumps(res);open('hires.js','w').write('const HI='+s+';\n');print(len(s)/1e6)
