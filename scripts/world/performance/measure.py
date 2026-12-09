"""Exploratory Q27-Q31 on the real 50-destination corpus, using Chromium/CDP.
No physical-device or GPU-memory certification. Record raw observations even on target misses."""
import argparse, json, math, os, platform, statistics, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
REGIONS=[f'R{i:02}' for i in range(1,13)]
PRIORITY=['R01','R05','R06','R10','R11']
PARSER=argparse.ArgumentParser()
PARSER.add_argument('--device',choices=['mobile','desktop'],required=True)
PARSER.add_argument('--output',type=Path,required=True)
ARGS=PARSER.parse_args()
OUT=ARGS.output
OUT.mkdir(parents=True,exist_ok=True)
W,H,DPR=(360,640,2) if ARGS.device=='mobile' else (1280,720,2)
CAP=24*1024**2 if ARGS.device=='mobile' else 96*1024**2
BOOT=json.loads((ROOT/'lab/world/assets/manifest.json').read_text())
# Fixed experimental protocol before measurement. CDP latency is added request latency,
# not a measurement of actual round-trip latency. Uplink set symmetrically for reproducibility.
NET02={'offline':False,'latency':80,'downloadThroughput':1250000,'uploadThroughput':1250000,'connectionType':'other'}
NET01={'offline':False,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1,'connectionType':'none'}
INIT="""(()=>{
  performance.setResourceTimingBufferSize(2048);
  window.__bbPerf={intent:null,feedback:null};
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-focus-key]'))window.__bbPerf={intent:performance.now(),feedback:null};
  },true);
  const observe=()=>{
    const s=document.querySelector('#status');if(!s)return;
    new MutationObserver(()=>{
      const sample=window.__bbPerf;
      if(sample.intent!==null&&sample.feedback===null&&s.textContent.startsWith('Chargement ')){
        requestAnimationFrame(()=>{if(window.__bbPerf===sample&&sample.feedback===null)sample.feedback=performance.now()-sample.intent});
      }
    }).observe(s,{childList:true,subtree:true,characterData:true});
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observe,{once:true});else observe();
})();"""
def summary(values,limit=None):
    if not values:return {'n':0,'status':'not-measured'}
    a=sorted(values);p95=a[math.ceil(.95*len(a))-1]
    result={'n':len(a),'median':statistics.median(a),'p95':p95,'max':max(a),'min':min(a)}
    if limit is not None:result.update(limit=limit,passes=p95<=limit)
    return result
def save(report):
    (OUT/'evidence.json').write_text(json.dumps(report,indent=2,allow_nan=False),encoding='utf-8')
def metrics(cdp):
    return {x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
def state(page):
    return page.evaluate("""()=>({diagnostic:bbWorldDiagnostics(),nodes:document.getElementsByTagName('*').length,
      images:document.querySelectorAll('#artwork img').length,markers:document.querySelectorAll('#markers .marker').length,
      asset:document.querySelector('#artwork img')?.dataset.asset??null,ready:document.querySelector('#map').classList.contains('has-art')})""")
def snapshot(page,cdp,elapsed):
    s=state(page);m=metrics(cdp);dom=cdp.send('Memory.getDOMCounters')
    return {'elapsedSeconds':elapsed,**s,'jsHeapUsedBytes':m.get('JSHeapUsedSize'),'jsHeapTotalBytes':m.get('JSHeapTotalSize'),'domNodesCDP':dom.get('nodes'),'listenersCDP':dom.get('jsEventListeners'),'documentsCDP':dom.get('documents')}
def gc_checkpoint(page,cdp,elapsed):
    cdp.send('HeapProfiler.collectGarbage')
    page.wait_for_timeout(60)
    cdp.send('HeapProfiler.collectGarbage')
    return snapshot(page,cdp,elapsed)
def paint(page):
    return page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()))))")
def wait_map(page,rid):
    page.wait_for_function("""rid=>document.querySelector('#map.has-art')&&
      document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-')&&
      document.querySelector('#status')?.textContent?.startsWith('RUN '+rid+' ')""",arg=rid,timeout=30000)
    return paint(page)
def open_page(browser,url,net,errors):
    context=browser.new_context(viewport={'width':W,'height':H},device_scale_factor=DPR,has_touch=ARGS.device=='mobile',service_workers='block')
    context.add_init_script(INIT)
    page=context.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    cdp=context.new_cdp_session(page)
    cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
    cdp.send('Network.emulateNetworkConditions',net);cdp.send('Performance.enable');cdp.send('HeapProfiler.enable')
    page.goto(url,wait_until='domcontentloaded',timeout=30000)
    t=wait_map(page,'R00')
    assert page.evaluate("typeof window.__bbPerf==='object'"),'Timing probe not initialized'
    # Both the map and at least one selectable list entry must be ready.
    assert page.locator('[data-focus-key="region:R01"]').is_enabled()
    return context,page,cdp,t
