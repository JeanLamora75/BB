import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {labManifest} from '../dist/lab/config.js';
import {simulateMatch} from '../dist/ai/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
import {validateReplay} from '../dist/replay/replay.js';
const {chromium,firefox}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const out='lab-e2e-results';await mkdir(out,{recursive:true});
const server=spawn(process.execPath,['scripts/bb-lab-server.mjs','0'],{stdio:['ignore','pipe','pipe']});
const report={schema:'bb-lab-e2e-v1',commit:process.env.GITHUB_SHA??null,results:[]};
try{
 const base=await new Promise((ok,fail)=>{const timer=setTimeout(()=>fail(Error('Serveur non prêt')),10000);server.once('error',fail);server.once('exit',code=>fail(Error('Serveur arrêté '+code)));server.stdout.on('data',b=>{const m=String(b).match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);ok(m[0]);}});});
 const config={teams:['H','O'],levels:['A','B'],seed:17,receiver:0,turnsPerHalf:15},manifest=labManifest(config);
 const expected=await matchFingerprints(simulateMatch(manifest.teams,config.levels,config.seed,config.receiver,undefined,config.turnsPerHalf));
 for(const [name,engine,opts] of [['chrome',chromium,{channel:'chrome',headless:true}],['firefox',firefox,{headless:true}]]){
  const row={name,version:null,checks:[],errors:[]};report.results.push(row);let browser;
  try{
   browser=await engine.launch(opts);row.version=browser.version();
   const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true});
   page.on('pageerror',e=>row.errors.push(String(e)));
   page.on('request',r=>{if(!r.url().startsWith(base+'/')&&!r.url().startsWith('blob:'))row.errors.push('Requête externe '+r.url());});
   await page.goto(base);await page.locator('#team0 option').first().waitFor({state:'attached'});
   assert.equal(await page.locator('#pitch .cell').count(),390);row.checks.push('390 cellules');assert.equal(await page.locator('#turns-per-half').inputValue(),'15');
   await page.locator('#run').click();await page.locator('#results').waitFor({state:'visible',timeout:60000});
   assert.match(await page.locator('#status').innerText(),/Simulation terminée/);row.checks.push('simulation réelle');const pitch=await page.locator('#pitch').boundingBox();const panel=await page.locator('#results').boundingBox();assert.ok(pitch.width<panel.width*.55);assert.ok(Math.abs(pitch.width/pitch.height-26/15)<.03);row.checks.push('terrain compact sans déformation');
   const max=Number(await page.locator('#frame').getAttribute('max'));assert.ok(max>1);
   await page.locator('#next').click();assert.equal(await page.locator('#frame').inputValue(),'1');
   await page.locator('#last').click();assert.equal(Number(await page.locator('#frame').inputValue()),max);assert.ok(await page.locator('#next').isDisabled());
   await page.locator('#first').click();assert.equal(await page.locator('#frame').inputValue(),'0');row.checks.push('navigation replay');
   await page.locator('#play').click();await page.waitForFunction(()=>Number(document.getElementById('frame').value)>0);await page.locator('#play').click();assert.equal(await page.locator('#play').innerText(),'Lire');row.checks.push('lecture pause');
   assert.ok(await page.locator('#stats table tbody tr').count()>20);assert.ok(await page.locator('#diagnostics table tbody tr').count()>0);row.checks.push('statistiques diagnostics');
   const download=page.waitForEvent('download');await page.getByRole('button',{name:'fingerprints.json',exact:true}).click();const file=await download;
   const received=JSON.parse(await readFile(await file.path(),'utf8'));assert.deepEqual(received,expected);row.checks.push('empreintes identiques à Node');
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const timingDownload=page.waitForEvent('download');await page.getByRole('button',{name:'ui-timing.json',exact:true}).click();const timingFile=await timingDownload;
   const timing=JSON.parse(await readFile(await timingFile.path(),'utf8'));
   assert.equal(timing.fingerprint,expected.combined);for(const key of ['simulationMs','workerMs','fullMessageLatencyMs','initialDomMs','frameOpportunityMs'])assert.ok(typeof timing[key]==='number'&&Number.isFinite(timing[key])&&timing[key]>=0,key);
   assert.ok(timing.workerMs>=timing.simulationMs);console.log('BB-MATCH-UI-TIMING '+JSON.stringify({name,...timing}));row.checks.push('transfert replay complet et rendu initial');
   await page.screenshot({path:out+'/'+name+'-desktop.png',fullPage:true});
   for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Débordement horizontal '+width);
    await page.screenshot({path:out+'/'+name+'-'+width+'.png',fullPage:true});row.checks.push('responsive '+width+'x'+height);
   }
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:30000});
   assert.match(await page.locator('#offline-state').innerText(),/activées/);row.checks.push('cache activé');
   // Cancel synchronously immediately after the real submit, before the worker can reply.
   await page.evaluate(()=>{document.getElementById('config').requestSubmit();document.getElementById('cancel').click();});
   assert.match(await page.locator('#status').innerText(),/Simulation annulée/);
   assert.ok(await page.locator('#results').isHidden());assert.ok(await page.locator('#run').isEnabled());
   const cancelled=page.waitForEvent('download');await page.locator('#failure').click();const cancelledFile=await cancelled;
   assert.equal(JSON.parse(await readFile(await cancelledFile.path(),'utf8')).status,'cancelled');row.checks.push('annulation et diagnostic');
   // Browser offline mode is exercised with a fresh navigation, not just the current DOM.
   await page.context().setOffline(true);await page.reload();
   await page.locator('#team0 option').first().waitFor({state:'attached'});
   await page.locator('#run').click();await page.locator('#results').waitFor({state:'visible',timeout:60000});
   const offlineDownload=page.waitForEvent('download');await page.getByRole('button',{name:'fingerprints.json',exact:true}).click();const offlineFile=await offlineDownload;
   assert.deepEqual(JSON.parse(await readFile(await offlineFile.path(),'utf8')),expected);row.checks.push('rechargement et simulation hors ligne');
   await page.locator('#tab-campaign').click();await page.locator('#campaign-turns').fill('8');
   assert.match(await page.locator('#campaign-count').innerText(),/8 matchs prévus/);
   await page.locator('#campaign-run').click();
   await page.waitForFunction(()=>document.getElementById('campaign-status').textContent.startsWith('Campagne terminée'),{},{timeout:120000});
   assert.match(await page.locator('#campaign-summary').innerText(),/Réussis : 8 · Échecs : 0 · Manquants : 0/);
   const campaignDownload=page.waitForEvent('download');await page.locator('#campaign-json').click();const campaignFile=await campaignDownload;
   const campaign=JSON.parse(await readFile(await campaignFile.path(),'utf8'));assert.equal(campaign.results.length,8);assert.equal(campaign.summary.complete,true);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));row.checks.push('campagne réelle hors ligne et export');
   await page.evaluate(()=>{document.getElementById('campaign-form').requestSubmit();document.getElementById('campaign-cancel').click();});
   assert.match(await page.locator('#campaign-status').innerText(),/Campagne annulée/);assert.match(await page.locator('#campaign-summary').innerText(),/Manquants : 8/);row.checks.push('annulation campagne');
   // Real 5-block diagnostic campaign, not a G5/G6 qualification.
   await page.locator('#campaign-blocks').fill('5');
   await page.locator('#campaign-run').click();
   await page.waitForFunction(()=>document.getElementById('campaign-status').textContent.startsWith('Campagne terminée'),{},{timeout:240000});
   assert.match(await page.locator('#campaign-summary').innerText(),/Réussis : 40 · Échecs : 0 · Manquants : 0/);
   const chart=page.locator('.interval-track').first();assert.ok(await chart.isVisible());
   assert.ok((await chart.boundingBox()).height>=20);
   assert.match(await chart.getAttribute('aria-label'),/IC95/);
   assert.equal(await page.locator('.interval-point').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   const icDownload=page.waitForEvent('download');await page.locator('#campaign-json').click();const icFile=await icDownload;
   const ic=JSON.parse(await readFile(await icFile.path(),'utf8'));
   assert.equal(ic.summary.cells[0].analysis.interval.blocks,5);assert.equal(ic.summary.cells[0].analysis.interval.replicates,4000);
   assert.equal(ic.summary.mirror[0].reason,'missing-mirror-pairs');
   await page.screenshot({path:out+'/'+name+'-interval.png',fullPage:true});row.checks.push('IC95 campagne réelle et graphique');
   await page.locator('#tab-perf').click();await page.locator('#perf-turns').fill('8');
   await page.locator('#perf-level').selectOption('A');await page.locator('#perf-seed').fill('17');
   await page.locator('#perf-warmups').fill('1');await page.locator('#perf-samples').fill('2');await page.locator('#perf-stability').fill('1');
   await page.locator('#perf-run').click();
   await page.waitForFunction(()=>document.getElementById('perf-status').textContent.startsWith('Benchmark terminé'),{},{timeout:120000});
   const perfDownload=page.waitForEvent('download');await page.locator('#perf-json').click();const perfFile=await perfDownload;
   const perf=JSON.parse(await readFile(await perfFile.path(),'utf8'));assert.equal(perf.results.length,4);assert.equal(perf.summary.sampleCount,2);assert.equal(perf.summary.stabilityCount,1);
   for(const x of perf.results){const m=labManifest(x.config);assert.equal(x.sample.fingerprint,(await matchFingerprints(simulateMatch(m.teams,m.config.levels,m.config.seed,m.config.receiver,undefined,m.config.turnsPerHalf))).combined);assert.ok(x.messageLatencyMs>=0&&x.domUpdateMs>=0);}
   assert.equal(perf.summary.metrics.simulationMs.count,2);assert.equal(perf.summary.metrics.domUpdateMs.count,2);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:out+'/'+name+'-performance.png',fullPage:true});
   row.checks.push('benchmark hors ligne et parité Node');
   assert.equal(await page.locator('#perf-comparison .perf-bar').count(),1);
   await page.locator('#perf-level').selectOption('B');await page.locator('#perf-run').click();
   await page.waitForFunction(()=>document.getElementById('perf-status').textContent.startsWith('Benchmark terminé'),{},{timeout:120000});
   assert.equal(await page.locator('#perf-comparison .perf-bar').count(),2);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   row.checks.push('comparateur performances configurations identiques');console.log('BB-PERF-BROWSER '+JSON.stringify({name,summary:perf.summary}));
   await page.evaluate(()=>{document.getElementById('perf-form').requestSubmit();document.getElementById('perf-cancel').click();});
   assert.match(await page.locator('#perf-status').innerText(),/Benchmark annulé/);row.checks.push('annulation benchmark');
   await page.context().setOffline(false);
   // Explicit V2X qualification through the real UI and worker, separate from sporting benchmarks.
   await page.locator('#tab-match').click();
   await page.locator('#team0').selectOption('H');await page.locator('#team1').selectOption('O');
   await page.locator('#level0').selectOption('A');await page.locator('#level1').selectOption('A');
   await page.locator('#version0').selectOption('V2X');await page.locator('#version1').selectOption('V1');
   await page.locator('#budget0').selectOption('4000');assert.ok(await page.locator('#budget1').isDisabled());const inactiveBudget=Number(await page.locator('#budget1').inputValue());
   await page.locator('#seed').fill('17');await page.locator('#receiver').selectOption('1');await page.locator('#turns-per-half').fill('1');
   await page.locator('#run').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.startsWith('Simulation terminée'),{},{timeout:120000});
   assert.match(await page.locator('#final-score').innerText(),/V2X/);
   async function exported(name){const pending=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();return readFile(await (await pending).path(),'utf8');}
   const xm=JSON.parse(await exported('manifest.json'));
   assert.deepEqual(xm.config.versions,['V2X','V1']);assert.deepEqual(xm.config.v2Budgets,[4000,inactiveBudget]);
   const xa=JSON.parse(await exported('archive.json'));validateReplay(xa.replay);
   assert.deepEqual(xa.replay.metadata.aiVersions,['V2X','V1']);
   assert.ok(xa.replay.v2xDiagnostics.length>0);
   assert.match(await exported('v2x.csv'),/combatBudgetRefusals/);
   const direct=simulateMatch(labManifest(xm.config).teams,xm.config.levels,xm.config.seed,xm.config.receiver,undefined,xm.config.turnsPerHalf,undefined,{versions:xm.config.versions,v2Budgets:xm.config.v2Budgets});
   assert.deepEqual(JSON.parse(await exported('fingerprints.json')),await matchFingerprints(direct));
   await page.locator('#last').click();assert.ok(await page.locator('#next').isDisabled());
   row.checks.push('V2X sélection réelle, worker, replay, diagnostics, exports et parité Node');
   assert.deepEqual(row.errors,[]);row.pass=true;
  }catch(e){row.pass=false;row.errors.push(String(e));}finally{await browser?.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2));console.log('BB-LAB-E2E '+JSON.stringify(row));}
 }
 if(report.results.length!==2||report.results.some(r=>!r.pass))process.exitCode=1;
}finally{server.kill();}
