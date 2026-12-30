import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn,beginActivation} from "./activation.js";
import type {MatchState,Player,Ball} from "./state.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const b:Player={...a,id:"b",side:1,position:{x:8,y:7}};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[a,b],ball:{kind:"carried",playerId:"a"}};
test("D01 distinguishes possession relative to active side",()=>{
 for(const side of [0,1] as const)for(const [ball,expected] of [
  [{kind:"carried",playerId:"a"},side===0?"own":"opponent"],
  [{kind:"carried",playerId:"b"},side===1?"own":"opponent"],
  [{kind:"loose",position:{x:6,y:7}},"loose"],
  [{kind:"offPitch"},"offPitch"]
 ] as const){
  const t=beginTurn({...m,activeSide:side,ball:ball as Ball});
  assert.equal(tacticalContext(t).possession,expected);
  assert.equal(tacticalContext(t).continuation,null);
 }
});
test("D01 preserves existing activation independently of possession",()=>{
 const t=beginActivation(beginTurn(m),"a","blitz");
 const before=JSON.stringify(t);
 assert.deepEqual(tacticalContext(t),{possession:"own",continuation:t.activation});
 assert.equal(JSON.stringify(t),before);
});

import {touchdownThreshold,acceptsCarrierTouchdown} from "./drefsante-tactical-context.js";
test("D03 touchdown gate is strict and last turn overrides retry",()=>{
 for(const [turn,retry,threshold] of [[1,false,.60],[1,true,.50],[7,false,.60],[7,true,.50],[8,false,.01],[8,true,.01]] as const){
  assert.equal(touchdownThreshold(turn,retry),threshold);
  const t=beginTurn({...m,turns:[turn-1,0],rerolls:[retry?2:0,2]});
  assert.equal(acceptsCarrierTouchdown(t,threshold),false);
  assert.equal(acceptsCarrierTouchdown(t,threshold+0.000001),true);
  assert.equal(acceptsCarrierTouchdown(t,threshold-0.000001),false);
 }
 const t=beginTurn(m);
 assert.equal(acceptsCarrierTouchdown({...t,resources:{...t.resources,teamReroll:false}},.55),false);
 assert.throws(()=>acceptsCarrierTouchdown(t,NaN));
});

import {carrierProgressionBaseline,canConsiderCarrierStalling} from "./drefsante-tactical-context.js";
test("D03 progression baseline distinguishes safe scoring access",()=>{
 assert.equal(carrierProgressionBaseline(false),.69);
 assert.equal(carrierProgressionBaseline(true),.99);
});
test("D04 excludes last turn, trailing side and fallible activation",()=>{
 for(const side of [0,1] as const)for(const turn of [1,7,8])for(const score of [[0,0],[1,0],[0,1]] as const)for(const risk of [false,true]){
  const turns:[number,number]=[0,0];turns[side]=turn-1;
  const t=beginTurn({...m,activeSide:side,turns,score});
  assert.equal(canConsiderCarrierStalling(t,risk),turn<8&&!risk&&score[side]>=score[side===0?1:0]);
 }
});

import {isSafeExecution,acceptsSupportPath,combatInterest,acceptsOrdinaryCombat} from "./drefsante-tactical-context.js";
test("D22 execution safety requires both path and possession",()=>{
 assert.equal(isSafeExecution(1,.99),true);
 assert.equal(isSafeExecution(.9991,.99),true);
 assert.equal(isSafeExecution(.9989,1),false);
 assert.equal(isSafeExecution(1,.9899),false);
 assert.throws(()=>isSafeExecution(1.1,1));
});
test("D12 support path threshold is strict",()=>{
 assert.equal(acceptsSupportPath(.95),false);
 assert.equal(acceptsSupportPath(.950001),true);
});
test("D12 ordinary combat final gate uses native interest ratio",()=>{
 assert.equal(combatInterest(1,0),999);
 assert.equal(acceptsOrdinaryCombat(.5,.5),true);
 assert.equal(acceptsOrdinaryCombat(.5,.499),false);
 assert.equal(acceptsOrdinaryCombat(.5,.501),true);
 assert.throws(()=>combatInterest(NaN,.5));
});

import {combatMetrics,compareCombatPrimary} from "./drefsante-tactical-context.js";
test("D11 stationary and mobile combat metrics preserve conditional probabilities",()=>{
 assert.deepEqual(combatMetrics(.25,.5),{turnSurvival:.75,putKo:.5});
 assert.deepEqual(combatMetrics(.25,.5,.5),{turnSurvival:.375,putKo:.25});
 assert.deepEqual(combatMetrics(.25,.5,0),{turnSurvival:0,putKo:0});
 assert.throws(()=>combatMetrics(.25,.5,2));
});
test("D11 primary comparison prioritises survival then PutKo",()=>{
 const a={turnSurvival:.9,putKo:.1},b={turnSurvival:.8,putKo:.9};
 assert.equal(compareCombatPrimary(a,b),-1);
 assert.equal(compareCombatPrimary(b,a),1);
 assert.equal(compareCombatPrimary(a,{turnSurvival:.900001,putKo:.2}),1);
 assert.equal(compareCombatPrimary(a,{turnSurvival:.900001,putKo:.100001}),0);
});

import {ordinaryCombatLeaders,type OrdinaryCombatCandidate} from "./drefsante-tactical-context.js";
test("ordinary combat leaders reject poor interest and preserve unresolved ties",()=>{
 const a:OrdinaryCombatCandidate={playerId:"a",targetId:"b",kind:"block",metrics:{turnSurvival:.9,putKo:.2}};
 const tie:OrdinaryCombatCandidate={...a,kind:"blitz"};
 const inferior:OrdinaryCombatCandidate={...a,playerId:"c",metrics:{turnSurvival:.8,putKo:.8}};
 const rejected:OrdinaryCombatCandidate={...a,metrics:{turnSurvival:.5,putKo:.1}};
 assert.deepEqual(ordinaryCombatLeaders([inferior,a,rejected,tie]),[a,tie]);
 assert.deepEqual(ordinaryCombatLeaders([rejected]),[]);
 assert.deepEqual(ordinaryCombatLeaders([]),[]);
});
