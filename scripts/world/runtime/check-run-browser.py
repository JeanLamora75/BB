"""HTTP/Chromium smoke on the true RUN package and WL02; not performance certification."""
import argparse,json,subprocess,time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
a=argparse.ArgumentParser();a.add_argument('--output',type=Path,required=True);v=a.parse_args();v.output.mkdir(parents=True,exist_ok=True)
server=subprocess.Popen(['node','scripts/bb-lab-server.mjs','0'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
try:
    line=server.stdout.readline().strip();assert line.startswith('BB Lab : '),line
    url=line.split(' : ',1)[1]+'/lab/world/index.html'
    reports=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        for w,h in [(360,640),(1280,720)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w==360)
            errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
            page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
            assert page.locator('#artwork img').count()==1 and page.locator('#markers .marker').count()==0
            initial=[x for x in requests if x.endswith('.webp')]
            assert len(initial)==1 and '/R00-default.webp' in initial[0],initial
            page.screenshot(path=str(v.output/f'{w}-world.png'),full_page=True)
            page.locator('[data-focus-key="region:R02"]').click();assert 'verrouillée' in page.locator('#status').inner_text()
            page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
            consulted=challenges=0
            for i in range(1,13):
                rid=f'R{i:02}'
                page.locator(f'[data-focus-key="region:{rid}"]').click()
                page.wait_for_function("(rid)=>document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-')",arg=rid)
                assert page.locator('#artwork img').count()==1
                keys=page.locator('#panel-body [data-focus-key^="destination:"]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.focusKey)')
                if rid in ('R01','R10','R11','R12'):page.screenshot(path=str(v.output/f'{w}-{rid}.png'),full_page=True)
                for key in keys:
                    page.locator(f'[data-focus-key="{key}"]').click();consulted+=1
                    team=page.locator('#panel-body [data-focus-key^="team:"]').first
                    if team.count():
                        team.click();assert 'Défi simulé accepté' in page.locator('#panel-body').inner_text();challenges+=1
                        page.locator('#back').click()
                    page.locator('#back').click()
                page.locator('#back').click();page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
            assert consulted==50 and challenges==50,(consulted,challenges)
            page.locator('#profile').select_option('standard');page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.includes('-standard-')")
            page.locator('#frame').check();page.wait_for_function("document.querySelectorAll('#artwork img').length===2")
            page.screenshot(path=str(v.output/f'{w}-world-frame.png'),full_page=True)
            page.locator('#frame').uncheck();page.wait_for_function("document.querySelectorAll('#artwork img').length===1")
            assert not errors,errors
            reports.append({'viewport':[w,h],'consulted':consulted,'challenges':challenges,'startupWebpRequests':initial,'pageErrors':errors})
            page.close()
        # A failed Standard fetch must not be repeated on camera-only redraws.
        page=browser.new_page(viewport={'width':360,'height':640},device_scale_factor=1)
        failures=[]
        def block_standard(route):
            failures.append(route.request.url);route.abort()
        page.route('**/standard/map/R00-default.webp',block_standard)
        page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        page.locator('#profile').select_option('standard')
        page.wait_for_function("document.querySelector('#status').textContent.includes('repli Économique')")
        assert len(failures)==1,failures
        page.locator('[data-camera="in"]').click();page.locator('[data-camera="fit"]').click()
        assert len(failures)==1,failures
        assert page.locator('#artwork img').get_attribute('data-asset').startswith('RUN-R00-eco-')
        page.close()
        browser.close()
    (v.output/'evidence.json').write_text(json.dumps({'status':'pass','reports':reports,'scope':'HTTP real RUN smoke, not timing or tactile qualification'},indent=2))
    print(json.dumps(reports,indent=2))
finally:
    server.terminate();server.wait(timeout=10)
