import sys,glob,os;from PIL import Image
for n,o in(('com-conexion','comunidad'),('log2-diana','cuenta')):
    im=Image.open(f'arte/{n}.png').convert('RGBA');b=im.split()[3].point(lambda v:255*(v>90)).getbbox();p=12
    im=im.crop((max(0,b[0]-p),max(0,b[1]-p),min(im.width,b[2]+p),min(im.height,b[3]+p)));s=max(im.size);print(o,s)
    c=Image.new('RGBA',(s,s));c.paste(im,((s-im.width)//2,(s-im.height)//2));c.resize((360,360),Image.LANCZOS).save(f'ico/{o}.png')
