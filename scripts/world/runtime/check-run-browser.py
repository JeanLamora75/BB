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
    reports=[];startup=[];geometry=[];frames=[];cache_tests={}
    boot=json.loads((ROOT/'lab/world/assets/manifest.json').read_text())
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        # Cold HTTP body sizes, not ZIP sizes; separate isolated contexts and actual negotiated gzip.
        for w,h,dpr in [(360,640,1),(1280,720,1),(1280,720,2)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=dpr)
            page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000);page.wait_for_load_state('networkidle')
            raw=page.evaluate("""()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(e=>e.name.startsWith(location.origin+'/')).map(e=>({path:new URL(e.name).pathname,encodedBodySize:e.encodedBodySize,decodedBodySize:e.decodedBodySize,transferSize:e.transferSize}))""")
            totals={'code':0,'geometryManifest':0,'common':0,'world':0}
            for row in raw:
                path=row['path'];kind='world' if path.endswith('.webp') else 'geometryManifest' if path.endswith('/manifest.json') or path.endswith('/pilot.mjs') else 'code' if path.endswith(('.html','.mjs','.js','.css')) else 'common'
                totals[kind]+=row['encodedBodySize']
            asset=page.locator('#artwork img').get_attribute('data-asset');profile=boot['assets'][asset]['profile']
            assert len([r for r in raw if r['path'].endswith('.webp')])==1
            assert totals['world']==boot['assets'][asset]['bytes'],(totals,asset)
            limit=600000 if profile=='eco' else 900000
            budgets={'code':100000,'geometryManifest':150000,'common':50000,'world':300000 if profile=='eco' else 600000}
            box=page.locator('#map').bounding_box();visible=max(0,min(h,box['y']+box['height'])-max(0,box['y']))/box['height']
            startup.append({'viewport':[w,h],'dpr':dpr,'profile':profile,'encodedBodyBytes':totals,'totalEncodedBodyBytes':sum(totals.values()),'totalTransferBytes':sum(x['transferSize'] for x in raw),'budgets':budgets,'totalBudget':limit,'budgetPass':sum(totals.values())<=limit and all(totals[k]<=budgets[k] for k in budgets),'mapVisibleFractionAtStart':visible,'resources':raw})
            page.screenshot(path=str(v.output/f'{w}-dpr{dpr}-startup.png'),full_page=True)
            page.close()
        def geometry_check(page,rid):
            # Compare actual DOM image edges against actual SVG CTM applied to inverse raster matrix.
            asset=page.locator('#artwork img').first.get_attribute('data-asset')
            meta=boot['assets'][asset]
            err=page.evaluate("""a=>{const img=document.querySelector('#artwork img'), b=img.getBoundingClientRect(), m=document.querySelector('#geometry > g').getScreenCTM();const [s,,,t,e,f]=a.transform;const q=(x,y)=>new DOMPoint((x-e)/s,(y-f)/t).matrixTransform(m);const p=q(0,0),r=q(a.width,a.height);return Math.max(Math.abs(p.x-b.left),Math.abs(p.y-b.top),Math.abs(r.x-b.right),Math.abs(r.y-b.bottom))}""",meta)
            assert err<=.5,(rid,asset,err)
            targets=page.locator('.marker:not([hidden])').evaluate_all("(nodes)=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height,art:n.dataset.art==='true'}))")
            assert all(x['width']>=43.99 and x['height']>=43.99 for x in targets),targets
            return {'mapId':rid,'assetId':asset,'maxDomEdgeErrorCssPx':err,'visibleTargets':len(targets),'artisticTargets':sum(x['art'] for x in targets)}

        for w,h in [(360,640),(1280,720)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w==360)
            errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
            page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
            assert page.locator('#artwork img').count()==1 and page.locator('#markers .marker').count()==0
            geometry.append({'viewport':[w,h],**geometry_check(page,'R00')})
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
                geometry.append({'viewport':[w,h],**geometry_check(page,rid)})
                keys=page.locator('#panel-body [data-focus-key^="destination:"]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.focusKey)')
                if rid in ('R01','R10','R11','R12'):page.screenshot(path=str(v.output/f'{w}-{rid}.png'),full_page=True)
                for key in keys:
                    page.locator(f'[data-focus-key="{key}"]').click();consulted+=1
                    assert page.locator('#artwork img').first.get_attribute('data-asset').startswith('RUN-'+rid+'-'),(rid,key)
                    assert page.locator('#map.has-art').count()==1,(rid,key)
                    team=page.locator('#panel-body [data-focus-key^="team:"]').first
                    if team.count():
                        team.click();assert 'Défi simulé accepté' in page.locator('#panel-body').inner_text();challenges+=1
                        assert page.locator('#artwork img').first.get_attribute('data-asset').startswith('RUN-'+rid+'-'),(rid,key,'challenge')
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
        # Fit the whole decorative frame using the same camera as the SVG.
        for w,h in [(360,640),(1280,720)]:
            page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
            page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
            for profile in ('eco','standard','hd'):
                page.locator('#profile').select_option(profile)
                for i in range(13):
                    rid=f'R{i:02}'
                    if i:page.locator(f'[data-focus-key="region:{rid}"]').click()
                    page.locator('#frame').check()
                    page.locator('[data-camera="fit"]').click()
                    page.wait_for_function("""v=>document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+v[0]+'-'+v[1]+'-')""",arg=[rid,profile])
                    # The loader attaches all decoded images together; the first asset means the pair is ready.
                    box=page.locator('#map').bounding_box();m=boot['profiles'][profile]['maps'][rid]
                    a,b=boot['assets'][m['frameFund']],boot['assets'][m['frame']]
                    cap=boot['memory']['mobileNormalBytes'] if box['width']<=700 else boot['memory']['desktopTransitionBytes']
                    allowed=a['decodedRgbaBytes']+b['decodedRgbaBytes']<=cap
                    images=page.locator('#artwork img')
                    assert images.count()==(2 if allowed else 1),(rid,profile,w,allowed,images.count())
                    clip=0;err=0
                    if allowed:
                        assert images.nth(1).get_attribute('data-asset')==b['assetId']
                        clip=page.evaluate("""()=>{const f=document.querySelectorAll('#artwork img')[1].getBoundingClientRect(),m=document.querySelector('#artwork').getBoundingClientRect();return Math.max(0,m.left-f.left,m.top-f.top,f.right-m.right,f.bottom-m.bottom)}""")
                        assert clip<=.5,(rid,profile,w,clip)
                        err=geometry_check(page,rid)['maxDomEdgeErrorCssPx']
                        if rid in ('R00','R01','R05','R12') and profile=='standard':
                            page.screenshot(path=str(v.output/f'{w}-{rid}-frame-fit.png'),full_page=True)
                        page.locator('[data-camera="in"]').click();page.locator('[data-camera="fit"]').click()
                        clip2=page.evaluate("""()=>{const f=document.querySelectorAll('#artwork img')[1].getBoundingClientRect(),m=document.querySelector('#artwork').getBoundingClientRect();return Math.max(0,m.left-f.left,m.top-f.top,f.right-m.right,f.bottom-m.bottom)}""")
                        assert clip2<=.5,(rid,profile,w,clip2)
                    frames.append({'viewport':[w,h],'profile':profile,'mapId':rid,'frameAllowed':allowed,'images':images.count(),'maxClippingCssPx':clip,'maxDomEdgeErrorCssPx':err})
                    page.locator('#frame').uncheck()
                    page.wait_for_function("document.querySelectorAll('#artwork img').length===1")
                    if i:page.locator('#back').click();page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
            assert not errors,errors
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
        # Persistent cache is scoped to the exact approved catalogue, not Simulation Lab.
        context=browser.new_context(viewport={'width':360,'height':640})
        page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        page.evaluate("async()=>{const c=await caches.open('bb-lab-v1-world-test-sentinel');await c.put('/sentinel',new Response('untouched'))}")
        page.locator('[data-focus-key="region:R01"]').click()
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R01-')")
        warm=page.evaluate("bbWorldDiagnostics()")
        assert warm['persistentCache']['available'] and warm['persistentCache']['writes']>=6,warm
        page.locator('#back').click();page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
        page.reload();page.locator('#map.has-art').wait_for(timeout=20000)
        cold=page.evaluate("bbWorldDiagnostics()")
        assert cold['persistentCache']['hits']>=1 and cold['networkReads']==0,cold
        context.set_offline(True)
        page.locator('[data-focus-key="region:R01"]').click()
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R01-')")
        offline=page.evaluate("bbWorldDiagnostics()")
        assert offline['networkReads']==0 and offline['persistentCache']['hits']>=6,offline
        page.locator('#back').click();page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
        page.locator('[data-focus-key="region:R02"]').click();assert 'verrouillée' in page.locator('#status').inner_text()
        page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
        page.locator('[data-focus-key="region:R12"]').click()
        page.wait_for_function("document.querySelector('#status').textContent.includes('géométrie de secours')")
        missing=page.evaluate("bbWorldDiagnostics()")
        assert missing['active']==[] and missing['failures']>=1,missing
        context.set_offline(False);page.locator('#retry-art').click()
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R12-')")
        recovered=page.evaluate("bbWorldDiagnostics()")
        page.locator('#back').click();page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-')")
        # Corrupt the persisted world body while retaining the metadata; next session must verify and repair.
        page.evaluate("""async()=>{const c=await caches.open(bbWorldDiagnostics().persistentCache.namespace),keys=await c.keys();const k=keys.find(k=>k.url.endsWith('/R00-default.webp'));const old=await c.match(k);await c.put(k,new Response('corrupt',{headers:old.headers}))}""")
        page.reload();page.locator('#map.has-art').wait_for(timeout=20000)
        repaired=page.evaluate("bbWorldDiagnostics()")
        assert repaired['persistentCache']['invalid']>=1 and repaired['networkReads']>=1,repaired
        sentinel=page.evaluate("async()=>await (await (await caches.open('bb-lab-v1-world-test-sentinel')).match('/sentinel')).text()")
        assert sentinel=='untouched' and not errors,(sentinel,errors)
        cache_tests={'warm':warm,'newSession':cold,'offlineCachedRegion':offline,'offlineMissingRegion':missing,'recovered':recovered,'corruptionRepaired':repaired,'simulationNamespaceUntouched':True,'pageErrors':errors}
        context.close()
        # A decorative frame failure must never remove an otherwise available Eco map.
        context=browser.new_context(viewport={'width':360,'height':640})
        page=context.new_page();page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        page.locator('#profile').select_option('eco');page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-eco-')")
        blocked=[]
        def block_frame(route):
            blocked.append(route.request.url);route.abort()
        page.route('**/eco/frame/R00-*.webp',block_frame)
        page.locator('#frame').check()
        page.wait_for_function("document.querySelector('#status').textContent.includes('repli sans cadre')")
        assert len(blocked)==1 and page.locator('#artwork img').count()==1
        page.locator('[data-camera="in"]').click();page.locator('[data-camera="fit"]').click()
        assert len(blocked)==1
        cache_tests['frameFailureFallback']=page.evaluate("bbWorldDiagnostics()")
        context.close()
        # Real Cache Storage, with a deliberately reduced TEST budget. No production cap changes.
        context=browser.new_context(viewport={'width':360,'height':640})
        page=context.new_page();page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        pressure=page.evaluate("""async()=>{
          const base=new URL('/lab/world/assets/',location.origin);
          const {PersistentAssets,verifiedBlob,CACHE_NAME}=await import('/lab/world/asset-loader.mjs');
          const boot=await (await fetch(new URL('manifest.json',base))).json();
          await caches.delete(CACHE_NAME);
          const p=new PersistentAssets(base,boot);
          const a=boot.assets[boot.profiles.eco.maps.R00.fund],b=boot.assets[boot.profiles.eco.maps.R01.fund],c=boot.assets[boot.profiles.eco.maps.R02.fund];
          const [av,bv,cv]=await Promise.all([a,b,c].map(x=>verifiedBlob(base,x)));
          p.cap=a.bytes+Math.max(b.bytes,c.bytes);p.hard=p.cap;
          const pins=new Set([a.assetId]);
          await p.put(a,av,pins);await p.put(b,bv,pins);await p.put(c,cv,pins);
          const cache=await caches.open(CACHE_NAME),keys=(await cache.keys()).map(x=>x.url);
          const active=keys.includes(new URL(a.path,base).href),evicted=!keys.includes(new URL(b.path,base).href);
          const last=keys.includes(new URL(c.path,base).href);
          return {active,evicted,last,status:p.status(),testCap:p.cap,expectedBytes:a.bytes+c.bytes};
        }""")
        assert pressure['active'] and pressure['evicted'] and pressure['last'],pressure
        assert pressure['status']['bytes']==pressure['expectedBytes']<=pressure['testCap'] and pressure['status']['evictions']>=1,pressure
        cache_tests['reducedBudgetEviction']=pressure
        context.close()
        # Inject QuotaExceededError for persistent writes, without interfering with reads.
        context=browser.new_context(viewport={'width':360,'height':640})
        page=context.new_page()
        page.add_init_script("Cache.prototype.put=async function(){throw new DOMException('injected quota','QuotaExceededError')}")
        page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        page.locator('[data-focus-key="region:R01"]').click()
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R01-')")
        quota=page.evaluate("bbWorldDiagnostics()")
        assert quota['persistentCache']['errors']>=6 and quota['failures']==0 and quota['active'],quota
        cache_tests['quotaFailure']=quota
        context.close()
        # Hold a real R01 network request, then return and select another region.
        # Async route callback is driven via polling Playwright, not by arbitrary sleeps.
        context=browser.new_context(viewport={'width':360,'height':640})
        page=context.new_page();page.goto(url);page.locator('#map.has-art').wait_for(timeout=20000)
        page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
        held=[]
        def hold_region(route):held.append(route)
        page.route('**/eco/map/R01-*.webp',hold_region)
        page.locator('[data-focus-key="region:R01"]').click()
        for _ in range(100):
            if held:break
            page.wait_for_timeout(20)
        assert held,'R01 request did not start'
        page.locator('#back').click()
        page.locator('[data-focus-key="region:R12"]').click()
        for route in held:
            try:route.continue_()
            except Exception:pass # AbortController may have already cancelled the request.
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R12-')")
        rapid=page.evaluate("bbWorldDiagnostics()")
        assert rapid['cancellations']>=1 and rapid['active']==['RUN-R12-eco-map-default'],rapid
        cache_tests['obsoleteRequest']=rapid
        context.close()
        browser.close()
    (v.output/'evidence.json').write_text(json.dumps({'status':'pass','reports':reports,'startup':startup,'geometry':geometry,'frames':frames,'cacheTests':cache_tests,'scope':'HTTP real RUN smoke and cold encoded body budgets, not timing or tactile qualification'},indent=2))
    print(json.dumps(reports,indent=2))
finally:
    server.terminate();server.wait(timeout=10)
