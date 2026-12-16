import sys
from playwright.sync_api import sync_playwright,expect
url,player,absent,stored=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r) if r.method in ("PUT","POST","PATCH","DELETE") and "/api/players" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 # Both fixtures share a name; distinguish them by their exact persisted row identity via response order.
 with page.expect_response(lambda r:r.url.endswith("/api/players/"+player) or r.url.endswith("/api/players/"+absent)) as opened:
  panel.get_by_role("button",name="DEV02 Fixture",exact=True).first.click()
 if opened.value.url.endswith(absent):
  panel.get_by_role("button",name="Retour aux joueurs").click()
  panel.get_by_role("button",name="DEV02 Fixture",exact=True).nth(1).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 expect(panel.get_by_text("Deux sources historiques présentes. Aucune priorité automatique.")).to_be_visible()
 expect(panel.get_by_text("Présente — validité non vérifiée",exact=True)).to_have_count(2)
 assert panel.locator('input[name="portrait-mode"]:checked').count()==0
 radio=panel.locator('input[name="portrait-mode"][value="custom"]')
 radio.click()
 dialog=page.get_by_role("dialog",name="Confirmer le changement de mode")
 expect(dialog).to_be_visible()
 page.keyboard.press("Escape")
 expect(dialog).to_have_count(0)
 assert panel.locator('input[name="portrait-mode"]:checked').count()==0
 assert not writes
 radio.click()
 dialog.get_by_role("button",name="Confirmer dans le brouillon").click()
 expect(radio).to_be_checked()
 expect(panel.get_by_text("Mode enregistré : Ambigu historique",exact=True)).to_be_visible()
 expect(panel.get_by_label("Chemin du portrait",exact=True)).to_have_value(stored)
 assert not writes
 with page.expect_response(lambda r:r.url.endswith("/api/players/"+player) and r.request.method=="PUT") as saved:
  panel.get_by_role("button",name="Enregistrer",exact=True).click()
 assert saved.value.status==200,saved.value.text()
 assert len(writes)==1
 expect(panel.get_by_text("Mode enregistré : Personnalisé",exact=True)).to_be_visible()
 print("PASS E2E native ambiguous confirmation, cancellation, single explicit save and server mode")
 browser.close()
