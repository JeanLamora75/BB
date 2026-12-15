import sys, io, base64, hashlib
from PIL import Image
from playwright.sync_api import sync_playwright, expect
url, player_id=sys.argv[1:]
endpoint=f"/api/v1/players/{player_id}/portrait"
with sync_playwright() as pw:
 browser=pw.chromium.launch()
 page=browser.new_page(viewport={"width":1600,"height":1000})
 writes=[]
 page.on("request",lambda r:writes.append(r.url) if r.method in ("POST","PUT","PATCH","DELETE") and "/api/players" in r.url else None)
 page.goto(url)
 expect(page.locator("#overview")).to_be_visible(timeout=30000)
 def match(size):
  return lambda r: endpoint+"?size="+str(size)+"&format=png" in r.url
 def validate(response,size):
  assert response.status==200,(response.status,response.url)
  assert response.headers["x-bb-portrait-resolved"]=="custom",response.headers
  assert response.headers["x-bb-portrait-status"]=="ready"
  assert response.request.headers.get("x-bb-token"),"Native session header missing"
  # Read binary bytes independently of Chromium's DevTools response-body representation.
  # Keep the actual browser response as the authoritative session and ETag observation.
  token=response.request.headers["x-bb-token"]
  binary=page.request.get(response.url,headers={"x-bb-token":token,"cache-control":"no-cache"})
  assert binary.status==200,(binary.status,response.url)
  assert binary.headers["content-type"]=="image/png"
  assert binary.headers["etag"]==response.headers["etag"],"Browser and independent HTTP response differ"
  data=binary.body()
  assert data.startswith(b"\x89PNG\r\n\x1a\n"),f"Unexpected binary signature; length={len(data)}"
  with Image.open(io.BytesIO(data)) as im:
   assert im.size==(size,size) and im.format=="PNG"
   im.load()
  assert response.headers["etag"]=='"'+hashlib.sha256(data).hexdigest()+'"'
  return data
 def same_pixels(locator,data):
  assert locator.evaluate("""async(img,b64)=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const expected=await createImageBitmap(new Blob([bytes],{type:'image/png'}));const canvas=document.createElement('canvas');canvas.width=expected.width;canvas.height=expected.height;const ctx=canvas.getContext('2d');ctx.drawImage(expected,0,0);const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);const b=ctx.getImageData(0,0,canvas.width,canvas.height).data;expected.close();return img.naturalWidth===canvas.width&&img.naturalHeight===canvas.height&&a.every((v,i)=>v===b[i])}""",base64.b64encode(data).decode())
 with page.expect_response(match(128),timeout=30000) as mini:
  page.locator("#playersOpen").click()
 panel=page.locator("#playerArea")
 row=panel.locator("tr").filter(has_text="POR06 Native")
 expect(row.get_by_text("Portrait personnalisé disponible")).to_be_visible(timeout=30000)
 same_pixels(row.locator("img"),validate(mini.value,128))
 expect(panel.locator("tr").filter(has_text="POR06 Neutral").get_by_text("Substitut neutre N01")).to_be_visible(timeout=30000)
 print("PASS R08 native Studio, native session, real endpoint PNG128 and N01")
 with page.expect_response(match(256),timeout=30000) as current:
  panel.get_by_role("button",name="POR06 Native",exact=True).click()
 avatar=panel.locator(".players-avatar.large img")
 expect(avatar).to_be_visible(timeout=30000)
 before=validate(current.value,256)
 same_pixels(avatar,before)
 panel.get_by_role("button",name="Modifier",exact=True).click()
 panel.get_by_role("button",name="Portrait",exact=True).click()
 panel.get_by_label("Chemin du portrait",exact=True).fill("assets/portraits/never-persisted.png")
 panel.get_by_role("button",name="Identité",exact=True).click()
 expect(avatar).to_be_visible(timeout=30000)
 same_pixels(avatar,before)
 assert not writes,writes
 print("PASS R09 persisted portrait pixels unchanged despite divergent unsaved path")
 b=panel.get_by_role("button",name="Agrandir le portrait")
 with page.expect_response(match(512),timeout=30000) as full:
  b.focus();b.press("Enter")
 dialog=page.get_by_role("dialog",name="Portrait agrandi")
 expect(dialog).to_be_visible(timeout=30000)
 same_pixels(dialog.locator("img"),validate(full.value,512))
 print("PASS R10 real PNG512 endpoint and displayed pixels")
 close=dialog.get_by_role("button",name="Fermer")
 expect(close).to_be_focused()
 for key in ["Tab","Tab","Shift+Tab","Shift+Tab"]:
  page.keyboard.press(key)
  assert dialog.evaluate("(d)=>d.contains(document.activeElement) || document.activeElement===document.body"),"Focus escaped modal to background"
  # Native Chromium may pass through browser chrome; the next tab must return to the modal.
  if page.evaluate("()=>document.activeElement===document.body"):
   page.keyboard.press(key)
   expect(close).to_be_focused()
 page.keyboard.press("Escape")
 expect(dialog).to_have_count(0)
 expect(b).to_be_focused()
 assert not writes,writes
 print("PASS R11 forward/reverse tab confinement, Escape and focus restoration")
 browser.close()
