import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {performancePlan,measureMatch,percentiles} from '../dist/lab/performance.js';
import {labManifest} from '../dist/lab/config.js';
import {simulateMatch} from '../dist/ai/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
const request={teams:['H','O'],levels:['A','A'],seed:17,warmups:1,samples:2,stability:1};
test('L07-E nearest rank percentiles, invalid durations and empty samples',()=>{
 assert.equal(percentiles([]),null);
 const a=Array.from({length:100},(_,i)=>100-i),p=percentiles(a);
 assert.equal(p.p50,50);assert.equal(p.p95,95);assert.equal(p.p99,99);assert.equal(p.max,100);assert.equal(p.mean,50.5);assert.equal(a[0],100);
 for(const n of [-1,NaN,Infinity])assert.throws(()=>percentiles([n]));
});
test('L07-E plan reproducible and phases separated',()=>{
 const p=performancePlan(request);assert.deepEqual(p,performancePlan(request));
 assert.deepEqual(p.cases.map(c=>c.phase),['warmup','sample','sample','stability']);
 assert.deepEqual(p.cases.map(c=>c.config.seed),[17,18,19,20]);
 for(const bad of [{...request,samples:0},{...request,warmups:11},{...request,stability:51},{...request,qualification:'G7'}])assert.throws(()=>performancePlan(bad));
});
test('L07-E measurement does not change deterministic fingerprints',async()=>{
 const c=performancePlan(request).cases[0].config,m=labManifest(c);
 let time=0;const r=await measureMatch(c,()=>time+=10);
 assert.deepEqual(r.durations,{simulationMs:10,validationMs:10,exportMs:10,hashMs:10,totalMs:40});
 assert.equal(r.fingerprint,(await matchFingerprints(simulateMatch(m.teams,c.levels,c.seed,c.receiver))).combined);
 assert.equal(r.memoryBytes,null);assert.equal(r.energy,null);
 await assert.rejects(measureMatch(c,()=>time-=10),/Horloge/);
});
test('L07-E CLI real benchmark excludes warmup and stability, preserves raw results',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bb-perf-'));
 try{const f=join(root,'config.json'),out=join(root,'out');await writeFile(f,JSON.stringify(request));
 const args=['scripts/bb-benchmark.mjs','--config',f,'--out',out];execFileSync(process.execPath,args,{encoding:'utf8'});
 const r=JSON.parse(await readFile(join(out,'report.json'),'utf8'));assert.equal(r.status,'success');assert.equal(r.results.length,4);assert.equal(r.summary.sampleCount,2);assert.equal(r.summary.stabilityCount,1);
 assert.deepEqual(r.summary.metrics.simulationMs,percentiles(r.results.filter(x=>x.phase==='sample').map(x=>x.sample.durations.simulationMs)));
 assert.ok(r.results.every(x=>x.memory.rssBefore>0&&x.sample.fingerprint.length===64));assert.throws(()=>execFileSync(process.execPath,args,{stdio:'pipe'}));
 }finally{await rm(root,{recursive:true,force:true});}
});
