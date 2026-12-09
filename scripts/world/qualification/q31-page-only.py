"""Q31 final page-only endurance: six >=100 s active blocks, raw V8 snapshots.
No recurrent Playwright polling, no runtime changes, no physical-memory claim."""
import argparse, json, runpy, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
ap=argparse.ArgumentParser()
ap.add_argument('--device',choices=['desktop','mobile'],required=True)
ap.add_argument('--output',type=Path,required=True)
args=ap.parse_args()
OUT=args.output;OUT.mkdir(parents=True,exist_ok=True)
W,H=(1280,720) if args.device=='desktop' else (360,640)
CAP=(96 if args.device=='desktop' else 24)*1024**2
PRIORITY=['R01','R05','R06','R10','R11']
BOOT=json.loads((ROOT/'lab/world/assets/manifest.json').read_text())
SETUP="""async ()=>{
  const wait=async pred=>{
    const limit=performance.now()+30000;
    while(!pred()){
      if(performance.now()>limit)throw Error('setup timeout');
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  };
  const ready=()=>document.querySelector('#map.has-art')&&
      document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-');
  await wait(ready);
  for(const [id,value] of [['mode','lab'],['scenario','S05'],['profile','standard']]){
    const s=document.getElementById(id);s.value=value;
    if(s.value!==value)throw Error('Unknown option '+id);
    s.dispatchEvent(new Event('change',{bubbles:true}));
  }
  await wait(()=>ready()&&document.querySelector('#artwork img').dataset.asset.startsWith('RUN-R00-standard-')&&
      document.querySelector('#status').textContent.startsWith('RUN R00 '));
  return true;
}"""
BLOCK="""async ({seconds,minimumCycles,priorities,cap})=>{
  const wait=async pred=>{
    const limit=performance.now()+30000;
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
    document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-standard-')&&
    document.querySelector('#status')?.textContent?.startsWith('RUN '+rid+' '));
  let visits=0,teams=0,cycles=0,maxDecoded=0,maxImages=0,maxMemoryCache=0,maxPersistentCache=0;
  const before=bbWorldDiagnostics();
  const guard=()=>{
    const d=bbWorldDiagnostics(),images=document.querySelectorAll('#artwork img').length;
    if(d.decodedMapBytesEstimated>cap||images!==1||d.active.length!==1||
       d.memoryCache.bytes>d.memoryCache.cap||d.persistentCache.bytes>d.persistentCache.hardBytes)
      throw Error('Memory guard '+JSON.stringify(d));
    maxDecoded=Math.max(maxDecoded,d.decodedMapBytesEstimated);
    maxImages=Math.max(maxImages,images);
    maxMemoryCache=Math.max(maxMemoryCache,d.memoryCache.bytes);
    maxPersistentCache=Math.max(maxPersistentCache,d.persistentCache.bytes);
  };
  const started=performance.now();
  do{
    for(let i=1;i<=12;i++){
      const rid='R'+String(i).padStart(2,'0');
      click('[data-focus-key="region:'+rid+'"]');await map(rid);guard();
      if(priorities.includes(rid)){
        click('#panel-body [data-focus-key^="destination:"]');
        const b=document.querySelector('#panel-body button[data-focus-key^="team:"]');
        if(!b||b.disabled||!b.isConnected||!b.getBoundingClientRect().width||
          !b.getBoundingClientRect().height||getComputedStyle(b).visibility!=='visible')
          throw Error('Visible enabled team unavailable');
        await map(rid);guard();
        teams++;click('#back');await map(rid);
      }
      click('#back');await map('R00');guard();visits++;
      await new Promise(resolve=>setTimeout(resolve,250));
    }
    cycles++;
  }while(cycles<minimumCycles||performance.now()-started<seconds*1000);
  const after=bbWorldDiagnostics();
  return {elapsedSeconds:(performance.now()-started)/1000,cycles,visits,teams,
    maxDecoded,maxImages,maxMemoryCache,maxPersistentCache,
    networkReads:after.networkReads-before.networkReads,
    failures:after.failures-before.failures,cancellations:after.cancellations-before.cancellations,
    commits:after.commits-before.commits};
}"""
def save(report):
    (OUT/'evidence.json').write_text(json.dumps(report,indent=2,allow_nan=False),encoding='utf-8')
