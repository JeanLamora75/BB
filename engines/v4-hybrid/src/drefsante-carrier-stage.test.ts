import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {MatchState,Player} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeCarrierStage,buildCarrierCandidate,nativeCorrectStallingPath,type CarrierAssessment,type CarrierStageDependencies} from "./drefsante-carrier-stage.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a],ball:{kind:"carried",playerId:"a"}};
const t=beginTurn(m);
const action={kind:"move",playerId:"a",path:[]} as const;
const square={probability:1,nextBorderReachable:false,contacts:0,canScoreBeforeEnd:true,turnsToScore:1,gfiToScore:0,distanceToScore:4,safe:true,unreachableWithoutRisk:false,usedStandingCorners:0,standingCorners:0,friendlyNeighbours:0,opponentDistance:5,opponentsWithinTwo:0,opponentDistanceIncludingStunned:5,absoluteOpponentDistanceIncludingStunned:5};
const candidate=buildCarrierCandidate({...square,action,inTouchdown:false,allNeighboursSafe:true},{movementSafe:true,catchSafe:true,inBorder:false,destinationSafe:true});
function run(overrides:Partial<CarrierAssessment>,prepare=false){
 const calls:string[]=[];
 const assessment:CarrierAssessment={movement:6,activationCanFail:false,lastTeamToPlay:false,candidates:[candidate],current:{...square,distanceToScore:8},threat:{safeTouchdownAccessible:false,inOpposingTackleZone:false,blockProbability:0,nextOpposingCarrierBlockProbability:0},touchdown:undefined,...overrides};
 const deps:CarrierStageDependencies={assess:()=>assessment,prepareThrall:(_t,s)=>{calls.push("thrall");return prepare?{...s,action:{kind:"endTurn"}}:s;},prepareRisk:(_t,s)=>{calls.push("risk");return s;},throwCarrier:(_t,s)=>{calls.push("throw");return s;},lastTurnPass:(_t,s)=>{calls.push("pass");return s;},finishTouchdown:(_t,s,p)=>({...s,action:p.action})};
 const result=createNativeCarrierStage(deps)(t,{context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()});
 return {result,calls};
}
test("D04 stalling precedes throw and progression",()=>{
 const {result,calls}=run({});
 assert.deepEqual(calls,["thrall"]);
 assert.equal(result.movingCarrierToSafeScore,true);
 assert.deepEqual(result.action,action);
});
test("D04 preparation interrupts stalling before path correction",()=>{
 const {result,calls}=run({},true);
 assert.deepEqual(calls,["thrall"]);
 assert.equal(result.action?.kind,"endTurn");
 assert.equal(result.movingCarrierToSafeScore,undefined);
});
test("D03 progression follows throw and pass when stalling is unavailable",()=>{
 const {result,calls}=run({activationCanFail:true});
 assert.deepEqual(calls,["throw","pass","thrall"]);
 assert.deepEqual(result.action,action);
});
test("D03 last team to play suppresses progression",()=>{
 const {result,calls}=run({activationCanFail:true,lastTeamToPlay:true});
 assert.deepEqual(calls,["throw","pass"]);
 assert.equal(result.action,undefined);
});

test("D04 native correction replaces touchdown squares only when inward square is free",()=>{
 assert.deepEqual(nativeCorrectStallingPath(m,a,[{x:23,y:7},{x:25,y:7}]),[{x:23,y:7},{x:24,y:7}]);
 const occupied:MatchState={...m,players:[a,{...a,id:"b",position:{x:24,y:7}}]};
 assert.deepEqual(nativeCorrectStallingPath(occupied,a,[{x:25,y:7}]),[{x:25,y:7}]);
});
