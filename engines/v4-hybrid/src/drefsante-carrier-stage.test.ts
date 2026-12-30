import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn,beginActivation} from "./activation.js";
import {estimateNativeCombat,hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import {reserveCarrierCornerGuards,assessCarrierProtection,chooseCarrierProtectionMove,createCarrierProtectionStage,compareCarrierProtection,enumerateCarrierBlitzThreats,createProtectedCarrierDispatcher,prepareCarrierProtectionBeforeProgression,type CarrierProtectionOptions} from "./carrier-protection.js";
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
 assert.equal(decision.after.protectedCorners,decision.before.protectedCorners+1);
 const destination=decision.action.path.at(-1)?.destination;
 assert.ok(destination);
 assert.equal(Math.max(Math.abs(destination.x-10),Math.abs(destination.y-7)),1);
 assert.equal(destination.x,11,"a safe diagonal screen faces the dominant threat axis");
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

/** Independent breadth-first route-existence oracle for ordinary adjacent
 * movement. It uses no Reach, probability, ranking or combat implementation. */
function independentApproaches(board:MatchState,carrier:Player,enemy:Player):string[]{
 const from=enemy.position!,goal=carrier.position!,spent=enemy.posture==="prone"&&!enemy.skills.includes("Jump Up")?3:0;
 const limit=enemy.ma+(enemy.skills.includes("Sprint")?3:2)-spent-1;
 if(limit<0)return [];
 const key=(x:number,y:number)=>x+":"+y;
 const occupied=new Set(board.players.filter(p=>p.id!==enemy.id&&p.position).map(p=>key(p.position!.x,p.position!.y)));
 const pending=[{...from,cost:0}],seen=new Set([key(from.x,from.y)]),out:string[]=[];
 for(let i=0;i<pending.length;i++){
  const q=pending[i]!;
  if(Math.max(Math.abs(q.x-goal.x),Math.abs(q.y-goal.y))===1)out.push(key(q.x,q.y));
  if(q.cost===limit)continue;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const x=q.x+dx,y=q.y+dy,k=key(x,y);
   if(x<0||y<0||x>=board.width||y>=board.height||occupied.has(k)||seen.has(k))continue;
   seen.add(k);pending.push({x,y,cost:q.cost+1});
  }
 }
 return out.sort();
}
test("D05 independent ordinary route-existence matrix: both orientations, occupancy, budget, Sprint and rise",()=>{
 const layouts=[[],[{x:4,y:3}],[{x:4,y:2},{x:4,y:3},{x:4,y:4}],Array.from({length:7},(_,y)=>({x:4,y}))];
 const profiles:Pick<Player,"ma"|"posture"|"skills">[]=[
  {ma:1,posture:"standing",skills:[]},{ma:2,posture:"standing",skills:[]},
  {ma:3,posture:"standing",skills:["Sprint"]},{ma:4,posture:"prone",skills:[]},
  {ma:2,posture:"prone",skills:["Jump Up"]},
 ];
 let cases=0;
 for(const side of [0,1] as const)for(const [layout,obstacles] of layouts.entries())for(const [profile,stats] of profiles.entries()){
  const other=side===0?1:0;
  const pos=(x:number,y:number)=>({x:side===0?x:6-x,y});
  const carrier:Player={...a,side,position:pos(2,3)};
  const enemy:Player={...distantThreat,...stats,side:other,position:pos(5,3),used:true};
  const wall:Player[]=obstacles.map((p,i)=>({...a,id:"w"+i,side,position:pos(p.x,p.y)}));
  const turn=beginTurn({...m,width:7,height:7,activeSide:side,players:[carrier,enemy,...wall]});
  const threats=enumerateCarrierBlitzThreats(turn,carrier,{...protectionOptions,blitzOpponentEligible:()=>true});
  const actual=threats.map(b=>b.approach.x+":"+b.approach.y).sort();
  assert.deepEqual(actual,independentApproaches(turn.match,carrier,enemy),"orientation "+side+" layout "+layout+" profile "+profile);
  for(const threat of threats){
   assert.ok(threat.weightedThreat>=0&&threat.weightedThreat<=1);
   let from=enemy.position!;
   const occupied=new Set(turn.match.players.filter(p=>p.id!==enemy.id&&p.position).map(p=>p.position!.x+":"+p.position!.y));
   for(const step of threat.path){
    assert.equal(step.kind,"move");
    assert.equal(step.movementCost,1);
    assert.equal(Math.max(Math.abs(from.x-step.destination.x),Math.abs(from.y-step.destination.y)),1);
    assert.ok(!occupied.has(step.destination.x+":"+step.destination.y));
    from=step.destination;
   }
   assert.deepEqual(from,threat.approach);
  }
  cases++;
 }
 assert.equal(cases,40);
});

