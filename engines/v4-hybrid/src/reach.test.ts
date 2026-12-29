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

import {calculateReachAlternatives} from "./reach.js";
test("native insertion retains shorter paths alongside improved longer paths",()=>{
 const actor:Player={...p,ma:6};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:8}};
 const match:MatchState={...m,players:[actor,enemy]};
 const before=JSON.stringify(match);
 const r=calculateReachAlternatives(match,actor);
 const paths=r.alternatives.get(key(7,8))!;
 assert.equal(paths.length,3);
 assert.equal(paths[0]!.steps,2);
 assert.equal(r.bestPaths.get(key(7,8))!.steps,4);
 assert.equal(r.bestPaths.get(key(7,8)),paths[paths.length-1]);

 for(let i=1;i<paths.length;i++){
  assert.ok(paths[i]!.steps>paths[i-1]!.steps);
  assert.ok(paths[i]!.probability>paths[i-1]!.probability);
 }
 for(const nodes of r.alternatives.values())for(const node of nodes){
  const path=reconstructReachPath(node);
  const keys=path.map(q=>key(q.x,q.y));
  assert.equal(new Set(keys).size,keys.length);
  assert.ok(!keys.includes(key(5,7)));
  assert.ok(!keys.includes(key(6,8)));
 }
 assert.equal(JSON.stringify(match),before);
});
test("Reach alternatives discard longer equally safe paths on empty pitch",()=>{
 const r=calculateReachAlternatives(m,p);
 for(const nodes of r.alternatives.values())assert.equal(nodes.length,1);
 assert.equal(r.alternatives.get(key(7,7))![0]!.probability,1);
 assert.equal(r.alternatives.has(key(5,7)),false);
});

import {ReachCache} from "./reach-cache.js";
test("Reach cache reuses compatible maps and separates policies and options",()=>{
 const cache=new ReachCache();
 const a=cache.lugl(m,p.id);
 assert.equal(cache.lugl(m,p.id,{spent:0,blizzard:false}),a);
 const d=cache.drefsante(m,p.id);
 assert.equal(cache.drefsante(m,p.id),d);
 assert.notEqual(a,d);
 const wet=cache.lugl(m,p.id,{blizzard:true});
 assert.notEqual(wet,a);
 assert.ok(wet.destinations.get(key(8,7))!.probability<a.destinations.get(key(8,7))!.probability);
 const spent=cache.lugl(m,p.id,{spent:1});
 assert.notEqual(spent,a);
 assert.equal(spent.destinations.has(key(9,7)),false);
});
test("Reach cache isolates changed board snapshots and explicit invalidation",()=>{
 const cache=new ReachCache();
 const a=cache.lugl(m,p.id);
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:7}};
 const next:MatchState={...m,players:[p,enemy]};
 const b=cache.lugl(next,p.id);
 assert.notEqual(a,b);
 assert.equal(a.destinations.has(key(6,7)),true);
 assert.equal(b.destinations.has(key(6,7)),false);
 cache.invalidate(m);
 assert.notEqual(cache.lugl(m,p.id),a);
 assert.equal(cache.lugl(next,p.id),b);
 cache.clear();
 assert.notEqual(cache.lugl(next,p.id),b);
});
test("Reach cache computes only the requested player and rejects unknown actors",()=>{
 const reserve:Player={...p,id:"reserve",position:null,availability:"reserve"};
 const match:MatchState={...m,players:[p,reserve]};
 const cache=new ReachCache();
 assert.ok(cache.lugl(match,p.id).destinations.size>0);
 assert.throws(()=>cache.lugl(match,reserve.id),/standing reach actor/);
 assert.throws(()=>cache.drefsante(match,"missing"),/unknown reach player/);
});

import {describeReachAlternatives} from "./reach.js";
test("native insertion retains shorter alternatives alongside LUGL best on a marked destination",()=>{
 const actor:Player={...p,ma:6};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:8}};
 const match:MatchState={...m,players:[actor,enemy]};
 const native=calculateReachAlternatives(match,actor);
 const lugl=calculateReach(match,actor);
 const k=key(7,8);
 const selected=describeReachAlternatives(native.alternatives.get(k)!)!;
 assert.equal(selected.best.steps,4);
 assert.equal(selected.alternatives.length,2);
 assert.equal(native.bestPaths.get(k),selected.best);
 assert.ok(Math.abs(lugl.destinations.get(k)!.probability-selected.best.probability)<1e-12);
 assert.ok(selected.alternatives.some(n=>n.steps===2&&n.probability<selected.best.probability));
});
test("native ordinary Reach is deterministic and cached separately",()=>{
 const cache=new ReachCache();
 const first=cache.drefsante(m,p.id);
 const second=calculateReachAlternatives(m,p);
 assert.deepEqual(first,second);
 assert.equal(cache.drefsante(m,p.id),first);
 assert.equal(describeReachAlternatives([]),undefined);
 for(const nodes of first.alternatives.values()){
  const selected=describeReachAlternatives(nodes)!;
  assert.equal(selected.best,nodes[0]);
  assert.equal(selected.alternatives.length,0);
 }
});

