from pathlib import Path
import sys
here = Path(__file__).resolve().parent
target = Path(sys.argv[1] if len(sys.argv)>1 else 'prueba-local.html')
src = (here.parent/'ELESFIT-Estudio-v4.1.html').read_text(encoding='utf-8')
js = (here/'editor.js').read_text(encoding='utf-8')
code = '<script>function qa(){if(!ready)return setTimeout(qa,150);'+js+'}qa()</script>'
with target.open('x',encoding='utf-8') as f:
    f.write(src.replace('</html>',code+'</html>'))
