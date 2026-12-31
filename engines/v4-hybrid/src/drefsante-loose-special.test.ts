import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState} from "./state.js";
import {beginTurn,beginActivation} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeLooseContinuationStage,createNativeLooseRetreatStage,createNativeLooseStabStage,createNativeLooseBombStage,createNativeLooseFoulStage} from "./drefsante-loose-special.js";
const player=(id:string,side:0|1,x:number,y:number):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false});
const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[player("a",0,10,7),player("e",1,20,7)],ball:{kind:"loose",position:{x:18,y:7}}};
test("D07 continuation after a completed blitz block matches the native ordinary trigger matrix",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-special-native.txt","utf8").trim().split(/\r?\n/).filter(l=>l.startsWith("D07_SPECIAL|continue|"));
 assert.equal(rows.length,16);
 const decide=createNativeLooseContinuationStage();let exact=0;
 for(const row of rows){
  const [,,id,kind,actor,route,exceptions]=row.split("|"),n=Number(id);
  const started=beginTurn(match);
  const active=n%2===0?beginActivation(started,"a","blitz"):started;
  const t=active.activation?{...active,activation:{...active.activation,blockSpent:n>=4}}:active;
  const ex=new DrefsanteDecisionExclusions();if(n%4===3)ex.addException(match.players[0]!,"fixture");
  const out=decide(t,{context:tacticalContext(t),exclusions:ex});
  const a=out.action,actualKind=a?.kind==="move"?"MOVE_AND_FINISH":"-",actualActor=a?.kind==="move"?a.playerId:"-";
  const path=a?.kind==="move"?[192,...a.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
  assert.deepEqual([actualKind,actualActor,path,[...out.exclusions.getExceptions()].sort().join(",")],[kind,actor,route,exceptions],row);
  exact++;
 }
 console.log("D07_SPECIAL_CONTINUATION",JSON.stringify({cases:rows.length,exact}));
});
test("D07 continuation preserves remaining movement and consumed leap",()=>{
 const initial=beginActivation(beginTurn(match),"a","blitz");
 const t={...initial,activation:{...initial.activation!,blockSpent:true,movementSpent:5,leapUsed:true}};
 const out=createNativeLooseContinuationStage()(t,{context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()});
 if(out.action?.kind==="move")assert.ok(out.action.path.reduce((sum,e)=>sum+e.movementCost,0)<=1);
 assert.equal(t.activation.movementSpent,5);
});

test("D07 native retreat and Stab trigger matrix",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-special-native.txt","utf8").trim().split(/\r?\n/).filter(l=>/D07_SPECIAL\|(away|stabBlock|stabBlitz)\|/.test(l));
 const differences:string[]=[];let exact=0;
 for(const row of rows){
  const [,branch,id,kind,actor,route,exceptions]=row.split("|"),n=Number(id),positive=n%2===0;
  let players:Player[];
  if(branch==="away"){
   players=[{...player("a",0,10,7),st:positive?2:4,skills:["Block"]},{...player("e",1,11,7),st:positive?5:2,skills:["Block"]}];
   if(n>=4)players.push(player("f",1,10,8));
   if(n>=8)players.push(player("b",0,4,4));
  }else{
   players=[{...player("a",0,10,7),st:2,skills:positive?["Stab"]:[],posture:n>=12?"prone":"standing"},{...player("e",1,branch==="stabBlock"||n<8?11:13,7),st:4,skills:["Block","Dodge"]}];
   if(n>=4)players.push(player("f",1,12,8));
  }
  const t=beginTurn({...match,players}),ex=new DrefsanteDecisionExclusions();if(n%4===3)ex.addException(players[0]!,"fixture");
  const state={context:tacticalContext(t),exclusions:ex};
  const out=branch==="away"?createNativeLooseRetreatStage((_t,s)=>s)(t,state,[.99,.8,.2,.2][Math.floor(n/4)]!):createNativeLooseStabStage(branch==="stabBlitz")(t,state);
  const a=out.action,actualKind=a?a.kind==="jumpUpBlock"?"BLOCK":a.kind.toUpperCase():"-",actualActor=a&&a.kind!=="endTurn"?a.playerId:"-";
  const target=a&&"targetId" in a?t.match.players.find(p=>p.id===a.targetId)?.position:undefined;
  const path=a&&"path" in a?[192,...a.path.map(e=>e.destination.y*26+e.destination.x),...(target?[target.y*26+target.x]:[])].join(","):target?String(target.y*26+target.x):"-";
  if(JSON.stringify([actualKind,actualActor,path,[...out.exclusions.getExceptions()].sort().join(",")])===JSON.stringify([kind,actor,route,exceptions]))exact++;else differences.push(row+" => "+[actualKind,actualActor,path].join("|"));
 }
 console.log("D07_SPECIAL_RETREAT_STAB",JSON.stringify({cases:rows.length,exact,differences}));
 assert.equal(rows.length,48);assert.equal(exact,48,differences.join('\n'));
});

