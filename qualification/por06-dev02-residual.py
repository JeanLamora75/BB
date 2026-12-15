import sys
from playwright.sync_api import sync_playwright,expect
url,a,b,c,d=sys.argv[1:]
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("PUT","POST","PATCH","DELETE") and "/api/players" in r.url else None)
 # Hold completed real HTTP responses at the browser transport boundary, deliberately
 # ignoring cancellation for this endpoint only. This exercises the editor's stale
 # context guard rather than relying on AbortController alone.
 page.add_init_script("""(() => {
 const original=window.fetch.bind(window);
 window.historyHold=false; window.historyPending=[]; window.historyReleaseCount=0;
 window.fetch=async (input,opts)=>{
  if(!String(input).includes('/portrait-history?')||!window.historyHold)return original(input,opts);
  const response=await original(input,{...opts,signal:undefined});
  return new Promise(resolve=>{window.historyPending.push(()=>{window.historyReleaseCount++;resolve(response)});document.documentElement.setAttribute('data-qr13-pending',String(window.historyPending.length));});
 };
 window.releaseHistory=()=>{for(const release of window.historyPending.splice(0))release();document.documentElement.setAttribute('data-qr13-pending','0')};
 })()""")
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 def open_player(name,edit=True):
  panel.get_by_role("button",name=name,exact=True).click()
  if edit:panel.get_by_role("button",name="Modifier",exact=True).click()
  panel.get_by_role("button",name="Portrait",exact=True).click()
 def verify():
  panel.get_by_role("button",name="Vérifier les sources historiques").click()
 def hold():
  page.evaluate("window.historyHold=true")
  verify()
  expect(page.locator("html")).to_have_attribute("data-qr13-pending","1")
 def release():
  page.evaluate("window.historyHold=false;window.releaseHistory()")
  page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
 def unknown():
  expect(panel.get_by_text("Présente — validité non vérifiée",exact=True)).to_have_count(2)
 def leave(edit=True):
  if edit:panel.get_by_role("button",name="Annuler",exact=True).click()
  panel.get_by_role("button",name="Retour aux joueurs",exact=True).click()
 open_player("Residual A")
 hold()
 panel.get_by_role("button",name="Identité",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 release()
 unknown()
 assert panel.locator('input[name="portrait-mode"]:checked').count()==0
 print("PASS QR13-03 late response after tab navigation ignored")
 hold()
 leave()
 open_player("Residual B")
 release()
 unknown()
 print("PASS QR13-04 late response after player change ignored")
 # Error responses are controlled at transport only, not a production policy bypass.
 panel.get_by_role("button",name="Identité",exact=True).click()
 first=panel.get_by_label("Prénom",exact=False).first
 first.fill("Unsaved diagnostic draft")
 panel.get_by_role("button",name="Portrait",exact=True).click()
 for status,label in [(403,"Diagnostic non autorisé"),(503,"Diagnostic indisponible")]:
  def fail(route,code=status):route.fulfill(status=code,json={"error":"INTERNAL_SENTINEL_DO_NOT_DISPLAY"})
  page.route("**/portrait-history?**",fail)
  verify()
  expect(panel.get_by_text(label,exact=True)).to_be_visible()
  unknown()
  assert panel.get_by_text("INTERNAL_SENTINEL_DO_NOT_DISPLAY",exact=False).count()==0
  page.unroute("**/portrait-history?**",fail)
  panel.get_by_role("button",name="Identité",exact=True).click()
  expect(first).to_have_value("Unsaved diagnostic draft")
  panel.get_by_role("button",name="Portrait",exact=True).click()
 print("PASS QR13-07 error/refusal preserves draft and suppresses technical detail")
 verify()
 expect(panel.get_by_text("Catalogue non homologué",exact=True)).to_be_visible()
 expect(panel.get_by_text("Ressource historique indisponible",exact=True)).to_be_visible()
 page.once("dialog",lambda dialog:dialog.accept())
 leave()
 open_player("Residual C")
 verify()
 expect(panel.get_by_text("Ressource historique indisponible",exact=True)).to_be_visible()
 expect(panel.get_by_text("Ressource non autorisée",exact=True)).to_be_visible()
 assert not writes
 print("PASS QR13-08 remaining native diagnostic labels")
 browser.close()
