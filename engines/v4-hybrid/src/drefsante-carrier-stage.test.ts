import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn,beginActivation} from "./activation.js";
import {estimateNativeCombat,hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {assessCarrierProtection,chooseCarrierProtectionMove,createCarrierProtectionStage,compareCarrierProtection,enumerateCarrierBlitzThreats,createProtectedCarrierDispatcher,prepareCarrierProtectionBeforeProgression,type CarrierProtectionOptions} from "./carrier-protection.js";
import type {MatchState,Player} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeCarrierStage,buildCarrierCandidate,nativeCorrectStallingPath,assessBoardCarrier,assessBoardCarrierThreat,nativeCarrierBlockThreat,nativeNextCarrierBlockThreat,createBoardCarrierDispatcher,type BoardCarrierDispatchDependencies,type CarrierAssessment,type CarrierStageDependencies} from "./drefsante-carrier-stage.js";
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

test("D03 progression preparation interrupts subsequent risk preparation",()=>{
 const risky={...candidate,safeExecution:false};
 const {result,calls}=run({activationCanFail:true,candidates:[risky]},true);
 assert.deepEqual(calls,["throw","pass","thrall"]);
 assert.equal(result.action?.kind,"endTurn");
});

const boardThreat={safeTouchdownAccessible:false,receivers:[],eligible:hasNativeTackleZone,options:()=>({})};
const boardInputs={activationCanFail:false,lastTeamToPlay:false,checkDiagonal:true,threat:boardThreat};

test("D03 assessment constructs reachable candidates and current projection from the board",()=>{
 const runner:Player={...a,position:{x:20,y:7}};
 const turn=beginTurn({...m,players:[runner]});
 const assessment=assessBoardCarrier(turn,boardInputs);
 assert.ok(assessment);
 assert.equal(assessment.current.distanceToScore,5);
 assert.equal(assessment.current.turnsToScore,0);
 assert.ok(assessment.candidates.length>0);
 const next=assessment.candidates.find(c=>c.action.kind==="move"&&c.action.path.at(-1)?.destination.x===21&&c.action.path.at(-1)?.destination.y===7);
 assert.ok(next);
 assert.equal(next.distanceToScore,4);
 assert.equal(next.turnsToScore,1);
 assert.equal(next.safeExecution,true);
 assert.equal(next.contacts,0);
 assert.equal(next.safe,true);
 assert.ok(assessment.touchdown);
 assert.equal(assessment.touchdown.probability,1);
 assert.equal(assessment.touchdown.square.x,25);
 assert.equal(assessment.threat.blockProbability,0);
 assert.equal(assessment.threat.inOpposingTackleZone,false);
});

test("D03 assessment rejects a loose ball and an opposing carrier",()=>{
 assert.equal(assessBoardCarrier(beginTurn({...m,ball:{kind:"loose",position:{x:5,y:7}}}),boardInputs),undefined);
 assert.equal(assessBoardCarrier(beginTurn({...m,players:[{...a,side:1}]}),boardInputs),undefined);
});

test("D03 board threat aggregates eligible adjacent opponents and receiver threats",()=>{
 const weak:Player={...a,id:"weak",side:1,st:2,position:{x:4,y:7}};
 const strong:Player={...a,id:"strong",side:1,st:4,position:{x:6,y:7}};
 const receiver:Player={...a,id:"receiver",position:{x:15,y:7}};
 const marker:Player={...a,id:"marker",side:1,position:{x:16,y:7}};
 const prone:Player={...a,id:"prone",side:1,posture:"prone",position:{x:5,y:6}};
 const turn=beginTurn({...m,players:[a,weak,strong,receiver,marker,prone]});
 const eligible=hasNativeTackleZone,options=()=>({});
 const odds=(attacker:Player,defender:Player)=>estimateNativeCombat(turn,attacker,defender,attacker.position!,false,options()).putKo;
 const expected=Math.max(odds(weak,a),odds(strong,a));
 assert.ok(expected>0);
 assert.equal(nativeCarrierBlockThreat(turn,a,eligible,options),expected);
 assert.equal(nativeCarrierBlockThreat(turn,a,p=>p.id==="weak",options),odds(weak,a));
 assert.equal(nativeCarrierBlockThreat(turn,a,p=>p.id==="marker",options),0);
 assert.equal(nativeNextCarrierBlockThreat(turn,[a,receiver],eligible,options),Math.max(expected,odds(marker,receiver)));
 const inputs={...boardThreat,receivers:[receiver]};
 const threat=assessBoardCarrierThreat(turn,a,inputs);
 assert.deepEqual(threat,{safeTouchdownAccessible:false,inOpposingTackleZone:true,blockProbability:expected,nextOpposingCarrierBlockProbability:odds(marker,receiver)});
 assert.deepEqual(assessBoardCarrier(turn,{...boardInputs,threat:inputs})?.threat,threat);
 const noZones=beginTurn({...m,players:[a,prone]});
 assert.equal(assessBoardCarrierThreat(noZones,a,boardThreat).inOpposingTackleZone,false);
});