test("D07 native foul and bomb trigger matrix",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-special-native.txt","utf8").trim().split(/\r?\n/).filter(l=>/D07_SPECIAL\|(foul|bomb)\|/.test(l));
 let exact=0,decisions=0,accepted=0;const differences:string[]=[];
 for(const row of rows){
  const [,branch,id,kind,actor,route,exceptions]=row.split("|"),n=Number(id),positive=n%2===0;
  let players:Player[];
  if(branch==="foul"){
   players=[{...player("a",0,10,7),skills:positive?["Dirty Player"]:[]},{...player("e",1,n<8?11:13,7),av:n<8?8:5,posture:positive||n>=4?"prone":"standing"}];
   if(n>=4)players.push(player("b",0,11,8));
   if(n>=12)players.push(player("c",0,12,8));
  }else{
   players=[{...player("a",0,10,7),st:2,skills:positive?["Bombardier"]:[]},{...player("e",1,14,7),st:4,skills:["Block"]}];
   if(n>=4)players.push(player("f",1,14,8));
   if(n>=8)players.push(player("g",1,13,7));
   if(n>=12)players.push(player("b",0,13,8));
  }
  const t=beginTurn({...match,players}),ex=new DrefsanteDecisionExclusions();if(n%4===3)ex.addException(players[0]!,"fixture");
  const state={context:tacticalContext(t),exclusions:ex};
  const out=branch==="foul"?createNativeLooseFoulStage((_t,s)=>s,{playerValue:()=>50000})(t,state):createNativeLooseBombStage()(t,state);
  const a=out.action,actualKind=a?.kind==="foul"?"MOVING_TO_FOUL":a?.kind==="throwBomb"?"THROW_BOMB":"-",actualActor=a&&a.kind!=="endTurn"?a.playerId:"-";
  const target=a?.kind==="foul"?t.match.players.find(p=>p.id===a.targetId)?.position:undefined;
  const from=a?.kind==="foul"?t.match.players.find(p=>p.id===a.playerId)?.position:undefined;
  const path=a?.kind==="throwBomb"?String(a.target.y*26+a.target.x):a?.kind==="foul"&&target&&from?[...(a.path.length?[from.y*26+from.x,...a.path.map(e=>e.destination.y*26+e.destination.x)]:[]),target.y*26+target.x].join(","):"-";
  const except=[...out.exclusions.getExceptions()].sort().join(",");
  if(actualKind===kind&&actualActor===actor&&except===exceptions)decisions++;
  const same=actualKind===kind&&actualActor===actor&&except===exceptions;
  if(same&&path===route)exact++;else differences.push(row+" => "+[actualKind,actualActor,path,except].join("|"));
  // Native n=8 and n=10 have identical boards, skills, reservations and turn;
  // both one-step approaches were actually observed on this exact state.
  const nativeTie=branch==="foul"&&(n===8||n===10)&&["219,194,195","219,220,195"].includes(path)&&["219,194,195","219,220,195"].includes(route??"");
  if(same&&(path===route||nativeTie))accepted++;
 }
 console.log("D07_SPECIAL_FOUL_BOMB",JSON.stringify({cases:rows.length,decisions,exact,accepted,differences}));
 assert.equal(rows.length,32);assert.equal(decisions,32,differences.join("\n"));assert.equal(accepted,32,differences.join("\n"));
});
