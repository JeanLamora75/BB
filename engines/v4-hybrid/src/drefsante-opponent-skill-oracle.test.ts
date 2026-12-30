import {test} from "node:test";
import {strict as assert} from "node:assert";
import {calculateReachAlternatives} from "./reach.js";
import {exportNativeReach} from "./drefsante-reach-export.js";
import type {MatchState,Player} from "./state.js";
const fixtures={"Tackle":[[4,0.462962962962963,[29,30,31,32,33,34,35,36,37,55,63,81,89,107,115,133,141,159,167,185,186,187,188,190,191,192,193]],[3,0.5555555555555556,[56,57,58,59,60,61,62,82,88,108,114,134,140,160,161,162,164,165,166]],[2,0.6666666666666666,[83,84,85,86,87,109,113,135,136,138,139]],[1,0.6666666666666666,[110,111,112]],[1,1,[137]],[2,0.25,[189]],[4,0.2314814814814815,[211,215,219,237,238,239,240,241,242,243,244,245]],[3,0.2777777777777778,[212,213,214,216,217,218]]],"PrehensileTail":[[4,0.5208333333333334,[29,30,31,32,33,34,35,36,37,55,63,81,89,107,115,133,141,159,167,185,186,187,188,190,191,192,193]],[3,0.625,[56,57,58,59,60,61,62,82,88,108,114,134,140,160,161,165,166]],[2,0.75,[83,84,85,86,87,109,113,135,139]],[1,0.75,[110,111,112,136,138,162,164]],[1,1,[137]],[2,0.515625,[189]],[4,0.3580729166666667,[211,215,219,237,238,239,240,241,242,243,244,245]],[3,0.4296875,[212,213,214,216,217,218]]],"Tentacles":[[4,0.44581618655692734,[29,30,31,32,33,34,35,36,37,55,63,81,89,107,115,133,141,159,167,185,186,192,193]],[3,0.5349794238683128,[56,57,58,59,60,61,62,82,88,108,114,134,140,160,161,165,166]],[2,0.6419753086419753,[83,84,85,86,87,109,113,135,139]],[1,0.6419753086419753,[110,111,112]],[1,0.75,[136,138,162,164]],[1,1,[137]],[2,0.45138888888888884,[187,191]],[2,0.515625,[188,189,190]],[4,0.3134645061728395,[211,215,219,237,238,239,240,241,242,243,244,245]],[3,0.3761574074074074,[212,213,214,216,217,218]]]} as const;
for(const [skill,groups] of Object.entries(fixtures))test("native opponent skill: "+skill,()=>{
 const actor:Player={id:"p",side:0,position:{x:7,y:5},posture:"standing",ma:2,st:3,ag:3,av:8,skills:["Dodge"],used:false};
 const enemy:Player={...actor,id:"e",side:1,position:{x:7,y:6},skills:[skill==="PrehensileTail"?"Prehensile Tail":skill]};
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players:[actor,enemy],ball:{kind:"offPitch"}};
 const expected=groups.flatMap(([cost,probability,ids])=>Array.from(ids as readonly number[],caseId=>({caseId,cost,probability})));
 const actual=exportNativeReach(calculateReachAlternatives(match,actor),match.width);
 const byId=new Map(actual.map(e=>[e.caseId,e]));
 const differences:string[]=[];
 for(const e of expected){const a=byId.get(e.caseId);if(!a||a.cost!==e.cost||Math.abs(a.probability-e.probability)>1e-12)differences.push(JSON.stringify({expected:e,actual:a??null}));}
 const ids=new Set<number>(expected.map(e=>e.caseId));
 for(const a of actual)if(!ids.has(a.caseId))differences.push("unexpected "+JSON.stringify(a));
 assert.equal(expected.length,80);
 assert.deepEqual(differences,[]);
});
