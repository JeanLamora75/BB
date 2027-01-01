import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {MatchState,Player} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {dispatchNativeTactics,type NativeDecisionState} from "./drefsante-dispatch.js";
import {createNativeAutonomousDefenseStage,nativeDefensiveCarrierCanScore,nativeLastDefendingTeam} from "./drefsante-defense-autonomous.js";
import {createNativePressureStage,defensiveTackleZones} from "./drefsante-defense-pressure.js";
import {nativeDefensiveSquares} from "./drefsante-defense-residual.js";
import {createNativeUrgentDefenseStage,createNativeOpponentBallStage,type NativeDefenseStages} from "./drefsante-defense.js";

const a:Player={id:"a",side:0,position:{x:4,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const e:Player={...a,id:"enemy",side:1,position:{x:3,y:7}};
const board:MatchState={width:26,height:15,half:1,activeSide:0,turns:[3,3],score:[0,0],rerolls:[0,0],players:[a,e],ball:{kind:"carried",playerId:e.id}};
const turn=()=>beginTurn(board);
const context=(t=turn()):NativeDecisionState=>({context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()});
function harness(marks:number,options:{score?:boolean;last?:boolean;border?:boolean;select?:string}={}){
 const calls:string[]=[];
 const apply=(s:NativeDecisionState,name:string):NativeDecisionState=>{
  calls.push(name);
  if(name==="reserve")s.exclusions.addException(a,"test reservation");
  return options.select===name?{...s,action:{kind:"move",playerId:a.id,path:[]}}:s;
 };
 const stages:NativeDefenseStages={
  continueMovedPlayer:(_t,s)=>apply(s,"continuation"),removeSpecificPlayers:(_t,s)=>apply(s,"reserve"),
  carrierCombat:(_t,s,c,p,q)=>{assert.equal(c.id,e.id);return apply(s,`carrier:${p}:${q}`);},
  pressure:(_t,s,p,n)=>apply(s,`pressure:${p}:${n}`),
  neighbourCombat:(_t,s,p,q)=>apply(s,`neighbour:${p}:${q}`),
  markReceiver:(_t,s,p)=>apply(s,`receiver:${p}`),bomb:(_t,s)=>apply(s,"bomb"),
  lastTeamToPlay:()=>options.last??false,canReachTouchdown:()=>options.score??true,
  carrierTackleZones:()=>marks,carrierInBorder:()=>options.border??false,
  throwPlayer:(_t,s,c,safe)=>{assert.equal(c.id,e.id);return apply(s,`throw:${safe}`);},
  blockOnly:(_t,s,p,q)=>apply(s,`block:${p}:${q}`),safeReceiver:(_t,s,p)=>apply(s,`ownreceiver:${p}`),
  ordinaryCombat:(_t,s,p,q)=>apply(s,`ordinary:${p}:${q}`),
  improvePosition:(_t,s,p)=>apply(s,`position:${p}`),stabBlitz:(_t,s)=>apply(s,"stab"),
 };
 return {calls,stages};
}
test("urgent defense uses .40 when already marked and .30 otherwise",()=>{
 for(const marks of [0,1,2,4]){
  const {calls,stages}=harness(marks);
  createNativeUrgentDefenseStage(stages)(turn(),context());
  assert.deepEqual(calls,marks===0?["pressure:0.6:1","throw:true","carrier:0.88:0.3","pressure:0.3:1","neighbour:0.88:0.3","throw:false"]:["pressure:0.6:1","carrier:0.88:0.4",...(marks===1?["throw:true"]:[])]);
 }
});
test("urgent defense skips final team, non-scoring threat and border throw",()=>{
 for(const options of [{score:false},{last:true},{border:true}]){
  const {calls,stages}=harness(1,options);
  createNativeUrgentDefenseStage(stages)(turn(),context());
  assert.deepEqual(calls,options.border?["pressure:0.6:1","carrier:0.88:0.4"]:[]);
 }
});
test("opponent stage preserves native priority and receiver ordering",()=>{
 for(const marks of [0,1]){
  const {calls,stages}=harness(marks,{score:false});
  const result=createNativeOpponentBallStage(stages)(turn(),context());
  assert.deepEqual(calls,["continuation","reserve","carrier:0.88:0.8","pressure:0.99:1","neighbour:0.88:0.88","carrier:0.88:0.65",...(marks?["receiver:0.95"]:[]),"bomb","pressure:0.99:4",...(!marks?["receiver:0.95"]:[]),"block:0.88:0.88","carrier:0.88:0.5","ownreceiver:0.99","ordinary:0.88:0.88","pressure:0.8:1","position:0.88","stab","ordinary:0.5:0.88"]);
  assert.equal(result.exclusions.reason(a.id),"test reservation");
  assert.equal(result.action,undefined);
 }
});
test("native dispatch stops at the selected defensive action; no invented fallback",()=>{
 const {calls,stages}=harness(0,{select:"pressure:0.99:1"});
 const result=dispatchNativeTactics(turn(),{availableActorIds:()=>[a.id],cleanCache:()=>{},own:()=>{throw new Error("own");},opponent:createNativeOpponentBallStage(stages),fallback:()=>{throw new Error("fallback");},modifyForBloodLust:(_t,s)=>s.action});
 assert.deepEqual(result,{kind:"move",playerId:a.id,path:[]});
 assert.deepEqual(calls,["continuation","reserve","carrier:0.88:0.8","pressure:0.99:1"]);
});
test("opponent entry runs shared stages without opposing possession",()=>{
 const {calls,stages}=harness(0);
 const t=beginTurn({...board,ball:{kind:"loose",position:{x:8,y:8}}});
 const s=context(t);
 assert.equal(createNativeOpponentBallStage(stages)(t,s).action,undefined);
 assert.deepEqual(calls,["continuation","reserve"]);
});

test("pressure proposes a real reachable marking move and retains existing zones",()=>{
 const pressure=createNativePressureStage({lastTeamToPlay:()=>false,canReachTouchdown:()=>false,riseBeforeRisk:(_t,s)=>s});
 const distant={...a,position:{x:8,y:7}};
 const t=beginTurn({...board,players:[distant,e]});
 const result=pressure(t,context(t),.99,1);
 assert.equal(result.action?.kind,"move");
 if(result.action?.kind==="move"){
  const q=result.action.path.at(-1)?.destination;
  assert.ok(q);
  assert.equal(Math.max(Math.abs(q.x-e.position!.x),Math.abs(q.y-e.position!.y)),1);
 }
 const marked=turn(),s=context(marked);
 assert.equal(defensiveTackleZones(marked,e),1);
 assert.equal(pressure(marked,s,.99,1),s);
 assert.equal(pressure(marked,s,.99,4).exclusions.allows(a.id,"move"),false);
 assert.equal(s.exclusions.allows(a.id,"block"),true);
});
test("pressure restores an adjacent prone marker without a path",()=>{
 const pressure=createNativePressureStage({lastTeamToPlay:()=>false,canReachTouchdown:()=>false,riseBeforeRisk:(_t,s)=>s});
 const t=beginTurn({...board,players:[{...a,posture:"prone"},e]});
 assert.deepEqual(pressure(t,context(t),.99,1).action,{kind:"move",playerId:a.id,path:[]});
});

test("autonomous defense resolves real pressure through the dispatch with blitz already consumed",()=>{
 const distant={...a,position:{x:8,y:7}};
 const started=beginTurn({...board,players:[distant,e]});
 const t={...started,resources:{...started.resources,blitz:false}};
 const notReached=()=>{throw new Error("unported defensive stage unexpectedly reached");};
 const opponent=createNativeAutonomousDefenseStage({markReceiver:notReached,improvePosition:notReached,throwPlayer:notReached});
 const action=dispatchNativeTactics(t,{availableActorIds:()=>[a.id],cleanCache:()=>{},own:notReached,opponent,fallback:notReached,modifyForBloodLust:(_t,s)=>s.action});
 assert.equal(action.kind,"move");
 if(action.kind==="move"){
  const q=action.path.at(-1)?.destination;
  assert.ok(q);
  assert.equal(Math.max(Math.abs(q.x-e.position!.x),Math.abs(q.y-e.position!.y)),1);
 }
});
test("defensive scoring gate uses the next activation and both team turns",()=>{
 const t=turn();
 assert.equal(nativeDefensiveCarrierCanScore(t,{...e,used:true}),true);
 assert.equal(nativeDefensiveCarrierCanScore(t,{...e,position:{x:9,y:7}}),false);
 assert.equal(nativeDefensiveCarrierCanScore(t,{...e,position:{x:9,y:7},skills:["Sprint"]}),true);
 assert.equal(nativeLastDefendingTeam({...t,match:{...t.match,turns:[8,7]}}),false);
 assert.equal(nativeLastDefendingTeam({...t,match:{...t.match,turns:[8,8]}}),true);
});

test("D09 defensive coverage rejects invalid radius without emitting duplicate or out-of-board squares",()=>{
 for(const invalid of [-1,0,1.5,NaN,Infinity])assert.deepEqual(nativeDefensiveSquares(board,e,invalid),[]);
 assert.deepEqual(nativeDefensiveSquares(board,e,7),[]);
 for(let radius=1;radius<=e.ma;radius++){
  const squares=nativeDefensiveSquares(board,e,radius);
  assert.equal(new Set(squares.map(q=>`${q.x},${q.y}`)).size,squares.length);
  for(const q of squares){
   assert.ok(q.x>=0&&q.x<board.width&&q.y>=0&&q.y<board.height);
   assert.equal(Math.max(Math.abs(q.x-e.position!.x),Math.abs(q.y-e.position!.y)),radius);
  }
 }
});
