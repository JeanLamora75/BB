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
 page.locator('input[name="portrait-mode"][value="procedural"]').click()
 page.get_by_role("dialog",name="Confirmer le changement de mode").get_by_role("button",name="Confirmer dans le brouillon").click()
 expect(panel.locator('input[name="portrait-mode"][value="procedural"]')).to_be_checked()
 expect(panel.get_by_text("Catalogue : human / male — Candidat — EXPÉRIMENTAL, sauvegarde non homologuée interdite",exact=True)).to_be_visible(timeout=30000)
 panel.get_by_role("button",name="Générer",exact=True).click()
 expect(panel.get_by_role("button",name="Régénérer",exact=True)).to_be_enabled(timeout=40000)
 panel.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(panel.get_by_text("Aperçu à jour",exact=True)).to_be_visible(timeout=40000)
 image=panel.get_by_alt_text("Aperçu du brouillon",exact=True)
 expect(image).to_be_visible()
 assert image.evaluate("(img)=>img.naturalWidth===256&&img.naturalHeight===256")
 panel.get_by_text("JSON avancé",exact=True).click()
 editor=panel.get_by_label("Configuration du portrait",exact=True)
 cfg=json.loads(editor.input_value())
 assert cfg["identity"]["appearanceRevision"]==1
 # Use a real native selector with two different nonempty choices.
 choices=panel.locator(".players-portrait-modes select")
 changed=False
 for control in choices.all():
  if not control.is_enabled():continue
  options=control.locator("option").evaluate_all("(os)=>os.filter(o=>!o.disabled&&o.value!==''&&o.value!=='none'&&!o.selected).map(o=>o.value)")
  if options:
   control.select_option(options[0])
   changed=True
   break
 assert changed
 expect(panel.get_by_text("Aperçu obsolète — ancienne image",exact=True)).to_be_visible(timeout=40000)
 newcfg=json.loads(editor.input_value())
 assert newcfg!=cfg and newcfg["identity"]["appearanceRevision"]==1
 editor.fill(json.dumps(newcfg))
 panel.get_by_role("button",name="Valider le JSON").click()
 expect(panel.get_by_text("Configuration validée dans le brouillon. Aucun joueur enregistré.",exact=True)).to_be_visible(timeout=40000)
 print("PASS P04-03 guided selection and positive native JSON validation")
 page.once("dialog",lambda dialog:dialog.accept())
 panel.get_by_role("button",name="Régénérer",exact=True).click()
 expect(panel.get_by_role("button",name="Régénérer",exact=True)).to_be_enabled(timeout=40000)
 assert json.loads(editor.input_value())["identity"]["appearanceRevision"]==1
 print("PASS P04-06 confirmed regeneration revision for new procedural source")
 expect(panel.get_by_text("Aperçu obsolète — ancienne image",exact=True)).to_be_visible()
 assert not writes
 print("PASS P04-07 stale image explicitly retained, no automatic persistence")
 browser.close()
