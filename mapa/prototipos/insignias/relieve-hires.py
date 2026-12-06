import numpy as np,os,io,base64,json
from PIL import Image,ImageFilter
N=640;out={}
def enc(img,q,lossless=False):
  b=io.BytesIO();img.save(b,'WEBP',quality=q,method=3);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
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
  K=9*60  # matches *9 shading, stored /60 range
  nm=np.zeros((N,N,3),np.uint8)
  nm[:,:,0]=np.clip(gx*K+128,0,255);nm[:,:,1]=np.clip(gy*K+128,0,255);nm[:,:,2]=(al*255).astype(np.uint8)
  out[id]={'f':enc(can,90),'n':enc(Image.fromarray(nm),88)}
json.dump(out,open('hires.json','w'));print(os.path.getsize('hires.json')/1e6)
