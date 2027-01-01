"""Prueba de navegador con transporte ficticio y servidor limitado al loopback."""
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(Path(__file__).resolve().parents[1]),**kw)
    def log_message(self,*args):
        pass

server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/mapa/tests/piloto-local.html?plantillas=1"
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    page=browser.new_page(viewport={"width":360,"height":780},reduced_motion="reduce")
    page.set_default_timeout(4500)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url.split("/mapa/")[0]+"/") else r.abort())
    for tipo,ident,alto in [("entreno","S01",1350),("racha","R01",1920),("semana","C01",1350)]:
        page.goto("about:blank")
        page.goto(url)
        page.evaluate("""async type=>{
          const {mountCommunity}=await import("./ui/comunidad.js");
          const studio=await import("./ui/compartir.js");
          document.body.innerHTML='<main><div id="cm-box"></div></main>';
          window.sent=[];window.accept=false;window.confirm=msg=>{window.question=msg;return accept};
          const profile={handle:"ana123456789",displayName:"Ana",consent:true,audience:"amigos",
            detail:true,chispas:true,badges:[],templateEdition:"ene27",templateVersion:1};
          window.clientQA={community:async(action,{body}={})=>{
            if(action==="profile")return profile;
            if(action!=="post")return {};
            sent.push(body);
            if(sent.length===1)throw Error("respuesta perdida");
            return {ok:true,post:{id:"qa12345678",kind:"mensaje",who:profile.handle,name:"Ana",mine:true,
              photo:true,photoStatus:"pendiente",text:"",audience:body.audience,edition:profile.templateEdition,
              chispa:body.chispa,templateId:body.templateId,templateVersion:body.templateVersion}};
          }};
          const data={day:["Día 14","de 90"],kicker:"Semana 2",sub:"Torso A · Casa",days:Array(90).fill("ok"),
            title:"Torso A",big:"18",unit:"series",stats:[[65,"minutos"],[5,"ejercicios"]],lines:[["Press","3"]],
            filas:[[4,"entrenos"]],st:14,sesiones:[{dia:1,min:30}],semana:2,dia:14,poster:["A","B"]};
          window.cm=mountCommunity({root:document.querySelector("main"),client:clientQA,
            shareables:()=>[{label:"Semana 2",body:{kind:"semana",week:2}}],
            disenar:({listo,plantillas,opcion})=>{
              if(opcion.body.week!==2)throw Error("sesión incorrecta");
              return studio.openStudio({type:"semana",make:()=>data,plantillas,listo});
            }});
          await cm.refresh();
          addEventListener("popstate",()=>{if(!studio.closeStudio())cm.closeSheet()});
          if(type==="semana"){
            document.querySelector(".cm-mas").click();
            document.querySelector('[data-act="tarjetas"]').click();
            document.querySelector('[data-share^="semana|"]').click();
            document.querySelector('[data-act="disenar"]').click();
          }else{
            await studio.openStudio({type,make:()=>data,plantillas:cm.plantillas,publicar:cm.publicarImagen});
          }
        }""",tipo)
        page.get_by_text("Piloto PNG",exact=True).click()
        page.locator("dialog select").select_option(str(alto))
        with page.expect_download():
            page.locator("[data-png]").click()
        assert page.evaluate("!sent.length")
        page.locator("[data-interno]").click()
        page.locator("[data-act=sinplantilla]").wait_for()
        boton=page.locator("#cm-pub")
        boton.wait_for()
        assert page.evaluate("!sent.length")
        boton.click()
        assert page.evaluate("!sent.length && question.includes('solo para amigos')")
        if alto==1920:
            page.locator('[data-paud="comunidad"]').click()
        page.evaluate("window.accept=true")
        boton.click()
        page.wait_for_function("sent.length===1 && !document.querySelector('#cm-pub').hasAttribute('aria-busy')")
        boton.click()
        page.wait_for_function("sent.length===2")
        page.wait_for_selector("#cm-pub",state="detached")
        assert page.evaluate("""([id,chispa])=>JSON.stringify(sent[0])===JSON.stringify(sent[1]) &&
          sent[0].photo.startsWith('/9j/') && sent[0].templateId===id && sent[0].templateVersion===1 &&
          !!sent[0].chispa===chispa && sent[0].audience===(chispa?'comunidad':'amigos') &&
          !('volume' in sent[0]) && !('text' in sent[0]) && sent[0].kind==='mensaje'""",[ident,alto==1920])
        assert page.evaluate("sent.every(x=>Object.keys(x).every(k=>['photo','kind','templateVersion','templateId','audience','requestId','chispa','templateEdition'].includes(k)))")
        assert not errors,errors
        print(ident,"OK")
    browser.close()
server.shutdown()
