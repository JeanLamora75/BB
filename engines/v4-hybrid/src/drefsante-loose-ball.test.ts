import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {MatchState} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {selectNativePicker} from "./drefsante-picker.js";
import {createNativeLooseBallStage,nativePickupAndScoreStage,nativeReserveSpecificPlayers,type NativeLooseBallStages} from "./drefsante-loose-ball.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";
const board:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[
 {id:"a",side:0,position:{x:6,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false}
],ball:{kind:"loose",position:{x:8,y:8}}};
function fixture(gate:number,prepare=false){
 const t=beginTurn(board),ex=new DrefsanteDecisionExclusions(),trace:string[]=[];
 const state:NativeDecisionState={context:tacticalContext(t),exclusions:ex};
 const picker={...selectNativePicker(t)!,pathProbability:gate};
 const mark=(name:string,s:NativeDecisionState)=>{trace.push(name+":"+Number(!s.exclusions.allows("a","move")));return s;};
 const d:NativeLooseBallStages={
  picker:()=>picker,
  pickupAndScore:(_,s,n)=>mark("score "+n,s),removeSpecificPlayers:(_,s)=>mark("specific",s),
  continueMovedPlayer:(_,s)=>mark("continue",s),safeReceiver:(_,s,n)=>mark("receiver "+n,s),
  secondPlayer:(_,s,p)=>{assert.equal(p?.id,"a");mark("second",s);return prepare?{...s,action:{kind:"endTurn"}}:s;},
  unreachablePlayers:(_,s)=>mark("unreachable",s),neighbourCombat:(_,s,a,b)=>mark("neighbour "+a+" "+b,s),
  ordinaryCombat:(_,s,a,b)=>mark("ordinary "+a+" "+b,s),warmOpponentReach:()=>{trace.push("warm");},
  riseBeforeRisk:(_,s)=>mark("rise",s),stabBlitz:(_,s)=>mark("stab",s),bomb:(_,s)=>mark("bomb",s),
  closerToBall:(_,s,n)=>mark("closer "+n,s),awayFromStronger:(_,s,n)=>mark("away "+n,s),
  foulWithoutSupport:(_,s)=>mark("foul",s),endTurn:(_,s)=>s.action?s:{...s,action:{kind:"endTurn"}},
 };
 return {t,state,picker,trace,d};
}
test("D07 .50 inclusive gate follows reservations and both neighbour combat passes",()=>{
 const f=fixture(.5),out=createNativeLooseBallStage(f.d)(f.t,f.state);
 assert.deepEqual(out.action,f.picker.action);
 assert.deepEqual(f.trace,["score 0.5:0","specific:0","continue:1","receiver 0.99:1","second:1","unreachable:1","neighbour 0.88 0.88:1","neighbour 0.88 0.5:1","warm","ordinary 0.88 0.88:1","rise:1"]);
 assert.equal(out.exclusions.allows("a","move"),true);
});
test("D07 risky pickup is delayed until after lower combat and approach stages",()=>{
 const f=fixture(.499),out=createNativeLooseBallStage(f.d)(f.t,f.state);
 assert.deepEqual(out.action,f.picker.action);
 assert.deepEqual(f.trace.slice(-4),["stab:0","ordinary 0.5 0.88:0","bomb:0","closer 0.87:0"]);
});
test("D07 existing exclusion survives the temporary reservation",()=>{
 const f=fixture(.5);f.state.exclusions.addException(f.picker.player,"existing");
 const out=createNativeLooseBallStage(f.d)(f.t,f.state);
 assert.equal(out.exclusions.allows("a","move"),false);
});
test("D07 an already chosen preparation is not replaced by a picker proposal",()=>{
 const f=fixture(.5,true),out=createNativeLooseBallStage(f.d)(f.t,f.state);
 assert.deepEqual(out.action,{kind:"endTurn"});
 assert.equal(out.exclusions.allows("a","move"),true);
});

test("D07 concrete second player is connected to the arbitration stage",()=>{
 const f=fixture(.5);
 const t=beginTurn({...board,players:[...board.players,{...board.players[0]!,id:"b",position:{x:6,y:9}}]});
 const state:NativeDecisionState={context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()};
 const out=createNativeLooseBallStage({...f.d,picker:undefined,secondPlayer:undefined,secondPlayerOptions:{playerValue:()=>0}})(t,state);
 assert.equal(out.action?.kind,"move");
 assert.equal(out.action?.kind==="move"?out.action.playerId:undefined,"b");
 assert.equal(out.exclusions.allows("a","move"),true);
});
test("D07 null picker reservation is temporary on loose ball with no reachable actor",()=>{
 const f=fixture(.5);
 let sawNull=false;
 const out=createNativeLooseBallStage({...f.d,picker:()=>undefined,secondPlayer:(_,s,p)=>{assert.equal(p,undefined);sawNull=s.exclusions.getExceptions().has(null);return s;}})(f.t,f.state);
 assert.equal(sawNull,true);
 assert.equal(out.exclusions.getExceptions().has(null),false);
});

test("D07 native pickup-and-score stub does not invent an action",()=>{
 const f=fixture(.5);
 assert.equal(nativePickupAndScoreStage(f.t,f.state,.5),f.state);
});
test("D07 native specific-player reservation excludes Ball and Chain from ordinary stages",()=>{
 const f=fixture(.5);
 const t=beginTurn({...board,players:[...board.players,{...board.players[0]!,id:"special",position:{x:4,y:4},skills:["Ball and Chain"]}]});
 const s:NativeDecisionState={context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()};
 nativeReserveSpecificPlayers(t,s);
 assert.equal(s.exclusions.allows("special","move"),false);
 assert.equal(s.exclusions.reason("special"),"Ball&Chain Player");
 assert.equal(s.exclusions.allows("a","move"),true);
});
