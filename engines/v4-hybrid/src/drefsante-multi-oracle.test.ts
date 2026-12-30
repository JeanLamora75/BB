import {test} from "node:test";
import {strict as assert} from "node:assert";
import {calculateReachAlternatives} from "./reach.js";
import {exportNativeReach} from "./drefsante-reach-export.js";
import type {MatchState,Player} from "./state.js";
test("native two-opponent board",()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:[],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6}};
 const enemy2:Player={...enemy,id:"f",position:{x:8,y:5}};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy,enemy2],ball:{kind:"offPitch"}};
 const groups=[[4,0.462962962962963,[29,30,31,32,33,34,35,55,61,81,87,107,113,133,159,185,186,187,188]],[4,0.2314814814814815,[36,37,63,89,115,140,141,211,215,237,238,239,240,241]],[3,0.5555555555555556,[56,57,58,59,60,82,86,108,112,134,160,161,162]],[3,0.2777777777777778,[62,88,114,212,213,214]],[2,0.6666666666666666,[83,84,85,109,111,135,136]],[1,0.6666666666666666,[110]],[1,1,[137]],[2,0.25,[139,189]],[1,0.3333333333333333,[164]],[3,0.18518518518518517,[165,166,190,192,216,217,218]],[4,0.15432098765432098,[167,193,219,242,243,244,245]],[2,0.2222222222222222,[191]]] as const;
 const expected=groups.flatMap(([cost,probability,ids])=>Array.from(ids as readonly number[],caseId=>({caseId,cost,probability})));
 const actual=exportNativeReach(calculateReachAlternatives(match,actor),match.width);
 const byId=new Map(actual.map(e=>[e.caseId,e]));
 const differences:string[]=[];
 for(const e of expected){const a=byId.get(e.caseId);if(!a||a.cost!==e.cost||Math.abs(a.probability-e.probability)>1e-12)differences.push(JSON.stringify({expected:e,actual:a??null}));}
 const ids=new Set<number>(expected.map(e=>e.caseId));
 for(const a of actual)if(!ids.has(a.caseId))differences.push("unexpected "+JSON.stringify(a));
 assert.equal(expected.length,79);
 assert.deepEqual(differences,[]);
});
