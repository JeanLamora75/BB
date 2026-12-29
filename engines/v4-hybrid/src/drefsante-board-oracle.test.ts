import {test} from "node:test";
import {strict as assert} from "node:assert";
import {exportNativeReach} from "./drefsante-reach-export.js";
import {calculateReachAlternatives} from "./reach.js";
import type {MatchState,Player} from "./state.js";
test("Drefsante empty board oracle: all 80 non-origin destinations",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor],ball:{kind:"offPitch"}};
 const result=calculateReachAlternatives(match,actor);
 // Java ReachBoardOracle: 81 entries including origin id 137, cost 1, probability 1.
 // Origin is represented separately in V4; do not silently count it as a legal move.
 assert.equal(result.bestPaths.size,80);
 for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
  if(!dx&&!dy)continue;
  const cost=Math.max(Math.abs(dx),Math.abs(dy));
  const id=(5+dy)*26+7+dx;
  const node=result.bestPaths.get(id);
  assert.ok(node,"missing native destination "+id);
  assert.equal(node.steps,cost);
  assert.ok(Math.abs(node.probability-(5/6)**Math.max(0,cost-2))<1e-12,"probability "+id);
 }
 assert.equal(result.origin.steps,0);
 assert.equal(result.bestPaths.has(137),false);
 const native=exportNativeReach(result,match.width);
 assert.equal(native.length,81);
 assert.deepEqual(native.find(e=>e.caseId===137),{caseId:137,cost:1,probability:1,stationary:true});
 assert.equal(native.filter(e=>e.stationary).length,1);
});