test("D05 consistent weather on movement and strike; opponent with no turn remaining cannot threaten",()=>{
 const opponent:Player={...distantThreat,ma:2};
 const live=beginTurn({...m,players:[protectionCarrier,protectionSupport,opponent]});
 const normal=enumerateCarrierBlitzThreats(live,protectionCarrier,protectionOptions);
 const snow=enumerateCarrierBlitzThreats(live,protectionCarrier,{...protectionOptions,blockOptions:()=>({blizzard:true})});
 assert.ok(normal.length>0&&snow.length===normal.length);
 for(const b of snow){
  const before=normal.find(p=>p.approach.x===b.approach.x&&p.approach.y===b.approach.y);
  assert.ok(before);
  assert.ok(b.weightedThreat<before.weightedThreat);
 }
 const done=beginTurn({...m,turns:[7,8],players:[protectionCarrier,protectionSupport,{...opponent,position:{x:11,y:7}}]});
 const metrics=assessCarrierProtection(done,protectionCarrier,protectionOptions);
 assert.equal(metrics.immediateBlockThreat,0);
 assert.equal(metrics.blitzThreat,0);
 assert.equal(chooseCarrierProtectionMove(done,new DrefsanteDecisionExclusions(),protectionOptions),undefined);
});

test("D05 budgeted prone supporter and activation risk are respected",()=>{
 const prone:Player={...protectionSupport,posture:"prone",skills:["Jump Up"]};
 const turn=beginTurn({...m,players:[protectionCarrier,prone,distantThreat]});
 const opts={...protectionOptions,supporterEligible:()=>true};
 const move=chooseCarrierProtectionMove(turn,new DrefsanteDecisionExclusions(),opts);
 assert.ok(move);
 assert.equal(move.action.playerId,prone.id);
 const risky:Player={...protectionSupport,skills:["Bone Head"]};
 const riskyTurn=beginTurn({...m,players:[protectionCarrier,risky,distantThreat]});
 assert.equal(chooseCarrierProtectionMove(riskyTurn,new DrefsanteDecisionExclusions(),opts),undefined);
 assert.equal(chooseCarrierProtectionMove(riskyTurn,new DrefsanteDecisionExclusions(),{...opts,supporterActivationProbability:()=>5/6}),undefined);
 const allowed=chooseCarrierProtectionMove(riskyTurn,new DrefsanteDecisionExclusions(),{...opts,supporterActivationProbability:()=>1});
 assert.ok(allowed);
 const conditional=chooseCarrierProtectionMove(riskyTurn,new DrefsanteDecisionExclusions(),{...opts,supporterActivationProbability:()=>5/6,minimumSupporterActivationProbability:5/6});
 assert.ok(conditional);
 assert.equal(conditional.probability,5/6);
 assert.equal(chooseCarrierProtectionMove(riskyTurn,new DrefsanteDecisionExclusions(),{...opts,supporterActivationProbability:()=>5/6,minimumSupporterActivationProbability:.9}),undefined);
});

test("D05 chosen ordinary support and a forecast blitz replay through the physical V4 macro engine",()=>{
 const facts=()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false});
 const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:true,follow:()=>true};
 const decision=chooseCarrierProtectionMove(protectionTurn,new DrefsanteDecisionExclusions(),protectionOptions);
 assert.ok(decision);
 const before=JSON.stringify(protectionTurn);
 const support=projectLuglMacro(protectionTurn,decision.action,options);
 assert.ok(support.outcomes.length>0);
 assert.ok(Math.abs(support.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-8);
 assert.ok(support.outcomes.some(o=>o.state.turn.match.players.find(p=>p.id===protectionSupport.id)?.position?.x===decision.action.path.at(-1)?.destination.x));
 assert.equal(JSON.stringify(protectionTurn),before);
 const threat=enumerateCarrierBlitzThreats(protectionTurn,protectionCarrier,protectionOptions)[0];
 assert.ok(threat);
 const future=beginTurn({...protectionTurn.match,activeSide:1});
 const strike=projectLuglMacro(future,{kind:"blitz",playerId:threat.attackerId,targetId:protectionCarrier.id,path:threat.path},options);
 assert.ok(strike.outcomes.length>0);
 assert.ok(Math.abs(strike.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-8);
 assert.ok(strike.outcomes.some(o=>o.state.turn.match.ball.kind!=="carried"||o.state.turn.match.ball.playerId!==protectionCarrier.id));
});

test("D05 threatened diagonal guards stay in formation but may block; prior exclusions are preserved",()=>{
 const corner:Player={...protectionSupport,id:"corner",position:{x:9,y:6}};
 const other:Player={...protectionSupport,id:"other",position:{x:9,y:8}};
 const turn=beginTurn({...m,players:[protectionCarrier,corner,other,distantThreat]});
 const excluded=new DrefsanteDecisionExclusions();
 excluded.addException(other,"prior");
 reserveCarrierCornerGuards(turn,protectionCarrier,excluded,protectionOptions);
 assert.equal(excluded.allows(corner.id,"move"),false);
 assert.equal(excluded.allows(corner.id,"block"),true);
 assert.equal(excluded.allows(corner.id,"receive"),false);
 assert.equal(excluded.allows(other.id,"block"),false);
 assert.equal(excluded.reason(other.id),"prior");
 const done=beginTurn({...m,turns:[7,8],players:[protectionCarrier,corner,distantThreat]});
 const fresh=new DrefsanteDecisionExclusions();
 reserveCarrierCornerGuards(done,protectionCarrier,fresh,protectionOptions);
 assert.equal(fresh.allows(corner.id,"move"),true);
});

