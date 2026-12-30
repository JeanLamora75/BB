import {test} from "node:test";
import {strict as assert} from "node:assert";
import {nativePathHash,javaHashSpread} from "./drefsante-path-hash.js";
import {nativeHashSetOrder,NativeTreeBinNotQualified} from "./drefsante-hash-order.js";
test("native path hash sums unique squares and leap contribution",()=>{
 assert.equal(nativePathHash([4,7,4],null),11);
 assert.equal(nativePathHash([4,7],9),321);
 assert.equal(javaHashSpread(65536),65537);
});
test("HashSet visits buckets rather than insertion order",()=>{
 assert.deepEqual(nativeHashSetOrder([7,3,1,0],x=>x),[0,1,3,7]);
});
test("HashSet preserves collision chain order",()=>{
 assert.deepEqual(nativeHashSetOrder([33,1,17,2],x=>x),[33,1,17,2]);
});
test("HashSet resize splits chains without reversing them",()=>{
 const values=[33,17,1, ...Array.from({length:10},(_,i)=>i+2)];
 assert.deepEqual(nativeHashSetOrder(values,x=>x),[33,1,2,3,4,5,6,7,8,9,10,11,17]);
});
test("HashSet spreads negative hashes",()=>{
 assert.deepEqual(nativeHashSetOrder([-1,-2,0,1],x=>x),[-1,0,-2,1]);
});
test("HashSet refuses unqualified tree bins",()=>{
 assert.throws(()=>nativeHashSetOrder(Array.from({length:12},(_,i)=>i*64),x=>x),/tree bin/);
});

import {shortestAcceptableReachPath,acceptableReachPathOfCost,type ReachNode} from "./reach.js";
test("native bucket order controls equal-cost selection without changing insertion history",()=>{
 const origin:ReachNode={position:{x:0,y:0},steps:0,probability:1,previous:null};
 const nodes:ReachNode[]=[7,3,1].map(x=>({position:{x,y:1},steps:2,probability:0.8,previous:origin}));
 const ordered=nativeHashSetOrder(nodes,n=>n.position.x);
 assert.equal(shortestAcceptableReachPath(ordered),nodes[2]);
 assert.equal(acceptableReachPathOfCost(ordered,2),nodes[2]);
 assert.deepEqual(nodes.map(n=>n.position.x),[7,3,1]);
});

test("tree-bin diagnostic identifies the first unqualified insertion",()=>{
 const values=Array.from({length:11},(_,i)=>i*64);
 assert.doesNotThrow(()=>nativeHashSetOrder(values.slice(0,10),x=>x));
 assert.throws(()=>nativeHashSetOrder(values,x=>x),(error:unknown)=>{
  assert.ok(error instanceof NativeTreeBinNotQualified);
  assert.equal(error.capacity,64);
  assert.equal(error.bucketIndex,0);
  assert.equal(error.bucketSize,11);
  return true;
 });
});
