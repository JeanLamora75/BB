import type { Position } from "./state.js";
import type { TurnState } from "./activation.js";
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

import {resolveMoveChecksDrefsante,type MoveRollState} from "./move-resolution.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {MoveCheck} from "./move-checks.js";
import {resolveInjury} from "./injury.js";
import {resolveBounce} from "./ball-resolution.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {assertState,type MatchState,type Player} from "./state.js";

export function executeMoveStep(t:TurnState,destination:Position,
 initial:Omit<MoveRollState,"teamRerolls"|"teamRerollUsed">,
 options:{blizzard?:boolean;rain?:boolean;facts:(check:MoveCheck,state:MoveRollState)=>OrdinaryRerollFacts}){
 const checks=prepareMove(t,destination,options.blizzard).map(c=>c.kind==="pickup"&&options.rain?{...c,check:{...c.check,modifier:c.check.modifier-1}}:c);
 const a=t.activation!,p=t.match.players.find(q=>q.id===a.playerId)!;
 const rolls=resolveMoveChecksDrefsante(t,checks,initial,options.facts);
 let seed=rolls.state.seed;
 let match:MatchState={...rolls.turn.match,players:rolls.turn.match.players.map(q=>q.id===p.id?{...q,position:{...destination}}:q)};
 const events:string[]=[];
 const patch=(changes:Partial<Player>)=>{match={...match,players:match.players.map(q=>q.id===p.id?{...q,...changes}:q)};};
 const bounce=()=>{const r=resolveBounce(match,destination,seed,options.rain);seed=r.seed;match={...match,ball:r.ball};events.push(...r.events);};
 if(rolls.failure==="rush"||rolls.failure==="dodge"){
  const injury=resolveInjury(p.av,p.skills.includes("Thick Skull"),seed);seed=injury.seed;
  const removed=injury.outcome==="ko"||injury.outcome==="cas";
  patch({posture:injury.outcome==="stunned"?"stunned":"prone",...(removed?{position:null,availability:injury.outcome as "ko"|"cas"}:{})});
  events.push("knockDown:"+p.id+":"+injury.outcome);
  if((match.ball.kind==="carried"&&match.ball.playerId===p.id)||(match.ball.kind==="loose"&&match.ball.position.x===destination.x&&match.ball.position.y===destination.y))bounce();
 }else if(rolls.failure==="pickup"){
  bounce();
 }else if(checks.some(c=>c.kind==="pickup")){
  match={...match,ball:{kind:"carried",playerId:p.id}};
  events.push("pickup");
 }
 assertState(match);
 const boundary=resolveActionBoundary({...rolls.turn,match,activation:{...a,movementSpent:a.movementSpent+1}},rolls.failure!==null);
 return {turn:boundary.turn,boundary,seed,rolls,events,turnover:rolls.failure!==null};
}
// Ordinary movement only: exceptional skills and Reach facts remain explicit caller responsibilities.
