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
 expect(panel.get_by_text("Catalogue : human / male — Candidat — EXPÉRIMENTAL, sauvegarde non homologuée interdite",exact=True)).to_be_visible(timeout=30000)
 panel.get_by_text("JSON avancé",exact=True).click()
 editor=panel.get_by_label("Configuration du portrait",exact=True)
 saved=json.loads(editor.input_value())
 assert saved["identity"]["appearanceRevision"]==7
 def choose(label,value=None):
  control=panel.get_by_role("combobox",name=label,exact=True)
  expect(control).to_be_enabled(timeout=40000)
  options=control.locator("option").evaluate_all("(os)=>os.filter(o=>!o.disabled&&o.value!==''&&o.value!=='none'&&!o.selected).map(o=>o.value)")
  previous=editor.input_value()
  if value is None:
   assert options
   value=options[0]
  control.select_option(value)
  expect(editor).not_to_have_value(previous,timeout=40000)
  expect(panel.get_by_role("button",name="Régénérer",exact=True)).to_be_enabled(timeout=40000)
  return json.loads(editor.input_value())
 # Human native marks, exactly one, and explicit removal.
 current=choose("scar")
 assert len(current["markings"]["scars"])==1 and current["identity"]["appearanceRevision"]==8
 current=choose("tattoo")
 assert len(current["markings"]["tattoos"])==1 and current["identity"]["appearanceRevision"]==8
 current=choose("scar","none")
 assert current["markings"]["scars"]==[]
 # Native hair palette becomes applicable by selecting hair if needed.
 if current["components"].get("hair") is None:
  current=choose("hair")
 current=choose("hair_color")
 assert "hair_color" in current["palettes"]
 print("PASS P04-03 native palette and marks, revision against stored baseline")
 page.once("dialog",lambda d:d.accept())
 panel.get_by_role("button",name="Régénérer",exact=True).click()
 expect(panel.get_by_role("button",name="Régénérer",exact=True)).to_be_enabled(timeout=40000)
 regenerated=json.loads(editor.input_value())
 assert regenerated["identity"]["appearanceRevision"]==8
 print("PASS P04-06 regeneration against persisted revision seven")
 # Delay delivery of a genuine server render, not its composition.
 delayed=[]
 def hold(route):
  response=route.fetch()
  delayed.append((route,response))
 page.route("**/api/portrait-workshop/preview",hold)
 panel.get_by_role("button",name="Prévisualiser",exact=True).click()
 page.wait_for_timeout(200)
 assert delayed and delayed[0][1].ok
 # Changing context invalidates the response; no cancellation claim.
 panel.get_by_role("button",name="Identité",exact=True).click()
 try:
  delayed[0][0].fulfill(response=delayed[0][1])
 except Exception:
  # Aborted transport is also a valid invalidation; never a claimed stop of Pillow.
  pass
 page.unroute("**/api/portrait-workshop/preview")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 expect(panel.get_by_text("Aucun aperçu demandé",exact=True)).to_be_visible(timeout=40000)
 expect(panel.get_by_alt_text("Aperçu du brouillon",exact=True)).to_be_hidden()
 print("PASS P04-07 real delayed response invalidated by context exit")
 page.once("dialog",lambda d:d.accept())
 panel.get_by_role("button",name="Annuler",exact=True).click()
 panel.get_by_role("button",name="Retour aux joueurs",exact=True).click()
 # Respect the unchanged production workshop budget; no quota override.
 page.wait_for_timeout(61000)
 panel.get_by_role("button",name="+ Nouveau joueur",exact=True).click()
 panel.get_by_label("Sexe",exact=True).fill("male")
 # Race is a relation selector; navigate to its native group if necessary.
 race=panel.get_by_label("Race",exact=True)
 if not race.count():
  for tab in panel.locator(".players-tabs button").all():
   if tab.inner_text()=="Portrait":continue
   tab.click()
   if race.count():break
 race.select_option("human")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 panel.locator('input[name="portrait-mode"][value="procedural"]').click()
 expect(panel.get_by_role("button",name="Générer",exact=True)).to_be_enabled(timeout=40000)
 panel.get_by_role("button",name="Générer",exact=True).click()
 expect(panel.get_by_role("button",name="Prévisualiser",exact=True)).to_be_enabled(timeout=40000)
 panel.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(panel.get_by_text("Aperçu à jour",exact=True)).to_be_visible(timeout=40000)
 assert panel.get_by_alt_text("Aperçu du brouillon",exact=True).evaluate("(img)=>img.naturalWidth===256&&img.naturalHeight===256")
 assert not writes
 print("PASS P04-05 new unsaved player native preview")
 browser.close()
