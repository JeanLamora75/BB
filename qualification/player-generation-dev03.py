import sys,json
from playwright.sync_api import sync_playwright,expect
url=sys.argv[1]
def open_form(page):
 page.get_by_role("button",name="Générer des joueurs",exact=True).click()
 d=page.get_by_role("dialog",name="Générer des joueurs")
 expect(d.get_by_label("Race",exact=True)).to_have_value("human",timeout=30000)
 return d
def preview(d,n,ratio):
 d.get_by_label("Quantité",exact=True).fill(str(n))
 d.get_by_label("Pourcentage masculin",exact=True).fill(str(ratio))
 d.get_by_role("button",name="Prévisualiser",exact=True).click()
 expect(d.locator("tbody tr")).to_have_count(n,timeout=60000)
def report(page,n,m,f,p):
 d=page.get_by_role("dialog",name="Compte rendu de génération")
 expect(d).to_be_visible(timeout=60000)
 expect(d.locator("[data-generation-report] dd")).to_have_text([str(n),str(m),str(f),str(p)])
 d.get_by_role("button",name="Terminer",exact=True).click()
 expect(d).to_have_count(0)
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 d=open_form(page)
 preview(d,2,50)
 expect(page.locator("[data-generation-report]")).to_have_count(0)
 d.get_by_role("button",name="Confirmer le lot",exact=True).click()
 report(page,2,1,1,2)
 print("PASS CA50-P01 confirmed mixed report in Chromium")
 d=open_form(page)
 preview(d,1,100)
 d.get_by_role("button",name="Annuler",exact=True).click()
 expect(page.locator("[data-generation-report]")).to_have_count(0)
 print("PASS CA50-P02 cancelled preview has no final report")
 browser.close()
