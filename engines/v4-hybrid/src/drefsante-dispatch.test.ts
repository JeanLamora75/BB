import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {MatchState,Player} from "./state.js";
import {dispatchNativeTactics,type NativeDispatchStages} from "./drefsante-dispatch.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const b:Player={...a,id:"b",side:1,position:{x:8,y:7}};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,b],ball:{kind:"carried",playerId:"a"}};
test("D01 dispatch preserves exclusions and fallback even with own possession",()=>{
 const calls:string[]=[];
 const stages:NativeDispatchStages={
  availableActorIds:()=>["a"],cleanCache:()=>{calls.push("clean");},
  own:(_t,s)=>{calls.push("own");s.exclusions.addException(a,"carrier");return s;},
  opponent:(_t,s)=>{calls.push("opponent");assert.equal(s.exclusions.reason("a"),"carrier");return s;},
  fallback:(_t,s)=>{calls.push("fallback");return{...s,action:{kind:"move",playerId:"a",path:[]}};},
  modifyForBloodLust:(_t,s)=>{calls.push("blood");return s.action;},
 };
 assert.equal(dispatchNativeTactics(beginTurn(m),stages).kind,"move");
 assert.deepEqual(calls,["clean","own","opponent","fallback","blood"]);
});
test("D01 preselected action skips lower priorities but reaches final transformation",()=>{
 const stages:NativeDispatchStages={
  availableActorIds:()=>["a"],cleanCache:()=>{},
  own:(_t,s)=>({...s,action:{kind:"move",playerId:"a",path:[]}}),
  opponent:()=>{throw new Error("priority lost");},fallback:()=>{throw new Error("priority lost");},
  modifyForBloodLust:()=>({kind:"move",playerId:"a",path:[{destination:{x:6,y:7},kind:"move",movementCost:1}]}),
 };
 const actual=dispatchNativeTactics(beginTurn(m),stages);
 assert.equal(actual.kind,"move");
 if(actual.kind==="move")assert.equal(actual.path.length,1);
});
test("D01 explicit no actor EndTurn; unresolved decision is diagnostic, not EndTurn",()=>{
 const stages:NativeDispatchStages={
  availableActorIds:()=>[],cleanCache:()=>{throw new Error("empty shouldn't cache");},
  own:(_t,s)=>s,opponent:(_t,s)=>s,fallback:(_t,s)=>s,
  modifyForBloodLust:(_t,s)=>s.action,
 };
 assert.deepEqual(dispatchNativeTactics(beginTurn(m),stages),{kind:"endTurn"});
 assert.throws(()=>dispatchNativeTactics(beginTurn(m),{...stages,availableActorIds:()=>["a"],cleanCache:()=>{}}),/no explicit action/);
});
