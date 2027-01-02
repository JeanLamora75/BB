import {resolveActionBoundary} from "./action-boundary.js";
import {type MatchState} from "./state.js";
import {finishActivation,type TurnState} from "./activation.js";
import {blockDice,sampleBlockWithReroll,blockDistributionWithReroll} from "./block.js";
import {applyBlock,projectBlock,type FollowDecision} from "./block-transition.js";

// Normal movement block entry point; rush-assisted entry point below.
export type BlockActionTurn=TurnState & {activation: (NonNullable<TurnState["activation"]> & {blockSpent?:boolean})|null};
function executeBlockActionCore(t:BlockActionTurn,defenderId:string,seed:number,options:{surf:boolean;follow:FollowDecision;rain?:boolean},rushPaid=false){
  const a=t.activation;
  if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
  const p=t.match.players.find(p=>p.id===a.playerId);
  if(!p)throw new Error("unknown attacker");
  if(a.kind==="blitz"&&a.movementSpent>=p.ma&&!rushPaid)throw new Error("blitz block requires rush resolver");
  const rolled=sampleBlockWithReroll(t,a.playerId,defenderId,seed,options.surf);
  const physical=applyBlock(rolled.turn.match,a.playerId,defenderId,rolled.result.effect,rolled.result.seed,options.rain??false,context=>options.follow({...context,blitz:a.kind==="blitz"}));
  const boundary=finishBlockBoundary(rolled.turn,physical.match,physical.turnover);
  return {turn:boundary.turn,boundary,seed:physical.seed,turnover:physical.turnover,events:physical.events,rerolled:rolled.rerolled};
}

import {rushCheck} from "./dice.js";
import {resolveMoveChecksDrefsante,projectMoveChecksDrefsante,type ProjectedMoveState,type MoveRollState} from "./move-resolution.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";

