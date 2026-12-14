import {execFileSync} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {CompositionService} from '../../src/portraits/composition-service.mjs';
const python=process.env.PYTHON||'python';
const configs=JSON.parse(execFileSync(python,['-c','import json; from pathlib import Path; from scripts.portraits.v2.por02.generator import Generator; g=Generator(Path.cwd()); print(json.dumps([g.generate(s,"male",mode="qualification",seed=f"por03-{s}-{i}")["config"] for i in range(32) for s in ("human","orc","elf","dwarf")]))'],{encoding:'utf8',maxBuffer:8*1024*1024}));
const report=[];
let baseline;
for(const workers of [1,2,4]){
 const service=new CompositionService({python,workers,maxQueue:32,timeoutMs:120000});
 try{
  const warm=await Promise.all(configs.slice(0,workers).map(config=>service.submit({config,mode:'qualification'})));
  assert.ok(warm.every(x=>x.ok));
  const rows=[];
  for(let i=0;i<configs.length;i+=16){
   const results=await Promise.all(configs.slice(i,i+16).map(config=>service.submit({config,mode:'qualification'})));
   results.forEach((r,j)=>{assert.equal(r.ok,true,JSON.stringify(r.diagnostics));rows.push({species:configs[i+j].identity.speciesId,...r.metrics});});
  }
  const hashes=rows.map(r=>r.pixelSha256);
  if(baseline)assert.deepEqual(hashes,baseline);else baseline=hashes;
  const stats={};
  for(const species of ['human','orc','elf','dwarf']){
   const a=rows.filter(r=>r.species===species).map(r=>r.compositionMs).sort((a,b)=>a-b);
   stats[species]={count:a.length,p95:a[Math.ceil(.95*a.length)-1],max:a.at(-1),target:{human:100,orc:100,elf:200,dwarf:300}[species]};
  }
  report.push({workers,stats,rows});
  console.log(JSON.stringify({workers,stats}));
 }finally{await service.close();}
}
mkdirSync('por03-fast-results',{recursive:true});
writeFileSync('por03-fast-results/benchmark.json',JSON.stringify(report,null,2));
