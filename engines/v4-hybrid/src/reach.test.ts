import {test} from "node:test";
import {strict as assert} from "node:assert";
import {calculateReach,reconstructReachPath} from "./reach.js";
import {distance} from "./move-checks.js";
import type {MatchState,Player} from "./state.js";
const p:Player={id:"p",side:0,position:{x:5,y:7},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[p],ball:{kind:"offPitch"}};
const key=(x:number,y:number)=>y*m.width+x;
test("Reach retains shortest equal-probability paths and ordinary rush costs",()=>{
 const r=calculateReach(m,p);
 assert.equal(r.destinations.has(key(5,7)),false);
 for(const [x,steps,prob] of [[7,2,1],[8,3,5/6],[9,4,25/36]]){
  const n=r.destinations.get(key(x!,7))!;
  assert.equal(n.steps,steps);
  assert.ok(Math.abs(n.probability-prob!)<1e-12);
  const path=reconstructReachPath(n);
  assert.equal(path.length,steps);
  assert.deepEqual(path[path.length-1],{x,y:7});
  let previous=p.position!;
  for(const q of path){assert.equal(distance(previous,q),1);previous=q;}
 }
 assert.equal(r.destinations.has(key(10,7)),false);
});
test("Reach excludes occupied squares and prices leaving opposing tackle zones",()=>{
 const enemy:Player={...p,id:"e",side:1,position:{x:5,y:8}};
 const r=calculateReach({...m,players:[p,enemy]},p);
 assert.equal(r.destinations.has(key(5,8)),false);
 assert.ok(Math.abs(r.destinations.get(key(5,6))!.probability-2/3)<1e-12);
});
test("Reach stops expanding paths at loose ball and scoring destinations",()=>{
 const r=calculateReach({...m,ball:{kind:"loose",position:{x:6,y:7}}},p);
 assert.ok(r.destinations.has(key(6,7)));
 for(const n of r.destinations.values()){
  const path=reconstructReachPath(n);
  assert.ok(!path.slice(0,-1).some(q=>q.x===6&&q.y===7));
 }
 const carrier:Player={...p,position:{x:24,y:7}};
 const scored=calculateReach({...m,players:[carrier],ball:{kind:"carried",playerId:p.id}},carrier);
 for(const n of scored.destinations.values())
  assert.ok(!reconstructReachPath(n).slice(0,-1).some(q=>q.x===25));
});
