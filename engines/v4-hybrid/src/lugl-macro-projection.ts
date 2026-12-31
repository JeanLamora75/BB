import {beginActivation,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayLuglPath} from "./lugl-path-replay.js";
import {replayLuglBlockAction} from "./block-action.js";
import {replayLuglPass,replayLuglHandoff} from "./lugl-transfer-replay.js";
import {luglPassBand,type MacroAction} from "./lugl-actions.js";
import {replayDrefsanteJumpUp} from "./drefsante-jump-up.js";
import {replayDrefsanteStab,replayDrefsanteFoul} from "./drefsante-special-physical.js";
import {agilityTarget} from "./dice.js";
import type {LuglMoveOptions} from "./movement.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {FollowDecision} from "./block-transition.js";
export type MacroProjectionOptions=LuglMoveOptions & {sunny?:boolean;surf:boolean;follow:FollowDecision;rushFacts:OrdinaryRerollFacts;jumpUpFacts?:OrdinaryRerollFacts};
export function projectLuglMacro(t:TurnState,action:MacroAction,options:MacroProjectionOptions,epsilon=0.01,maxOut=512){
 if(action.kind==="throwBomb")throw new Error("Bombardier requires its dedicated catch/rethrow physical resolver");
 if(t.activation)throw new Error("macro requires inactive turn");
 if(action.kind==="endTurn")return enumerateLugl(()=>{const boundary=resolveActionBoundary(t,true);return {turn:boundary.turn,boundary};},epsilon,maxOut);

 const p=t.match.players.find(p=>p.id===action.playerId);
 if(!p||p.posture==="stunned")throw new Error("ineligible macro actor");
 if(action.kind==="jumpUpBlock")return enumerateLugl(draw=>{
  const gate=replayDrefsanteJumpUp(t,p.id,action.targetId,options.jumpUpFacts,draw);
  if(!gate.success)return {turn:gate.turn,boundary:gate.boundary};
  const strike=(action.strike==="stab"?replayDrefsanteStab:replayLuglBlockAction)(gate.turn,action.targetId,{dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")},options,draw);
  return {turn:strike.turn,boundary:strike.boundary};
 },epsilon,maxOut);
 let start=beginActivation(t,p.id,action.kind);
 if(p.posture==="prone"){
  // Native BB2016 exec_move stands up unconditionally and subtracts three MA.
  start={...start,activation:{...start.activation!,movementSpent:p.skills.includes("Jump Up")?0:3},match:{...start.match,players:start.match.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}};
 }
 const skills={dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")};
 return enumerateLugl(draw=>{
  const approach=replayLuglPath(start,"path" in action?action.path.map(e=>({destination:e.destination,leap:e.kind==="leap"})):[],skills,options,draw);
  let turn=approach.turn;
  if(!turn.activation||approach.last?.failure||approach.last&&approach.last.boundary.kind!=="continue")return {turn,boundary:approach.last?.boundary??null};
  if(action.kind==="block"||action.kind==="blitz"){
   const strike=(action.strike==="stab"?replayDrefsanteStab:replayLuglBlockAction)(turn,action.targetId,approach.skills,options,draw);
   turn=strike.turn;
   if(strike.boundary.kind!=="continue"||!turn.activation)return {turn,boundary:strike.boundary};
  }else if(action.kind==="foul"){
   return replayDrefsanteFoul(turn,action.targetId,draw);
  }else if(action.kind==="handoff"){
   const r=replayLuglHandoff(turn,action.targetId,draw,options.rain);return {turn:r.turn,boundary:r.boundary};
  }else if(action.kind==="pass"){
   const from=turn.match.players.find(q=>q.id===p.id)?.position,to=turn.match.players.find(q=>q.id===action.targetId)?.position;
   if(!from||!to)throw new Error("pass position unavailable");
   const band=luglPassBand(from,to);
   if(band===undefined||options.blizzard&&band>1)throw new Error("pass out of range");
   const r=replayLuglPass(turn,action.targetId,agilityTarget(p.ag),band,draw,options.rain,options.sunny);
   return {turn:r.turn,boundary:r.boundary};
  }
  const boundary=resolveActionBoundary(finishActivation(turn),false);
  return {turn:boundary.turn,boundary};
 },epsilon,maxOut);
}
