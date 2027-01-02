import {test} from "node:test";
import {strict as assert} from "node:assert";
import {nativeMinMovement,sortNativeWorklist,nativeDistanceCache} from "./drefsante-distance.js";
import type {Position} from "./state.js";
const origin={x:4,y:4};
const free=()=>false;
test("native distance uses maximum coordinate difference",()=>{
 assert.equal(nativeMinMovement(origin,origin,free),0);
 assert.equal(nativeMinMovement(origin,{x:8,y:6},free),4);
 assert.equal(nativeMinMovement(origin,{x:0,y:0},free),4);
});
test("intermediate diagonal obstacle adds exactly one in every direction",()=>{
 for(const dx of [-1,1])for(const dy of [-1,1]){
  const to={x:4+3*dx,y:4+3*dy};
  const occupied=(p:Position)=>p.x===4+dx&&p.y===4+dy;
  assert.equal(nativeMinMovement(origin,to,occupied),4);
  assert.equal(nativeMinMovement(origin,to,occupied,false),3);
 }
});
test("endpoints and non-diagonal obstacles do not add distance",()=>{
 const occupied=(p:Position)=>p.x===4&&p.y===4||p.x===7&&p.y===7;
 assert.equal(nativeMinMovement(origin,{x:7,y:7},occupied),3);
 assert.equal(nativeMinMovement(origin,{x:7,y:6},()=>true),3);
});
test("optional ball obstacle affects diagonal only when supplied",()=>{
 const to={x:7,y:7},ball={x:5,y:5};
 assert.equal(nativeMinMovement(origin,to,free,true,ball),4);
 assert.equal(nativeMinMovement(origin,to,free),3);
});
test("worklist sorts by adjusted distance and preserves input order on ties",()=>{
 const items=[{id:"diagonal",p:{x:6,y:6}},{id:"first",p:{x:7,y:4}},{id:"near",p:{x:5,y:4}},{id:"second",p:{x:4,y:7}}];
 const sorted=sortNativeWorklist(items,e=>e.p,origin,p=>p.x===5&&p.y===5);
 assert.deepEqual(sorted.map(e=>e.id),["near","diagonal","first","second"]);
 assert.equal(items[0]!.id,"diagonal");
});

test("snapshot cache shares reverse pairs but separates flags and changed boards",()=>{
 const match:import("./state.js").MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players:[],ball:{kind:"loose",position:{x:5,y:5}}};
 const cache=nativeDistanceCache(match),to={x:7,y:7};
 assert.equal(cache.distance(origin,to,true),4);
 assert.equal(cache.distance(to,origin,true),4);
 assert.equal(cache.cachedPairCount,1);
 assert.equal(cache.distance(origin,to,false),3);
 assert.equal(cache.distance(origin,to,true,false),3);
 assert.equal(cache.cachedPairCount,3);
 const moved={...match,ball:{kind:"offPitch" as const}};
 assert.equal(nativeDistanceCache(moved).distance(origin,to,true),3);
 assert.equal(cache.distance(origin,to,true),4);
});