def checkpoint(page,cdp,label,cumulative):
    cdp.send('HeapProfiler.collectGarbage');page.wait_for_timeout(100);cdp.send('HeapProfiler.collectGarbage')
    counts=cdp.send('Memory.getDOMCounters')
    m={x['name']:x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
    d=page.evaluate("""()=>({elements:document.getElementsByTagName('*').length,
      images:document.querySelectorAll('#artwork img').length,markers:document.querySelectorAll('#markers .marker').length,
      asset:document.querySelector('#artwork img')?.dataset.asset,diagnostics:bbWorldDiagnostics()})""")
    assert d['asset'].startswith('RUN-R00-standard-') and d['images']==1 and d['markers']==0,d
    return {'label':label,'activeSeconds':cumulative,'heapUsedBytes':m['JSHeapUsedSize'],**counts,**d}
def capture(cdp,label):
    path=OUT/(label+'.heapsnapshot')
    with path.open('w',encoding='utf-8') as out:
        def chunk(ev):out.write(ev['chunk'])
        cdp.on('HeapProfiler.addHeapSnapshotChunk',chunk)
        try:cdp.send('HeapProfiler.takeHeapSnapshot',{'reportProgress':False})
        finally:cdp.remove_listener('HeapProfiler.addHeapSnapshotChunk',chunk)
    with path.open(encoding='utf-8') as f:raw=json.load(f)
    assert raw['snapshot']['node_count']>0 and raw['snapshot']['edge_count']>0
    return {'bytes':path.stat().st_size,'nodes':raw['snapshot']['node_count'],'edges':raw['snapshot']['edge_count']}
def analyze():
    # Reuse the validated snapshot differential, without changing its original entrypoint.
    mod=runpy.run_path(str(ROOT/'scripts/world/performance/heap-analyze.py'))
    result=mod['diff'](OUT)
    Heap=mod['Heap']
    names={'Artwork','Navigation','WorldRepository','MapCamera','CompressedCache','PersistentAssets',
           'Blob','HTMLImageElement','Promise','system / Context','abort','predicate','next'}
    inventory=[]
    for label in ('baseline','mid','final'):
        h=Heap(OUT/(label+'.heapsnapshot'))
        groups={};code=0
        for i in range(h.count):
            typ,name=h.kind(i)
            if typ=='code':code+=h.size(i)
            if name in names:
                key=typ+':'+name
                g=groups.setdefault(key,{'count':0,'selfBytes':0})
                g['count']+=1;g['selfBytes']+=h.size(i)
        inventory.append({'label':label,'codeSelfBytes':code,'classes':groups})
    result['inventory']=inventory
    (OUT/'heap-analysis.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    return inventory
report={'status':'running','commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
    'device':args.device,'viewport':[W,H],'dpr':2,'corpusSize':50,'catalogueSha256':BOOT['catalogueSha256'],
    'protocol':'6 blocks each >=100 seconds of in-page navigation, complete cycles, 250 ms dwell per visit; active time excludes GC/snapshot pauses; two warm-up cycles; baseline/mid/final snapshots, double-GC checkpoints after each block; no locator or wait_for_function; Standard S05, no physical device or GPU memory certification',
    'blocks':[],'checkpoints':[],'errors':[]}
server=subprocess.Popen(['node','scripts/world/runtime/serve-pc.mjs','0'],cwd=ROOT,stdout=subprocess.PIPE,text=True)
try:
    line=server.stdout.readline().strip();assert line.startswith('BB Lab : '),line
    url=line.split(' : ',1)[1]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        report['browserVersion']=browser.version
        context=browser.new_context(viewport={'width':W,'height':H},device_scale_factor=2,
            has_touch=args.device=='mobile',service_workers='block')
        page=context.new_page();page.on('pageerror',lambda e:report['errors'].append(str(e)))
        cdp=context.new_cdp_session(page);cdp.send('HeapProfiler.enable');cdp.send('Performance.enable')
        try:
            page.goto(url,wait_until='domcontentloaded')
            assert page.evaluate(SETUP)
            report['warmup']=page.evaluate(BLOCK,{'seconds':0,'minimumCycles':2,'priorities':PRIORITY,'cap':CAP})
            base=checkpoint(page,cdp,'baseline',0);base['snapshot']=capture(cdp,'baseline')
            report['checkpoints'].append(base);save(report)
            cumulative=0
            for i in range(1,7):
                b=page.evaluate(BLOCK,{'seconds':100,'minimumCycles':1,'priorities':PRIORITY,'cap':CAP})
                assert b['elapsedSeconds']>=100 and b['visits']==12*b['cycles'] and b['teams']==5*b['cycles'],b
                cumulative+=b['elapsedSeconds']
                report['blocks'].append({'block':i,**b})
                label='mid' if i==3 else 'final' if i==6 else 'block-'+str(i)
                cp=checkpoint(page,cdp,label,cumulative)
                if i in (3,6):cp['snapshot']=capture(cdp,label)
                report['checkpoints'].append(cp);save(report)
                print(json.dumps({'block':i,'activeSeconds':cumulative,'visits':sum(x['visits'] for x in report['blocks']),
                     'heapUsedBytes':cp['heapUsedBytes'],'nodes':cp['nodes'],'listeners':cp['jsEventListeners']}),flush=True)
            report['activeSeconds']=cumulative
            report['visits']=sum(b['visits'] for b in report['blocks'])
            report['cycles']=sum(b['cycles'] for b in report['blocks'])
            report['teams']=sum(b['teams'] for b in report['blocks'])
            report['delta']={k:report['checkpoints'][-1][k]-base[k] for k in ('heapUsedBytes','nodes','jsEventListeners','documents','elements','images','markers')}
            try:
                detached=cdp.send('DOM.getDetachedDomNodes')
                report['detachedSummary']={'available':True,'roots':len(detached.get('detachedNodes',[]))}
            except Exception as e:report['detachedSummary']={'available':False,'reason':str(e)}
            assert not report['errors'],report['errors']
            assert cumulative>=600
            report['functionalGuardsPass']=all(b['networkReads']==b['failures']==b['cancellations']==0 for b in report['blocks'])
            report['stableDom']=all(x[k]==base[k] for x in report['checkpoints'] for k in ('nodes','jsEventListeners','documents','elements','images','markers'))
            report['stableCache']=all(x['diagnostics'][k]['bytes']==base['diagnostics'][k]['bytes'] for x in report['checkpoints'] for k in ('memoryCache','persistentCache'))
            report['status']='captured-review-required';save(report)
        finally:context.close();browser.close()
    report['inventory']=analyze()
    report['status']='measured-review-required'
except Exception as e:
    report['status']='execution-failed';report['error']=repr(e);raise
finally:save(report);server.terminate();server.wait(timeout=10)
