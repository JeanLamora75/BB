import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync,mkdirSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import os from 'node:os';
import assert from 'node:assert/strict';
import {CompositionService} from '../../src/portraits/composition-service.mjs';

const python=process.env.PYTHON||'python';
const corpus=JSON.parse(execFileSync(python,['-m','scripts.portraits.v2.por03.corpus'],{maxBuffer:32*1024*1024,encoding:'utf8'}));
const report={environment:{platform:os.platform(),release:os.release(),cpu:os.cpus()[0].model,logicalCpus:os.cpus().length,memory:os.totalmem(),node:process.version},C1:null,C2:[],C3:[]};
mkdirSync('por03-results',{recursive:true});
const save=()=>writeFileSync('por03-results/campaigns.json',JSON.stringify(report,null,2));
const sha=b=>createHash('sha256').update(b).digest('hex');
const quantile=(a,q)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*q)-1];
async function run(configs,workers,contextFor=()=>({})){
  const service=new CompositionService({python,workers,maxQueue:64,timeoutMs:120000});
  const rows=[];const start=performance.now();
  const firstSeen=new Set();
  try{
    for(let i=0;i<configs.length;i+=16){
      const batch=await Promise.all(configs.slice(i,i+16).map((config,j)=>service.submit({config,mode:'qualification',context:contextFor(i+j)})));
      for(const [j,r] of batch.entries()){
        assert.equal(r.ok,true,JSON.stringify(r.diagnostics));
        const png=Buffer.from(r.png,'base64');
        assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
        assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),512);
        const cfg=configs[i+j], m=r.metrics;
        assert.ok(Array.isArray(m.alphaExtrema)&&m.alphaExtrema[1]>0);
        assert.equal(png[25],6,'RGBA required');
        assert.equal(r.provenance.catalogueSha256,cfg.provenance.catalogueSha256);
        assert.equal(r.provenance.resourceManifestSha256,cfg.provenance.resourceManifestSha256);
        for(const [key,ref] of Object.entries(cfg.components)){
          if(ref===null)assert.ok(['','NONE'].includes(m.nativeSelection[key]),key);
          else assert.equal(m.nativeSelection[key],ref.id.split('/').slice(3).join('/'),key);
        }
        for(const [key,ref] of Object.entries(cfg.palettes))assert.equal(m.nativeSelection[key],ref.id,key);
        for(const [key,slot] of [['scars','scar'],['tattoos','tattoo']]){
          if(cfg.markings[key].length)assert.equal(m.nativeSelection[slot],cfg.markings[key][0].id.split('/').slice(3).join('/'));
          else if(slot in m.nativeSelection)assert.ok(['','NONE'].includes(m.nativeSelection[slot]));
        }
        const first=!firstSeen.has(m.workerPid);firstSeen.add(m.workerPid);
        rows.push({species:cfg.identity.speciesId,png:sha(png),pixels:m.pixelSha256,first,wallMs:performance.now()-start,...m});
      }
      if((i+16)%160===0)console.log('progress',workers,Math.min(i+16,configs.length),configs.length);
    }
    return {workers,count:rows.length,elapsedMs:performance.now()-start,rows};
  }finally{await service.close();}
}
try{
  report.C1=await run(corpus.generated,2);save();
  assert.equal(report.C1.count,1000);
  let baseline;
  for(let n=0;n<9;n++){
    const result=await run(corpus.historic,[1,2,4][n%3]);
    const hashes=result.rows.map(r=>[r.png,r.pixels]);
    assert.ok(hashes.every(h=>typeof h[1]==='string'),'missing pixel hash');
    if(!baseline)baseline=hashes;else assert.deepEqual(hashes,baseline);
    report.C2.push(result);save();
  }
  for(const workers of [1,2,4]){
    const result=await run(corpus.generated,workers);
    result.throughput=result.count/(result.elapsedMs/1000);
    result.species={};
    result.conditions={};
    for(const [label,predicate] of [['cold',r=>r.cold],['warm',r=>!r.cold],['startup',r=>r.first]]){
      const rows=result.rows.filter(predicate);
      result.conditions[label]={count:rows.length};
      for(const key of ['preparationMs','waitMs','compositionMs','encodingMs','rssMiB']){
        const a=rows.map(r=>r[key]);assert.ok(a.every(Number.isFinite));
        if(a.length)result.conditions[label][key]={p50:quantile(a,.5),p95:quantile(a,.95),max:Math.max(...a)};
      }
    }
    for(const species of ['human','orc','elf','dwarf']){
      const rows=result.rows.filter(r=>r.species===species);
      result.species[species]={targetMs:{human:100,orc:100,elf:200,dwarf:300}[species]};
      for(const key of ['waitMs','compositionMs','encodingMs','rssMiB']){
        const values=rows.map(r=>r[key]);assert.ok(values.every(Number.isFinite),key);
        result.species[species][key]={p50:quantile(values,.5),p95:quantile(values,.95),max:Math.max(...values)};
      }
    }
    for(const v of Object.values(result.species)){v.targetMet=v.compositionMs.p95<=v.targetMs;v.memoryTargetMet=v.rssMiB.max<=320;}
    report.C3.push(result);save();
  }
}finally{save();}
