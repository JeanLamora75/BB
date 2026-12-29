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

test("Drefsante adjacent opponent oracle: full native map",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6}};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy],ball:{kind:"offPitch"}};
 // ReachEnemyOracle, original JAR, measured 80 rows; grouped by identical cost/probability.
 const groups=[[4,0.462962962962963,[29,30,31,32,33,34,35,36,37,55,63,81,89,107,115,133,141,159,167,185,186,187,188,190,191,192,193]],[3,0.5555555555555556,[56,57,58,59,60,61,62,82,88,108,114,134,140,160,161,162,164,165,166]],[2,0.6666666666666666,[83,84,85,86,87,109,113,135,136,138,139]],[1,0.6666666666666666,[110,111,112]],[1,1,[137]],[2,0.25,[189]],[4,0.2314814814814815,[211,215,219,237,238,239,240,241,242,243,244,245]],[3,0.2777777777777778,[212,213,214,216,217,218]]] as const;
 const expected=groups.flatMap(([cost,probability,ids])=>ids.map(caseId=>({caseId,cost,probability})));
 const actual=exportNativeReach(calculateReachAlternatives(match,actor),match.width);
 const byId=new Map(actual.map(e=>[e.caseId,e]));
 const differences:string[]=[];
 for(const e of expected){
  const a=byId.get(e.caseId);
  if(!a||a.cost!==e.cost||Math.abs(a.probability-e.probability)>1e-12)
   differences.push(JSON.stringify({expected:e,actual:a??null}));
 }
 const ids=new Set<number>(expected.map(e=>e.caseId));
 for(const a of actual)if(!ids.has(a.caseId))differences.push("unexpected "+JSON.stringify(a));
 assert.equal(expected.length,80);
 assert.deepEqual(differences,[]);
});
