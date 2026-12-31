import type { Position } from "./state.js";
import {consumeLeap,type TurnState} from "./activation.js";
import {prepareLeapChecks} from "./leap-checks.js";
import { prepareMove } from "./move-checks.js";

// A1 deterministic subset; shared preparation is also used by future projection.
export function stepWithoutRoll(t: TurnState, destination: Position): TurnState {
  const checks = prepareMove(t, destination);
  if (checks.length) throw new Error(checks[0]!.kind + " requires dice resolver");
  const a = t.activation!;
  // Scoring and drive transitions are not implemented yet.
  if (t.match.ball.kind === "carried" && t.match.ball.playerId === a.playerId &&
      (destination.x === 0 || destination.x === t.match.width - 1))
    throw new Error("end-zone movement requires scoring resolver");
  return { ...t, activation: { ...a, movementSpent: a.movementSpent + 1 },
    match: { ...t.match, players: t.match.players.map(q => q.id === a.playerId
      ? { ...q, position: { ...destination } } : q) } };
}

import {resolveMoveChecksDrefsante,projectMoveChecksDrefsante,type ProjectedMoveState,type MoveRollState} from "./move-resolution.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {MoveCheck} from "./move-checks.js";
import {resolveInjury,projectInjury,type Injury} from "./injury.js";
import {resolveBounce,projectBallArrival} from "./ball-resolution.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {assertState,type MatchState,type Player} from "./state.js";

export function executeMoveStep(t:TurnState,destination:Position,
 initial:Omit<MoveRollState,"teamRerolls"|"teamRerollUsed">,
 options:{blizzard?:boolean;rain?:boolean;leap?:boolean;facts:(check:MoveCheck,state:MoveRollState)=>OrdinaryRerollFacts}){
 const checks=moveStepChecks(t,destination,options);
 const a=t.activation!,p=t.match.players.find(q=>q.id===a.playerId)!;
 const rolls=resolveMoveChecksDrefsante(t,checks,initial,options.facts);
 let seed=rolls.state.seed;
 let match=movePlayer(rolls.turn.match,p.id,destination);
 const events:string[]=[];
 const bounce=()=>{const r=resolveBounce(match,destination,seed,options.rain);seed=r.seed;match={...match,ball:r.ball};events.push(...r.events);};
 if(rolls.failure==="rush"||rolls.failure==="dodge"||rolls.failure==="leap"){
  const injury=resolveInjury(p.av,p.skills.includes("Thick Skull"),seed,false,p.nigglingInjuries??0);seed=injury.seed;
  match=patchPlayer(match,p.id,injuryPatch(injury.outcome));
  events.push("knockDown:"+p.id+":"+injury.outcome);
  if(ballAtFall(match,p.id,destination))bounce();
 }else if(rolls.failure==="pickup"){
  bounce();
 }else if(checks.some(c=>c.kind==="pickup")){
  match={...match,ball:{kind:"carried",playerId:p.id}};
  events.push("pickup");
 }
 const boundary=moveBoundary(rolls.turn,match,rolls.failure!==null,options.leap);
 return {turn:boundary.turn,boundary,seed,rolls,events,turnover:rolls.failure!==null};
}
// Ordinary movement only: exceptional skills and Reach facts remain explicit caller responsibilities.

