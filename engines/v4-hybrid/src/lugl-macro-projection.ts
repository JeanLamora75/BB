import {beginActivation,finishActivation,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayLuglPath} from "./lugl-path-replay.js";
import {replayLuglBlockAction} from "./block-action.js";
import {replayLuglPass,replayLuglHandoff} from "./lugl-transfer-replay.js";
import {luglPassBand,type MacroAction} from "./lugl-actions.js";
import {agilityTarget} from "./dice.js";
import type {LuglMoveOptions} from "./movement.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {FollowDecision} from "./block-transition.js";
export type MacroProjectionOptions=LuglMoveOptions & {sunny?:boolean;surf:boolean;follow:FollowDecision;rushFacts:OrdinaryRerollFacts};
export function projectLuglMacro(t:TurnState,action:MacroAction,options:MacroProjectionOptions,epsilon=0.01,maxOut=512){
 if(t.activation)throw new Error("macro requires inactive turn");
 if(action.kind==="endTurn"||action.kind==="jumpUpBlock")throw new Error("macro requires dedicated boundary or skill resolver");
 const p=t.match.players.find(p=>p.id===action.playerId);
 if(!p||p.posture!=="standing")throw new Error("macro stand-up resolver required");
 const start=beginActivation(t,p.id,action.kind);
 const skills={dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")};
 return enumerateLugl(draw=>{
  const approach=replayLuglPath(start,"path" in action?action.path.map(e=>({destination:e.destination,leap:e.kind==="leap"})):[],skills,options,draw);
  let turn=approach.turn;
  if(!turn.activation||approach.last?.failure||approach.last&&approach.last.boundary.kind!=="continue")return {turn,boundary:approach.last?.boundary??null};
  if(action.kind==="block"||action.kind==="blitz"){
   const strike=replayLuglBlockAction(turn,action.targetId,approach.skills,options,draw);
   turn=strike.turn;
   if(strike.boundary.kind!=="continue"||!turn.activation)return {turn,boundary:strike.boundary};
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
