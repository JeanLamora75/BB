import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {nativeCarrierTouchdownProposal} from "./drefsante-touchdown.js";
const p=(id:string,side:Side,x:number,y:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag:3,av:8,skills,used:false});
test("D03 native carrier-only destination, probability and ordered path on 96 scenarios",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-touchdown-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,96);
 const errors:string[]=[];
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
  if(prob==="-"||Math.abs(actual.probability-Number(prob))>1e-12||route!==path)errors.push(row+" => "+actual.probability+"|"+route);
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
 // The formerly discrepant 18 end-zone traversals must now match exactly.
});

import {projectLuglMacro} from "./lugl-macro-projection.js";
test("D03 native proposal retains end-zone suffix, physical macro stops on first touchdown",()=>{
 const s:MatchState={width:26,height:15,half:1,activeSide:1,turns:[0,0],score:[0,0],rerolls:[0,0],players:[p("a",1,4,7,[])],ball:{kind:"carried",playerId:"a"}};
 const t=beginTurn(s),proposal=nativeCarrierTouchdownProposal(t);
 assert.ok(proposal?.action.kind==="move");
 const first=proposal.action.path.find(e=>e.destination.x===0);
 assert.ok(first&&first!==proposal.action.path.at(-1));
 const facts=()=>({onBall:true,nextBall:false,context:"ordinary" as const,throwTeamMate:false});
 const result=projectLuglMacro(t,proposal.action,{facts,rushFacts:facts(),surf:true,follow:()=>true});
 for(const outcome of result.outcomes){
  assert.equal(outcome.state.boundary?.kind,"touchdown");
  assert.deepEqual(outcome.state.turn.match.players[0]?.position,first.destination);
  assert.deepEqual(outcome.state.turn.match.score,[0,1]);
 }
});