import {shortestAcceptableReachPath,acceptableReachPathOfCost,type ReachNode} from "./reach.js";
test("Drefsante best selection preserves Leap for near-equal probability",()=>{
 const a:ReachNode={position:{x:7,y:7},steps:2,probability:.8,previous:null,containsLeap:true};
 const b:ReachNode={...a,probability:.799995,containsLeap:false};
 assert.equal(describeReachAlternatives([a,b],a)!.best,b);
 assert.equal(describeReachAlternatives([b,a],b)!.best,b);
});
test("Drefsante shortest and exact-cost queries remain distinct from best",()=>{
 const short:ReachNode={position:{x:7,y:7},steps:2,probability:.5,previous:null,containsLeap:true};
 const safe:ReachNode={...short,steps:3,probability:.9,containsLeap:false};
 const nodes=[safe,short];
 assert.equal(describeReachAlternatives(nodes)!.best,safe);
 assert.equal(shortestAcceptableReachPath(nodes),short);
 assert.equal(acceptableReachPathOfCost(nodes,3),safe);
 assert.equal(acceptableReachPathOfCost(nodes,4),undefined);
 assert.equal(shortestAcceptableReachPath([]),undefined);
});
test("Drefsante remembered best map covers retained destinations only",()=>{
 const actor:Player={...p,ma:6,skills:["Leap"]};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:7}};
 const match:MatchState={...m,players:[actor,enemy]};
 const r=calculateReachAlternatives(match,actor);
 assert.equal(r.bestPaths.size,r.alternatives.size);
 for(const [k,nodes] of r.alternatives)assert.ok(nodes.includes(r.bestPaths.get(k)!));
 assert.deepEqual(r,calculateReachAlternatives(match,actor));
 assert.equal(r.bestPaths.has(key(5,7)),false);
 assert.equal(r.bestPaths.has(key(6,7)),false);
});

test("Drefsante exclusions prevent ordinary and Leap landing and intermediate visits",()=>{
 const actor:Player={...p,ma:6,skills:["Leap"]};
 const match:MatchState={...m,players:[actor]};
 const excluded=[{x:6,y:7},{x:7,y:7}];
 const normal=calculateReachAlternatives(match,actor);
 const filtered=calculateReachAlternatives(match,actor,{excludedDestinations:excluded});
 for(const q of excluded){
  assert.ok(normal.alternatives.has(key(q.x,q.y)));
  assert.equal(filtered.alternatives.has(key(q.x,q.y)),false);
  assert.equal(filtered.bestPaths.has(key(q.x,q.y)),false);
 }
 for(const nodes of filtered.alternatives.values())for(const n of nodes)
  assert.ok(reconstructReachPath(n).every(q=>!excluded.some(e=>distance(q,e)===0)));
 assert.ok(filtered.alternatives.has(key(5,6)));
});
test("Drefsante cache normalizes exclusion sets without contaminating LUGL",()=>{
 const cache=new ReachCache();
 const a={x:6,y:7},b={x:7,y:7};
 const normal=cache.drefsante(m,p.id);
 const lugl=cache.lugl(m,p.id);
 const filtered=cache.drefsante(m,p.id,{excludedDestinations:[a,b]});
 assert.notEqual(normal,filtered);
 assert.equal(cache.drefsante(m,p.id,{excludedDestinations:[b,a,b]}),filtered);
 assert.notEqual(cache.drefsante(m,p.id,{excludedDestinations:[a]}),filtered);
 assert.equal(cache.drefsante(m,p.id,{excludedDestinations:[]}),normal);
 assert.equal(cache.lugl(m,p.id),lugl);
 assert.ok(lugl.destinations.has(key(a.x,a.y)));
});
test("Drefsante exclusions reject out-of-pitch destinations before caching",()=>{
 const cache=new ReachCache();
 const options={excludedDestinations:[{x:-1,y:7}]};
 assert.throws(()=>calculateReachAlternatives(m,p,options),/invalid excluded reach destination/);
 assert.throws(()=>cache.drefsante(m,p.id,options),/invalid excluded reach destination/);
 assert.ok(cache.drefsante(m,p.id).bestPaths.size>0);
});

import {nativePathIdentityKey} from "./drefsante-path-identity.js";
import {reconstructReachEdges} from "./reach.js";
test("Drefsante retained paths have distinct native identities per destination",()=>{
 const actor:Player={...p,ma:6,skills:["Leap"]};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:7}};
 const match:MatchState={...m,players:[actor,enemy]};
 const result=calculateReachAlternatives(match,actor);
 let leapPaths=0;
 for(const nodes of result.alternatives.values()){
  const identities=nodes.map(node=>{
   const edges=reconstructReachEdges(node);
   const leap=edges.find(e=>e.kind==="leap");
   if(leap)leapPaths++;
   return nativePathIdentityKey({squares:edges.map(e=>key(e.destination.x,e.destination.y)),leapDestination:leap?key(leap.destination.x,leap.destination.y):null});
  });
  assert.equal(new Set(identities).size,identities.length);
 }
 assert.ok(leapPaths>0);
});

