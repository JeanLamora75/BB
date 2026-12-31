import {test} from "node:test";
import {strict as assert} from "node:assert";
import {projectInjury,resolveInjury,type Injury} from "./injury.js";
import {rollD6} from "./state.js";

test("injury projection matches exhaustive independent four-die enumeration",()=>{
 for(let av=1;av<=12;av++)for(const thick of [false,true])for(const mighty of [false,true]){
  const counts:Record<Injury,number>={prone:0,stunned:0,ko:0,cas:0};
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++){
   const armour=a+b,injury=c+d+Number(mighty&&armour>av);
   const outcome:Injury=armour+Number(mighty)<=av?"prone":injury>=10?"cas":injury>=(thick?9:8)?"ko":"stunned";
   counts[outcome]++;
  }
  const branches=projectInjury(av,thick,mighty);
  assert.ok(Math.abs(branches.reduce((s,b)=>s+b.probability,0)-1)<1e-12);
  for(const outcome of Object.keys(counts) as Injury[])
   assert.equal(branches.find(b=>b.outcome===outcome)?.probability??0,counts[outcome]/1296);
 }
});
test("sampled injury uses the same armour and injury outcomes",()=>{
 for(let seed=1;seed<=256;seed++)for(const thick of [false,true])for(const mighty of [false,true]){
  const a=rollD6(seed),b=rollD6(a.seed),c=rollD6(b.seed),d=rollD6(c.seed);
  const armour=a.value+b.value,injury=c.value+d.value+Number(mighty&&armour>8);
  const broken=armour+Number(mighty)>8;
  const expected= !broken?"prone":injury>=10?"cas":injury>=(thick?9:8)?"ko":"stunned";
  const r=resolveInjury(8,thick,seed,mighty);
  assert.equal(r.outcome,expected);
  assert.equal(r.seed,broken?d.seed:b.seed);
  assert.ok(projectInjury(8,thick,mighty).some(x=>x.outcome===r.outcome));
 }
});
test("armour validation is shared",()=>{
 for(const av of [0,13,1.5,NaN]){
  assert.throws(()=>projectInjury(av,false),/invalid armour/);
  assert.throws(()=>resolveInjury(av,false,1),/invalid armour/);
 }
});

 test("persistent injuries add to injury only, including Mighty Blow and Thick Skull",()=>{
 for(let n=0;n<=4;n++)for(const thick of [false,true])for(const mighty of [false,true]){
 const counts:Record<Injury,number>={prone:0,stunned:0,ko:0,cas:0};
 for(let a=2;a<=12;a++)for(let b=2;b<=12;b++){
 const total=b+n+Number(mighty&&a>8);
 const outcome:Injury=a+Number(mighty)<=8?"prone":total>=10?"cas":total>=(thick?9:8)?"ko":"stunned";
 counts[outcome]+=(6-Math.abs(7-a))*(6-Math.abs(7-b));
 }
 const actual=projectInjury(8,thick,mighty,n);
 for(const outcome of Object.keys(counts) as Injury[])assert.equal(actual.find(x=>x.outcome===outcome)?.probability??0,counts[outcome]/1296);
 }
 });
