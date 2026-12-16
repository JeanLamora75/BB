import sys
from playwright.sync_api import sync_playwright,expect
url,jpeg,stored=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("POST","PUT","PATCH","DELETE") and "/api/players" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name="DEV05 Fixture",exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 opener=panel.get_by_role("button",name="Sélectionner un portrait permanent",exact=True)
 opener.click()
 dialog=page.get_by_role("dialog",name="Sélectionner un portrait permanent")
 expect(dialog).to_be_visible()
 # Wait for the initial list to settle before changing filters.
 expect(dialog.get_by_text("Chargement…",exact=True)).to_be_hidden(timeout=40000)
 dialog.get_by_label("Rechercher un portrait",exact=True).fill(jpeg)
 choice=dialog.get_by_role("button",name="Choisir "+jpeg,exact=True)
 expect(choice).to_be_visible(timeout=40000)
 thumb=dialog.get_by_alt_text("Miniature "+jpeg,exact=True)
 expect(thumb).to_be_visible()
 page.wait_for_function("(name)=>Array.from(document.images).some(i=>i.alt===name&&i.naturalWidth===128&&i.naturalHeight===128)",arg="Miniature "+jpeg,timeout=40000)
 choice.click()
 retain=dialog.get_by_role("button",name="Retenir ce portrait",exact=True)
 expect(retain).to_be_disabled()
 dialog.get_by_role("button",name="Vérifier la ressource",exact=True).click()
 try:
  expect(retain).to_be_enabled(timeout=40000)
 except AssertionError:
  print("Selector diagnostic:",dialog.locator("[role=status]").inner_text(),flush=True)
  raise
 retain.click()
 expect(dialog).to_be_hidden()
 expect(panel.get_by_text("Référence retenue dans le brouillon, non enregistrée.",exact=True)).to_be_visible()
 panel.get_by_role("button",name="Prévisualiser le brouillon",exact=True).click()
 expect(panel.get_by_text("Aperçu à jour",exact=True)).to_be_visible(timeout=40000)
 image=panel.get_by_alt_text("Aperçu personnalisé du brouillon",exact=True)
 assert image.evaluate("(img)=>img.naturalWidth===256&&img.naturalHeight===256")
 opener.click()
 expect(dialog).to_be_visible()
 dialog.get_by_role("button",name="Annuler",exact=True).click()
 expect(dialog).to_be_hidden()
 expect(panel.get_by_text(jpeg+" — jpeg",exact=False)).to_be_visible()
 assert not writes
 print("PASS DEV06-05 Chromium search, lazy thumbnail, verify-before-retain, explicit preview and cancel")
 browser.close()
