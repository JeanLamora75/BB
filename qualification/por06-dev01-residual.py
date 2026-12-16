from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect
import base64

PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=")
server=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  page=browser.new_page(viewport={"width":1200,"height":800})
  players=[dict(id=str(i),first_name=f"Player {i}",status="active",portrait_path="custom.png" if i in (2,4) else None,portrait_config={} if i in (1,4) else None) for i in range(1,7)]
  pending=[]
  requests=[]
  deny_large=False
  def route(r):
   u=urlparse(r.request.url)
   q=parse_qs(u.query)
   if "/portrait" in u.path:
    i=int(u.path.split("/")[-2]); size=q["size"][0]
    requests.append((i,size))
    if i==3 or (size=="512" and deny_large): r.fulfill(status=403,json={"code":"FORBIDDEN"});return
    if i==5: r.fulfill(status=503,json={"code":"SERVICE_BUSY"});return
    if i==1 and size=="256" and not pending: pending.append(r);return
    mode={1:"procedural",2:"custom",4:"neutral",6:"neutral"}[i]
    r.fulfill(status=200,content_type="image/png",body=PNG,headers={"X-BB-Portrait-Resolved":mode,"X-BB-Portrait-Status":"ready" if mode!="neutral" else "fallback"})
   elif u.path=="/api/players/catalog": r.fulfill(json={k:[] for k in ["races","positions","profiles","injuries","skills"]})
   elif u.path=="/api/destinations": r.fulfill(json=[])
   elif u.path=="/api/players":
    n=int(q.get("page",["1"])[0]);r.fulfill(json=dict(rows=players[:4] if n==1 else players[4:],total=27,counts=dict(total=27,active=27,retired=0,dead=0),page=n,limit=25))
   else: r.fulfill(json=players[int(u.path.split("/")[-1])-1])
  page.route("**/api/**",route)
  page.goto(f"http://127.0.0.1:{server.server_port}/admin/data-studio/editors/players.mjs")
  page.set_content('<main id="panel"></main>')
  # Deliberately ignore the abort signal in the test transport to prove context invalidation independently.
  page.evaluate("""async()=>{const {attachPlayers}=await import('/admin/data-studio/editors/players.mjs');const api=async(path,method,data,confirmed,format,signal)=>{const r=await fetch(path);return format==='response'?r:r.json()};window.editor=attachPlayers({panel:document.querySelector('#panel'),api,contentLanguage:{language:'fr'}});await editor.open()}""")
  expect(page.get_by_text("Portrait procédural disponible",exact=True)).to_be_visible()
  expect(page.get_by_text("Portrait personnalisé disponible",exact=True)).to_be_visible()
  expect(page.get_by_text("Sources ambiguës · Substitut neutre N01",exact=True)).to_be_visible()
  expect(page.get_by_text("Consultation non autorisée",exact=True)).to_be_visible()
  assert page.locator("tr").filter(has_text="Player 3").locator("img").is_hidden()
  page.get_by_role("button",name="Suivant").click()
  expect(page.get_by_role("button",name="Player 5",exact=True)).to_be_visible()
  expect(page.get_by_text("Portrait indisponible",exact=True)).to_be_visible()
  expect(page.get_by_text("27 résultats · 2/2")).to_be_visible()
  page.get_by_role("button",name="Précédent").click()
  page.get_by_role("button",name="Player 1",exact=True).click()
  expect(page.get_by_role("heading",name="Player 1")).to_be_visible()
  page.wait_for_function("() => document.querySelector('.players-avatar.large') !== null")
  # Pump events until the deferred response is actually intercepted.
  for _ in range(100):
   if pending: break
   page.wait_for_timeout(20)
  assert pending
  page.get_by_role("button",name="Retour aux joueurs").click()
  page.get_by_role("button",name="Player 2",exact=True).click()
  expect(page.locator(".players-avatar.large img")).to_be_visible()
  pending[0].fulfill(status=200,content_type="image/png",body=PNG,headers={"X-BB-Portrait-Resolved":"procedural","X-BB-Portrait-Status":"ready"})
  expect(page.locator(".players-avatar.large img")).to_have_attribute("alt","Portrait de Player 2")
  expect(page.locator(".players-avatar.large .players-portrait-status").first).to_have_text("Portrait personnalisé disponible")
  b=page.get_by_role("button",name="Agrandir le portrait")
  b.focus();b.press("Enter")
  expect(page.get_by_role("dialog")).to_be_visible()
  page.keyboard.press("Escape")
  expect(page.get_by_role("dialog")).to_have_count(0)
  expect(b).to_be_focused()
  deny_large=True
  b.click()
  expect(page.get_by_text("Agrandissement non autorisé")).to_be_visible()
  expect(page.locator(".players-avatar.large img")).to_be_hidden()
  expect(page.get_by_role("button",name="Statistiques")).to_be_visible()
  page.evaluate("window.editor.leave()")
  expect(page.locator("#panel")).to_be_hidden()
  print("PASS residual: render labels, denied image, effective pagination, delayed other-player response, native dialog keyboard focus, revoked enlargement")
  browser.close()
finally:
 server.shutdown()
