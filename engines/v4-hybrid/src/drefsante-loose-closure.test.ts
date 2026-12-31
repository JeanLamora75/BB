import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState} from "./state.js";
import {beginTurn,beginActivation} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeLooseContinuationStage,selectNativeLooseBloodLust} from "./drefsante-loose-special.js";
import {createNativeLooseBallStage} from "./drefsante-loose-ball.js";
import {prepareMove,distance} from "./move-checks.js";
import {resolveMoveChecks,projectMoveChecks,replayMoveChecks} from "./move-resolution.js";
import {projectBallArrival} from "./ball-resolution.js";
const p=(id:string,side:0|1,x:number,y:number,extra:Partial<Player>={}):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false,...extra});
function fixture(branch:string,n:number){
 const positive=n%2===0;let players:Player[];let ballX=18;
 if(branch==="lust"){
  players=[p("a",0,10,7,{skills:["Blood Lust"],rosterType:"Vampire"})];
  if(n%4===0)players.push(p("b",0,11,7,{rosterType:"Thrall"}));
  if(n%4===1)players.push(p("b",0,13,7,{rosterType:"Thrall"}));
  if(n%4===2)players.push(p("b",0,13,7,{rosterType:"Thrall",posture:n>=8?"stunned":"standing"}),p("c",0,10,11,{rosterType:"Thrall"}));
  if(n%4===3)players.push(p("v",0,11,7,{rosterType:"Vampire",skills:["Blood Lust"]}));
  if(n>=8)players.push(p("e",1,11,8));
 }else if(branch==="nohands"){
  players=[p("a",0,10,7,{skills:["No Hands"],posture:n>=8?"prone":"standing"})];ballX=n%8<4?12:15;
  if(n%4===1)players.push(p("b",0,17,7));if(n%4===2)players.push(p("e",1,12,8));if(n%4===3)players.push(p("b",0,1,1));
 }else if(branch==="entry-away"){
  players=[p("a",0,10,7,{st:positive?2:4,skills:["Block"]}),p("e",1,11,7,{st:positive?5:2,skills:["Block"]})];if(n>=4)players.push(p("f",1,10,8));if(n>=8)players.push(p("b",0,4,4));
 }else if(branch==="entry-foul"){
  players=[p("a",0,10,7,{skills:positive?["Dirty Player"]:[]}),p("e",1,n<8?11:13,7,{av:n<8?8:5,posture:positive||n>=4?"prone":"standing"})];if(n>=4)players.push(p("b",0,11,8));if(n>=12)players.push(p("c",0,12,8));
 }else if(branch==="entry-stabBlock"||branch==="entry-stabBlitz"){
  players=[p("a",0,10,7,{st:2,skills:positive?["Stab"]:[],posture:n>=12?"prone":"standing"}),p("e",1,branch==="entry-stabBlock"||n<8?11:13,7,{st:4,skills:["Block","Dodge"]})];if(n>=4)players.push(p("f",1,12,8));
 }else if(branch==="entry-bomb"){
  players=[p("a",0,10,7,{st:2,skills:positive?["Bombardier"]:[]}),p("e",1,14,7,{st:4,skills:["Block"]})];if(n>=4)players.push(p("f",1,14,8));if(n>=8)players.push(p("g",1,13,7));if(n>=12)players.push(p("b",0,13,8));
 }else players=[p("a",0,10,7),p("e",1,20,7)];
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"loose",position:{x:ballX,y:7}}};
 let t=beginTurn(match);
 if(branch==="lust"||branch==="entry-continue"&&positive){t=beginActivation(t,"a","blitz");t={...t,activation:{...t.activation!,blockSpent:branch==="entry-continue"&&n>=4,bloodLustActive:branch==="lust"&&n<12}};}
 const ex=new DrefsanteDecisionExclusions();if(branch.startsWith("entry")&&n%4===3)ex.addException(players[0]!,"fixture");
 return {t,state:{context:tacticalContext(t),exclusions:ex},ballX};
}
test("D07 native closure matrix: Blood Lust, No Hands and complete specialized entry",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-closure-native.txt","utf8").trim().split(/\r?\n/);assert.equal(rows.length,128);
 const decide=createNativeLooseBallStage({secondPlayerOptions:{playerValue:()=>50000},warmOpponentReach:()=>{}});
 const stats:Record<string,{cases:number;decisions:number;paths:number;exceptions:number;diff:string[]}>={};
 for(const row of rows){
  const [,branch,id,kind,actor,route,exceptions]=row.split("|"),n=Number(id),{t,state,ballX}=fixture(branch!,n);
  const out=branch==="lust"?createNativeLooseContinuationStage()(t,state):decide(t,state),a=out.action;
  const origin=a&&a.kind!=="endTurn"?t.match.players.find(p=>p.id===a.playerId)?.position:undefined;
  const target=a&&"targetId" in a?t.match.players.find(p=>p.id===a.targetId)?.position:undefined;
  const edges=a&&"path" in a?a.path:undefined,last=edges?.at(-1)?.destination;
  const k=a?a.kind==="move"?(branch!=="lust"&&last&&last.x===ballX&&last.y===7?"MOVE":"MOVE_AND_FINISH"):a.kind==="jumpUpBlock"?"BLOCK":a.kind==="throwBomb"?"THROW_BOMB":a.kind==="foul"?"MOVING_TO_FOUL":a.kind.toUpperCase():"-";
  const actualActor=a?.kind==="endTurn"?"~":a?.playerId??"-";
  const path=a?.kind==="throwBomb"?String(a.target.y*26+a.target.x):edges&&origin?[...(a?.kind==="foul"&&!edges.length?[]:[origin.y*26+origin.x]),...edges.map(e=>e.destination.y*26+e.destination.x),...(target?[target.y*26+target.x]:[])].join(","):target?String(target.y*26+target.x):"-";
  const except=[...out.exclusions.getExceptions()].sort().join(","),z=stats[branch!]??={cases:0,decisions:0,paths:0,exceptions:0,diff:[]};z.cases++;
  if(k===kind&&actualActor===actor)z.decisions++;if(path===route)z.paths++;if(except===exceptions)z.exceptions++;
  if(k!==kind||actualActor!==actor||path!==route||except!==exceptions)z.diff.push(row+" => "+[k,actualActor,path,except].join("|"));
  if(branch==="lust"&&a?.kind==="move"){const c=selectNativeLooseBloodLust(t,t.match.players[0]!);assert.ok(c);assert.equal(distance(c.thrall.position!,c.node.position),1);}
 }
 for(const [k,v] of Object.entries(stats)){
  console.log("D07_CLOSURE_COMPARISON",k,JSON.stringify(v));
  assert.equal(v.decisions,v.cases,k+" action/actor");assert.equal(v.exceptions,v.cases,k+" reservations");
  if(k!=="lust")assert.equal(v.paths,v.cases,k+" ordered paths");
  else {
   assert.equal(v.paths,12);assert.equal(v.diff.length,4);
   const audit=readFileSync("engines/v4-hybrid/tools/drefsante-d07-bloodlust-candidates-native.txt","utf8").trim().split(/\r?\n/);
   assert.equal(audit.length,32);
   for(const n of [1,2,5,6]){
    const observations=audit.map(r=>r.split("|")).filter(r=>Number(r[1])===n);
    assert.equal(observations.length,8);
    for(const r of observations)assert.deepEqual(r.slice(3),["168","true","1.0","1.0","false","false"]);
    const delta=v.diff.find(r=>r.startsWith("D07_CLOSURE|lust|"+n+"|"));
    assert.ok(delta?.endsWith(" => MOVE_AND_FINISH|a|192,167,168|"));
   }
   assert.ok(audit.some(r=>r.split("|")[2]==="168"),"native itself selects the V4 destination");
  }
 }
});
test("No Hands pickup fails without dice or rerolls, and cannot catch",()=>{
 const {t}=fixture("nohands",0),a=beginActivation(t,"a","move"),board={...a.match,ball:{kind:"loose" as const,position:{x:11,y:7}}};
 const checks=prepareMove({...a,match:board},{x:11,y:7});
 assert.equal(checks.at(-1)?.automaticFailure,true);
 const initial={seed:123,dodge:false,sureFeet:false,sureHands:true,teamRerolls:1,teamRerollUsed:false};
 const result=resolveMoveChecks(checks,initial,()=>true);assert.equal(result.failure,"pickup");assert.equal(result.state.seed,123);assert.equal(result.state.teamRerolls,1);
 const {seed,...projected}=initial;assert.equal(projectMoveChecks(checks,projected,()=>true)[0]?.failure,"pickup");
 assert.equal(replayMoveChecks(checks,projected,()=>true,()=>{throw new Error("No Hands must not roll");}).failure,"pickup");
 const arrival=projectBallArrival(board,{x:10,y:7});assert.ok(arrival.branches.every(b=>b.ball.kind!=="carried"||b.ball.playerId!=="a"));
});
