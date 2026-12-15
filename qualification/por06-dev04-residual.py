import sys,json
from playwright.sync_api import sync_playwright,expect
url,player=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("PUT","POST","PATCH","DELETE") and "/api/players" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="+ Nouveau joueur",exact=True).click()
 panel.get_by_label("Sexe",exact=True).fill("male")
 # Race is a relation selector; navigate to its native group if necessary.
 race=panel.get_by_label("Race",exact=True)
 if not race.count():
  panel.get_by_role("button",name="Profil sportif",exact=True).click()
 race.select_option("human")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 panel.locator('input[name="portrait-mode"][value="procedural"]').click()
 expect(panel.get_by_text("Catalogue : human / male — Candidat — EXPÉRIMENTAL, sauvegarde non homologuée interdite",exact=True)).to_be_visible(timeout=40000)
 expect(panel.get_by_role("button",name="Générer",exact=True)).to_be_enabled(timeout=40000)
 panel.get_by_role("button",name="Générer",exact=True).click()
 expect(panel.get_by_role("button",name="Prévisualiser",exact=True)).to_be_enabled(timeout=40000)
 panel.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(panel.get_by_text("Aperçu à jour",exact=True)).to_be_visible(timeout=40000)
 assert panel.get_by_alt_text("Aperçu du brouillon",exact=True).evaluate("(img)=>img.naturalWidth===256&&img.naturalHeight===256")
 assert not writes
 print("PASS P04-05 new unsaved player native preview")
 browser.close()
