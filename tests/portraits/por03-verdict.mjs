import {readFileSync,writeFileSync} from 'node:fs';
const r=JSON.parse(readFileSync('por03-results/campaigns.json','utf8'));
const c4=JSON.parse(readFileSync('por03-results/resilience.json','utf8'));
const gates=[];
const observations=[];
const gate=(id,ok,details)=>gates.push({id,ok:Boolean(ok),details});
gate('C1-volume',r.C1?.rows?.length===1000,r.C1?.rows?.length);
gate('C2-volume',r.C2?.length===9&&r.C2.every(x=>x.rows.length===200),r.C2?.length);
gate('C3-volume',r.C3?.length===3&&[1,2,4].every(n=>r.C3.some(x=>x.workers===n&&x.rows.length===1000)),r.C3?.length);
gate('C4-volume',c4.rows?.length===100&&c4.rows.every(x=>x.ok),c4.rows?.length);
const rows=[...(r.C1?.rows??[]),...(r.C2??[]).flatMap(x=>x.rows),...(r.C3??[]).flatMap(x=>x.rows)];
gate('CA24-valid-alpha',rows.length===5800&&rows.every(x=>['PASS','OPAQUE_BACKGROUND_ACCEPTED'].includes(x.alphaStatus)&&x.alphaExtrema?.[1]>0),{total:rows.length,transparent:rows.filter(x=>x.alphaStatus==='PASS').length,opaqueAccepted:rows.filter(x=>x.alphaStatus==='OPAQUE_BACKGROUND_ACCEPTED').length,waiver:'2026-12-14: native backgrounds accepted; future transparency handled by assets'});
for(const run of r.C3??[]){
 for(const [species,target] of Object.entries({human:100,orc:100,elf:200,dwarf:300})){
  const s=run.species[species];
  const actual=s.compositionMs.p95;
  if(run.workers===4){
   gate('CA39-4-measurement-'+species,Number.isFinite(actual),{actual});
   observations.push({id:'CA39-4-'+species,actual,target,withinTarget:actual<=target,blocking:false});
  }else gate('CA39-'+run.workers+'-'+species,Number.isFinite(actual)&&actual<=target,{actual,target});
  gate('RSS-'+run.workers+'-'+species,Number.isFinite(s.rssMiB.max)&&s.rssMiB.max<=320,s.rssMiB.max);
 }
}
gate('L1-budget',rows.length===5800&&rows.every(x=>Number.isFinite(x.cacheBytes)&&x.cacheBytes<=128*1024*1024),Math.max(0,...rows.map(x=>x.cacheBytes??0)));
const result={status:gates.every(x=>x.ok)?'MEASURED_GATES_PASS_NOT_FULL_HOMOLOGATION':'NONCONFORMING',gates,observations};
writeFileSync('por03-results/verdict.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
if(gates.some(x=>!x.ok))process.exitCode=1;
