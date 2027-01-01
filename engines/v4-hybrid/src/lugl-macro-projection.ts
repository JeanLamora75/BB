import {beginActivation,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayLuglPath} from "./lugl-path-replay.js";
import {replayLuglBlockAction} from "./block-action.js";
import {replayLuglPass,replayLuglHandoff} from "./lugl-transfer-replay.js";
import {luglPassBand,type MacroAction} from "./lugl-actions.js";
import {replayDrefsanteJumpUp} from "./drefsante-jump-up.js";
import {replayDrefsanteStab,replayDrefsanteFoul} from "./drefsante-special-physical.js";
import {replayDrefsanteThrowPlayer} from "./drefsante-throw-physical.js";
import {replayDrefsanteBomb} from "./drefsante-bomb-physical.js";
import {adjacentThralls,replayBloodLustFeed,settleDrefsanteBloodLustTurnover} from "./drefsante-bloodlust-physical.js";
import {replayDrefsanteActivationTraits} from "./drefsante-activation-traits.js";
import {selectNativeLooseBloodLust} from "./drefsante-loose-special.js";
import {reconstructReachEdges} from "./reach.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import {agilityTarget} from "./dice.js";
import type {LuglMoveOptions} from "./movement.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {FollowDecision} from "./block-transition.js";
export type MacroProjectionOptions=LuglMoveOptions & {sunny?:boolean;surf:boolean;follow:FollowDecision;rushFacts:OrdinaryRerollFacts;jumpUpFacts?:OrdinaryRerollFacts};
export function projectLuglMacro(t:TurnState,action:MacroAction,options:MacroProjectionOptions,epsilon=0.01,maxOut=512){
 if(action.kind==="throwBomb")return enumerateLugl(draw=>replayDrefsanteBomb(t,action.playerId,action.target,draw,options),epsilon,maxOut);
 if(action.kind==="throwPlayer")return enumerateLugl(draw=>replayDrefsanteThrowPlayer(t,action,options,draw),epsilon,maxOut);
 if(t.pendingBomb)throw new Error("bomb must be rethrown before any ordinary action");
 const continuation=!!t.activation&&action.kind==="move"&&t.activation.playerId===action.playerId;
 if(action.kind==="endTurn")return enumerateLugl(draw=>settleDrefsanteBloodLustTurnover(t,draw,options.rain),epsilon,maxOut);
 if(t.activation&&!continuation)throw new Error("macro requires inactive turn or same-player continuation");

 const p=t.match.players.find(p=>p.id===action.playerId);
 if(!p||p.posture==="stunned")throw new Error("ineligible macro actor");
 const finish=(turn:TurnState,draw:SelectiveDraw)=>{
  if(turn.activation?.bloodLustActive){const f=replayBloodLustFeed(turn,p.id,draw,options.rain);turn=f.turn;if(f.boundary.kind!=="continue")return {turn,boundary:f.boundary};}
  const boundary=resolveActionBoundary(turn.activation?finishActivation(turn):turn,false);return {turn:boundary.turn,boundary};
 };
 const failLust=(turn:TurnState,draw:SelectiveDraw)=>settleDrefsanteBloodLustTurnover(turn,draw,options.rain);
 if(action.kind==="jumpUpBlock")return enumerateLugl(draw=>{
  const gate=replayDrefsanteJumpUp(t,p.id,action.targetId,options.jumpUpFacts,draw);
  if(!gate.success)return {turn:gate.turn,boundary:gate.boundary};
  const traits=replayDrefsanteActivationTraits(gate.turn,false,draw,options.rushFacts);
  if(!traits.ok){const boundary=resolveActionBoundary(finishActivation(traits.turn),false);return {turn:boundary.turn,boundary};}
  const activated=traits.turn;
  const strike=(action.strike==="stab"?replayDrefsanteStab:replayLuglBlockAction)(activated,action.targetId,{dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")},{...options,nativeDefensePush:action.nativeDefensePush},draw);
  if(activated.activation?.bloodLustActive&&strike.boundary.kind!=="continue")return failLust(strike.turn,draw);
  if(strike.turn.activation?.bloodLustActive)return finish(strike.turn,draw);
  return {turn:strike.turn,boundary:strike.boundary};
 },epsilon,maxOut);
 let start=continuation?t:beginActivation(t,p.id,action.kind);
 if(!continuation&&p.posture==="prone"){
  // Native BB2016 exec_move stands up unconditionally and subtracts three MA.
  start={...start,activation:{...start.activation!,movementSpent:p.skills.includes("Jump Up")?0:3},match:{...start.match,players:start.match.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}};
 }
 const skills={dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")};
 return enumerateLugl(draw=>{
  const requiresMovement=action.kind==="move"||action.kind==="blitz"||("path" in action&&action.path.length>0);
  const gate=replayDrefsanteActivationTraits(start,requiresMovement,draw,options.rushFacts);
  if(!gate.ok||requiresMovement&&gate.turn.match.players.find(q=>q.id===p.id)?.rooted){const boundary=resolveActionBoundary(finishActivation(gate.turn),false);return {turn:boundary.turn,boundary};}
  let activated=gate.turn;
  if(action.kind==="block"&&activated.activation?.bloodLustActive&&!adjacentThralls(activated.match,p).length){
   const choice=selectNativeLooseBloodLust(activated,p,{blizzard:options.blizzard});
   if(choice){activated={...activated,activation:{...activated.activation,kind:"move"}};const move=replayLuglPath(activated,reconstructReachEdges(choice.node).map(e=>({destination:e.destination,leap:e.kind==="leap"})),skills,options,draw);return move.last?.failure?failLust(move.turn,draw):finish(move.turn,draw);}
  }
  const approach=replayLuglPath(activated,"path" in action?action.path.map(e=>({destination:e.destination,leap:e.kind==="leap"})):[],skills,options,draw);
  let turn=approach.turn;
  if(!turn.activation||approach.last?.failure||approach.last&&approach.last.boundary.kind!=="continue")return activated.activation?.bloodLustActive?failLust(turn,draw):{turn,boundary:approach.last?.boundary??null};
  if(action.kind==="block"||action.kind==="blitz"){
   const strike=(action.strike==="stab"?replayDrefsanteStab:replayLuglBlockAction)(turn,action.targetId,approach.skills,{...options,nativeDefensePush:action.nativeDefensePush},draw);
   turn=strike.turn;
   if(strike.boundary.kind!=="continue"||!turn.activation)return activated.activation?.bloodLustActive?failLust(turn,draw):{turn,boundary:strike.boundary};
  }else if(action.kind==="foul"){
   return replayDrefsanteFoul(turn,action.targetId,draw,{rain:options.rain,facts:options.rushFacts});
  }else if(action.kind==="handoff"){
   if(turn.activation?.bloodLustActive){const f=replayBloodLustFeed(turn,p.id,draw,options.rain);turn=f.turn;if(f.boundary.kind!=="continue")return {turn,boundary:f.boundary};}
   const r=replayLuglHandoff(turn,action.targetId,draw,options.rain);return {turn:r.turn,boundary:r.boundary};
  }else if(action.kind==="pass"){
   if(turn.activation?.bloodLustActive){const f=replayBloodLustFeed(turn,p.id,draw,options.rain);turn=f.turn;if(f.boundary.kind!=="continue")return {turn,boundary:f.boundary};}
   const from=turn.match.players.find(q=>q.id===p.id)?.position,to=turn.match.players.find(q=>q.id===action.targetId)?.position;
   if(!from||!to)throw new Error("pass position unavailable");
   const band=luglPassBand(from,to);
   if(band===undefined||options.blizzard&&band>1)throw new Error("pass out of range");
   const r=replayLuglPass(turn,action.targetId,agilityTarget(p.ag),band,draw,options.rain,options.sunny);
   return {turn:r.turn,boundary:r.boundary};
  }
  if(turn.activation?.bloodLustActive&&!continuation&&turn.activation.kind!=="block"){const actor=turn.match.players.find(q=>q.id===p.id);if(actor&&!adjacentThralls(turn.match,actor).length){const next=selectNativeLooseBloodLust(turn,actor,{blizzard:options.blizzard});if(next&&next.node.steps>0)return {turn,boundary:{kind:"continue" as const,turn}};}}
  return finish(turn,draw);
 },epsilon,maxOut);
}
