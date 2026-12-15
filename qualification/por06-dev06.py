import sys
from playwright.sync_api import sync_playwright,expect
url,name,player=sys.argv[1:]
endpoint=url+"api/players/"+player
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 panel.get_by_role("button",name=name,exact=True).click()
 panel.get_by_role("button",name="Modifier",exact=True).click()
 field=panel.get_by_label("Prénom",exact=True)
 field.fill("Confirmed save")
 writes=[]
 held=[]
 def intercept(route):
  if route.request.method!="PUT":
   route.continue_()
   return
  writes.append(route.request.post_data_json)
  held.append(route)
 page.route(endpoint,intercept)
 save=panel.get_by_role("button",name="Enregistrer",exact=True)
 save.click()
 expect(panel.get_by_text("Enregistrement en cours…",exact=True)).to_be_visible()
 expect(field).to_be_disabled()
 expect(save).to_be_disabled()
 expect(panel.get_by_role("button",name="Portrait",exact=True)).to_be_disabled()
 expect(panel.get_by_role("button",name="Annuler",exact=True)).to_be_disabled()
 assert len(held)==1
 assert page.request.get(endpoint).json()["first_name"]==name
 held.pop().continue_()
 expect(panel.get_by_text("Joueur enregistré.",exact=True)).to_be_visible(timeout=30000)
 assert page.request.get(endpoint).json()["first_name"]=="Confirmed save"
 print("PASS DEV06-06 isolated submitted state and confirmed save")
 panel.get_by_role("button",name="Modifier",exact=True).click()
 field=panel.get_by_label("Prénom",exact=True)
 field.fill("Interrupted save")
 save=panel.get_by_role("button",name="Enregistrer",exact=True)
 save.click()
 expect(panel.get_by_text("Enregistrement en cours…",exact=True)).to_be_visible()
 assert len(held)==1
 # Execute the real write but deliberately lose the response to the browser.
 route=held.pop()
 result=route.fetch()
 assert result.ok
 route.abort("failed")
 expect(panel.get_by_text("Résultat d’enregistrement indéterminé.",exact=False)).to_be_visible(timeout=30000)
 expect(save).to_be_disabled()
 expect(field).to_have_value("Interrupted save")
 assert len(writes)==2
 assert page.request.get(endpoint).json()["first_name"]=="Interrupted save"
 panel.get_by_role("button",name="Consulter l’état enregistré",exact=True).click()
 dialog=page.get_by_role("dialog",name="Résultat à vérifier")
 expect(dialog).to_be_visible()
 expect(dialog.get_by_text("La lecture ne prouve pas à elle seule que la demande a été appliquée.",exact=True)).to_be_visible()
 dialog.get_by_role("button",name="Conserver mon brouillon",exact=True).click()
 expect(save).to_be_disabled()
 assert len(writes)==2
 panel.get_by_role("button",name="Consulter l’état enregistré",exact=True).click()
 page.once("dialog",lambda d:d.accept())
 dialog.get_by_role("button",name="Abandonner mon brouillon et recharger",exact=True).click()
 expect(panel.get_by_role("button",name="Modifier",exact=True)).to_be_visible()
 assert len(writes)==2
 print("PASS DEV06-06 committed response lost, no retry, read-only reconciliation and explicit reload")
 browser.close()