test("D05 optional threat route threshold filters risky approaches without changing the route estimate",()=>{
 const opponent:Player={...distantThreat,ma:2};
 const turn=beginTurn({...m,players:[protectionCarrier,opponent]});
 const all=enumerateCarrierBlitzThreats(turn,protectionCarrier,protectionOptions);
 assert.ok(all.length>0);
 const strict=enumerateCarrierBlitzThreats(turn,protectionCarrier,{...protectionOptions,minimumThreatPathProbability:1});
 assert.deepEqual(strict,all.filter(b=>b.pathProbability>=1));
});


test("D05 safe frontage follows the threat in the opposite orientation",()=>{
 const carrier:Player={...protectionCarrier,side:1,position:{x:15,y:7}};
 const support:Player={...protectionSupport,side:1,position:{x:17,y:7}};
 const enemy:Player={...distantThreat,side:0,position:{x:11,y:7}};
 const turn=beginTurn({...m,activeSide:1,players:[carrier,support,enemy]});
 const decision=chooseCarrierProtectionMove(turn,new DrefsanteDecisionExclusions(),protectionOptions);
 assert.ok(decision);
 assert.equal(decision.after.protectedCorners,decision.before.protectedCorners+1);
 assert.ok(decision.after.immediateBlockThreat<=decision.before.immediateBlockThreat);
 assert.ok(decision.after.blitzThreat<=decision.before.blitzThreat);
 assert.equal(decision.action.path.at(-1)?.destination.x,14);
});


test("D05 supplements an existing corner guard without moving the reserved guard",()=>{
 const guard:Player={...protectionSupport,id:"guard",position:{x:9,y:6}};
 const turn=beginTurn({...m,players:[protectionCarrier,protectionSupport,guard,distantThreat]});
 const exclusions=new DrefsanteDecisionExclusions();
 reserveCarrierCornerGuards(turn,protectionCarrier,exclusions,protectionOptions);
 const decision=chooseCarrierProtectionMove(turn,exclusions,protectionOptions);
 assert.ok(decision);
 assert.equal(decision.action.playerId,protectionSupport.id);
 assert.ok(decision.after.protectedCorners>decision.before.protectedCorners);
 assert.ok(decision.after.immediateBlockThreat<=decision.before.immediateBlockThreat);
 assert.ok(decision.after.blitzThreat<=decision.before.blitzThreat);
});


test("D05 compact flank screen is symmetric and never increases baseline exposure",()=>{
 for(const side of [0,1] as const)for(const flank of [-1,1]){
  const x=side===0?10:15,sign=side===0?1:-1,y=5;
  const carrier:Player={...protectionCarrier,side,position:{x,y}};
  const support:Player={...protectionSupport,side,position:{x:x-2*sign,y}};
  const guard:Player={...support,id:"guard",position:{x:x-sign,y:y+flank}};
  const enemy:Player={...distantThreat,side:side===0?1:0,position:{x:x+4*sign,y}};
  const turn=beginTurn({...m,activeSide:side,players:[carrier,support,guard,enemy]});
  const exclusions=new DrefsanteDecisionExclusions();
  reserveCarrierCornerGuards(turn,carrier,exclusions,protectionOptions);
  const decision=chooseCarrierProtectionMove(turn,exclusions,protectionOptions);
  assert.ok(decision);
  assert.equal(decision.action.playerId,support.id);
  assert.deepEqual(decision.action.path.at(-1)?.destination,{x:x+sign,y:y+flank});
  assert.ok(decision.after.immediateBlockThreat<=decision.before.immediateBlockThreat);
  assert.ok(decision.after.blitzThreat<=decision.before.blitzThreat);
  assert.ok(decision.after.uncoveredApproaches<=decision.before.uncoveredApproaches);
  assert.ok(decision.after.reachableApproaches<=decision.before.reachableApproaches);
  assert.equal(decision.after.protectedCorners,decision.before.protectedCorners+1);
 }
});


test("D05 prefers a shorter support route when two guards provide safe equivalent strike protection",()=>{
 const farther:Player={...protectionSupport,id:"farther",position:{x:7,y:8}};
 const turn=beginTurn({...m,players:[protectionCarrier,protectionSupport,farther,distantThreat]});
 const decision=chooseCarrierProtectionMove(turn,new DrefsanteDecisionExclusions(),protectionOptions);
 assert.ok(decision);
 assert.equal(decision.action.playerId,protectionSupport.id);
 assert.ok(decision.after.immediateBlockThreat<=decision.before.immediateBlockThreat);
 assert.ok(decision.after.blitzThreat<=decision.before.blitzThreat);
});
