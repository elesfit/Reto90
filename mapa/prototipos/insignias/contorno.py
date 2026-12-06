import json,base64,io,numpy as np
from PIL import Image
H=json.load(open('insignias-hires.json'))
def trace(m):
  h,w=m.shape;ys,xs=np.where(m);i=np.argmin(ys*w+xs);start=(xs[i],ys[i])
  D=[(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]
  pts=[start];cur=start;d=7
  for _ in range(20000):
    for k in range(8):
      nd=(d+6+k)%8;nx,ny=cur[0]+D[nd][0],cur[1]+D[nd][1]
      if 0<=nx<w and 0<=ny<h and m[ny,nx]:
        cur=(nx,ny);d=nd;break
    if cur==start:break
    pts.append(cur)
  return np.array(pts,float)
def dp(P,eps):
  if len(P)<3:return P
  a,b=P[0],P[-1];ab=b-a;L=np.hypot(*ab) or 1
  dists=np.abs(ab[0]*(P[:,1]-a[1])-ab[1]*(P[:,0]-a[0]))/L
  i=np.argmax(dists)
  if dists[i]>eps:return np.vstack([dp(P[:i+1],eps)[:-1],dp(P[i:],eps)])
  return np.array([a,b])
out={}
for k,v in H.items():
  im=Image.open(io.BytesIO(base64.b64decode(v['f'].split(',')[1]))).convert('RGBA')
  m=np.array(im)[:,:,3]>128
  P=trace(m);n=len(P)//2
  S=np.vstack([dp(P[:n+1],1.3)[:-1],dp(np.vstack([P[n:],P[:1]]),1.3)[:-1]])
  v['p']=[[round(x/640,4),round(y/640,4)] for x,y in S]
  out[k]=len(S)
json.dump(H,open('insignias-hires.json','w'));print(out)
# preview one
im=Image.new('RGB',(640,640));from PIL import ImageDraw;dr=ImageDraw.Draw(im)
p=H['champion']['p'];dr.polygon([(x*640,y*640) for x,y in p],outline=(255,0,0));im.save('cont.png')
