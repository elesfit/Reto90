import numpy as np,json,base64,io
from PIL import Image
from scipy import ndimage
ANIM={'walk':[(0,0),(0,1),(0,2),(0,3),(0,4),(0,5)],'idle':[(0,0)],'win':[(10,0),(7,1),(10,1),(10,1)],'punch':[(3,0),(3,1),(3,2),(3,0)]}
W,H=230,180;out={}
for g in 'mf':
  im=np.array(Image.open(g+'.png').convert('RGB')).astype(float)
  rows=json.load(open(g+'-boxes.json'))
  bg=np.median(im[:8,:8].reshape(-1,3),axis=0)
  d=np.sqrt(((im-bg)**2).sum(-1))
  lab,_=ndimage.label(ndimage.binary_closing(d>40,iterations=2))
  for name,fr in ANIM.items():
    strip=Image.new('RGBA',(W*len(fr),H))
    for k,(r,c) in enumerate(fr):
      x0,y0,x1,y1,li,_=rows[r][c]
      sub=im[y0:y1,x0:x1].copy();dd=d[y0:y1,x0:x1];own=ndimage.binary_dilation(lab[y0:y1,x0:x1]==li,iterations=2)
      raw=(dd>55)&own
      raw=ndimage.binary_opening(raw,iterations=1);raw=ndimage.binary_fill_holes(raw)|((dd>55)&own&ndimage.binary_erosion(raw,iterations=1))
      ll,nn=ndimage.label(raw);sz=ndimage.sum(raw,ll,range(1,nn+1));raw=np.isin(ll,[i+1 for i,v in enumerate(sz) if v>=25])
      core=ndimage.binary_erosion(raw,iterations=1);rim=raw&~core
      sub[rim]=[28,16,18]
      alpha=raw.astype(float)
      rgba=np.dstack([sub,alpha*255]).astype(np.uint8)
      m=alpha>.5;hh=m.shape[0];top=m[:int(hh*.3)]
      cx=np.nonzero(top)[1].mean() if top.any() else m.shape[1]/2
      bottom=np.nonzero(m.any(1))[0].max()
      px=int(round(W*.42-cx));py=int(round(H-3-bottom))
      strip.alpha_composite(Image.fromarray(rgba),(k*W+px,py)) if px>=0 and py>=0 else strip.paste(Image.fromarray(rgba),(k*W+px,py),Image.fromarray(rgba))
    strip.save(f'{g}-{name}.png')
    b=io.BytesIO();strip.save(b,'WEBP',quality=88,method=6);out[g+name]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
json.dump({'W':W,'H':H,'n':{k:len(v) for k,v in ANIM.items()},'src':out},open('sprites2.json','w'))
print({k:len(v)//1024 for k,v in out.items()})
