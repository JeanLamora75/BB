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
 panel.get_by_role("button",name="DEV02 Fixture",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 expect(panel.get_by_text("Catalogue : human / male — Candidat — génération de production interdite",exact=True)).to_be_visible(timeout=30000)
 expect(panel.get_by_role("button",name="Régénérer",exact=True)).to_be_disabled()
 controls=panel.locator(".players-portrait-modes select")
 assert controls.count()>0
 for control in controls.all():expect(control).to_be_disabled()
 assert panel.get_by_text("skin — obligatoire",exact=True).count()==1
 panel.get_by_text("JSON avancé",exact=True).click()
 editor=panel.get_by_label("Configuration du portrait",exact=True)
 original=editor.input_value()
 editor.fill('{"invalid":')
 panel.get_by_role("button",name="Valider le JSON").click()
 expect(panel.get_by_text("JSON invalide ; configuration conservée.",exact=True)).to_be_visible()
 panel.get_by_role("button",name="Identité",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 panel.get_by_text("JSON avancé",exact=True).click()
 expect(editor).to_have_value('{"invalid":')
 panel.get_by_role("button",name="Enregistrer",exact=True).click()
 expect(panel.get_by_text("Validez ou annulez le texte JSON avant enregistrement.",exact=True)).to_be_visible()
 panel.get_by_text("JSON avancé",exact=True).click()
 panel.get_by_role("button",name="Annuler les modifications JSON").click()
 expect(editor).to_have_value(original)
 assert not writes
 print("PASS DEV03 candidate guided restrictions and unsaved JSON retained across tabs")
 browser.close()