import {redundantLeapExtension} from "./drefsante-leap-policy.js";
import {prepareReachGrid} from "./reach-grid.js";
import {onPitch} from "./state.js";
test("Drefsante retained Leap extensions are not redundant under the native guard",()=>{
 const actor:Player={...p,ma:6,skills:["Leap"]};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:7}};
 const match:MatchState={...m,players:[actor,enemy]};
 const grid=prepareReachGrid(match,actor);
 const guard={onPitch:(q:Player["position"] & {})=>onPitch(match,q),
  occupied:(q:Player["position"] & {})=>grid.occupied[grid.index(q)]!==0,
  zones:(q:Player["position"] & {})=>grid.zones[grid.index(q)]!};
 const result=calculateReachAlternatives(match,actor);
 let initialLeaps=0;
 for(const nodes of result.alternatives.values())for(const node of nodes){
  const edges=reconstructReachEdges(node);
  for(let i=0;i<edges.length;i++){
   const edge=edges[i]!;
   if(edge.kind!=="leap")continue;
   if(i===0)initialLeaps++;
   else assert.equal(redundantLeapExtension(edges[i-1]!.destination,edge.destination,guard),false);
  }
 }
 assert.ok(initialLeaps>0);
});

test("Drefsante initial Dodge and Pro availability affect a forced first dodge",()=>{
 const actor:Player={...p,skills:["Dodge","Pro"]};
 const enemy:Player={...p,id:"e",side:1,position:{x:5,y:8}};
 const match:MatchState={...m,players:[actor,enemy]};
 const target=key(5,6);
 const available=calculateReachAlternatives(match,actor).bestPaths.get(target)!.probability;
 const dodgeSpent=calculateReachAlternatives(match,actor,{dodgeUsed:true}).bestPaths.get(target)!.probability;
 const bothSpent=calculateReachAlternatives(match,actor,{dodgeUsed:true,proUsed:true}).bestPaths.get(target)!.probability;
 assert.ok(available>dodgeSpent);
 assert.ok(dodgeSpent>bothSpent);
});
test("Drefsante initial Sure Feet availability affects a required rush",()=>{
 const actor:Player={...p,skills:["Sure Feet"]};
 const match:MatchState={...m,players:[actor]};
 const target=key(8,7);
 const available=calculateReachAlternatives(match,actor).bestPaths.get(target)!.probability;
 const spent=calculateReachAlternatives(match,actor,{sureFeetUsed:true}).bestPaths.get(target)!.probability;
 assert.ok(available>spent);
});
test("Drefsante cache separates each initial skill flag",()=>{
 const cache=new ReachCache();
 const base=cache.drefsante(m,p.id);
 for(const options of [{dodgeUsed:true},{sureFeetUsed:true},{proUsed:true},{dodgeAttempted:true}]){
  const variant=cache.drefsante(m,p.id,options);
  assert.notEqual(variant,base);
  assert.equal(cache.drefsante(m,p.id,options),variant);
 }
 assert.equal(cache.drefsante(m,p.id,{dodgeUsed:false,sureFeetUsed:false,proUsed:false,dodgeAttempted:false}),base);
});

test("Drefsante repeated neighbour scheduling terminates on a symmetric open board",()=>{
 const actor:Player={...p,ma:3};
 const match:MatchState={...m,players:[actor]};
 const result=calculateReachAlternatives(match,actor);
 assert.equal(result.bestPaths.size,120);
 for(const [k,nodes] of result.alternatives){
  assert.equal(nodes.length,1);
  const node=nodes[0]!;
  assert.equal(node,result.bestPaths.get(k));
  assert.equal(node.steps,distance(actor.position!,node.position));
  assert.equal(new Set(reconstructReachPath(node).map(q=>key(q.x,q.y))).size,node.steps);
 }
});
test("Drefsante repeated passes preserve exclusions and unique source identities",()=>{
 const actor:Player={...p,ma:4,skills:["Leap","Dodge"]};
 const enemy:Player={...p,id:"e",side:1,position:{x:6,y:8}};
 const match:MatchState={...m,players:[actor,enemy]};
 const blocked={x:6,y:7};
 const result=calculateReachAlternatives(match,actor,{excludedDestinations:[blocked]});
 assert.ok(result.bestPaths.size>0);
 for(const [k,nodes] of result.alternatives){
  assert.ok(nodes.includes(result.bestPaths.get(k)!));
  const identities=nodes.map(node=>{
   const edges=reconstructReachEdges(node);
   assert.ok(edges.every(e=>distance(e.destination,blocked)!==0));
   const leap=edges.find(e=>e.kind==="leap");
   const sources=[actor.position!,...edges.slice(0,-1).map(e=>e.destination)];
   return nativePathIdentityKey({squares:sources.map(q=>key(q.x,q.y)),leapDestination:leap?key(leap.destination.x,leap.destination.y):null});
  });
  assert.equal(new Set(identities).size,identities.length);
 }
 assert.deepEqual(result,calculateReachAlternatives(match,actor,{excludedDestinations:[blocked]}));
});
