import json,base64,io,sys
from PIL import Image
X='x';m=json.load(open(X+'/manifest.json'))
USE=['idle','walk','run','ready','workout','victory','level_up','champion','jump','achievement','sleep']
TRIM={('mujer','achievement'):6}  # last frames lose the medal
CROP=(150,100,870,912);S=0.3
FW,FH=round((CROP[2]-CROP[0])*S),round((CROP[3]-CROP[1])*S)
out={};n={};kb={}
for g,k in (('hombre','m'),('mujer','f')):
  for a in USE:
    fu=[f['file'] for f in m['characters'][g][a]['frames'] if f['type']=='fuente'][:TRIM.get((g,a),99)]
    strip=Image.new('RGBA',(FW*len(fu),FH))
    for i,f in enumerate(fu):
      im=Image.open(X+'/'+f).convert('RGBA').crop(CROP).resize((FW,FH),Image.LANCZOS)
      strip.alpha_composite(im,(i*FW,0))
    strip.save(f'out/{k}-{a}.png');b=io.BytesIO();strip.save(b,'WEBP',quality=86,method=6)
    out[k+a]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();n[k+a]=len(fu);kb[k+a]=len(b.getvalue())//1024
json.dump({'W':FW,'H':FH,'n':n,'src':out},open('sprites-hd.json','w'))
print(FW,FH,n,sum(kb.values()),'KB',kb)
