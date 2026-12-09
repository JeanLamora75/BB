"""Q31 heap investigation only: matched fresh contexts, real 50-destination corpus.
Raw V8 heap snapshots at 0/15/30 cycles after warm-up; no runtime modifications."""
import argparse, json, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
ap=argparse.ArgumentParser()
ap.add_argument('--output',type=Path,required=True)
ap.add_argument('--cycles',type=int,default=30)
args=ap.parse_args()
assert args.cycles>=2 and args.cycles%2==0
OUT=args.output;OUT.mkdir(parents=True,exist_ok=True)
PRIORITY=['R01','R05','R06','R10','R11']
REGIONS=[f'R{i:02}' for i in range(1,13)]
INPAGE="""async ({cycles,priorities})=>{
  const wait=async pred=>{
    const limit=performance.now()+20000;
    while(!pred()){
      if(performance.now()>limit)throw Error('map readiness timeout');
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  };
  const click=s=>{
    const b=document.querySelector(s);
    if(!b||b.disabled)throw Error('Unavailable '+s);
    b.click();
  };
  const map=rid=>wait(()=>document.querySelector('#map.has-art')&&
    document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-'));
  let visits=0,teams=0;
  for(let n=0;n<cycles;n++)for(let i=1;i<=12;i++){
    const rid='R'+String(i).padStart(2,'0');
    click('[data-focus-key="region:'+rid+'"]');await map(rid);
    if(priorities.includes(rid)){
      click('#panel-body [data-focus-key^="destination:"]');
      const b=document.querySelector('#panel-body [data-focus-key^="team:"]');
      if(!b||b.disabled)throw Error('Team unavailable');
      if(!document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-'))throw Error('Regional artwork missing');
      teams++;click('#back');await map(rid);
    }
    click('#back');await map('R00');visits++;
  }
  return {visits,teams};
}"""
def wait_map(page,rid):
    handle=page.wait_for_function("""rid=>document.querySelector('#map.has-art')&&
       document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-')""",arg=rid)
    # This arm explicitly releases each wait handle; the page-only arm does not create one.
    handle.dispose()
def driver_cycle(page):
    # Reproduce the high-frequency diagnostics and driver operations of measure.py,
    # returning primitives/copies only. No locator on transient team nodes.
    for rid in REGIONS:
        page.evaluate("performance.clearResourceTimings()")
        page.evaluate("bbWorldDiagnostics()")
        page.locator(f'[data-focus-key="region:{rid}"]').click();wait_map(page,rid)
        page.evaluate("bbWorldDiagnostics()")
        page.evaluate("()=>performance.getEntriesByType('resource').map(e=>({path:e.name,duration:e.duration,responseEnd:e.responseEnd}))")
        if rid in PRIORITY:
            page.locator('#panel-body [data-focus-key^="destination:"]').first.click()
            assert page.evaluate("""()=>{const b=document.querySelector('#panel-body [data-focus-key^="team:"]');return !!b&&!b.disabled}""")
            page.locator('#back').click();wait_map(page,rid)
        page.locator('#back').click();wait_map(page,'R00')
        page.evaluate("bbWorldDiagnostics()")
def sample(page,cdp,folder,label):
    # The same sequence for all arms; measure before taking the heap snapshot.
    cdp.send('HeapProfiler.collectGarbage');page.wait_for_timeout(100);cdp.send('HeapProfiler.collectGarbage')
    counts=cdp.send('Memory.getDOMCounters')
    m={x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
    d=page.evaluate("""()=>({elements:document.getElementsByTagName('*').length,asset:document.querySelector('#artwork img')?.dataset.asset,
       diagnostics:bbWorldDiagnostics()})""")
    path=folder/(label+'.heapsnapshot')
    with path.open('w',encoding='utf-8') as out:
        def chunk(ev):out.write(ev['chunk'])
        cdp.on('HeapProfiler.addHeapSnapshotChunk',chunk)
        try:cdp.send('HeapProfiler.takeHeapSnapshot',{'reportProgress':False})
        finally:cdp.remove_listener('HeapProfiler.addHeapSnapshotChunk',chunk)
    # Verify a complete V8 document before proceeding.
    with path.open(encoding='utf-8') as f:raw=json.load(f)
    assert raw['snapshot']['node_count']>0 and raw['snapshot']['edge_count']>0
    return {'label':label,'heapUsedBytes':m.get('JSHeapUsedSize'),'snapshotBytes':path.stat().st_size,
      'snapshotNodes':raw['snapshot']['node_count'],'snapshotEdges':raw['snapshot']['edge_count'],**counts,**d}
def save(report): (OUT/'evidence.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
def arm(browser,url,method,report,idle_seconds=None):
    folder=OUT/method;folder.mkdir()
    context=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=2,service_workers='block')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    cdp=context.new_cdp_session(page);cdp.send('HeapProfiler.enable');cdp.send('Performance.enable')
    row={'method':method,'errors':errors,'samples':[],'blockSeconds':[],'cycles':0,'visits':0,'teams':0}
    report['arms'].append(row)
    try:
        page.goto(url);wait_map(page,'R00')
        page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
        page.locator('#profile').select_option('standard')
        h=page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-standard-')");h.dispose()
        # Identical warm-up: two full cycles; no growth from first load in the measured interval.
        page.evaluate(INPAGE,{'cycles':2,'priorities':PRIORITY})
        row['samples'].append(sample(page,cdp,folder,'baseline'));save(report)
        for label in ('mid','final'):
            started=time.monotonic()
            if method=='page-only':
                n=args.cycles//2
                counts=page.evaluate(INPAGE,{'cycles':n,'priorities':PRIORITY})
                assert counts=={'visits':12*n,'teams':5*n},counts
            elif method=='driver':
                n=args.cycles//2
                for _ in range(n):driver_cycle(page)
            else:
                n=0
                page.wait_for_timeout(idle_seconds*1000)
            row['cycles']+=n;row['visits']+=12*n;row['teams']+=5*n
            row['blockSeconds'].append(time.monotonic()-started)
            row['samples'].append(sample(page,cdp,folder,label));save(report)
        assert not errors,errors
        assert all(x['asset'].startswith('RUN-R00-standard-') for x in row['samples'])
        return row
    finally:
        context.close();save(report)
report={'status':'running','commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
 'protocol':'three independent fresh contexts; matched warm-up; driver and page-only 30 cycles; idle control duration matched to driver blocks; double GC; snapshots only at baseline/mid/final; no runtime changes',
 'arms':[]}
server=subprocess.Popen(['node','scripts/world/runtime/serve-pc.mjs','0'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
try:
    line=server.stdout.readline().strip();assert line.startswith('BB Lab : '),line
    url=line.split(' : ',1)[1]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        report['browserVersion']=browser.version;save(report)
        try:
            driver=arm(browser,url,'driver',report)
            arm(browser,url,'page-only',report)
            arm(browser,url,'idle',report,idle_seconds=sum(driver['blockSeconds'])/2)
        finally:browser.close()
    report['status']='captured-review-required'
except Exception as e:
    report['status']='execution-failed';report['error']=repr(e);raise
finally:save(report);server.terminate();server.wait(timeout=10)
