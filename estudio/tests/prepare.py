from pathlib import Path
import argparse,html
parser=argparse.ArgumentParser()
parser.add_argument('file',nargs='?',default='prueba-local.html')
parser.add_argument('--mobile',action='store_true')
args=parser.parse_args()
here=Path(__file__).resolve().parent
target=Path(args.file)
src=(here.parent/'ELESFIT-Estudio-v4.2.html').read_text(encoding='utf-8')
js=(here/'editor.js').read_text(encoding='utf-8')
if args.mobile:
    js=(here/'mobile.js').read_text(encoding='utf-8')+'\n'+js.replace('if(window.onTestVideo)',"await mobileChecks();await checkWidths();console.log('PASS móvil');if(window.onTestVideo)")
code='<script>function qa(){if(!ready)return setTimeout(qa,150);'+js+'}qa()</script>'
page=src.replace('</html>',code+'</html>')
if args.mobile:
    page='<!doctype html><meta charset="utf-8"><iframe style="width:360px;height:800px" srcdoc="'+html.escape(page,quote=True)+'"></iframe>'
with target.open('x',encoding='utf-8') as f:
    f.write(page)
