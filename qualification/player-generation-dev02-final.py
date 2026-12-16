import sys,json,urllib.request
from playwright.sync_api import sync_playwright,expect
url=sys.argv[1]
def control(action):
 with urllib.request.urlopen(sys.argv[2]+"/"+action,timeout=60) as response:
  return json.load(response)
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 page.get_by_role("button",name="Générer des joueurs",exact=True).click()
 d=page.get_by_role("dialog",name="Générer des joueurs")
 expect(d.get_by_label("Race",exact=True)).to_have_value("human",timeout=30000)
 d.get_by_label("Quantité",exact=True).fill("2")
 d.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(d.locator("tbody tr")).to_have_count(2,timeout=60000)
 ids=d.locator("tbody tr").evaluate_all("(rows)=>rows.map(r=>r.dataset.playerId)")
 # Route fetch obtains the committed response outside the page, then aborts delivery.
 # Chromium sees a network failure before any response headers are delivered to its fetch.
 def cut(route):
  result=route.fetch()
  assert result.status==200
  assert result.json()["ids"]==ids
  route.abort("connectionreset")
 page.route("**/api/players/generation/confirm",cut)
 d.get_by_role("button",name="Confirmer le lot",exact=True).click()
 expect(d.get_by_role("button",name="Vérifier / confirmer le même lot")).to_be_enabled(timeout=60000)
 pending=page.evaluate("JSON.parse(sessionStorage.getItem('bb.generation.pending-confirmation.v1'))")
 assert pending["ids"]==ids
 assert control("committed")["ids"]==ids
 pids=control("restart")
 assert pids["old"]!=pids["new"]
 page.unroute("**/api/players/generation/confirm")
 page.reload()
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 page.get_by_role("button",name="Générer des joueurs",exact=True).click()
 d=page.get_by_role("dialog",name="Générer des joueurs")
 expect(d.get_by_role("button",name="Vérifier la confirmation précédente")).to_be_visible(timeout=30000)
 assert page.evaluate("JSON.parse(sessionStorage.getItem('bb.generation.pending-confirmation.v1'))") == pending
 d.get_by_role("button",name="Vérifier la confirmation précédente").click()
 expect(d).to_have_count(0,timeout=60000)
 assert page.evaluate("sessionStorage.getItem('bb.generation.pending-confirmation.v1')") is None
 assert control("committed")["ids"]==ids
 print("PASS RES01 Chromium response not delivered, new Node process, same receipt and UUIDs")
 browser.close()
