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
  players=[dict(id=str(i),first_name=f"Player {i}",status="active",portrait_path=None,portrait_config={}) for i in (1,2)]
  pending={}
  headers={"X-BB-Portrait-Resolved":"procedural","X-BB-Portrait-Status":"ready"}
  def route(r):
   u=urlparse(r.request.url)
   if "/portrait" in u.path:
    i=int(u.path.split("/")[-2]);size=parse_qs(u.query)["size"][0]
    if size=="256":
     pending[i]=r
     return
    r.fulfill(status=200,content_type="image/png",body=PNG,headers=headers)
   elif u.path=="/api/players/catalog":r.fulfill(json={k:[] for k in ["races","positions","profiles","injuries","skills"]})
   elif u.path=="/api/destinations":r.fulfill(json=[])
   elif u.path=="/api/players":r.fulfill(json=dict(rows=players,total=2,counts=dict(total=2,active=2,retired=0,dead=0),page=1,limit=25))
   else:r.fulfill(json=players[int(u.path.split("/")[-1])-1])
  page.route("**/api/**",route)
  page.goto(f"http://127.0.0.1:{server.server_port}/admin/data-studio/editors/players.mjs")
  page.set_content('<main id="panel"></main><button id="outside">Outside</button>')
  # Ignore cancellation deliberately; track completion in the transport.
  page.evaluate("""async()=>{const {attachPlayers}=await import('/admin/data-studio/editors/players.mjs');window.completed=[];const api=async(path,method,data,confirmed,format,signal)=>{const r=await fetch(path);if(format==='response'){window.completed.push(path);return r}return r.json()};window.editor=attachPlayers({panel:document.querySelector('#panel'),api,contentLanguage:{language:'fr'}});await editor.open()}""")
  def wait_pending(i):
   for _ in range(250):
    if i in pending:return
    page.wait_for_timeout(20)
   raise AssertionError(f"Missing delayed request {i}")
  page.get_by_role("button",name="Player 1",exact=True).click()
  wait_pending(1)
  focus=page.get_by_role("button",name="Statistiques")
  focus.focus()
  expect(focus).to_be_focused()
  pending.pop(1).fulfill(status=200,content_type="image/png",body=PNG,headers=headers)
  expect(page.locator(".players-avatar.large img")).to_be_visible()
  expect(focus).to_be_focused()
  print("PASS R06: ordinary image response preserves keyboard focus")
  page.get_by_role("button",name="Retour aux joueurs").click()
  page.get_by_role("button",name="Player 2",exact=True).click()
  wait_pending(2)
  page.evaluate("""()=>{window.closedAvatar=document.querySelector('.players-avatar.large');window.closedMutations=0;window.closedObserver=new MutationObserver(records=>window.closedMutations+=records.length);window.closedObserver.observe(window.closedAvatar,{subtree:true,childList:true,attributes:true,characterData:true});window.editor.leave();window.closedObserver.takeRecords();window.closedMutations=0;document.querySelector('#outside').focus()}""")
  expect(page.locator("#panel")).to_be_hidden()
  pending.pop(2).fulfill(status=200,content_type="image/png",body=PNG,headers=headers)
  page.wait_for_function("() => window.completed.some(p=>p.includes('/2/portrait?size=256'))")
  page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
  assert page.evaluate("()=>window.closedMutations===0")
  expect(page.locator("#panel")).to_be_hidden()
  expect(page.locator("#outside")).to_be_focused()
  assert page.locator(".players-avatar.large img").is_hidden()
  print("PASS R02: delayed response after close cannot mutate the closed portrait or focus")
  browser.close()
finally:
 server.shutdown()
