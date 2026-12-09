"""Compare short, identical GC checkpoints before/after the targeted Q31 changes.
Use the same real corpus, viewport, Standard and S05. No physical memory claim."""
import argparse, json, statistics, subprocess, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3]
a=argparse.ArgumentParser()
a.add_argument('--root',type=Path,required=True)
a.add_argument('--output',type=Path,required=True)
a.add_argument('--cycles',type=int,default=10)
a.add_argument('--methods',nargs='+',choices=['direct','locator','primitive','page-only'],default=['direct','locator'])
args=a.parse_args()
args.output.parent.mkdir(parents=True,exist_ok=True)
PRIORITY={'R01','R05','R06','R10','R11'}
report={'commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=args.root,text=True).strip(),'runs':[],'status':'running'}
def save():args.output.write_text(json.dumps(report,indent=2))
def measure(browser,url,method):
    context=browser.new_context(viewport={'width':1280,'height':720},device_scale_factor=2)
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    cd=context.new_cdp_session(page);cd.send('HeapProfiler.enable');cd.send('Performance.enable')
    def wait(rid):
        page.wait_for_function("""rid=>document.querySelector('#map.has-art')&&document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-')""",arg=rid)
    def click(selector):
        if method=='locator':page.locator(selector).first.click()
        else:page.evaluate('(s)=>document.querySelector(s).click()',selector)
    def snapshot():
        cd.send('HeapProfiler.collectGarbage');page.wait_for_timeout(60);cd.send('HeapProfiler.collectGarbage')
        counts=cd.send('Memory.getDOMCounters')
        metrics={x['name']:x['value'] for x in cd.send('Performance.getMetrics')['metrics']}
        diag=page.evaluate("""()=>({elements:document.getElementsByTagName('*').length,artImages:document.querySelectorAll('#artwork img').length,diagnostics:bbWorldDiagnostics()})""")
        return {**counts,'heapUsedBytes':metrics.get('JSHeapUsedSize'),**diag}
    def cycle():
        if method=='page-only':
            # No locator, wait_for_function or JSHandle in the measured cycle.
            # The page executes the same actions and returns a primitive.
            page.evaluate("""async priorities=>{
              const wait=async predicate=>{
                const until=performance.now()+20000;
                while(!predicate()){
                  if(performance.now()>until)throw Error('page-only wait timeout');
                  await new Promise(resolve=>requestAnimationFrame(resolve));
                }
              };
              const click=selector=>{
                const node=document.querySelector(selector);
                if(!node||node.disabled)throw Error('Unavailable '+selector);
                node.click();
              };
              const map=rid=>wait(()=>document.querySelector('#map.has-art')&&
                 document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-'+rid+'-'));
              for(let i=1;i<=12;i++){
                const rid='R'+String(i).padStart(2,'0');
                click('[data-focus-key="region:'+rid+'"]');await map(rid);
                if(priorities.includes(rid)){
                  click('#panel-body [data-focus-key^="destination:"]');
                  await wait(()=>!!document.querySelector('#panel-body [data-focus-key^="team:"]'));
                  click('#back');await map(rid);
                }
                click('#back');await map('R00');
              }
              return true;
            }""",sorted(PRIORITY))
            return
        for i in range(1,13):
            rid=f'R{i:02}'
            click(f'[data-focus-key="region:{rid}"]');wait(rid)
            if rid in PRIORITY:
                click('#panel-body [data-focus-key^="destination:"]')
                if method=='primitive':
                    # Only change the team locator from the direct-mode control.
                    assert page.evaluate("()=>!!document.querySelector('#panel-body [data-focus-key^=\\\"team:\\\"]')")
                else:page.locator('#panel-body [data-focus-key^="team:"]').first.wait_for()
                click('#back');wait(rid)
            click('#back');wait('R00')
    row={'method':method,'samples':[],'errors':errors}
    report['runs'].append(row)
    try:
        page.goto(url);wait('R00')
        page.locator('#mode').select_option('lab');page.locator('#scenario').select_option('S05')
        page.locator('#profile').select_option('standard')
        page.wait_for_function("document.querySelector('#artwork img')?.dataset.asset?.startsWith('RUN-R00-standard-')")
        cycle();row['baseline']=snapshot();save()
        for i in range(args.cycles):
            cycle();row['samples'].append({'cycle':i+1,**snapshot()});save()
        row['final']=row['samples'][-1]
        row['delta']={k:row['final'][k]-row['baseline'][k] for k in ('nodes','jsEventListeners','documents','heapUsedBytes','elements','artImages')}
        # Experimental protocol may be absent on Chromium 134. Only call at end:
        # asking for detached nodes can itself retain inspector handles.
        try:
            detached=cd.send('DOM.getDetachedDomNodes')
            row['detachedSummary']={'available':True,'roots':len(detached.get('detachedNodes',[])),'sample':detached.get('detachedNodes',[])[:10]}
        except Exception as e:row['detachedSummary']={'available':False,'reason':str(e)}
        assert not errors,errors
    finally:
        context.close();save()
server=subprocess.Popen(['node','scripts/world/runtime/serve-pc.mjs','0'],cwd=args.root,stdout=subprocess.PIPE,text=True)
try:
    line=server.stdout.readline().strip();assert line.startswith('BB Lab : '),line
    url=line.split(' : ',1)[1]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        report['browserVersion']=browser.version
        for method in args.methods:measure(browser,url,method)
        browser.close()
    report['status']='measured-review-required'
except Exception as e:report['status']='execution-failed';report['error']=repr(e);raise
finally:save();server.terminate();server.wait(timeout=10)
