import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {nativeCarrierTouchdownProposal} from "./drefsante-touchdown.js";
const p=(id:string,side:Side,x:number,y:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag:3,av:8,skills,used:false});
test("D03 native carrier-only destination/probability; document unresolved R2 ordered-path divergences",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-touchdown-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,96);
 const errors:string[]=[],pathDivergences:number[]=[];
 for(const row of rows){
  const [,,n,rawX,home,skills,prob,path]=row.split("|"),k=Number(n)%4;
  const side:Side=home==="1"?0:1,opp:Side=side===0?1:0,sign=side===0?1:-1,x=side===0?Number(rawX):25-Number(rawX);
  const players=[p("a",side,x,7,skills==="-"?[]:[skills!])];
  if(k===1||k===2)players.push(p("b",opp,x+sign,7,["Tackle"]));
  if(k===2)players.push(p("c",opp,x+sign,8,[]));
  if(k===3)players.push(p("d",side,side===0?24:1,6,[]),p("e",side,side===0?24:1,9,[]));
  const s:MatchState={width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"a"}};
  const t=beginTurn(s),actual=nativeCarrierTouchdownProposal(t);
  if(!actual){if(prob!=="-")errors.push(row+" => -");continue;}
  if(actual.action.kind!=="move"){errors.push(row+" => "+actual.action.kind);continue;}
  const route=[7*26+x,...actual.action.path.map(e=>e.destination.y*26+e.destination.x)].join(",");
  if(prob==="-"||Math.abs(actual.probability-Number(prob))>1e-12||route.split(",").at(-1)!==path?.split(",").at(-1))errors.push(row+" => "+actual.probability+"|"+route);
  if(route!==path)pathDivergences.push(Number(n));
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
 // Native paths ending at the same chosen square may still be different.
 // Do not mistake this regression baseline for full ordered-path equivalence.
 assert.deepEqual(pathDivergences,[60,63,64,67,68,71,84,85,86,87,88,89,90,91,92,93,94,95]);
});
