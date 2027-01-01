import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {Player,MatchState} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {collectNativeLocalCombat,compareNativeCombat,chooseNativeOrdinaryCombat,type NativeRankedCombat} from "./drefsante-ordinary-decision.js";
const c=(id:string,overrides:Partial<NativeRankedCombat>={}):NativeRankedCombat=>({
 action:{kind:"block",playerId:id,targetId:"b"},metrics:{turnSurvival:.8,putKo:.4},strengthDifference:0,pathProbability:1,carrier:false,prone:false,supportGain:()=>0,...overrides
});
const none=()=>undefined;
test("D11 secondary criteria: carrier penalty, block, strength, support, prone",()=>{
 const a=c("a");
 assert.ok(compareNativeCombat(c("b",{carrier:true}),a)>0);
 assert.ok(compareNativeCombat(c("b",{action:{kind:"blitz",playerId:"b",targetId:"d",path:[]}}),a)>0);
 assert.ok(compareNativeCombat(c("b",{strengthDifference:1}),a)<0);
 assert.ok(compareNativeCombat(c("b",{supportGain:()=>1}),a)<0);
 assert.ok(compareNativeCombat(c("b",{prone:true}),a)<0);
 assert.equal(compareNativeCombat(c("b",{carrier:true}),c("a",{carrier:true})),1);
});
test("D12 prepares support before strike, then replan; zero probability terminates",()=>{
 const a=c("a"),dead=c("dead",{metrics:{turnSurvival:0,putKo:0}});
 const support={kind:"move",playerId:"helper",path:[]} as const;
 assert.equal(chooseNativeOrdinaryCombat([dead,a],.9,.7,()=>support,none)?.action,support);
 assert.equal(chooseNativeOrdinaryCombat([dead,a],.9,.7,none,()=>support)?.kind,"prepare");
 assert.equal(chooseNativeOrdinaryCombat([dead,a],.9,.7,none,none)?.action,a.action);
 assert.equal(chooseNativeOrdinaryCombat([dead],.9,0,none,none),undefined);
 assert.equal(chooseNativeOrdinaryCombat([a],.9,.81,none,none),undefined);
});
test("D12 strict approach threshold and final ratio",()=>{
 const a=c("a",{action:{kind:"blitz",playerId:"a",targetId:"b",path:[]},pathProbability:.8+1/36,metrics:{turnSurvival:.4,putKo:.1}});
 assert.equal(chooseNativeOrdinaryCombat([a],.8,.1,()=>{throw new Error("strict approach gate");},none),undefined);
 assert.equal(chooseNativeOrdinaryCombat([c("a",{metrics:{turnSurvival:.5,putKo:.5}})],.5,.5,none,none)?.kind,"strike");
});
test("D11-D12 local native candidate source respects exclusion roles and picks executable strike",()=>{
 const p=(id:string,side:0|1,x:number,y:number,st:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
 const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players:[p("a",0,5,7,4,["Block"]),p("b",1,6,7,3,[]),p("c",0,10,7,3,[]),p("d",1,11,7,3,[])]};
 const t=beginTurn(m),ex=new DrefsanteDecisionExclusions();
 const opts={supportGain:()=>0};
 let candidates=collectNativeLocalCombat(t,ex,opts);
 assert.equal(candidates.length,2);
 assert.deepEqual(chooseNativeOrdinaryCombat(candidates,.9,.7,none,none)?.action,{kind:"block",playerId:"a",targetId:"b"});
 ex.addException(t.match.players[0]!,"reserve");
 candidates=collectNativeLocalCombat(t,ex,opts);
 assert.equal(candidates.length,1);
 ex.addExceptionButNotForBlock(t.match.players[0]!,"may block");
 assert.equal(collectNativeLocalCombat(t,ex,opts).length,2);
});

test("D11 ranks raw square PutKo independently of weighted decision metrics",()=>{
 const a=c("a",{squarePutKo:.6,metrics:{turnSurvival:.8,putKo:.3}});
 const b=c("b",{squarePutKo:.5,metrics:{turnSurvival:.8,putKo:.4}});
 assert.equal(compareNativeCombat(a,b),-1);
 assert.equal(chooseNativeOrdinaryCombat([b,a],.7,.7,none,none)?.candidate,a);
});
