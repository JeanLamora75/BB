import sys
from playwright.sync_api import sync_playwright,expect
url,player=sys.argv[1:]
portrait="**/api/v1/players/"+player+"/portrait?*"
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 # Independent sessions in the same native local process; no new identity.
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="DEV07 Fixture",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 # A non-authorization graphics failure must not block other fields.
 def fail_preview(route):
  route.fulfill(status=503,content_type="application/json",body='{"error":"Service indisponible"}')
 page.route("**/api/portrait-library/preview",fail_preview)
 panel.get_by_role("button",name="Sélectionner un portrait permanent",exact=True).click()
 dialog=page.get_by_role("dialog",name="Sélectionner un portrait permanent")
 search=dialog.get_by_label("Rechercher un portrait",exact=True)
 search.fill("por06-dev02-ci-")
 choice=dialog.get_by_role("button",name="Choisir ",exact=False).filter(has_text="native.png")
 expect(choice).to_have_count(1,timeout=40000)
 choice.click()
 dialog.get_by_role("button",name="Vérifier la ressource",exact=True).click()
 dialog.get_by_role("button",name="Retenir ce portrait",exact=True).click(timeout=40000)
 panel.get_by_role("button",name="Prévisualiser le brouillon",exact=True).click()
 expect(panel.get_by_text("Service indisponible",exact=True)).to_be_visible()
 panel.get_by_role("button",name="Identité",exact=True).click()
 field=panel.get_by_label("Prénom",exact=True)
 field.fill("Unsaved after graphic error")
 expect(field).to_have_value("Unsaved after graphic error")
 print("PASS DEV06-07 graphic failure leaves non-graphic editor usable")
 page.close()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="DEV07 Fixture",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 # Hold a real authorized enlargement response, then invalidate via the selector.
 held=[]
 def hold_large(route):
  if "size=512" in route.request.url:
   held.append((route,route.fetch()))
  else:
   route.continue_()
 page.route(portrait,hold_large)
 panel.get_by_role("button",name="Portrait",exact=True).click()
 panel.get_by_role("button",name="Agrandir le portrait",exact=True).click()
 page.wait_for_timeout(200)
 assert len(held)==1 and held[0][1].ok
 def invalidate(route):
  route.continue_(headers={**route.request.headers,"x-bb-token":"0"*64})
 page.route("**/api/portrait-library/list",invalidate)
 panel.get_by_role("button",name="Sélectionner un portrait permanent",exact=True).click()
 expect(panel.get_by_role("alert")).to_contain_text("Session administrative invalide",timeout=30000)
 # AbortController may already have cancelled the request; either outcome must leave no protected content.
 route,response=held.pop()
 try:
  route.fulfill(response=response)
 except Exception:
  pass
 expect(page.get_by_role("dialog",name="Portrait agrandi")).to_have_count(0)
 expect(panel.locator("img")).to_have_count(0)
 print("PASS DEV06-07 pending authorized graphical response cannot restore invalidated UI")
 browser.close()
