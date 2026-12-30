import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const {NativeHashSet}=await import(pathToFileURL(resolve(process.argv[2],"drefsante-hash-order.js")));
const {shortestAcceptableReachPath,acceptableReachPathOfCost}=await import(pathToFileURL(resolve(process.argv[2],"reach.js")));
let cases=0,comparisons=0,selections=0;
for(const file of process.argv.slice(3)){
 for(const line of readFileSync(file,"utf8").split(/\r?\n/).filter(s=>s.startsWith("{"))){
  const {label,hashes,ranks,orders,shortest,exact}=JSON.parse(line);
  assert.ok(hashes.length>0&&hashes.length===ranks.length&&hashes.length===orders.length,label);
  const set=new NativeHashSet(id=>hashes[id],id=>ranks[id]);
  for(let i=0;i<hashes.length;i++){
   set.add(i);assert.deepEqual(set.values(),orders[i],label+" insertion "+(i+1));comparisons++;
  }
  if(shortest!==undefined){
   const paths=set.values().map(id=>({position:{x:id,y:0},steps:2,probability:0.8,previous:null}));
   assert.equal(shortestAcceptableReachPath(paths)?.position.x,shortest,label+" shortest");
   assert.equal(acceptableReachPathOfCost(paths,2)?.position.x,exact,label+" exact");
   selections+=2;
  }
  cases++;
 }
}
assert.ok(cases&&comparisons,"No oracle data");
console.log(JSON.stringify({cases,comparisons,selections,differences:0}));
