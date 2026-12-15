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
 # Delay delivery of a genuine server render, not its composition.
 delayed=[]
 def hold(route):
  response=route.fetch()
  delayed.append((route,response))
 page.route("**/api/portrait-workshop/preview",hold)
 panel.get_by_role("button",name="Prévisualiser",exact=True).click()
 # Pump Playwright events until the actual native response is available.
 import time
 deadline=time.monotonic()+35
 while not delayed and time.monotonic()<deadline:
  page.wait_for_timeout(100)
 assert delayed, 'Native preview did not complete within deadline'
 assert delayed[0][1].ok, delayed[0][1].text()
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
 panel.get_by_role("button",name="Annuler",exact=True).click()
 panel.get_by_role("button",name="Retour aux joueurs",exact=True).click()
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