function carrierDispatcherFixture(){
 const calls:string[]=[];
 const deps:BoardCarrierDispatchDependencies={
  availableActorIds:t=>t.match.players.filter(p=>p.side===t.match.activeSide&&!p.used&&p.position&&p.posture!=="stunned").map(p=>p.id),
  cleanCache:()=>{calls.push("clean");},
  ownBeforeCarrier:[(_t,s)=>{calls.push("before");s.exclusions.addException(null,"test reservation");return s;}],
  ownAfterCarrier:[(_t,s)=>{calls.push("after");assert.equal(s.exclusions.reason(null),"test reservation");return s;}],
  carrier:{
   boardInputs:(_t,s)=>{calls.push("assess");assert.equal(s.exclusions.reason(null),"test reservation");return boardInputs;},
   prepareThrall:(_t,s)=>{calls.push("thrall");return s;},
   prepareRisk:(_t,s)=>{calls.push("risk");return s;},
   throwCarrier:(_t,s)=>{calls.push("throw");return s;},
   lastTurnPass:(_t,s)=>{calls.push("pass");return s;},
   finishTouchdown:(_t,s,p)=>{calls.push("score");return {...s,action:p.action};},
  },
  opponent:(_t,s)=>{calls.push("opponent");return s;},
  fallback:(_t,s)=>{calls.push("fallback");return {...s,action:{kind:"endTurn"}};},
  modifyForBloodLust:(_t,s)=>{calls.push("final");return s.action;},
 };
 return {deps,calls};
}

test("D01/D04 board carrier dispatch chooses a real stalling path before lower priorities",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const runner:Player={...a,position:{x:20,y:7}};
 const move=createBoardCarrierDispatcher(deps)(beginTurn({...m,players:[runner]}));
 assert.equal(move.kind,"move");
 if(move.kind!=="move")throw new Error("expected move");
 assert.equal(move.playerId,a.id);
 assert.ok(move.path.length>0);
 assert.ok(move.path.every(e=>e.destination.x<25));
 assert.deepEqual(calls,["clean","before","assess","thrall","final"]);
});

test("D01/D03 board carrier dispatch scores on the last turn",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const runner:Player={...a,position:{x:20,y:7}};
 const move=createBoardCarrierDispatcher(deps)(beginTurn({...m,turns:[7,7],players:[runner]}));
 assert.equal(move.kind,"move");
 if(move.kind!=="move")throw new Error("expected move");
 assert.equal(move.path.at(-1)?.destination.x,25);
 assert.deepEqual(calls,["clean","before","assess","throw","thrall","score","final"]);
});

test("D01 an earlier action prevents board evaluation and a continuation falls through",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const earlier:BoardCarrierDispatchDependencies={...deps,ownBeforeCarrier:[(_t,s)=>({...s,action:{kind:"endTurn"}})]};
 assert.deepEqual(createBoardCarrierDispatcher(earlier)(t),{kind:"endTurn"});
 assert.deepEqual(calls,["clean","final"]);
 calls.length=0;
 const continuation=beginActivation(t,a.id,"move");
 assert.deepEqual(createBoardCarrierDispatcher(deps)(continuation),{kind:"endTurn"});
 assert.deepEqual(calls,["clean","before","after","opponent","fallback","final"]);
});

test("D01 opponent and loose possession bypass board carrier evaluation",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const decide=createBoardCarrierDispatcher(deps);
 const opponent:Player={...a,id:"opp",side:1,position:{x:10,y:7}};
 assert.deepEqual(decide(beginTurn({...m,players:[a,opponent],ball:{kind:"carried",playerId:opponent.id}})),{kind:"endTurn"});
 assert.deepEqual(calls,["clean","opponent","fallback","final"]);
 calls.length=0;
 assert.deepEqual(decide(beginTurn({...m,ball:{kind:"loose",position:{x:6,y:7}}})),{kind:"endTurn"});
 assert.deepEqual(calls,["clean","opponent","fallback","final"]);
});

