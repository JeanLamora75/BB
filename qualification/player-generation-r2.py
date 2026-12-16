import sys
from playwright.sync_api import sync_playwright,expect
url=sys.argv[1]
def open_form(page):
 page.get_by_role("button",name="Générer des joueurs",exact=True).click()
 d=page.get_by_role("dialog",name="Générer des joueurs")
 expect(d.get_by_label("Race",exact=True)).to_have_value("human",timeout=30000)
 return d
def preview(d,n,ratio,eligible):
 d.get_by_label("Quantité",exact=True).fill(str(n))
 d.get_by_label("Pourcentage masculin",exact=True).fill(str(ratio))
 d.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(d.get_by_text(f"{n} demandés — {eligible} admissibles — {n-eligible} écartés. Aucun enregistrement préalable.",exact=True)).to_be_visible(timeout=120000)
 expect(d.locator("tbody tr")).to_have_count(eligible)
def report(page,values):
 d=page.get_by_role("dialog",name="Compte rendu de génération")
 expect(d).to_be_visible(timeout=120000)
 expect(d.locator("[data-generation-report] dd")).to_have_text([str(v) for v in values])
 d.get_by_role("button",name="Terminer",exact=True).click()
 expect(d).to_have_count(0)
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 d=open_form(page)
 preview(d,2,50,1)
 expect(d.locator("tbody tr td").last).to_contain_text("Portrait composé et vérifié")
 expect(page.locator("[data-generation-report]")).to_have_count(0)
 d.get_by_role("button",name="Confirmer le lot",exact=True).click()
 report(page,[1,2,1,1,1,0,1])
 d=open_form(page)
 preview(d,1,100,1)
 d.get_by_role("button",name="Annuler",exact=True).click()
 expect(page.locator("[data-generation-report]")).to_have_count(0)
 d=open_form(page)
 preview(d,1,0,0)
 d.get_by_role("button",name="Confirmer le lot",exact=True).click()
 report(page,[0,1,0,1,0,0,1])
 browser.close()
