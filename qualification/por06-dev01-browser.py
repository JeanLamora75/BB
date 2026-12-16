from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import json, base64
PNG=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=")
# Test the real editor module with controlled HTTP fixtures; no native composition replay.
server=ThreadingHTTPServer(("127.0.0.1",0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch()
  page=browser.new_page(viewport={"width":1000,"height":600})
  players=[dict(id=str(i),first_name=f"Player {i:02}",status="active",portrait_path=None,portrait_config=None) for i in range(1,26)]
  requests=[]
  def route(r):
   url=r.request.url
   if "/portrait?" in url:
    requests.append(url)
    if "size=512" in url: r.fulfill(status=503,content_type="application/json",body='{}')
    else: r.fulfill(status=200,content_type="image/png",body=PNG,headers={"X-BB-Portrait-Source":"none","X-BB-Portrait-Resolved":"neutral","X-BB-Portrait-Status":"fallback","X-BB-Portrait-Code":"NO_PORTRAIT"})
   elif "/api/players/catalog" in url: r.fulfill(json={k:[] for k in ["races","positions","profiles","injuries","skills"]})
   elif "/api/destinations" in url: r.fulfill(json=[])
   elif "/api/players?" in url: r.fulfill(json=dict(rows=players,total=50,counts=dict(total=50,active=50,retired=0,dead=0),page=1,limit=25))
   else: r.fulfill(json=players[0])
  page.route("**/api/**",route)
  page.goto(f"http://127.0.0.1:{server.server_port}/admin/data-studio/editors/players.mjs")
  page.set_content('<style>tr{height:100px}.players-avatar{display:inline-block;width:72px;min-height:48px}img{width:48px;height:48px}[hidden]{display:none!important}</style><main id="panel"></main>')
  page.evaluate("""async()=>{const {attachPlayers}=await import('/admin/data-studio/editors/players.mjs');const api=async(path,method,data,confirmed,format,signal)=>{const r=await fetch(path,{signal});if(!r.ok)throw Error('HTTP');return format==='response'?r:r.json()};window.editor=attachPlayers({panel:document.querySelector('#panel'),api,contentLanguage:{language:'fr'}});await editor.open()}""")
  expect(page.get_by_text("Substitut neutre N01").first).to_be_visible(timeout=10000)
  assert not any("/25/portrait" in u for u in requests), requests
  page.get_by_role("button",name="Player 25").scroll_into_view_if_needed()
  page.wait_for_function("() => document.querySelectorAll('.players-portrait-status')[24].textContent==='Substitut neutre N01'")
  assert any("/25/portrait" in u for u in requests)
  page.get_by_role("button",name="Player 01",exact=True).click()
  expect(page.locator(".players-avatar.large img")).to_be_visible()
  page.get_by_role("button",name="Agrandir le portrait").click()
  expect(page.get_by_text("Agrandissement indisponible")).to_be_visible()
  expect(page.locator(".players-avatar.large img")).to_be_visible()
  expect(page.get_by_role("button",name="Statistiques")).to_be_visible()
  page.get_by_role("button",name="Retour aux joueurs").click()
  expect(page.get_by_role("button",name="Suivant")).to_be_enabled()
  print("PASS deferred requests, N01, current portrait retained after enlargement failure, registry navigation")
  browser.close()
finally:
 server.shutdown()
