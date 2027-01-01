from playwright.sync_api import sync_playwright
import base64, pathlib, os, subprocess, threading, http.server
# Ejecutar desde la raíz con Python, Playwright y Chromium instalados.
root=pathlib.Path(__file__).resolve().parents[1]
original=subprocess.check_output(["git","show","f8cc579a918ee406f09260451da640a0d4d19fa3:mapa/ui/compartir.js"],cwd=root)
class Local(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):
  super().__init__(*args,directory=str(root),**kw)
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Local)
threading.Thread(target=server.serve_forever,daemon=True).start()
out=pathlib.Path(os.environ.get("CAPTURAS","capturas-piloto"))
out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
 a=b.new_page(viewport={'width':360,'height':780},is_mobile=True)
 a.set_default_timeout(10000)
 errors=[]
 a.on("pageerror",lambda e:errors.append(str(e)))
 a.on("response",lambda r:errors.append(r.url) if r.status>=400 else None)
 a.route("**/mapa/ui/base.js",lambda route:route.fulfill(body=original,content_type="text/javascript"))
 a.on('console',lambda m:print(m.text) if m.type=='error' else None)
 url=f'http://127.0.0.1:{server.server_port}/mapa/tests/piloto-local.html'
 a.goto(url);assert a.locator('button').count()==0
 a.goto(url+'?plantillas=1')
 for k,t in zip(['S01','R01','C01'],['entreno','racha','semana']):
  a.get_by_text(t,exact=True).click()
  save=a.get_by_text("Guardar PNG")
  a.wait_for_selector('dialog button[type=button]:enabled')
  cv=a.locator('canvas')
  data=lambda: cv.evaluate('c=>c.toDataURL()')
  before=data()
  a.locator('[name=detalle]').uncheck();assert before!=data()
  a.locator('[name=detalle]').check();assert before==data()
  if k=='S01':
   kg=a.locator('[name=kg]');assert not kg.is_checked()
   kg.check();assert before!=data()
   a.get_by_text('Cancelar').click();a.get_by_text(t,exact=True).click()
   a.wait_for_selector('dialog button[type=button]:enabled');assert not kg.is_checked() and before==data()
  for h,n in [('1920','Chispa'),('1350','Muro')]:
   a.locator('select').select_option(h)
   assert cv.evaluate('c=>[c.width,c.height]')==[1080,int(h)]
   with a.expect_download() as ev:save.click()
   dest=out/(k+'-'+n+'.png')
   ev.value.save_as(dest)
   assert base64.b64decode(data().split(',')[1])==dest.read_bytes()

   print(dest,cv.bounding_box())
  a.get_by_text('Cancelar').click()
  a.locator('dialog').wait_for(state='detached')
 a.goto(url)
 print(a.evaluate("""async()=>{
 const mod=await import('./ui/compartir.js'), old=await import('./ui/base.js');
 const d={day:['Día 14','de 90'],kicker:"Semana 2",sub:"Torso A · Casa",days:Array(90).fill('ok'),nombre:"QA",title:"Torso A",big:"18",unit:"series",stats:[[65,"minutos"],[5,"ejercicios"]],lines:[["Press","3"]],filas:[[4,"entrenos"]],st:14,sesiones:[],semana:2,fecha:'Enero',dia:14,poster:['A','B']};
 window.d=d;window.mod=mod;window.llamadas=0;
 const ids=[...new Set(Object.values(mod.DISENOS).flat())];
 await document.fonts.ready;
 for(const id of ids){
 const imgs=[old,mod].map(m=>{const cv=document.createElement('canvas');m.paintCard(cv,id,d,{textos:[]},1);return cv.toDataURL()});
 if(imgs[0]!==imgs[1])throw Error(id);
 }
 return ids;
 }"""))
 for flag in [False,True]:
  for tipo in ['entreno','racha','semana']:
   a.evaluate("""async([flag,type])=>{history.replaceState({},'',location.pathname+(flag?'?plantillas=1':''));
   await mod.openStudio({type,make:()=>d,publicar:()=>window.llamadas++,share:()=>window.llamadas++})}""",[flag,tipo])
   boton=a.get_by_text("Piloto PNG",exact=True)
   assert boton.count()==int(flag)
   if flag:
    boton.click(); a.wait_for_selector('dialog button[type=button]:enabled')
    a.keyboard.press('Escape');a.locator("dialog").wait_for(state='detached')
    assert a.evaluate('mod.studioOpen()')
   assert a.evaluate('mod.closeStudio() && !window.llamadas')
 assert not errors,errors
 print('Studio OK')
server.shutdown()
