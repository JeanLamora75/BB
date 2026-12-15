from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
server=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  page=browser.new_page(viewport={"width":1200,"height":900})
  players=[dict(id=str(i),first_name=f"Player {i}",status="active",race_id="human",gender="male",position_id="lineman",age=24,ma=6,st=3,ag=3,av=8,value=0,portrait_config={"legacy":True} if i in (2,4) else None,portrait_path="assets/portraits/old.png" if i in (3,4) else None,revision="2026-12-15T00:00:00Z") for i in range(1,5)]
  writes=[]
  def route(r):
   u=urlparse(r.request.url)
   if r.request.method!="GET":writes.append(r.request.url);r.fulfill(status=400,json={"error":"Fixture refuses writes"});return
   if "/portrait" in u.path:r.fulfill(status=503,json={})
   elif u.path=="/api/players/catalog":r.fulfill(json={k:[] for k in ["races","positions","profiles","injuries","skills"]})
   elif u.path=="/api/destinations":r.fulfill(json=[])
   elif u.path=="/api/players":r.fulfill(json=dict(rows=players,total=4,counts=dict(total=4,active=4,retired=0,dead=0),page=1,limit=25))
   else:r.fulfill(json=players[int(u.path.split("/")[-1])-1])
  page.route("**/api/**",route)
  page.goto(f"http://127.0.0.1:{server.server_port}/admin/data-studio/editors/players.mjs")
  page.set_content('<main id="panel"></main>')
  page.evaluate("""async()=>{const {attachPlayers}=await import('/admin/data-studio/editors/players.mjs');const api=async(path,method='GET',data,confirmed,format,signal)=>{const r=await fetch(path,{method,signal});if(format==='response')return r;if(!r.ok)throw Error('HTTP');return r.json()};window.editor=attachPlayers({panel:document.querySelector('#panel'),api,contentLanguage:{language:'fr'}});await editor.open()}""")
  page.on("dialog",lambda d:d.accept())
  cases=[(1,"procedural"),(1,"custom"),(2,"none"),(2,"custom"),(3,"procedural"),(3,"none"),(4,"procedural"),(4,"custom"),(4,"none")]
  labels={"none":"Sans portrait","procedural":"Procédural","custom":"Personnalisé"}
  for idx,(i,target) in enumerate(cases,1):
   page.get_by_role("button",name=f"Player {i}",exact=True).click()
   page.get_by_role("button",name="Modifier",exact=True).click()
   page.get_by_label("Prénom",exact=True).fill("Preserved")
   page.get_by_role("button",name="Portrait",exact=True).click()
   if i==4:assert page.locator('input[name="portrait-mode"]:checked').count()==0
   radio=page.locator(f'input[name="portrait-mode"][value="{target}"]')
   radio.click()
   dialog=page.get_by_role("dialog",name="Confirmer le changement de mode")
   if i!=1:
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    if i==4:assert page.locator('input[name="portrait-mode"]:checked').count()==0
    else:expect(page.locator(f'input[name="portrait-mode"][value="{ {2:"procedural",3:"custom"}[i]}"]')).to_be_checked()
    radio.click()
    dialog.get_by_role("button",name="Confirmer dans le brouillon").click()
   expect(radio).to_be_checked()
   expect(page.get_by_text("Mode du brouillon : "+labels[target],exact=True)).to_be_visible()
   page.get_by_role("button",name="Identité",exact=True).click()
   expect(page.get_by_label("Prénom",exact=True)).to_have_value("Preserved")
   page.get_by_role("button",name="Portrait",exact=True).click()
   expect(radio).to_be_checked()
   if (i==1 or (i==2 and target=="custom") or (i==3 and target=="procedural")):
    page.get_by_role("button",name="Enregistrer",exact=True).click()
    expect(page.get_by_text("Mode de portrait incomplet : source requise.",exact=True)).to_be_visible()
   assert not writes
   page.get_by_role("button",name="Annuler",exact=True).click()
   page.get_by_role("button",name="Retour aux joueurs").click()
   print(f"PASS TR06-{idx:02d}: local transition, navigation, no implicit writes")
  browser.close()
finally:
 server.shutdown()