const protectionOptions:CarrierProtectionOptions={minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})};
const protectionCarrier:Player={...a,position:{x:10,y:7}};
const protectionSupport:Player={...a,id:"support",position:{x:8,y:7}};
const distantThreat:Player={...a,id:"enemy",side:1,position:{x:14,y:7}};
const protectionTurn=beginTurn({...m,players:[protectionCarrier,protectionSupport,distantThreat]});

test("D05 selects a reachable support position that reduces exposure on the projected board",()=>{
 const exclusions=new DrefsanteDecisionExclusions();
 const decision=chooseCarrierProtectionMove(protectionTurn,exclusions,protectionOptions);
 assert.ok(decision);
 assert.equal(decision.action.playerId,protectionSupport.id);
 assert.ok(decision.probability>=.95);
 assert.ok(compareCarrierProtection(decision.after,decision.before)>0);
 assert.ok(decision.after.blitzThreat<=decision.before.blitzThreat);
 assert.equal(decision.after.immediateBlockThreat,0);
 const destination=decision.action.path.at(-1)?.destination;
 assert.ok(destination);
 assert.equal(Math.max(Math.abs(destination.x-10),Math.abs(destination.y-7)),1);
 assert.deepEqual(protectionTurn.match.players[1]?.position,{x:8,y:7});
 const projected={...protectionTurn,match:{...protectionTurn.match,players:protectionTurn.match.players.map(p=>p.id===protectionSupport.id?{...p,position:destination,used:true}:p)}};
 assert.deepEqual(assessCarrierProtection(projected,protectionCarrier,protectionOptions),decision.after);
});

test("D05 respects reservations, availability, inactive threats and continuation",()=>{
 const excluded=new DrefsanteDecisionExclusions();
 excluded.addException(protectionSupport,"reserved");
 assert.equal(chooseCarrierProtectionMove(protectionTurn,excluded,protectionOptions),undefined);
 assert.equal(chooseCarrierProtectionMove(beginActivation(protectionTurn,protectionSupport.id,"move"),new DrefsanteDecisionExclusions(),protectionOptions),undefined);
 const used={...protectionTurn,match:{...protectionTurn.match,players:protectionTurn.match.players.map(p=>p.id===protectionSupport.id?{...p,used:true}:p)}};
 assert.equal(chooseCarrierProtectionMove(used,new DrefsanteDecisionExclusions(),protectionOptions),undefined);
 const safe=beginTurn({...m,players:[protectionCarrier,protectionSupport,{...distantThreat,posture:"stunned"}]});
 assert.equal(chooseCarrierProtectionMove(safe,new DrefsanteDecisionExclusions(),protectionOptions),undefined);
});

test("D05 immediate threat can trigger an admissible ordinary combat instead of support",()=>{
 const enemy:Player={...distantThreat,position:{x:11,y:7}};
 const striker:Player={...protectionSupport,position:{x:12,y:7},st:5,skills:["Block"]};
 const turn=beginTurn({...m,players:[protectionCarrier,striker,enemy]});
 const stage=createCarrierProtectionStage({...protectionOptions,combat:{attackerEligible:p=>p.id===striker.id,options:{assistThreshold:.7,minSurvival:.6,prepareStrike:()=>undefined}}});
 const state={context:tacticalContext(turn),exclusions:new DrefsanteDecisionExclusions()};
 const selected=stage(turn,state);
 assert.deepEqual(selected.action,{kind:"block",playerId:striker.id,targetId:enemy.id});
 assert.equal(state.exclusions.reason(striker.id),undefined);
 const already={...state,action:{kind:"endTurn"} as const};
 assert.equal(stage(turn,already),already);
});

test("D05 protection is available as an ordered stage of the real carrier dispatcher",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const stage=createCarrierProtectionStage(protectionOptions);
 const actual=createBoardCarrierDispatcher({...deps,ownBeforeCarrier:[stage]})(protectionTurn);
 assert.equal(actual.kind,"move");
 if(actual.kind!=="move")throw new Error("expected protection move");
 assert.equal(actual.playerId,protectionSupport.id);
 assert.deepEqual(calls,["clean","final"]);
});

