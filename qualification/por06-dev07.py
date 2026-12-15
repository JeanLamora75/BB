import sys
from playwright.sync_api import sync_playwright,expect
url,player=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="DEV07 Fixture",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_label("Prénom",exact=True).fill("Local protected draft")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 opener=panel.get_by_role("button",name="Sélectionner un portrait permanent",exact=True)
 denied=[]
 def invalidate(route):
  denied.append(route.request.url)
  route.continue_(headers={**route.request.headers,"x-bb-token":"0"*64})
 page.route("**/api/portrait-library/list",invalidate)
 opener.click()
 expect(panel.get_by_role("alert")).to_contain_text("Session administrative invalide",timeout=30000)
 expect(page.get_by_role("dialog",name="Sélectionner un portrait permanent")).to_have_count(0)
 expect(panel.get_by_role("button",name="Enregistrer",exact=True)).to_have_count(0)
 assert panel.locator("img").count()==0
 assert len(denied)==1
 expect(panel.get_by_role("button",name="Recharger la session",exact=True)).to_be_visible()
 print("PASS DEV06-07 real server refusal invalidates protected UI and closes selector")
 browser.close()
