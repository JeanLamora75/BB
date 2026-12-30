import {test} from "node:test";
import {strict as assert} from "node:assert";
import {applyBlock,followStateFacts} from "./block-transition.js";
import type {MatchState,Player} from "./state.js";
const player=(id:string,side:0|1,x:number):Player=>({id,side,position:{x,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false});
const initial:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[player("a",0,5),player("d",1,6)],ball:{kind:"carried",playerId:"d"}};
const push={push:true,attackerDown:false,defenderDown:false};
test("optional follow changes attacker position but not push destination",()=>{
 const yes=applyBlock(initial,"a","d",push,42,false,()=>true);
 const no=applyBlock(initial,"a","d",push,42,false,()=>false);
 assert.deepEqual(yes.match.players[0]!.position,{x:6,y:7});
 assert.deepEqual(no.match.players[0]!.position,{x:5,y:7});
 assert.deepEqual(yes.match.players[1],no.match.players[1]);
 assert.ok(yes.events.includes("followUp"));
 assert.ok(!no.events.includes("followUp"));
 assert.deepEqual(initial.players[0]!.position,{x:5,y:7});
});
test("attacker down or no push never requests follow decision",()=>{
 for(const effect of [{...push,attackerDown:true},{...push,push:false}]){
  const r=applyBlock(initial,"a","d",effect,42,false,()=>{throw new Error("unexpected follow");});
  assert.ok(!r.events.includes("followUp"));
 }
});
test("follow context preserves pre-push possession and original destination",()=>{
 let called=false;
 applyBlock(initial,"a","d",push,42,false,c=>{
  called=true;
  const facts=followStateFacts(c);
  assert.equal(facts.defenderCarrier,true);
  assert.equal(facts.attackerCarrier,false);
  assert.equal(facts.teamHasBall,false);
  assert.deepEqual(c.destination,{x:6,y:7});
  assert.deepEqual(c.before.players[1]!.position,c.destination);
  assert.notDeepEqual(c.defender.position,c.destination);
  return false;
 });
 assert.ok(called);
});

import {projectLuglPhysicalBlock,projectBlock,replayLuglBlockEffect} from "./block-transition.js";
import {enumerateLugl} from "./lugl-enumeration.js";
test("physical block replay matches exhaustive injury states without pruning",()=>{
 const s:MatchState={...initial,ball:{kind:"loose",position:{x:15,y:7}}};
 const effect={push:false,attackerDown:true,defenderDown:true};
 const before=JSON.stringify(s);
 const exact=projectBlock(s,"a","d",effect);
 const replay=enumerateLugl(draw=>replayLuglBlockEffect(s,"a","d",effect,draw),0,4096);
 assert.equal(replay.capped,false);
 for(const b of exact.branches){
  const mass=replay.outcomes.filter(o=>JSON.stringify(o.state.match)===JSON.stringify(b.match)&&o.state.turnover===b.turnover).reduce((a,o)=>a+o.probability,0);
  assert.ok(Math.abs(mass-b.probability)<1e-6);
 }
 assert.equal(JSON.stringify(s),before);
});
test("selective full block normalizes once and retains turnover branches",()=>{
 const r=projectLuglPhysicalBlock(initial,"a","d");
 assert.ok(Math.abs(r.outcomes.reduce((s,o)=>s+o.probability,0)-1)<1e-12);
 assert.ok(r.outcomes.some(o=>o.state.turnover));
 assert.ok(r.outcomes.some(o=>!o.state.turnover));
});

test("LUGL BB2016 push prefers the empty square nearest the sideline",()=>{
 const s:MatchState={...initial,ball:{kind:"loose",position:{x:15,y:7}}};
 const r=enumerateLugl(draw=>replayLuglBlockEffect(s,"a","d",push,draw),0,4096);
 assert.equal(r.outcomes.length,1);
 assert.deepEqual(r.outcomes[0]!.state.match.players[1]!.position,{x:7,y:8});
 assert.deepEqual(r.outcomes[0]!.state.match.players[0]!.position,{x:6,y:7});
});
test("LUGL BB2016 chain push stops at Stand Firm without following",()=>{
 const s:MatchState={...initial,players:[...initial.players,...[6,7,8].map((y,i)=>({...player("wall"+i,1,7),position:{x:7,y},skills:["Stand Firm"] as Player["skills"]}))],ball:{kind:"loose",position:{x:15,y:7}}};
 const r=enumerateLugl(draw=>replayLuglBlockEffect(s,"a","d",push,draw),0,4096);
 assert.equal(r.outcomes.length,1);
 assert.deepEqual(r.outcomes[0]!.state.match,s);
 assert.equal(r.outcomes[0]!.state.turnover,false);
});
