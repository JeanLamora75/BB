import sys
from playwright.sync_api import sync_playwright,expect
url,name,player=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 token=page.request.get(url+"api/config").json()["token"]
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name=name,exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 field=panel.get_by_label("Prénom",exact=True)
 field.fill("Local draft")
 row=page.request.get(url+"api/players/"+player).json()
 remote=page.request.put(url+"api/players/"+player,headers={"x-bb-token":token},data={"revision":row["revision"],"first_name":"Remote version"})
 assert remote.ok
 panel.get_by_role("button",name="Enregistrer",exact=True).click()
 dialog=page.get_by_role("dialog",name="Cette fiche a été modifiée")
 expect(dialog).to_be_visible(timeout=30000)
 dialog.get_by_role("button",name="Consulter la version enregistrée",exact=True).click()
 expect(dialog.get_by_text("Remote version",exact=False)).to_be_visible()
 dialog.get_by_role("button",name="Conserver mon brouillon",exact=True).click()
 expect(field).to_have_value("Local draft")
 assert page.request.get(url+"api/players/"+player).json()["first_name"]=="Remote version"
 print("PASS DEV06-06 Chromium conflict retains draft, no silent overwrite")
 browser.close()