function moveStepChecks(t:TurnState,destination:Position,options:{blizzard?:boolean;rain?:boolean;leap?:boolean}){
 const a=t.activation;
 const p=t.match.players.find(q=>q.id===a?.playerId);
 if(options.leap)consumeLeap(t); // validate resources without mutating input
 const checks=options.leap?prepareLeapChecks(t.match,p!,p!.position!,destination,a!.movementSpent,a!.leapUsed??false,options.blizzard).checks:prepareMove(t,destination,options.blizzard);
 return checks.map(c=>c.kind==="pickup"&&options.rain?{...c,check:{...c.check,modifier:c.check.modifier-1}}:c);
}
function patchPlayer(match:MatchState,id:string,changes:Partial<Player>):MatchState{
 return {...match,players:match.players.map(q=>q.id===id?{...q,...changes}:q)};
}
function movePlayer(match:MatchState,id:string,destination:Position){
 return patchPlayer(match,id,{position:{...destination}});
}
function injuryPatch(outcome:Injury):Partial<Player>{
 return {posture:outcome==="stunned"?"stunned":"prone",...(outcome==="ko"||outcome==="cas"?{position:null,availability:outcome}:{})};
}
function ballAtFall(match:MatchState,id:string,destination:Position){
 return (match.ball.kind==="carried"&&match.ball.playerId===id)||(match.ball.kind==="loose"&&match.ball.position.x===destination.x&&match.ball.position.y===destination.y);
}
function moveBoundary(t:TurnState,match:MatchState,turnover:boolean,leap=false){
 assertState(match);
 const a=t.activation!;
 return resolveActionBoundary({...t,match,activation:leap?{...a,movementSpent:a.movementSpent+2,leapUsed:true}:{...a,movementSpent:a.movementSpent+1}},turnover);
}
export function projectMoveStep(t:TurnState,destination:Position,
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,
 options:{blizzard?:boolean;rain?:boolean;leap?:boolean;facts:(check:MoveCheck,state:ProjectedMoveState)=>OrdinaryRerollFacts}){
 const checks=moveStepChecks(t,destination,options),p=t.match.players.find(q=>q.id===t.activation!.playerId)!;
 const branches:Array<{probability:number;turn:TurnState;boundary:ReturnType<typeof moveBoundary>;state:ProjectedMoveState;failure:MoveCheck["kind"]|null}>=[];
 let unresolvedProbability=0;
 for(const roll of projectMoveChecksDrefsante(t,checks,initial,options.facts)){
  const moved=movePlayer(roll.turn.match,p.id,destination);
  const finish=(match:MatchState,weight:number)=>{
   const boundary=moveBoundary(roll.turn,match,roll.failure!==null,options.leap);
   branches.push({probability:weight,turn:boundary.turn,boundary,state:roll.state,failure:roll.failure});
  };
  const bounce=(match:MatchState,weight:number)=>{
   const result=projectBallArrival(match,destination,options.rain,"bounce");
   unresolvedProbability+=weight*result.unresolvedProbability;
   for(const b of result.branches)finish({...match,ball:b.ball},weight*b.probability);
  };
  if(roll.failure==="rush"||roll.failure==="dodge"||roll.failure==="leap"){
   for(const injury of projectInjury(p.av,p.skills.includes("Thick Skull"),false,p.nigglingInjuries??0)){
    const match=patchPlayer(moved,p.id,injuryPatch(injury.outcome)),weight=roll.probability*injury.probability;
    if(ballAtFall(match,p.id,destination))bounce(match,weight);else finish(match,weight);
   }
  }else if(roll.failure==="pickup")bounce(moved,roll.probability);
  else finish(checks.some(c=>c.kind==="pickup")?{...moved,ball:{kind:"carried",playerId:p.id}}:moved,roll.probability);
 }
 return {branches,unresolvedProbability};
}

import {replayMoveChecks} from "./move-resolution.js";
import {canUseTeamReroll,consumeTeamReroll} from "./activation.js";
import {wantsOrdinaryTeamReroll} from "./ordinary-reroll-policy.js";
import {replayLuglInjury} from "./lugl-injury-replay.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {enumerateLugl,type SelectiveDraw} from "./lugl-enumeration.js";
export type LuglMoveOptions={blizzard?:boolean;rain?:boolean;leap?:boolean;nativePathPickup?:"intermediate"|"final";facts:(check:MoveCheck,state:ProjectedMoveState)=>OrdinaryRerollFacts};
export function replayLuglMoveStep(t:TurnState,destination:Position,
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,options:LuglMoveOptions,draw:SelectiveDraw){
 const checks=moveStepChecks(t,destination,options).filter(c=>options.nativePathPickup!=="intermediate"||c.kind!=="pickup"),p=t.match.players.find(q=>q.id===t.activation!.playerId)!;
 const rolls=replayMoveChecks(checks,{...initial,teamRerolls:t.match.rerolls[t.match.activeSide],teamRerollUsed:!canUseTeamReroll(t)},
 (check,state)=>wantsOrdinaryTeamReroll(t,options.facts(check,state)),draw);
 const turn=rolls.state.teamRerolls<t.match.rerolls[t.match.activeSide]?consumeTeamReroll(t):t;
 let match=movePlayer(turn.match,p.id,destination);
 const bounce=()=>{match={...match,ball:replayLuglBallArrival(match,destination,draw,options.rain,"bounce")};};
 if(rolls.failure==="rush"||rolls.failure==="dodge"||rolls.failure==="leap"){
  match=patchPlayer(match,p.id,injuryPatch(replayLuglInjury(p.av,p.skills.includes("Thick Skull"),false,draw,p.nigglingInjuries??0)));
  // Native macro knock_down bounces only a previously carried ball.
  if(options.nativePathPickup ? match.ball.kind==="carried"&&match.ball.playerId===p.id : ballAtFall(match,p.id,destination))bounce();
 }else if(rolls.failure==="pickup")bounce();
 else if(checks.some(c=>c.kind==="pickup"))match={...match,ball:{kind:"carried",playerId:p.id}};
 const boundary=moveBoundary(turn,match,rolls.failure!==null,options.leap);
 return {turn:boundary.turn,boundary,state:rolls.state,failure:rolls.failure};
}
export function projectLuglMoveStep(t:TurnState,destination:Position,
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,options:LuglMoveOptions,epsilon=0.01,maxOut=512){
 return enumerateLugl(draw=>replayLuglMoveStep(t,destination,initial,options,draw),epsilon,maxOut);
}
