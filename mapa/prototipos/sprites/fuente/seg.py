import numpy as np,json,sys
from PIL import Image,ImageDraw
from scipy import ndimage
for g in 'mf':
  im=Image.open(g+'.png').convert('RGB');a=np.array(im).astype(int)
  bg=np.median(a[:8,:8].reshape(-1,3),axis=0)
  d=np.sqrt(((a-bg)**2).sum(-1));mask=d>40
  mask=ndimage.binary_closing(mask,iterations=2)
  lab,n=ndimage.label(mask);objs=ndimage.find_objects(lab)
  boxes=[]
  for i,s in enumerate(objs):
    h=s[0].stop-s[0].start;w=s[1].stop-s[1].start;area=(lab[s]==i+1).sum()
    if area<300: continue
    boxes.append([s[1].start,s[0].start,s[1].stop,s[0].stop,i+1,int(area)])
  # rows by bottom y clustering
  boxes.sort(key=lambda b:b[3]);rows=[]
  for b in boxes:
    if rows and abs(rows[-1][-1][3]-b[3])<40: rows[-1].append(b)
    else: rows.append([b])
  rows=[sorted(r,key=lambda b:b[0]) for r in rows]
  json.dump(rows,open(g+'-boxes.json','w'))
  dr=ImageDraw.Draw(im)
  for ri,r in enumerate(rows):
    for ci,b in enumerate(r): dr.rectangle(b[:4],outline=(255,0,0));dr.text((b[0]+2,b[1]+2),f'{ri}.{ci}',fill=(0,0,255))
  im.save(g+'-boxes.png');print(g,[len(r) for r in rows])
