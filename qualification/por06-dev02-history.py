import sys
from playwright.sync_api import sync_playwright,expect
url,player=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 requests=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("PUT","POST","PATCH","DELETE") and "/api/players" in r.url else None)
 page.on("request",lambda r:requests.append(r.url) if "/portrait-history?" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="History Browser",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 expect(panel.get_by_text("Présente — validité non vérifiée",exact=True)).to_have_count(2)
 assert not requests
 button=panel.get_by_role("button",name="Vérifier les sources historiques")
 with page.expect_response(lambda r:"/api/players/"+player+"/portrait-history?" in r.url) as received:
  button.click()
 assert received.value.status==200
 expect(panel.get_by_text("Source invalide",exact=True)).to_be_visible()
 expect(panel.get_by_text("Source vérifiée — rendu non vérifié",exact=True)).to_be_visible()
 assert len(requests)==1 and not writes
 assert panel.locator('input[name="portrait-mode"]:checked').count()==0
 panel.get_by_role("button",name="Identité",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 expect(panel.get_by_text("Présente — validité non vérifiée",exact=True)).to_have_count(2)
 assert len(requests)==1 and not writes
 print("PASS native historical diagnostics explicit action, independent statuses, no mutation or automatic request")
 browser.close()
