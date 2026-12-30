import {test} from "node:test";
import {strict as assert} from "node:assert";
import {calculateReach, reconstructReachPath} from "./reach.js";
import type {MatchState,Player} from "./state.js";
test("LUGL audited layered reach: empty board, shortest equal-probability path",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor],ball:{kind:"offPitch"}};
 const result=calculateReach(match,actor);
 assert.equal(result.destinations.size,80);
 assert.equal(result.destinations.has(137),false);
 for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  if(!dx&&!dy)continue;
  const cost=Math.max(Math.abs(dx),Math.abs(dy));
  const node=result.destinations.get((5+dy)*26+7+dx);
  assert.ok(node);
  assert.equal(node.steps,cost);
  assert.equal(reconstructReachPath(node).length,cost);
  assert.ok(Math.abs(node.probability-(5/6)**Math.max(0,cost-2))<1e-7);
 }
});

test("LUGL audited reach: occupied squares and loose-ball terminal",()=>{
 const actor:Player={id:"p",side:0,position:{x:1,y:0},posture:"standing",ma:3,st:3,ag:3,av:8,skills:[],used:false};
 const ally:Player={...actor,id:"a",position:{x:0,y:0}};
 const match:MatchState={width:6,height:1,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,ally],ball:{kind:"loose",position:{x:3,y:0}}};
 const result=calculateReach(match,actor);
 assert.deepEqual([...result.destinations.keys()].sort((a,b)=>a-b),[2,3]);
 assert.equal(result.destinations.get(3)?.steps,2);
 assert.equal(result.destinations.get(3)?.probability,1);
});
test("LUGL audited reach: leaving a tackle zone reduces path probability",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6}};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy],ball:{kind:"offPitch"}};
 const result=calculateReach(match,actor);
 assert.equal(result.destinations.has(163),false);
 const escape=result.destinations.get(111);
 assert.ok(escape);
 assert.equal(escape.steps,1);
 assert.ok(Math.abs(escape.probability-2/3)<1e-7);
});

test("LUGL audited reach: carrier cannot propagate along opposing endzone",()=>{
 const actor:Player={id:"p",side:0,position:{x:4,y:2},posture:"standing",ma:3,st:3,ag:3,av:8,skills:[],used:false};
 const match:MatchState={width:6,height:5,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor],ball:{kind:"carried",playerId:"p"}};
 const result=calculateReach(match,actor);
 for(const node of result.destinations.values()){
  const path=reconstructReachPath(node);
  assert.ok(path.slice(0,-1).every(p=>p.x!==5));
 }
 assert.equal(result.destinations.get(17)?.steps,1);
});
test("LUGL audited reach: native rush estimate is independent of weather",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor],ball:{kind:"offPitch"}};
 for(const blizzard of [false,true]){
  const result=calculateReach(match,actor,{blizzard});
  const p=5/6;
  for(const [id,cost] of [[140,3],[141,4]] as const){
   const node=result.destinations.get(id);
   assert.ok(node);
   assert.equal(node.steps,cost);
   assert.ok(Math.abs(node.probability-p**(cost-2))<1e-7);
  }
  assert.equal(result.destinations.has(142),false);
 }
});

test("LUGL native reach: Sure Feet, Dodge and prone movement budget",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:4,st:3,ag:3,av:8,skills:["Sure Feet","Dodge"],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6},skills:[]};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy],ball:{kind:"offPitch"}};
 const standing=calculateReach(match,actor);
 assert.ok(Math.abs(standing.destinations.get(111)!.probability-8/9)<1e-7);
 const prone:Player={...actor,posture:"prone"};
 const result=calculateReach({...match,players:[prone]},prone);
 assert.equal(result.destinations.size,48);
 assert.equal(result.destinations.has(141),false);
 assert.ok(Math.abs(result.destinations.get(139)!.probability-35/36)<1e-7);
});

test("LUGL native distracted opponent occupies square without tackle zones",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6},distracted:true};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy],ball:{kind:"offPitch"}};
 const result=calculateReach(match,actor);
 assert.equal(result.destinations.has(163),false);
 assert.equal(result.destinations.get(111)?.probability,1);
 const alert=calculateReach({...match,players:[actor,{...enemy,distracted:false}]},actor);
 assert.ok(Math.abs(alert.destinations.get(111)!.probability-2/3)<1e-7);
});
