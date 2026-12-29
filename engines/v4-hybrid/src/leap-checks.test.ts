import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation,consumeLeap} from "./activation.js";
import {prepareLeapChecks,leapDestinations,leapAgilityCheck} from "./leap-checks.js";
import {probability} from "./dice.js";
import {calculateReachAlternatives,reconstructReachEdges} from "./reach.js";
import {ReachCache} from "./reach-cache.js";
import {projectMoveChecks} from "./move-resolution.js";
import type {MatchState,Player} from "./state.js";
const p:Player={id:"p",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:["Leap"],used:false};
const e:Player={...p,id:"e",side:1,position:{x:6,y:7},skills:[]};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[p,e],ball:{kind:"offPitch"}};
test("Leap geometry, cost, agility and occupied destinations",()=>{
 const to={x:7,y:7};
 assert.ok(leapDestinations(m,p,p.position!,2,false).some(q=>q.x===7&&q.y===7));
 assert.throws(()=>prepareLeapChecks(m,p,p.position!,e.position!,0,false),/illegal leap/);
 assert.throws(()=>prepareLeapChecks(m,p,p.position!,to,0,true),/illegal leap/);
 const result=prepareLeapChecks(m,p,p.position!,to,6,false);
 assert.equal(result.movementCost,2);
 assert.deepEqual(result.checks.map(c=>c.kind),["rush","rush","leap"]);
 assert.equal(probability(leapAgilityCheck(p)),.5);
 assert.equal(probability(leapAgilityCheck({...p,skills:["Leap","Very Long Legs"]})),2/3);
});
test("Leap resource is consumed once without mutating input",()=>{
 const t=beginActivation(beginTurn(m),p.id,"move");
 const next=consumeLeap(t);
 assert.equal(next.activation!.movementSpent,2);
 assert.equal(next.activation!.leapUsed,true);
 assert.equal(t.activation!.movementSpent,0);
 assert.throws(()=>consumeLeap(next),/leap unavailable/);
});
test("Leap cannot consume Dodge, Sure Feet or Sure Hands",()=>{
 const initial={dodge:true,sureFeet:true,sureHands:true,teamRerolls:1,teamRerollUsed:false};
 const checks=prepareLeapChecks(m,p,p.position!,{x:7,y:7},0,false).checks;
 const branches=projectMoveChecks(checks,initial,()=>true);
 assert.equal(branches.filter(b=>b.failure===null).reduce((s,b)=>s+b.probability,0),.75);
 assert.ok(branches.every(b=>b.state.dodge&&b.state.sureFeet&&b.state.sureHands));
});
test("Reach preserves leap edge cost and cache separates consumed leap",()=>{
 const cache=new ReachCache();
 const available=cache.drefsante(m,p.id);
 const consumed=cache.drefsante(m,p.id,{leapUsed:true});
 assert.notEqual(available,consumed);
 assert.equal(cache.drefsante(m,p.id),available);
 const paths=[...available.alternatives.values()].flat();
 assert.ok(paths.some(n=>n.containsLeap));
 for(const n of paths){
  const edges=reconstructReachEdges(n);
  assert.equal(edges.reduce((s,e)=>s+e.movementCost,0),n.steps);
  assert.ok(edges.filter(e=>e.kind==="leap").length<=1);
 }
 assert.ok([...consumed.alternatives.values()].flat().every(n=>!n.containsLeap));
 assert.deepEqual(available,calculateReachAlternatives(m,p));
});
