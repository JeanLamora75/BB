"""Browser smoke test of the extracted test ZIP, not the source tree."""
import argparse,json,subprocess,tempfile,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('--package',type=Path,required=True);v=a.parse_args()
with tempfile.TemporaryDirectory(prefix='World Lab test ') as d:
    with zipfile.ZipFile(v.package/'BB-World-Lab-PC-D93-R3.zip') as z:z.extractall(d)
    root=Path(d)
    s=subprocess.Popen(['node','scripts/world/runtime/serve-pc.mjs','0'],cwd=root,stdout=subprocess.PIPE,text=True)
    try:
        line=s.stdout.readline().strip();assert line.startswith('BB Lab : '),line
        url=line.split(' : ',1)[1]
        with sync_playwright() as p:
            b=p.chromium.launch(headless=True);page=b.new_page(viewport={'width':1280,'height':720})
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url);assert page.url==url+'/lab/world/index.html',page.url
            page.locator('#map.has-art').wait_for(timeout=20000)
            assert page.locator('#artwork img').count()==1
            page.locator('[data-focus-key="region:R01"]').click()
            page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R01-')")
            assert page.locator('#panel-body [data-focus-key^="destination:"]').count()==6
            before=page.evaluate("bbWorldDiagnostics()")
            regional=page.locator('#artwork img').first.get_attribute('data-asset')
            assert regional.startswith('RUN-R01-')
            page.locator('#panel-body [data-focus-key^="destination:"]').first.click()
            assert page.locator('#map.has-art').count()==1
            assert page.locator('#artwork img').first.get_attribute('data-asset')==regional
            page.locator('#panel-body [data-focus-key^="team:"]').first.click()
            assert 'Défi simulé accepté' in page.locator('#panel-body').inner_text()
            assert page.locator('#map.has-art').count()==1
            assert page.locator('#artwork img').first.get_attribute('data-asset')==regional
            after=page.evaluate("bbWorldDiagnostics()")
            assert before['networkReads']==after['networkReads'] and before['commits']==after['commits'],(before,after)
            page.locator('#back').click();page.locator('#back').click();page.locator('#back').click()
            page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
            page.locator('#profile').select_option('standard')
            page.locator('#frame').check();page.wait_for_function("document.querySelectorAll('#artwork img').length===2")
            clip=page.evaluate("""()=>{const f=document.querySelectorAll('#artwork img')[1].getBoundingClientRect(),m=document.querySelector('#artwork').getBoundingClientRect();return Math.max(0,m.left-f.left,m.top-f.top,f.right-m.right,f.bottom-m.bottom)}""")
            assert clip<=.5,clip
            page.locator('#frame').uncheck();page.wait_for_function("document.querySelectorAll('#artwork img').length===1")
            page.reload();page.locator('#map.has-art').wait_for(timeout=20000)
            d=page.evaluate("bbWorldDiagnostics()")
            assert d['persistentCache']['available'] and d['persistentCache']['hits']>=1 and d['networkReads']==0,d
            assert not errors,errors
            page.screenshot(path=str(v.package/'pc-test-screenshot.png'),full_page=True)
            b.close()
        (v.package/'smoke-evidence.json').write_text(json.dumps({'status':'pass','scope':'extracted ZIP, HTTP Chromium on Ubuntu runner, Node 22; not Windows launcher execution','errors':errors,'regionalFundRetained':True,'unnecessaryNetworkReads':after['networkReads']-before['networkReads'],'unnecessaryCommits':after['commits']-before['commits'],'frameClippingCssPx':clip,'persistentHitsAfterReload':d['persistentCache']['hits']},indent=2))
    finally:s.terminate();s.wait(timeout=10)
