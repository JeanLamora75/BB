import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {cpus,totalmem,platform,release,arch} from 'node:os';
import {performance} from 'node:perf_hooks';
import {performancePlan,measureMatch,percentiles} from '../dist/lab/performance.js';
import {canonicalJson,csvTable} from '../dist/export/match.js';
import {hashCanonical} from '../dist/export/hash.js';
const args=process.argv.slice(2);let cancelled=false;process.on('SIGINT',()=>{cancelled=true;});
try{
 if(args.length!==4||args[0]!=='--config'||args[2]!=='--out')throw Error('Usage : node scripts/bb-benchmark.mjs --config fichier.json --out nouveau-dossier');
 const plan=performancePlan(JSON.parse(await readFile(args[1],'utf8'))),dir=resolve(args[3]);await mkdir(dir);
 const manifest={plan,planHash:await hashCanonical(plan),runtime:{node:process.version,commit:process.env.GITHUB_SHA??null,platform:platform(),release:release(),architecture:arch(),cpu:cpus()[0]?.model??null,logicalCpus:cpus().length,totalMemoryBytes:totalmem()},deviceClass:'diagnostic-desktop-or-ci',memoryMethod:'process.memoryUsage before/after; not peak or engine-only'};
 await writeFile(join(dir,'manifest.json'),canonicalJson(manifest),{flag:'wx'});
 const results=[];
 const metrics=['simulationMs','validationMs','exportMs','hashMs','totalMs'];
 function summary(){const rows=results.filter(r=>r.phase==='sample'&&r.status==='success');return {expected:plan.cases.length,processed:results.length,failed:results.filter(r=>r.status==='failure').length,missing:plan.cases.length-results.length,sampleCount:rows.length,stabilityCount:results.filter(r=>r.phase==='stability'&&r.status==='success').length,metrics:Object.fromEntries(metrics.map(k=>[k,percentiles(rows.map(r=>r.sample.durations[k]))])),qualification:'diagnostic-only'};}
 async function save(status){const report={schema:'bb-benchmark-report-v1',status,manifest,results,summary:summary()};await writeFile(join(dir,'report.tmp'),canonicalJson(report));await rename(join(dir,'report.tmp'),join(dir,'report.json'));}
 await save('running');
 for(const c of plan.cases){
  if(cancelled)break;
  const before=process.memoryUsage();
  try{const sample=await measureMatch(c.config,()=>performance.now());const after=process.memoryUsage();results.push({id:c.id,phase:c.phase,status:'success',sample,memory:{heapUsedBefore:before.heapUsed,heapUsedAfter:after.heapUsed,rssBefore:before.rss,rssAfter:after.rss}});}
  catch(e){results.push({id:c.id,phase:c.phase,status:'failure',config:c.config,error:String(e)});}
  await save('running');
 }
 const s=summary();await save(cancelled?'cancelled':s.failed||s.missing?'incomplete':'success');
 await writeFile(join(dir,'samples.csv'),csvTable(['id','phase','status','seed',...metrics,'fingerprint','heapBefore','heapAfter','rssBefore','rssAfter','error'],results.map(r=>[r.id,r.phase,r.status,r.sample?.config.seed??r.config.seed,...metrics.map(k=>r.sample?.durations[k]??null),r.sample?.fingerprint??null,r.memory?.heapUsedBefore??null,r.memory?.heapUsedAfter??null,r.memory?.rssBefore??null,r.memory?.rssAfter??null,r.error??null])));
 console.log('BB-PERF-SUMMARY '+JSON.stringify({levels:plan.base.levels,...s}));if(cancelled||s.failed||s.missing)process.exitCode=1;
}catch(e){console.error(String(e));process.exitCode=1;}