def scenario(page):
    page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
    page.locator('#profile').select_option('standard');wait_map(page,'R00')
    assert '-standard-' in state(page)['asset']
def resources(page):
    return page.evaluate("""()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
      .filter(x=>x.name.startsWith(location.origin+'/')).map(x=>({path:new URL(x.name).pathname,startTime:x.startTime,duration:x.duration,
      responseEnd:x.responseEnd,encodedBodySize:x.encodedBodySize,transferSize:x.transferSize}))""")
def transition(page,rid):
    page.evaluate("performance.clearResourceTimings()")
    before=page.evaluate("bbWorldDiagnostics()")
    page.locator(f'[data-focus-key="region:{rid}"]').click()
    end=wait_map(page,rid)
    assert page.locator('#back').is_enabled()
    stamp=page.evaluate("window.__bbPerf")
    assert stamp['intent'] is not None
    d=page.evaluate("bbWorldDiagnostics()")
    return {'mapId':rid,'completeMs':end-stamp['intent'],'feedbackMs':stamp['feedback'],
            'networkReads':d['networkReads']-before['networkReads'],'persistentHits':d['persistentCache']['hits']-before['persistentCache']['hits'],
            'memoryHits':d['memoryHits']-before['memoryHits'],'resources':resources(page),'decodedMapBytesEstimated':d['decodedMapBytesEstimated']}
def back(page):
    page.locator('#back').click();wait_map(page,'R00')
def team(page):
    page.locator('#panel-body [data-focus-key^="destination:"]').first.click()
    # Isolation run 48316104175: locator.wait_for on ephemeral team buttons
    # retains detached nodes in this harness. Return only a primitive, never a DOM handle.
    assert page.evaluate("""()=>{
      const b=document.querySelector('#panel-body button[data-focus-key^="team:"]');
      if(!b||!b.isConnected||b.disabled)return false;
      const r=b.getBoundingClientRect(),s=getComputedStyle(b);
      return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&s.display!=='none';
    }"""),'No visible enabled team after destination selection'
    end=paint(page);stamp=page.evaluate("window.__bbPerf")
    page.locator('#back').click()
    return end-stamp['intent']
def fluidity(page):
    # Synthetic DOM wheel/pan input at one dispatch per rAF, not physical touch.
    return page.evaluate("""()=>new Promise(resolve=>{
      const intervals=[];const map=document.querySelector('#map'),box=map.getBoundingClientRect();
      let start=null,last=null,i=0;
      const frame=t=>{
        if(start===null)start=t;
        if(last!==null)intervals.push(t-last);last=t;
        if(t-start>=20000){resolve({elapsedMs:t-start,intervals,dispatches:i});return}
        if(i%30===0)map.dispatchEvent(new WheelEvent('wheel',{deltaY:i%60===0?-120:120,clientX:box.left+box.width/2,clientY:box.top+box.height/2,bubbles:true,cancelable:true}));
        else document.querySelector('[data-camera="'+(i%60<30?'left':'right')+'"]').click();
        i++;requestAnimationFrame(frame);
      };requestAnimationFrame(frame);
    })""")
def memory_guard(s):
    d=s['diagnostic']
    assert d['decodedMapBytesEstimated']<=CAP,(d['decodedMapBytesEstimated'],CAP)
    assert s['images']<=2 and len(d['active'])<=2,s
    assert d['memoryCache']['bytes']<=d['memoryCache']['cap'],d
    assert d['persistentCache']['bytes']<=d['persistentCache']['hardBytes'],d
