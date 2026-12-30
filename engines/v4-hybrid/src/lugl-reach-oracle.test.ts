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
  assert.ok(Math.abs(node.probability-(5/6)**Math.max(0,cost-2))<1e-12);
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
 assert.ok(Math.abs(escape.probability-2/3)<1e-12);
});