type BlockOptions={surf:boolean;follow:FollowDecision;rain?:boolean};
export function executeBlockAction(t:BlockActionTurn,defenderId:string,seed:number,options:BlockOptions){
 return executeBlockActionCore(t,defenderId,seed,options);
}
export function executeBlitzBlockWithRush(t:BlockActionTurn,defenderId:string,
 initial:Omit<MoveRollState,"teamRerolls"|"teamRerollUsed">,
 options:BlockOptions & {blizzard?:boolean;rushFacts:OrdinaryRerollFacts}){
 const a=t.activation;
 if(!a||a.kind!=="blitz"||a.blockSpent)throw new Error("blitz block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 blockDice(t.match,p,d);
 if(a.movementSpent<p.ma)throw new Error("rush not required");
 if(a.movementSpent>=p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
 const rush=resolveMoveChecksDrefsante(t,[{kind:"rush",check:rushCheck(options.blizzard??false)}],initial,()=>options.rushFacts);
 if(!rush.failure){
  const block=executeBlockActionCore(rush.turn,defenderId,rush.state.seed,options,true);
  return {...block,rush,blockExecuted:true};
 }
 // A failed rush knocks down only the active player; no block dice are rolled.
 const physical=applyBlock(rush.turn.match,p.id,d.id,{attackerDown:true,defenderDown:false,push:false},rush.state.seed,options.rain??false,context=>options.follow({...context,blitz:a.kind==="blitz"}));
 const boundary=resolveActionBoundary({...rush.turn,match:physical.match},true);
 return {turn:boundary.turn,boundary,seed:physical.seed,turnover:true,events:physical.events,rerolled:false,rush,blockExecuted:false};
}

function finishBlockBoundary(t:BlockActionTurn,match:MatchState,turnover:boolean){
 const a=t.activation!;
  const next:BlockActionTurn={...t,match:match,activation:{...a,blockSpent:true,movementSpent:a.movementSpent+Number(a.kind==="blitz")}};
  const attacker=match.players.find(q=>q.id===a.playerId);
  const finished=a.kind==="block"&&!a.bloodLustActive||turnover||attacker?.posture!=="standing"||!attacker.position;
  const turn:BlockActionTurn=finished?{...finishActivation(next),activation:null}:next;
  const boundary=resolveActionBoundary(turn,turnover);
 return boundary;
}
export function projectBlockAction(t:BlockActionTurn,defenderId:string,options:BlockOptions){
 return projectBlockActionCore(t,defenderId,options);
}
function projectBlockActionCore(t:BlockActionTurn,defenderId:string,options:BlockOptions,rushPaid=false){
 const a=t.activation;
 if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 if(a.kind==="blitz"&&a.movementSpent>=p.ma&&!rushPaid)throw new Error("blitz block requires rush resolver");
 const branches:Array<{turn:TurnState;boundary:ReturnType<typeof finishBlockBoundary>;probability:number;turnover:boolean;rerolled:boolean}>=[];
 let unresolvedProbability=0;
 for(const roll of blockDistributionWithReroll(t,p,d,options.surf)){
  const physical=projectBlock(roll.turn.match,p.id,d.id,roll.effect,options.rain??false,context=>options.follow({...context,blitz:a.kind==="blitz"}));
  unresolvedProbability+=roll.probability*physical.unresolvedProbability;
  for(const b of physical.branches){
   const boundary=finishBlockBoundary(roll.turn,b.match,b.turnover);
   branches.push({turn:boundary.turn,boundary,probability:roll.probability*b.probability,turnover:b.turnover,rerolled:roll.rerolled});
  }
 }
 return {branches,unresolvedProbability};
}

export function projectBlitzBlockWithRush(t:BlockActionTurn,defenderId:string,
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,
 options:BlockOptions & {blizzard?:boolean;rushFacts:OrdinaryRerollFacts}){
 const a=t.activation;
 if(!a||a.kind!=="blitz"||a.blockSpent)throw new Error("blitz block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 blockDice(t.match,p,d);
 if(a.movementSpent<p.ma)throw new Error("rush not required");
 if(a.movementSpent>=p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
 const branches:Array<{turn:TurnState;boundary:ReturnType<typeof resolveActionBoundary>;probability:number;turnover:boolean;rerolled:boolean;blockExecuted:boolean;rushState:ProjectedMoveState}>=[];
 let unresolvedProbability=0;
 for(const rush of projectMoveChecksDrefsante(t,[{kind:"rush",check:rushCheck(options.blizzard??false)}],initial,()=>options.rushFacts)){
  if(!rush.failure){
   const block=projectBlockActionCore(rush.turn,defenderId,options,true);
   unresolvedProbability+=rush.probability*block.unresolvedProbability;
   for(const b of block.branches)branches.push({...b,probability:rush.probability*b.probability,blockExecuted:true,rushState:rush.state});
  }else{
   const physical=projectBlock(rush.turn.match,p.id,d.id,{attackerDown:true,defenderDown:false,push:false},options.rain??false,context=>options.follow({...context,blitz:a.kind==="blitz"}));
   unresolvedProbability+=rush.probability*physical.unresolvedProbability;
   for(const b of physical.branches){
    const boundary=resolveActionBoundary({...rush.turn,match:b.match},true);
    branches.push({turn:boundary.turn,boundary,probability:rush.probability*b.probability,turnover:true,rerolled:false,blockExecuted:false,rushState:rush.state});
   }
  }
 }
 return {branches,unresolvedProbability};
}

import {replayLuglBlockEffect} from "./block-transition.js";
import {blockValue} from "./block.js";
import {luglBlockDistribution} from "./lugl-block-distribution.js";
import {replayMoveChecks} from "./move-resolution.js";
import {canUseTeamReroll,consumeTeamReroll} from "./activation.js";
import {wantsOrdinaryTeamReroll} from "./ordinary-reroll-policy.js";
import {replayLuglPath,type PathStep} from "./lugl-path-replay.js";
import type {LuglMoveOptions} from "./movement.js";
import {enumerateLugl,type SelectiveDraw} from "./lugl-enumeration.js";
type ReplaySkills=Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">;
type ReplayBlockOptions=BlockOptions & {blizzard?:boolean;nativeDefensePush?:boolean;frenzyContext?:boolean;rushFacts:OrdinaryRerollFacts};
// Native block effect selection; ordinary hybrid rush policy is retained.
// Native BB2016 team reroll has no Loner gate; BB2025 is outside this replay.
export function replayLuglBlockAction(t:BlockActionTurn,defenderId:string,initial:ReplaySkills,options:ReplayBlockOptions,draw:SelectiveDraw){
 const a=t.activation;
 if(!a||(a.kind!=="block"&&a.kind!=="blitz")||a.blockSpent)throw new Error("block unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId),d=t.match.players.find(p=>p.id===defenderId);
 if(!p||!d||p.side!==t.match.activeSide)throw new Error("invalid block actors");
 const dice=blockDice(t.match,p,d);
 let turn=t,skills=initial;
 if(a.kind==="blitz"&&a.movementSpent>=p.ma){
  if(a.movementSpent>=p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
  const rush=replayMoveChecks([{kind:"rush",check:rushCheck(options.blizzard??false)}],{...skills,teamRerolls:t.match.rerolls[t.match.activeSide],teamRerollUsed:!canUseTeamReroll(t)},()=>wantsOrdinaryTeamReroll(t,options.rushFacts),draw);
  if(rush.state.teamRerolls<t.match.rerolls[t.match.activeSide])turn=consumeTeamReroll(t);
  const {dodge,sureFeet,sureHands}=rush.state;skills={dodge,sureFeet,sureHands};
  if(rush.failure){
   const physical=replayLuglBlockEffect(turn.match,p.id,d.id,{attackerDown:true,defenderDown:false,push:false},draw,options.rain,(context=>options.follow({...context,blitz:a.kind==="blitz"})),options.nativeDefensePush,options.frenzyContext);
   const boundary=resolveActionBoundary({...turn,match:physical.match},true);
   return {turn:boundary.turn,boundary,skills,blockExecuted:false};
  }
 }
 const dist=luglBlockDistribution(p,d,dice.count,dice.attackerChooses);
 const pick=()=>dist[draw(dist.map(x=>x.probability))]!.effect;
 let effect=pick();
 if(blockValue(effect)<0&&canUseTeamReroll(turn)){
  turn=consumeTeamReroll(turn);
  effect=pick();
 }
 const physical=replayLuglBlockEffect(turn.match,p.id,d.id,effect,draw,options.rain,(context=>options.follow({...context,blitz:a.kind==="blitz"})),options.nativeDefensePush,options.frenzyContext);
 const boundary=finishBlockBoundary(turn,physical.match,physical.turnover);
 return {turn:boundary.turn,boundary,skills,blockExecuted:true};
}
export function projectLuglBlitz(t:BlockActionTurn,path:readonly PathStep[],defenderId:string,initial:ReplaySkills,moveOptions:LuglMoveOptions,blockOptions:ReplayBlockOptions,epsilon=0.01,maxOut=512){
 if(t.activation?.kind!=="blitz")throw new Error("blitz activation required");
 return enumerateLugl(draw=>{
  const approach=replayLuglPath(t,path,initial,moveOptions,draw);
  if(!approach.turn.activation||approach.last?.failure)return {approach,strike:null,turn:approach.turn};
  const strike=replayLuglBlockAction(approach.turn,defenderId,approach.skills,blockOptions,draw);
  return {approach,strike,turn:strike.turn};
 },epsilon,maxOut);
}