def run(browser,url,report):
    errors=report['pageErrors']
    # 10 truly isolated context starts; no persisted World Lab data from earlier trials.
    for i in range(10):
        c,p,cdp,t=open_page(browser,url,NET02,errors)
        rs=resources(p)
        assert len([r for r in rs if r['path'].endswith('.webp')])==1
        report['startup'].append({'trial':i+1,'ms':t,'profile':state(p)['asset'],'resources':rs})
        c.close();save(report)
    # Independent fresh contexts and cold target regions under NET02.
    for i in range(10):
        c,p,cdp,_=open_page(browser,url,NET02,errors);scenario(p)
        rid=PRIORITY[i%len(PRIORITY)]
        row=transition(p,rid);assert row['networkReads']>0,row
        report['coldRegions'].append(row);c.close();save(report)
    c,p,cdp,_=open_page(browser,url,NET01,errors)
    try:
        scenario(p)
        for rid in REGIONS:transition(p,rid);back(p)
        for i in range(30):
            rid=PRIORITY[i%len(PRIORITY)];row=transition(p,rid)
            assert row['networkReads']==0,row
            report['warmRegions'].append(row);report['teamsMs'].append(team(p));back(p)
        save(report)
        for rid in PRIORITY:
            transition(p,rid)
            sample=fluidity(p);a=sample['intervals']
            sample.update(mapId=rid,fps=len(a)*1000/sum(a),intervalSummary=summary(a,33.33),over33_33ms=sum(x>33.33 for x in a))
            report['fluidity'].append(sample);back(p);save(report)
        # 10 min of repeated 12-region visits, always returning to the world.
        # Baseline after warm-up; compare post-GC at identical world view.
        report['endurance']['gcCheckpoints']=[]
        report['endurance']['baseline']=gc_checkpoint(p,cdp,0)
        started=time.monotonic();cycles=0;visits=0
        while time.monotonic()-started<600:
            for rid in REGIONS:
                transition(p,rid)
                memory_guard(state(p))
                if rid in PRIORITY:team(p)
                back(p);visits+=1
                s=snapshot(p,cdp,time.monotonic()-started);memory_guard(s)
                report['endurance']['samples'].append(s)
                p.wait_for_timeout(250)
            cycles+=1
            if cycles%5==0:
                report['endurance']['gcCheckpoints'].append({'cycle':cycles,**gc_checkpoint(p,cdp,time.monotonic()-started)})
            report['endurance'].update(cycles=cycles,visits=visits,elapsedSeconds=time.monotonic()-started)
            save(report)
        report['endurance']['elapsedSeconds']=time.monotonic()-started
        report['endurance']['final']=gc_checkpoint(p,cdp,report['endurance']['elapsedSeconds'])
        e=report['endurance']
        e['postGcDeltas']={k:e['final'][k]-e['baseline'][k] for k in ('domNodesCDP','listenersCDP','documentsCDP','jsHeapUsedBytes','nodes','images','markers')}
        # Inspect only after the final measured checkpoint; CDP may retain inspector handles.
        try:
            detached=cdp.send('DOM.getDetachedDomNodes')
            e['detachedSummary']={'available':True,'roots':len(detached.get('detachedNodes',[])),'sample':detached.get('detachedNodes',[])[:10]}
        except Exception as exc:e['detachedSummary']={'available':False,'reason':str(exc)}
        save(report)
    finally:c.close()
    assert not errors,errors
    report['summary']={
      'startupMs':summary([x['ms'] for x in report['startup']],3000),
      'coldRegionMs':summary([x['completeMs'] for x in report['coldRegions']],2000),
      'coldFeedbackMs':summary([x['feedbackMs'] for x in report['coldRegions'] if x['feedbackMs'] is not None],100),
      'warmRegionMs':summary([x['completeMs'] for x in report['warmRegions']],500),
      'teamsMs':summary(report['teamsMs'],300),
      'fluidityMinimumPass':all(x['fps']>=30 and x['intervalSummary']['passes'] for x in report['fluidity']),
      'allFeedbackObserved':all(x['feedbackMs'] is not None for x in report['coldRegions']),
      'enduranceCompleted':report['endurance']['elapsedSeconds']>=600 and report['endurance']['visits']>=12
    }
    report['status']='measured-review-required'
    save(report)
def main():
    report={'status':'running','commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
      'utcStarted':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'device':ARGS.device,'viewport':[W,H],'dpr':DPR,
      'os':platform.platform(),'cpu':platform.processor(),'logicalCpuCount':os.cpu_count(),
      'ramBytes':os.sysconf('SC_PAGE_SIZE')*os.sysconf('SC_PHYS_PAGES'),'net02':NET02,'net01':NET01,'catalogueSha256':BOOT['catalogueSha256'],
      'corpusSize':50,'protocol':'nearest-rank P95 exploratory; two rAF callbacks after ready; synthetic pan/zoom; NET02 CDP; no physical-device/paint/GPU guarantee; team readiness primitive DOM check (no team locator); double-GC checkpoints every five endurance cycles',
      'startup':[],'coldRegions':[],'warmRegions':[],'teamsMs':[],'fluidity':[],'endurance':{'samples':[]},'pageErrors':[]}
    server=subprocess.Popen(['node','scripts/bb-lab-server.mjs','0'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
    try:
        line=server.stdout.readline().strip();assert line.startswith('BB Lab : '),line
        url=line.split(' : ',1)[1]+'/lab/world/index.html'
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True)
            report['browserVersion']=browser.version;save(report)
            try:run(browser,url,report)
            finally:browser.close()
    except Exception as e:
        report['status']='execution-failed';report['error']=repr(e);save(report);raise
    finally:server.terminate();server.wait(timeout=10)
if __name__=='__main__':main()
