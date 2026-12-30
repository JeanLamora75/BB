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