test("D05 blitz approach reserves the final movement point and weights strike risk",()=>{
 const near:Player={...distantThreat,ma:1};
 const tooFar=beginTurn({...m,players:[protectionCarrier,near]});
 assert.deepEqual(enumerateCarrierBlitzThreats(tooFar,protectionCarrier,protectionOptions),[]);
 const possible=beginTurn({...m,players:[protectionCarrier,{...near,ma:2}]});
 const threats=enumerateCarrierBlitzThreats(possible,protectionCarrier,protectionOptions);
 assert.ok(threats.length>0);
 for(const threat of threats){
  assert.ok(threat.path.reduce((sum,e)=>sum+e.movementCost,0)+1<=4);
  assert.ok(threat.pathProbability>0&&threat.pathProbability<1);
  assert.equal(threat.weightedThreat,threat.pathProbability*threat.strikeEstimate);
 }
});

test("D05 geometrically nearby but obstructed opponent has no legal blitz approach",()=>{
 const carrier:Player={...a,position:{x:3,y:3}};
 const enemy:Player={...distantThreat,position:{x:6,y:3}};
 const wall:Player[]=Array.from({length:7},(_,y)=>({...a,id:"wall"+y,position:{x:5,y}}));
 const turn=beginTurn({...m,width:7,height:7,players:[carrier,enemy,...wall]});
 assert.deepEqual(enumerateCarrierBlitzThreats(turn,carrier,protectionOptions),[]);
 const metrics=assessCarrierProtection(turn,carrier,protectionOptions);
 assert.equal(metrics.reachableApproaches,0);
 assert.equal(metrics.uncoveredApproaches,0);
 assert.equal(metrics.blitzThreat,0);
});

test("D05 prone opponent is an explicit future blitz threat and stand-up spends movement",()=>{
 const prone:Player={...distantThreat,posture:"prone",ma:4,position:{x:13,y:7}};
 const turn=beginTurn({...m,players:[protectionCarrier,prone]});
 assert.deepEqual(enumerateCarrierBlitzThreats(turn,protectionCarrier,protectionOptions),[]);
 const opts={...protectionOptions,blitzOpponentEligible:()=>true};
 const threats=enumerateCarrierBlitzThreats(turn,protectionCarrier,opts);
 assert.ok(threats.length>0);
 assert.ok(threats.every(b=>b.path.reduce((sum,e)=>sum+e.movementCost,0)+3+1<=6));
});

test("D05 integrated dispatcher preserves last-turn score ahead of protection",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const runner:Player={...a,position:{x:20,y:7}};
 const rival:Player={...distantThreat,position:{x:21,y:9}};
 const support:Player={...protectionSupport,position:{x:18,y:7}};
 const turn=beginTurn({...m,turns:[7,7],players:[runner,rival,support]});
 const decide=createProtectedCarrierDispatcher({...deps,protection:protectionOptions});
 const result=decide(turn);
 assert.equal(result.kind,"move");
 if(result.kind!=="move")throw new Error("expected move");
 assert.equal(result.playerId,a.id);
 assert.equal(result.path.at(-1)?.destination.x,25);
 assert.deepEqual(calls,["clean","before","assess","throw","thrall","score","final"]);
});

test("D05 used carrier still receives fallback protection through the integrated dispatcher",()=>{
 const {deps,calls}=carrierDispatcherFixture();
 const used={...protectionTurn,match:{...protectionTurn.match,players:protectionTurn.match.players.map(p=>p.id===a.id?{...p,used:true}:p)}};
 const result=createProtectedCarrierDispatcher({...deps,protection:protectionOptions})(used);
 assert.equal(result.kind,"move");
 if(result.kind!=="move")throw new Error("expected support");
 assert.equal(result.playerId,protectionSupport.id);
 assert.deepEqual(calls,["clean","before","final"]);
});

test("D05 arbitration compares protection against the actual progression destination",()=>{
 const assessment=assessBoardCarrier(protectionTurn,boardInputs);
 assert.ok(assessment);
 const at=(x:number,y:number)=>assessment.candidates.find(c=>c.action.kind==="move"&&c.action.path.at(-1)?.destination.x===x&&c.action.path.at(-1)?.destination.y===y);
 const exposed=at(13,7),safe=at(4,7);
 assert.ok(exposed);
 assert.ok(safe);
 const state={context:tacticalContext(protectionTurn),exclusions:new DrefsanteDecisionExclusions()};
 const prep=prepareCarrierProtectionBeforeProgression(protectionTurn,state,exposed,protectionOptions);
 assert.equal(prep.action?.kind,"move");
 if(prep.action?.kind==="move")assert.equal(prep.action.playerId,protectionSupport.id);
 assert.equal(prepareCarrierProtectionBeforeProgression(protectionTurn,state,safe,protectionOptions),state);
});
