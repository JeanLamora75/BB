import sys
from playwright.sync_api import sync_playwright,expect
url,a,b,c,d=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("PUT","POST","PATCH","DELETE") and "/api/players" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 def open_player(name,edit=True):
  panel.get_by_role("button",name=name,exact=True).click()
  if edit:panel.get_by_role("button",name="Modifier",exact=True).click()
  panel.get_by_role("button",name="Portrait",exact=True).click()
 def verify():
  panel.get_by_role("button",name="Vérifier les sources historiques").click()
 def unknown():
  expect(panel.get_by_text("Présente — validité non vérifiée",exact=True)).to_have_count(2)
 def leave(edit=True):
  if edit:panel.get_by_role("button",name="Annuler",exact=True).click()
  panel.get_by_role("button",name="Retour aux joueurs",exact=True).click()
 # QR13-03/04 already acquired in CI 49557752221.
 open_player("Residual B")
 # Error responses are controlled at transport only, not a production policy bypass.
 panel.get_by_role("button",name="Identité",exact=True).click()
 first=panel.get_by_label("Prénom",exact=False).first
 first.fill("Unsaved diagnostic draft")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 for status,label in [(403,"Diagnostic non autorisé"),(503,"Diagnostic indisponible")]:
  def make_failure(code):
   def handler(route):
    route.fulfill(status=code,json={"error":"INTERNAL_SENTINEL_DO_NOT_DISPLAY"})
   return handler
  fail=make_failure(status)
  page.route("**/portrait-history?**",fail)
  verify()
  expect(panel.get_by_text(label,exact=True)).to_be_visible()
  unknown()
  assert panel.get_by_text("INTERNAL_SENTINEL_DO_NOT_DISPLAY",exact=False).count()==0
  page.unroute("**/portrait-history?**",fail)
  panel.get_by_role("button",name="Identité",exact=True).click()
  expect(first).to_have_value("Unsaved diagnostic draft")
  panel.get_by_role("button",name="Portrait",exact=True).click()
 print("PASS QR13-07 error/refusal preserves draft and suppresses technical detail")
 verify()
 expect(panel.get_by_text("Catalogue non homologué",exact=True)).to_be_visible()
 expect(panel.get_by_text("Ressource historique indisponible",exact=True)).to_be_visible()
 page.once("dialog",lambda dialog:dialog.accept())
 leave()
 open_player("Residual C")
 verify()
 expect(panel.get_by_text("Ressource historique indisponible",exact=True)).to_be_visible()
 expect(panel.get_by_text("Ressource non autorisée",exact=True)).to_be_visible()
 assert not writes
 print("PASS QR13-08 remaining native diagnostic labels")
 browser.close()
