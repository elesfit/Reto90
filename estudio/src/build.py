"""Reconstruye el HTML portátil con recursos locales de la versión 4.0."""
from pathlib import Path
import re,hashlib
root=Path(__file__).resolve().parent
assets={}
def token(m):
    key=hashlib.sha256(m[0].encode()).hexdigest()[:20]
    assets[key]=m[0]
    return '@@'+key+'@@'
def extract():
    p=root.parent/'ELESFIT-Estudio-v4.0.html'
    return re.sub(r'data:[-\w/]+;base64,[A-Za-z0-9+/=]+',token,p.read_text(encoding='utf-8'))
if __name__=='__main__':
    extract()
    html=(root/'editor.html.in').read_text(encoding='utf-8')
    for key,value in assets.items():html=html.replace('@@'+key+'@@',value)
    html=html.replace('@@MP4@@',(root/'mp4.js').read_text(encoding='utf-8'))
    html=html.replace('@@CONEXION@@',(root/'conexion.js').read_text(encoding='utf-8'))
    assert '@@' not in html
    (root.parent/'ELESFIT-Estudio-v4.3.html').write_bytes(html.encode())
