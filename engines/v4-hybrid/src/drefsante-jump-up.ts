import {beginActivation,canUseTeamReroll,consumeTeamReroll,type TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import {drefsanteCanBlockTargets} from "./drefsante-action-availability.js";
import {agilityTarget,probability} from "./dice.js";
import {wantsOrdinaryTeamReroll,type OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";

/** Drefsante 0.8 Lrb6Rules.getAgilityModifier (1090–1112). */
export function jumpUpBlockCheck(ag:number){return {target:agilityTarget(ag),modifier:2};}

/** Native pre-block gate only. On failure executeBlockAction returns false
 * and its caller marks the activation DONE, without automatic turnover.
 * DialogAI uses Pro whenever offered; checkProResult can ask for a team
 * reroll of the Pro test itself, with Loner consuming stock even on failure. */
export function replayDrefsanteJumpUp(t:TurnState,playerId:string,targetId:string,facts:OrdinaryRerollFacts|undefined,draw:SelectiveDraw){
 const p=t.match.players.find(q=>q.id===playerId);
 if(t.activation||!p||p.side!==t.match.activeSide||p.posture!=="prone"||
    !p.skills.includes("Jump Up")||p.skills.includes("Ball and Chain")||
    !drefsanteCanBlockTargets(t,p,{phase:"play"}).some(q=>q.id===targetId))
  throw new Error("ineligible Jump Up block");
 let turn=t,proUsed=false;
 const roll=(chance:number)=>draw([chance,1-chance])===0;
 const teamRetry=()=>{
  if(!canUseTeamReroll(turn))return false;
  if(!facts)throw new Error("Jump Up requires native ordinary reroll facts");
  if(!wantsOrdinaryTeamReroll(turn,facts))return false;
  turn=consumeTeamReroll(turn);
  return !p.skills.includes("Loner")||roll(0.5);
 };
 const chance=probability(jumpUpBlockCheck(p.ag));
 let success=roll(chance);
 if(!success){
  let retry:boolean;
  if(p.skills.includes("Pro")){
   proUsed=true;
   retry=roll(0.5);
   if(!retry&&teamRetry())retry=roll(0.5);
  }else retry=teamRetry();
  if(retry)success=roll(chance);
 }
 if(!success){
  const closed={...turn,match:{...turn.match,players:turn.match.players.map(q=>q.id===playerId?{...q,used:true}:q)}};
  const boundary=resolveActionBoundary(closed,false);
  return {turn:boundary.turn,boundary,success,proUsed};
 }
 const standing:TurnState={...turn,match:{...turn.match,players:turn.match.players.map(q=>q.id===playerId?{...q,posture:"standing" as const}:q)}};
 turn=beginActivation(standing,playerId,"block");
 return {turn,boundary:null,success,proUsed};
}
