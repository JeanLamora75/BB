import {beginTurn,type TurnState} from "./activation.js";
import {resolveActionBoundary,type ActionBoundary} from "./action-boundary.js";
import {prepareDrive,prepareSecondHalf} from "./drive.js";
import {kickoff} from "./kickoff.js";
import type {MatchState,Side} from "./state.js";

export type SchedulerConfig={secondHalfReceiver:Side;initialRerolls:readonly [number,number]};
export type ScheduledState=
 | {kind:"turn";turn:TurnState;seed:number}
 | {kind:"setup";match:MatchState;receivingSide:Side;nextSide:Side;seed:number;recovered:readonly string[]}
 | {kind:"finished";match:MatchState;seed:number};

export function scheduleBoundary(boundary:ActionBoundary,seed:number,config:SchedulerConfig):ScheduledState{
 switch(boundary.kind){
  case "continue":return {kind:"turn",turn:boundary.turn,seed};
  case "turnEnd":return {kind:"turn",turn:beginTurn({...boundary.turn.match,activeSide:boundary.nextSide}),seed};
  case "touchdown":{
   const receivingSide=boundary.touchdown.receivingSide;
   const r=prepareDrive({...boundary.turn.match,activeSide:boundary.nextSide},seed);
   return {kind:"setup",match:r.match,receivingSide,nextSide:boundary.nextSide,seed:r.seed,recovered:r.recovered};
  }
  case "halfEnd":{
   const r=prepareSecondHalf(boundary.turn.match,config.secondHalfReceiver,config.initialRerolls,seed);
   return {kind:"setup",match:r.match,receivingSide:config.secondHalfReceiver,nextSide:config.secondHalfReceiver,seed:r.seed,recovered:r.recovered};
  }
  case "matchEnd":return {kind:"finished",match:boundary.turn.match,seed};
 }
}
// Explicit voluntary end only; callers must finish any current activation first.
export function scheduleEndTurn(t:TurnState,seed:number,config:SchedulerConfig):ScheduledState{
 if(t.activation)throw new Error("finish activation before ending turn");
 return scheduleBoundary(resolveActionBoundary(t,true),seed,config);
}
// Setup and kickoff must be completed by dedicated transitions before beginning
// the next turn. No automatic placement, policy, or error-to-EndTurn fallback.

export function scheduleInitialDrive(match:MatchState,receivingSide:Side,seed:number):Extract<ScheduledState,{kind:"setup"}>{
 if(match.half!==1||match.turns.some(n=>n!==0))throw new Error("not at match start");
 const r=prepareDrive({...match,activeSide:receivingSide},seed);
 return {kind:"setup",match:r.match,receivingSide,nextSide:receivingSide,seed:r.seed,recovered:r.recovered};
}
export function scheduleKickoff(state:Extract<ScheduledState,{kind:"setup"}>,rain=false){
 if(state.kind!=="setup")throw new Error("setup required");
 const r=kickoff(state.match,state.receivingSide,state.seed,rain);
 const next:Extract<ScheduledState,{kind:"turn"}>={kind:"turn",turn:beginTurn({...r.match,activeSide:state.nextSide}),seed:r.seed};
 return {state:next,aim:r.aim,land:r.land,events:r.events};
}
